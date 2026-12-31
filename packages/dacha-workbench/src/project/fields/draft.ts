import type { Field } from 'dacha';
import type { Project } from '../project';
import isEqual from 'lodash.isequal';
import { checkDependency } from '../../schema/check-dependency';
import { resolveFieldInitialValue } from '../../schema/initial-state';
import type { Draft } from '../../store/store';

import {
  resolveFields,
  type FieldOwner,
  type FieldSnapshot,
  type Values,
} from './owner';

/**
 * Read and change fields inside {@link Fields.edit}. All writes in the callback
 * share one Undo step. The draft expires when the callback returns.
 *
 * @category Fields & Project
 */
export interface FieldDraft {
  /** Read the effective value, including earlier changes and their dependencies. */
  get(name: string): unknown;
  /** Applies dependent changes immediately. Use null to clear a single script. */
  set(name: string, value: unknown): void;
  /** Restore inheritance for this field alone, even when its value matches the base. */
  revert(name: string): void;
  /** Remove all local overrides on this form without applying dependencies. */
  revertAll(): void;
}

export function read(values: Values, name: string): unknown {
  return Object.hasOwn(values, name) ? values[name] : undefined;
}

/** A dependency can change another field, so reject cycles before writing. */
function validateDependencies(schema: Field[]): void {
  const parents = new Map<string, string>();
  for (const field of schema) {
    if (field.type !== 'data' && field.dependency) {
      parents.set(field.name, field.dependency.name);
    }
  }
  for (const name of parents.keys()) {
    const seen = new Set<string>();
    let current: string | undefined = name;
    while (current !== undefined) {
      if (seen.has(current)) {
        throw new Error('Cyclic field dependency: ' + name);
      }
      seen.add(current);
      current = parents.get(current);
    }
  }
}

/** Reads resolve the current draft. Removing a local value may reveal a base value. */
export const createFieldDraft = (
  draft: Draft,
  readProject: () => Project,
  owner: FieldOwner,
  schema: Field[],
): FieldDraft => {
  return bindDraft(draft.guard, schema, () => {
    const source = resolveFields(readProject(), owner);
    if (!source) {
      throw new Error('Missing field owner');
    }
    return {
      ...source,
      update: (name, value) => source.write(draft, name, value),
    };
  });
};

/** Apply the same dependency rules to owner fields and nested values during an edit. */
export const bindDraft = (
  guard: Draft['guard'],
  schema: Field[],
  resolve: () => FieldSnapshot & {
    update: (name: string, value: unknown) => void;
  },
): FieldDraft => {
  const get = (name: string): unknown =>
    guard(() => read(resolve().values, name));

  let validated = false;

  const applyChange = (name: string, value: unknown): void => {
    const source = resolve();
    const old = read(source.values, name);
    if (isEqual(old, value)) {
      return;
    }

    source.update(name, value);

    // Only deletion can reveal a different inherited value.
    const next = value === undefined ? get(name) : value;

    for (const field of schema) {
      if (field.type === 'data' || field.dependency?.name !== name) {
        continue;
      }
      const expected = field.dependency.value;
      const visible = checkDependency(next, expected);
      if (visible === checkDependency(old, expected)) {
        continue;
      }
      if (!visible && field.deleteOnHide !== false) {
        applyChange(field.name, undefined);
      } else if (visible && get(field.name) === undefined) {
        applyChange(field.name, resolveFieldInitialValue(field));
      }
    }
  };

  return {
    get,

    set(name, value): void {
      guard(() => {
        if (!validated) {
          validateDependencies(schema);
          validated = true;
        }
        if (value === undefined) {
          throw new Error(
            'Cannot set ' + name + ' to undefined. Use null to clear a script.',
          );
        }
        applyChange(name, value);
      });
    },

    revert(name): void {
      guard(() => {
        const source = resolve();
        if (source.overrides && Object.hasOwn(source.overrides, name)) {
          source.update(name, undefined);
        }
      });
    },

    revertAll(): void {
      guard(() => {
        // Revert skips dependencies. All keys belong to the same local record.
        const source = resolve();
        for (const name of Object.keys(source.overrides ?? {})) {
          source.update(name, undefined);
        }
      });
    },
  };
};
