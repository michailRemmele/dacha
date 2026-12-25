import type { StateConfig } from 'dacha/animation';
import { STATE_TYPE } from './const';

export interface InspectedEntity {
  type: 'state' | 'substate' | 'transition' | 'frame';
  path: string[];
  statePath: string[];
  substatePath?: string[];
}

/** Every selection starts with a state and may continue through a substate. */
export const resolveSelection = (
  path?: string[],
): InspectedEntity | undefined => {
  if (!path || path[0] !== 'states') {
    return;
  }

  const statePath = path.slice(0, 2);
  const substatePath = path[2] === 'substates' ? path.slice(0, 4) : undefined;
  switch (path.at(-2)) {
    case 'states':
      return { type: 'state', path, statePath };
    case 'substates':
      return { type: 'substate', path, statePath, substatePath };
    case 'frames':
      return { type: 'frame', path, statePath, substatePath };
    case 'transitions':
      return { type: 'transition', path, statePath };
  }
};

export const getParentState = (
  entity?: InspectedEntity,
): string[] | undefined => {
  if (entity?.type === 'frame' || entity?.type === 'transition') {
    return entity.substatePath ?? entity.statePath;
  }
};

export const getFramesPath = (
  state?: StateConfig,
  statePath?: string[],
  substatePath?: string[],
): string[] | undefined => {
  if (!statePath || !state) {
    return undefined;
  }
  if (state.type === STATE_TYPE.INDIVIDUAL) {
    return statePath.concat('timeline', 'frames');
  }
  if (!substatePath) {
    return undefined;
  }
  return substatePath.concat('timeline', 'frames');
};
