import type { ProjectSchemas } from '../../schema/project-schemas';
import type { Project } from '../project';
import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { getByPath } from '../../utils/get-by-path';
import type { ActorRef } from '../actors/identity';
import type { ActorBinding } from '../actors/hierarchy';
import {
  resolveComponentStorage,
  prepareComponentFields,
} from '../actors/components/storage';

/** Logical identity retained by a form across edits and moves within a scene. */
export type FieldOwner =
  | { kind: 'component'; actor: ActorRef; name: string }
  | { kind: 'asset'; id: string; assetKind: string }
  | { kind: 'system' | 'setting'; name: string };

/** Distinguish a missing or invalid field path from an error thrown by an edit. */
export class FieldResolutionError extends Error {}

export type Values = Readonly<Record<string, unknown>>;

/** Effective values and the partial record authored here, from the same revision. */
export interface FieldSnapshot {
  readonly values: Values;
  readonly overrides?: Values;
  readonly added?: boolean;
  readonly schemas?: ProjectSchemas;
}

interface FieldSource extends FieldSnapshot {
  write(draft: Draft, name: string, value: unknown): void;
}

export const resolveFields = (
  project: Project,
  owner: FieldOwner,
): FieldSource | undefined => {
  const { game } = project;
  if (owner.kind === 'component') {
    const { actor, name } = owner;
    const binding = project.findActors(actor.context)?.find(actor.id);
    return binding && resolveComponentFields(binding, name);
  }

  let path: string[];
  if (owner.kind === 'asset') {
    const asset = game.assets.find((item) => item.id === owner.id);
    if (asset?.kind !== owner.assetKind) {
      return;
    }
    path = ['assets', 'id:' + owner.id, 'data'];
  } else {
    const list = owner.kind === 'system' ? 'systems' : 'globalOptions';
    path = [list, 'name:' + owner.name, 'options'];
  }

  const values = getByPath(game, path) as Values | undefined;
  if (!values) {
    return;
  }
  return {
    values,
    write: (draft, field, value) =>
      writeValue(draft, path.concat(field), value),
  };
};

export function resolveComponentFields(
  binding: ActorBinding,
  name: string,
): FieldSource | undefined {
  const component = binding.actor.components.find((item) => item.name === name);
  if (!component) {
    return;
  }

  const storage = resolveComponentStorage(binding.owner, name);
  return {
    values: component.config,
    added: storage.kind === 'added',
    overrides: storage.kind === 'inherited' ? storage.overrides : undefined,
    write(draft, field, value): void {
      if (value !== undefined) {
        prepareComponentFields(draft, storage, name);
      }
      writeValue(draft, storage.fields.concat(field), value);
    },
  };
}

function writeValue(draft: Draft, path: string[], value: unknown): void {
  if (value !== undefined) {
    draft.set(path, value as DataValue);
  } else if (draft.find(path) !== undefined) {
    draft.remove(path);
  }
}
