import type { GameDefinition } from 'dacha';

import type { Published } from '../types';

import { getRelativeTarget, qualifyActorId } from './identity';
import { requireHierarchy, type ActorBinding } from './hierarchy';

/**
 * A child hidden by this instance. Restore clears its local marker and keeps
 * the other overrides.
 */
export interface RemovedChild {
  id: string;
  target: string;
}

// Look at the immediate base only. A removal made by that base belongs to
// its own definition. Stale patches cannot supply children to restore.
export function getRemovedChildren(
  game: Published<GameDefinition>,
  parent: ActorBinding,
): RemovedChild[] {
  const { owner, ownerId } = parent;
  const { declaration, target } = owner;
  if (declaration.templateId === undefined) {
    return [];
  }

  const base = declaration.templateId;
  const tree = requireHierarchy(game, { kind: 'template', id: base });
  const node = tree.get(qualifyActorId(base, target));

  const result: RemovedChild[] = [];

  for (const child of node.actor.children) {
    const key = getRelativeTarget(base, child.id);
    if (
      Object.hasOwn(declaration.overrides, key) &&
      declaration.overrides[key]?.removed
    ) {
      result.push({ id: qualifyActorId(ownerId, key), target: key });
    }
  }

  return result;
}
