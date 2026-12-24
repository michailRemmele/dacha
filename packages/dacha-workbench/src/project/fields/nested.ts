import type { Field } from 'dacha';

import { DraftExecution } from '../../store/draft-execution';
import { freezeTree } from '../../store/changes';
import { bindDraft, type FieldDraft } from './draft';
import type { Values } from './owner';

/** Accumulate changes to one embedded object before replacing the enclosing field. */
export function nestedDraft(
  values: Values,
  schema: Field[],
  action: (draft: FieldDraft) => void,
): Values {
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
}
