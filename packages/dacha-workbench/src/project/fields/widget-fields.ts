import type { Field, SchemaSection } from 'dacha';
import type { WidgetSchema } from '../../types/widget-schema';
import type { ProjectDraft } from '../project-draft';
import { read, type FieldDraft } from './draft';
import type { FieldOwner, FieldSnapshot, Values } from './owner';
import { nestedDraft } from './nested';
import {
  bindList,
  requireList,
  resolveIndex,
  type ItemKey,
  type ListActions,
} from './list';

/** Snapshot of one field. A string identifies a row by ID. An index is valid only for the rendered list. */
export interface WidgetField extends ListActions {
  readonly value: unknown;
  readonly isOverridden: boolean;
  set(value: unknown): void;
  /** Remove a local override without changing dependent fields. Other fields stay unchanged. */
  revert(): void;
  /** Resolve a row by ID or index. Missing rows and stale indices throw. */
  item(key: ItemKey, schema?: WidgetSchema): Fields;
  /** Nested edits replace the entire enclosing field on the current owner. */
  object(schema?: WidgetSchema): Fields;
  /** Edit the selected script's options. Writes check the current class name. */
  script(schema: WidgetSchema, id?: string): Fields;
}

/** One widget's published values. Actions resolve the owner again in the current history scope. */
export interface Fields {
  readonly values: Values;
  readonly schema: Field[];
  readonly sections?: Record<string, SchemaSection>;
  readonly context?: Values;
  /** Local overrides on this component, including hidden fields. */
  readonly overridden: readonly string[];
  /** True only for a component added in this template layer, including a replacement. */
  readonly isAdded: boolean;
  get(name: string): WidgetField;
  /**
   * Use only the supplied draft inside this synchronous callback.
   * Changes share one undo step. A failed operation cancels the group.
   */
  edit(action: (draft: FieldDraft) => void): void;
  revertAll(): void;
}

type Edit = Fields['edit'];

export function createFields(
  source: FieldSnapshot,
  owner: FieldOwner,
  schema: WidgetSchema,
  execute: (action: (project: ProjectDraft) => void) => void,
): Fields {
  const edit: Edit = (action) =>
    execute((project) => action(project.fields(owner, schema.fields ?? [])));
  return bindFields(
    source.values,
    schema,
    edit,
    Object.keys(source.overrides ?? {}),
    source.added,
  );
}

function requireRecord(value: unknown): Values {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected object');
  }
  return value as Values;
}

interface SelectedEntry {
  row: Values;
  replace(entry: Values): unknown;
}

function selectEntry(
  value: unknown,
  key: ItemKey | undefined,
  snapshot: unknown,
): SelectedEntry {
  if (key === undefined) {
    return { row: requireRecord(value), replace: (entry: Values) => entry };
  }

  const items = requireList(value);
  const index = resolveIndex(items, key, snapshot);
  return {
    row: requireRecord(items[index]),
    replace(entry: Values): unknown[] {
      const next = items.slice();
      next[index] = entry;
      return next;
    },
  };
}

function bindFields(
  values: Values,
  schema: WidgetSchema,
  edit: Edit,
  overridden: string[] = [],
  isAdded = false,
): Fields {
  function get(name: string): WidgetField {
    const value = read(values, name);

    function bindChild(
      widget: WidgetSchema,
      key?: ItemKey,
      script = false,
    ): Fields {
      const { row } = selectEntry(value, key, value);

      function readChild(entry: Values): Values {
        if (!script) {
          return entry;
        }
        if (entry.name !== row.name) {
          throw new Error('Script changed');
        }
        return requireRecord(entry.options ?? {});
      }

      const editChild: Edit = (action) =>
        edit((parent) => {
          const current = selectEntry(parent.get(name), key, value);
          const previous = readChild(current.row);
          const nested = nestedDraft(previous, widget.fields ?? [], action);
          if (nested !== previous) {
            const next = script ? { ...current.row, options: nested } : nested;
            parent.set(name, current.replace(next));
          }
        });

      return bindFields(readChild(row), widget, editChild);
    }

    return {
      value,
      isOverridden: overridden.includes(name),
      set: (next) => edit((draft) => draft.set(name, next)),
      revert: () => edit((draft) => draft.revert(name)),
      ...bindList(value, (change) =>
        edit((draft) => draft.set(name, change(draft.get(name)))),
      ),
      item: (key, widget = {}) => bindChild(widget, key),
      object: (widget = {}) => bindChild(widget),
      script: (widget, id) => bindChild(widget, id, true),
    };
  }

  return {
    values,
    schema: schema.fields ?? [],
    sections: schema.sections,
    overridden,
    isAdded,
    get,
    edit,
    revertAll: () => edit((draft) => draft.revertAll()),
  };
}
