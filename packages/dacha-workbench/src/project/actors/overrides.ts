import {
  Transform,
  type ActorDefinition,
  type ActorOverride,
  type ResolvedActorDefinition,
} from 'dacha';

import type { Published } from '../types';

import type { ActorOwner } from './hierarchy';
import { getRelativeTarget, qualifyActorId } from './identity';

/**
 * A child hidden by this instance. Restore clears its local marker and keeps
 * the other overrides.
 */
export interface RemovedChild {
  readonly id: string;
  readonly name: string;
}

export const getActorOverride = (
  owner: Pick<ActorOwner, 'declaration' | 'target'>,
): Published<ActorOverride> | undefined => {
  const { declaration, target } = owner;
  const { overrides } = declaration;
  if (overrides && Object.hasOwn(overrides, target)) {
    return overrides[target];
  }
};

const noRemovals = Object.freeze([]);

export const hasModifiedFields = (
  actor: Published<ResolvedActorDefinition>,
  components: Published<ActorOverride['components']>,
  isSceneInstance: boolean,
): boolean => {
  if (!components) {
    return false;
  }

  return actor.components.some(({ name }) => {
    if (!Object.hasOwn(components, name)) {
      return false;
    }

    const fields = Object.keys(components[name]);
    if (isSceneInstance && name === Transform.componentName) {
      return fields.some((field) => field !== 'offset');
    }

    return fields.length > 0;
  });
};

// A visible replacement hides the removal marker behind it.
export const getRemovedComponents = (
  base: Published<ResolvedActorDefinition> | undefined,
  actor: Published<ResolvedActorDefinition>,
  markers?: readonly string[],
): readonly string[] => {
  if (!base || !markers?.length) {
    return noRemovals;
  }

  return markers.filter(
    (name) =>
      base.components.some((component) => component.name === name) &&
      !actor.components.some((component) => component.name === name),
  );
};

// Look at the immediate base only. A removal made by that base belongs to
// its own definition. Stale patches cannot supply children to restore.
export const getRemovedChildren = (
  parent: Published<ResolvedActorDefinition> | undefined,
  declaration: Published<ActorDefinition>,
  ownerId: string,
  visibleInheritedCount: number,
): readonly RemovedChild[] => {
  const base = declaration.templateId;
  if (
    !parent ||
    base === undefined ||
    parent.children.length === visibleInheritedCount
  ) {
    return noRemovals;
  }

  const result: RemovedChild[] = [];
  for (const child of parent.children) {
    const target = getRelativeTarget(base, child.id);
    const override = getActorOverride({ declaration, target });
    if (override?.removed) {
      result.push({
        id: qualifyActorId(ownerId, target),
        name: override.name ?? child.name,
      });
    }
  }

  return result;
};
