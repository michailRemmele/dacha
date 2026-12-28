import type {
  ActorDefinition,
  ReferenceWalker,
  SceneDefinition,
  AssetDefinition,
} from 'dacha';

import { uuid } from '../utils/uuid';
import { getUniqueName } from '../utils/get-unique-name';

import { remapActorId } from './actors/identity';
import { visitDeclarations } from './actors/declarations';
import type { Published } from './types';

/** Copy a declaration under a fresh ID without changing its descendants. */
export const allocateCopy = <
  T extends ActorDefinition | SceneDefinition | AssetDefinition,
>(
  source: Published<T>,
  siblings: readonly { name: string }[],
): T => {
  const copy = structuredClone(source) as T;
  copy.id = uuid();
  copy.name = getUniqueName(source.name, siblings);
  return copy;
};

export const allocateCopies = <
  T extends ActorDefinition | SceneDefinition | AssetDefinition,
>(
  sources: readonly Published<T>[],
  siblings: readonly Published<T>[],
): { copies: T[]; ids: Map<string, string> } => {
  const ids = new Map<string, string>();
  const names: { name: string }[] = [...siblings];
  const copies = sources.map((source) => {
    if (ids.has(source.id)) {
      throw new Error(`Duplicate copy source "${source.id}"`);
    }

    const copy = allocateCopy<T>(source, names);
    ids.set(source.id, copy.id);
    names.push(copy);

    return copy;
  });

  return { copies, ids };
};

/** Assign fresh IDs to all copied actors, including hidden additions. */
export const renewActorIds = (
  actors: ActorDefinition[],
): Map<string, string> => {
  const ids = new Map<string, string>();

  visitDeclarations(actors, [], {
    actor: (actor) => {
      const id = uuid();
      ids.set(actor.id, id);
      actor.id = id;
    },
  });

  return ids;
};

export const remapActorReferences = (
  walker: ReferenceWalker,
  actors: ActorDefinition[],
  ids: Map<string, string>,
  options: {
    scenes?: Map<string, string>;
    scope?: string;
    clearExternal?: boolean;
  } = {},
): void => {
  walker.visit({ actors }, ({ type, id }) => {
    if (type === 'scene') {
      return options.scenes?.get(id);
    }

    if (type !== 'actor') {
      return;
    }

    const copy = remapActorId(id, ids, options.scope);
    if (!copy && options.clearExternal) {
      return null;
    }
    return copy;
  });
};
