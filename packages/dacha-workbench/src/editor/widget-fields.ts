import type { Field, SchemaSection, ScriptFieldKind } from 'dacha';

import type { Editor, HistoryContext } from '.';
import type { WidgetSchema } from '../types/widget-schema';
import type { Project } from '../project';
import { read, type FieldDraft } from '../project/fields/draft';
import {
  bindList,
  type ItemKey,
  type ListActions,
} from '../project/fields/list';
import {
  selectChild,
  selectEntry,
  type Step,
  type LocalStep,
} from '../project/fields/nested';
import {
  FieldResolutionError,
  type FieldOwner,
  type FieldSnapshot,
  type Values,
} from '../project/fields/owner';
import { findScript, targetKey, type FieldRef } from '../project/fields/target';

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

export interface FieldTarget {
  key: string;
  ref: FieldRef;
  schemas: Field[][];
  sections?: Fields['sections'];
  context?: Values;
}

/** The form holds its editor only while mounted. Descendants share this reference. */
export interface FieldForm {
  current?: Editor;
}

interface Origin {
  form: FieldForm;
  schemas: FieldSnapshot['schemas'];
  root: FieldTarget;
  path: LocalStep[];
}

const origins = new WeakMap<Fields, Origin>();

/** Only build a full reference for fields used as a window target. */
export const getFieldTarget = (fields: Fields): FieldTarget | undefined => {
  const origin = origins.get(fields);
  if (!origin) {
    return;
  }

  const { root, path } = origin;
  if (!path.length) {
    return root;
  }

  const { owner } = root.ref;
  const steps = path.map((item) => item.step);
  return {
    key: targetKey(owner, steps),
    ref: { owner, steps },
    schemas: [...root.schemas, ...path.map((item) => item.fields)],
    sections: fields.sections,
    context: fields.context,
  };
};

/** Validate a live form before reserving the window. Keep only its description. */
export const openFieldTarget = (
  fields: Fields,
  project: Project,
): FieldTarget => {
  const origin = origins.get(fields);
  if (
    origin?.form.current?.getSnapshot() !== project ||
    origin.schemas !== project.schemas
  ) {
    throw new FieldResolutionError(
      'Open fields supplied by Workbench in the current Inspector form.',
    );
  }

  const target = getFieldTarget(fields)!;
  project.requireFields(target.ref, target.schemas);
  return target;
};

type Edit = (path: LocalStep[], action: (draft: FieldDraft) => void) => void;

export const createFields = (
  source: FieldSnapshot,
  owner: FieldOwner,
  schema: WidgetSchema,
  form: FieldForm,
  history?: HistoryContext,
): Fields => {
  const ref = { owner, steps: [] };
  const target = {
    key: targetKey(owner),
    ref,
    schemas: [schema.fields ?? []],
    sections: schema.sections,
  };

  return bindFields(
    source,
    target,
    (path, action) => {
      const editor = form.current;
      if (!editor || editor.getSnapshot().schemas !== source.schemas) {
        return;
      }

      return editor.execute(
        (draft) => draft.editFields(ref, target.schemas, action, path),
        history,
      );
    },
    form,
  );
};

/** Build snapshots for one root. Every child passes its local path to the same writer. */
export const bindFields = (
  source: FieldSnapshot,
  target: FieldTarget,
  write: Edit,
  form?: FieldForm,
): Fields => {
  const { schemas } = source;
  const { owner, steps } = target.ref;

  const bind = (
    snapshot: FieldSnapshot,
    widget: WidgetSchema,
    context: Values | undefined,
    path: LocalStep[],
  ): Fields => {
    const { fields: schema = [], sections } = widget;
    const parent = path.at(-1)?.step ?? steps.at(-1);
    const overridden = Object.keys(snapshot.overrides ?? {});
    const edit: Fields['edit'] = (action) => write(path, action);

    const get = (name: string): WidgetField => {
      const value = read(snapshot.values, name);

      const bindChild = (
        widget: WidgetSchema,
        key?: ItemKey,
        script?: { kind?: ScriptFieldKind; context?: Values },
      ): Fields => {
        const entry = selectEntry(value, key, value);
        const step: Step = { name, key };

        if (script) {
          const className = entry.values.name;
          if (typeof className !== 'string') {
            throw new Error('Expected script class name');
          }

          step.script = {
            name: className,
            kind:
              script.kind ??
              findScript(schemas, owner, parent, name, schema)?.kind,
          };
        }

        const { values } = selectChild(entry, step);
        const fields = widget.fields ?? [];
        const next = {
          step,
          fields,
          snapshot: typeof key === 'number' ? value : undefined,
        };
        return bind({ values }, widget, script?.context ?? context, [
          ...path,
          next,
        ]);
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
      values: snapshot.values,
      schema,
      sections,
      context,
      overridden,
      isAdded: snapshot.added ?? false,
      get,
      edit,
      revertAll: () => edit((draft) => draft.revertAll()),
    };

    if (form) {
      origins.set(fields, { form, schemas, root: target, path });
    }

    return fields;
  };

  return bind(
    source,
    { fields: target.schemas.at(-1), sections: target.sections },
    target.context,
    [],
  );
};
