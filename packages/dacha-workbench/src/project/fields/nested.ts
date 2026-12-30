import type { Field, ScriptFieldKind } from 'dacha';

import { DraftExecution } from '../../store/draft-execution';
import { freezeTree } from '../../store/changes';
import type { WidgetSchema } from '../../types/widget-schema';
import { bindDraft, type FieldDraft } from './draft';
import { requireList, resolveIndex, type ItemKey } from './list';
import { FieldResolutionError, type Values } from './owner';

export interface Step {
  name: string;
  schema: WidgetSchema;
  key?: ItemKey;
  script?: { name: string; kind?: ScriptFieldKind };
}

const requireRecord = (value: unknown): Values => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FieldResolutionError('Expected object');
  }

  return value as Values;
};

interface Selection {
  values: Values;
  replace(values: Values): unknown;
}

export const selectEntry = (
  value: unknown,
  key?: ItemKey,
  snapshot?: unknown,
  unique = false,
): Selection => {
  if (key === undefined) {
    return { values: requireRecord(value), replace: (entry) => entry };
  }

  const items = requireList(value);
  const index = resolveIndex(items, key, snapshot, unique);
  return {
    values: requireRecord(items[index]),
    replace: (entry): unknown[] => {
      const next = items.slice();
      next[index] = entry;
      return next;
    },
  };
};

export const selectChild = (entry: Selection, step: Step): Selection => {
  if (!step.script) {
    return entry;
  }

  if (step.script.name !== entry.values.name) {
    throw new FieldResolutionError('Script changed');
  }

  return {
    values: requireRecord(entry.values.options ?? {}),
    replace: (options) => entry.replace({ ...entry.values, options }),
  };
};

/** Apply an edit to a child and replace its enclosing field only if it changed. */
export const editChild = (
  parent: FieldDraft,
  step: Step,
  child: Selection,
  action: (draft: FieldDraft) => void,
): void => {
  const next = nestedDraft(child.values, step.schema.fields ?? [], action);
  if (next !== child.values) {
    parent.set(step.name, child.replace(next));
  }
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
