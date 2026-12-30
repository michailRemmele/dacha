import type { Field, SchemaSection, ScriptFieldKind } from 'dacha';
import type { WidgetSchema } from '../../types/widget-schema';
import type { Project } from '../project';
import type { ProjectDraft } from '../project-draft';
import { read, type FieldDraft } from './draft';
import { bindList, type ItemKey, type ListActions } from './list';
import { editChild, selectChild, selectEntry, type Step } from './nested';
import {
  FieldResolutionError,
  type FieldOwner,
  type FieldSnapshot,
  type Values,
} from './owner';
import { findScript, resolveTarget, targetKey, type Binding } from './target';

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
  /**
   * Edit the selected script's options. Writes check the current class name.
   * Pass the entry ID for a list, or undefined for a single script.
   * The third argument supplies the script kind when the schema omits it
   * and can override the inherited context for this branch.
   */
  script(
    schema: WidgetSchema,
    id?: string,
    options?: { kind: ScriptFieldKind; context?: Values },
  ): Fields;
}

/** One widget's published values. Actions resolve the owner again in the current draft. */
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

type Execute = (action: (project: ProjectDraft) => void) => void;

const bindings = new WeakMap<Fields, Binding>();

export const createFields = (
  source: FieldSnapshot,
  owner: FieldOwner,
  schema: WidgetSchema,
  execute: Execute,
): Fields =>
  bindFields(source, { owner, schema, steps: [] }, (action) =>
    execute((draft) => action(draft.fields(owner, schema.fields ?? []))),
  );

export interface FieldTarget {
  readonly key: string;
  find(project: Project): FieldSnapshot | undefined;
  bind(project: Project, execute: Execute): Fields | undefined;
}

/** Keep the path and form settings, leaving the Inspector's values and executor behind. */
export const openFieldTarget = (
  fields: Fields,
  project: Project,
): FieldTarget => {
  const binding = bindings.get(fields);
  if (!binding) {
    throw new Error('Open fields supplied by Workbench.');
  }

  resolveTarget(project, binding);

  const resolve = (
    current: Project,
  ): ReturnType<typeof resolveTarget> | undefined => {
    try {
      return resolveTarget(current, binding);
    } catch (error) {
      if (!(error instanceof FieldResolutionError)) {
        throw error;
      }
    }
  };

  return {
    key: targetKey(binding.owner, binding.steps),
    find: (current) => resolve(current)?.source,
    bind: (current, execute): Fields | undefined => {
      const target = resolve(current);
      if (!target) {
        return;
      }

      return bindFields(target.source, binding, (action) =>
        execute((draft) => {
          const latest = resolve(draft.readProject());
          if (!latest) {
            return;
          }

          const root = draft.fields(binding.owner, binding.schema.fields ?? []);
          return latest.edit(root, action);
        }),
      );
    },
  };
};

const bindFields = (
  source: FieldSnapshot,
  binding: Binding,
  edit: Fields['edit'],
): Fields => {
  const { schemas } = source;
  const { steps } = binding;
  const parent = steps.at(-1);
  const schema = parent?.schema ?? binding.schema;
  const overridden = Object.keys(source.overrides ?? {});

  const get = (name: string): WidgetField => {
    const value = read(source.values, name);

    const bindChild = (
      widget: WidgetSchema,
      key?: ItemKey,
      script?: { kind?: ScriptFieldKind; context?: Values },
    ): Fields => {
      const entry = selectEntry(value, key, value);
      const step: Step = { name, schema: widget, key };

      if (script) {
        const className = entry.values.name;
        if (typeof className !== 'string') {
          throw new Error('Expected script class name');
        }

        step.script = {
          name: className,
          kind: script.kind ?? findScript(schemas, binding, parent, name)?.kind,
        };
      }

      const context = script?.context ?? binding.context;
      const next = { ...binding, steps: [...steps, step], context };
      const { values } = selectChild(entry, step);
      return bindFields({ values, schemas }, next, (action) =>
        edit((draft) => {
          const current = selectEntry(draft.get(name), key, value);
          editChild(draft, step, selectChild(current, step), action);
        }),
      );
    };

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
      script: (widget, id, options) => bindChild(widget, id, options ?? {}),
    };
  };

  const fields: Fields = {
    values: source.values,
    schema: schema.fields ?? [],
    sections: schema.sections,
    context: binding.context,
    overridden,
    isAdded: source.added ?? false,
    get,
    edit,
    revertAll: () => edit((draft) => draft.revertAll()),
  };

  bindings.set(fields, binding);
  return fields;
};
