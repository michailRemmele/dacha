import {
  Transform,
  type ActorDefinition,
  type Point,
  type Overrides,
  type TemplateDefinition,
} from 'dacha';

import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { getTransformConfig } from '../../utils/get-transform-config';
import { getUniqueName } from '../../utils/get-unique-name';
import { uuid } from '../../utils/uuid';
import type { Published } from '../types';

import { getChildListPath, type ActorHierarchy } from './hierarchy';

export function createActorDefinition(name: string): ActorDefinition {
  return { id: uuid(), name, children: [], components: [getTransformConfig()] };
}

/** The root position belongs to the placement, even when it matches the template. */
export const createPlacementOverrides = (
  offset: Readonly<Point>,
): Overrides => {
  const overrides: Overrides = Object.create(null);
  overrides[''] = {
    components: {
      [Transform.componentName]: { offset: { x: offset.x, y: offset.y } },
    },
  };
  return overrides;
};

export const createTemplateInstance = (
  template: Published<TemplateDefinition>,
  offset?: Readonly<Point>,
): ActorDefinition => ({
  id: uuid(),
  name: template.name,
  templateId: template.id,
  overrides: offset ? createPlacementOverrides(offset) : {},
});

/**
 * Insertion uses the saved child list. Name checks include all visible
 * siblings, even inherited ones.
 */
export interface Destination {
  path: string[];
  siblings: ActorHierarchy['roots'];
}

export function resolveDestination(
  tree: ActorHierarchy,
  parentId?: string,
): Destination {
  if (parentId !== undefined) {
    const parent = tree.get(parentId);
    return {
      path: getChildListPath(parent.owner),
      siblings: parent.actor.children,
    };
  }

  if (tree.context.kind !== 'scene') {
    throw new Error('A template needs a parent');
  }

  return {
    path: ['scenes', 'id:' + tree.context.id, 'actors'],
    siblings: tree.roots,
  };
}

export function ensureChildList(draft: Draft, path: string[]): number {
  if (draft.find(path) === undefined) {
    draft.ensure(path.slice(0, -1), {});
    draft.ensure(path, []);
  }

  return (draft.get(path) as unknown[]).length;
}

export function appendActors(
  draft: Draft,
  target: Destination,
  actors: ActorDefinition[],
): void {
  let index = ensureChildList(draft, target.path);
  const siblings: { name: string }[] = [...target.siblings];

  for (const actor of actors) {
    actor.name = getUniqueName(actor.name, siblings);
    siblings.push(actor);

    draft.insert(
      target.path.concat('id:' + actor.id),
      actor as unknown as DataValue,
      index,
    );
    index++;
  }
}
