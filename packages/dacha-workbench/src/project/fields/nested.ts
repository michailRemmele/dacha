import type { Field, ScriptFieldKind } from 'dacha';

import { DraftExecution } from '../../store/draft-execution';
import { freezeTree } from '../../store/changes';
import { bindDraft, type FieldDraft } from './draft';
import { requireList, resolveIndex, type ItemKey } from './list';
import { FieldResolutionError, type Values } from './owner';

/** Describe one transition to an object, list row or script and the fields of the result. */
export interface FieldStep {
  readonly name: string;
  readonly key?: ItemKey;
  readonly script?: { readonly name: string; readonly kind?: ScriptFieldKind };
  readonly fields: Field[];
  /** Only local positional edits need the list as it appeared at render time. */
  readonly snapshot?: unknown;
}

const requireRecord = (value: unknown): Values => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FieldResolutionError('Expected object');
  }

  return value as Values;
};

/**
 * Hold the values selected at one step. During an edit the enclosing row
 * and script let us rebuild the parent value without losing its other data.
 */
export interface SelectedField {
  step: FieldStep;
  values: Values;
  row?: { items: unknown[]; index: number };
  script?: Values;
}

/** Select an object or list row before resolving any script options on it. */
export const selectEntry = (
  value: unknown,
  key: ItemKey | undefined,
  snapshot: unknown,
): { entry: Values; row?: SelectedField['row'] } => {
  if (key === undefined) {
    return { entry: requireRecord(value) };
  }

  const items = requireList(value);
  const index = resolveIndex(items, key, snapshot);
  const entry = requireRecord(items[index]);
  return { entry, row: { items, index } };
};

/** Treat missing script options as an empty form without changing the script. */
export const readOptions = (entry: Values): Values =>
  requireRecord(entry.options ?? {});

/** Resolve a previously bound step against current data. */
export const selectChild = (
  value: unknown,
  step: FieldStep,
  checkRow?: (items: unknown[], index: number) => void,
): SelectedField => {
  const { entry, row } = selectEntry(value, step.key, step.snapshot);
  if (row && checkRow) {
    checkRow(row.items, row.index);
  }

  if (!step.script) {
    return { step, values: entry, row };
  }

  if (entry.name !== step.script.name) {
    throw new FieldResolutionError('Script changed');
  }

  return { step, values: readOptions(entry), row, script: entry };
};

const rebuildValue = (field: SelectedField, next: Values): unknown => {
  const value = field.script ? { ...field.script, options: next } : next;
  if (!field.row) {
    return value;
  }

  const items = field.row.items.slice();
  items[field.row.index] = value;
  return items;
};

/** Rebuild the edited branch from the leaf to its owning field. */
export const editBranch = (
  root: FieldDraft,
  branch: readonly SelectedField[],
  action: (draft: FieldDraft) => void,
): void => {
  let edit = action;
  for (let i = branch.length - 1; i >= 0; i--) {
    const field = branch[i];
    const { step, values } = field;
    const next = nestedDraft(values, step.fields, edit);
    if (next === values) {
      return;
    }

    const value = rebuildValue(field, next);
    edit = (parent): void => parent.set(step.name, value);
  }

  return edit(root);
};

/** Accumulate changes to one embedded object before replacing the enclosing field. */
const nestedDraft = (
  values: Values,
  schema: Field[],
  action: (draft: FieldDraft) => void,
): Values => {
  const execution = new DraftExecution();
  const draft = bindDraft(execution.guard, schema, () => ({
    values,
    update(name, value): void {
      const next = { ...values, [name]: structuredClone(value) };
      if (value === undefined) {
        delete next[name];
      }
      values = freezeTree(next);
    },
  }));

  execution.run(() => action(draft));
  return values;
};
