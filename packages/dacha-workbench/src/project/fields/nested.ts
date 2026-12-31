import type { Field, ScriptFieldKind } from 'dacha';

import { DraftExecution } from '../../store/draft-execution';
import { freezeTree } from '../../store/changes';
import { bindDraft, type FieldDraft } from './draft';
import { requireList, resolveIndex, type ItemKey } from './list';
import { FieldResolutionError, type Values } from './owner';

/** Select a child and apply its field rules when editing it. */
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

interface Selection {
  values: Values;
  row?: { items: unknown[]; index: number };
  script?: Values;
}

export const selectEntry = (
  value: unknown,
  key?: ItemKey,
  snapshot?: unknown,
): Selection => {
  if (key === undefined) {
    return { values: requireRecord(value) };
  }

  const items = requireList(value);
  const index = resolveIndex(items, key, snapshot);
  return { values: requireRecord(items[index]), row: { items, index } };
};

export const selectChild = (entry: Selection, step: FieldStep): Selection => {
  if (!step.script) {
    return entry;
  }

  if (step.script.name !== entry.values.name) {
    throw new FieldResolutionError('Script changed');
  }

  return {
    values: requireRecord(entry.values.options ?? {}),
    row: entry.row,
    script: entry.values,
  };
};

export interface SelectedField {
  name: string;
  fields: Field[];
  child: Selection;
}

/** Rebuild the edited branch from the leaf to its owning field. */
export const editBranch = (
  root: FieldDraft,
  branch: SelectedField[],
  action: (draft: FieldDraft) => void,
): void => {
  const update = (parent: FieldDraft, depth: number): void => {
    const field = branch[depth];
    if (!field) {
      return action(parent);
    }

    const { name, fields, child } = field;
    const next = nestedDraft(child.values, fields, (draft) =>
      update(draft, depth + 1),
    );
    if (next === child.values) {
      return;
    }

    const value = child.script ? { ...child.script, options: next } : next;
    if (child.row) {
      const items = child.row.items.slice();
      items[child.row.index] = value;
      parent.set(name, items);
    } else {
      parent.set(name, value);
    }
  };

  return update(root, 0);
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
