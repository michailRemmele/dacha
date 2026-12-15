import type {
  ActorDefinition,
  ReferenceWalker,
  SceneDefinition,
  AssetDefinition,
} from 'dacha';
import { visitDeclarations } from './actors/declarations';
import { uuid } from '../utils/uuid';
import { getUniqueName } from '../utils/get-unique-name';
import type { Published } from './types';

export function allocateCopies<T extends SceneDefinition | AssetDefinition>(
  sources: readonly Published<T>[],
  siblings: readonly Published<T>[],
): { copies: T[]; ids: Map<string, string> } {
  const ids = new Map<string, string>();
  const names: { name: string }[] = [...siblings];
  const copies = sources.map((source) => {
    if (ids.has(source.id)) {
      throw new Error(`Duplicate copy source "${source.id}"`);
    }
    const copy = structuredClone(source) as T;
    copy.id = uuid();
    ids.set(source.id, copy.id);
    copy.name = getUniqueName(source.name, names);
    names.push(copy);
    return copy;
  });
  return { copies, ids };
}

export function renewActorIds(actors: ActorDefinition[]): Map<string, string> {
  const ids = new Map<string, string>();
  visitDeclarations(actors, [], {
    actor(actor) {
      const id = uuid();
      ids.set(actor.id, id);
      actor.id = id;
    },
  });
  return ids;
}

export function remapActorReferences(
  walker: ReferenceWalker,
  actors: ActorDefinition[],
  ids: Map<string, string>,
  scenes?: Map<string, string>,
): void {
  walker.visit({ actors }, ({ type, id }) => {
    if (type === 'scene') {
      return scenes?.get(id);
    }
    if (type !== 'actor') {
      return;
    }
    // Only the first segment belongs to the scene. The template owns the suffix.
    const slash = id.indexOf('/');
    if (slash < 0) {
      return ids.get(id);
    }
    const owner = ids.get(id.slice(0, slash));
    return owner && owner + id.slice(slash);
  });
}
