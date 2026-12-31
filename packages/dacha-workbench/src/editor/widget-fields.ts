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
import type { FieldStep } from '../project/fields/nested';
import {
  FieldResolutionError,
  type FieldOwner,
  type FieldSnapshot,
  type Values,
} from '../project/fields/owner';
import {
  createChild,
  targetKey,
  type FieldPath,
} from '../project/fields/target';

/**
 * Read or edit one field. A string identifies a row by ID.
 * A numeric index is valid only for the rendered list.
 *
 * @category Fields & Project
 */
export interface WidgetField extends ListActions {
  /** Effective value for this render, including inherited data. */
  readonly value: unknown;
  /** True when this field has a local override. */
  readonly isOverridden: boolean;
  /** Write a new value and apply the form's dependency rules. */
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

/**
 * Read the current form values and edit the latest project data.
 * Actions expire when the form changes target or its editor closes.
 *
 * @inlineType Values
 * @category Fields & Project
 */
export interface Fields {
  /** Read-only values for this render. */
  readonly values: Values;
  /** Field definitions in display order. Pass one definition to {@link Field}. */
  readonly schema: Field[];
  /** Display settings for the sections in this form. */
  readonly sections?: Record<string, SchemaSection>;
  /** Extra data available to inputs on this branch of the form. */
  readonly context?: Values;
  /** Local overrides on this component, including hidden fields. */
  readonly overridden: readonly string[];
  /** True only for a component added in this template layer, including a replacement. */
  readonly isAdded: boolean;
  /** Get a field by its declared name, including fields hidden in Inspector. */
  get(name: string): WidgetField;
  /**
   * Apply several changes to this form in one Undo step. Use only the supplied
   * {@link FieldDraft} inside the synchronous callback. A failed operation
   * cancels the whole group. The draft expires when the callback returns.
   *
   * @example
   * Change both weapon settings together. Undo restores both previous values.
   * ```ts
   * fields.edit((draft) => {
   *   draft.set('damage', 40);
   *   draft.set('fireInterval', 0.5);
   * });
   * ```
   */
  edit(action: (draft: FieldDraft) => void): void;
  /** Restore all inherited values on this form in one step, including hidden fields. */
  revertAll(): void;
}

/**
 * Describe the form at the root of an editor window. Two views of the same
 * path share a history key even when their field rules, sections or context differ.
 */
export interface FieldTarget {
  readonly key: string;
  readonly path: FieldPath;
  readonly sections?: Fields['sections'];
  readonly context?: Values;
}

/** The form holds its editor only while mounted. Descendants share this reference. */
export interface FieldForm {
  current?: Editor;
}

/**
 * Trace an Inspector snapshot back to its form and the schemas it was built
 * with. Its full path becomes the window root if the user opens these fields.
 */
interface Origin {
  readonly form: FieldForm;
  readonly schemas: FieldSnapshot['schemas'];
  readonly path: FieldPath;
}

const origins = new WeakMap<Fields, Origin>();

const describeTarget = (fields: Fields, path: FieldPath): FieldTarget => ({
  key: targetKey(path.owner, path.steps),
  path,
  sections: fields.sections,
  context: fields.context,
});

/** Describe the trigger during render, before the Inspector form mounts. */
export const getFieldTarget = (fields: Fields): FieldTarget | undefined => {
  const origin = origins.get(fields);
  if (origin) {
    return describeTarget(fields, origin.path);
  }
};

/** Require a live Inspector form and an unambiguous path before reserving the window. */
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

  project.requireFields(origin.path);
  return describeTarget(fields, origin.path);
};

/** Supply the current root for one edit. Omit history for ordinary Inspector edits. */
interface FieldWrite {
  readonly editor: Editor;
  readonly path: FieldPath;
  readonly history?: HistoryContext;
}

/** Resolve the binding when an action runs. An expired form or opening returns undefined. */
type ResolveWrite = () => FieldWrite | undefined;

/** Bind an Inspector snapshot to its mounted form. Child fields share the form's lifetime. */
export const createFields = (
  source: FieldSnapshot,
  owner: FieldOwner,
  schema: WidgetSchema,
  form: FieldForm,
): Fields => {
  const path: FieldPath = {
    owner,
    ownerFields: schema.fields ?? [],
    steps: [],
  };

  return bindFields(
    source,
    { path, sections: schema.sections },
    () => {
      const editor = form.current;
      if (editor) {
        return { editor, path };
      }
    },
    form,
  );
};

/**
 * Build fields for an Inspector form or an open editor. Each child captures
 * its local steps and resolves the root again when it writes. Only Inspector
 * snapshots carry a form that can open another view.
 */
export const bindFields = (
  source: FieldSnapshot,
  root: Omit<FieldTarget, 'key'>,
  resolveWrite: ResolveWrite,
  form?: FieldForm,
): Fields => {
  const { schemas } = source;
  const { path } = root;

  const bind = (
    snapshot: FieldSnapshot,
    sections: Fields['sections'],
    context: Values | undefined,
    local: readonly FieldStep[],
  ): Fields => {
    const parent = local.at(-1) ?? path.steps.at(-1);
    const schema = parent?.fields ?? path.ownerFields;
    const overridden = Object.keys(snapshot.overrides ?? {});

    const edit: Fields['edit'] = (action) => {
      const current = resolveWrite();
      if (!current || current.editor.getSnapshot().schemas !== schemas) {
        return;
      }

      return current.editor.execute(
        (draft) => draft.editFields(current.path, action, local),
        current.history,
      );
    };

    const get = (name: string): WidgetField => {
      const value = read(snapshot.values, name);

      const bindChild = (
        widget: WidgetSchema,
        key?: ItemKey,
        options?: { kind?: ScriptFieldKind; context?: Values },
      ): Fields => {
        const { step, values } = createChild(schemas, path, parent, {
          name,
          value,
          fields: widget.fields,
          key,
          script: options,
        });

        return bind({ values }, widget.sections, options?.context ?? context, [
          ...local,
          step,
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
      // The Inspector's local steps become the path to the window root.
      origins.set(fields, {
        form,
        schemas,
        path: local.length ? { ...path, steps: local } : path,
      });
    }

    return fields;
  };

  return bind(source, root.sections, root.context, []);
};
