import type { TransitionConfig } from 'dacha/animation';
import { Icon, type TreeNode } from 'dacha-workbench';
import { Route } from '@gravity-ui/icons';

import { pathKey } from '../../selection';

export const parseTransitions = (
  transitions: TransitionConfig[],
  path: string[],
  stateName: string,
  statesNames: Record<string, string>,
  defaultName: string,
): TreeNode<string[]>[] =>
  transitions.map((transition) => {
    const value = path.concat('transitions', `id:${transition.id}`);
    return {
      key: pathKey(value),
      title: `${stateName} -> ${statesNames[transition.state] ?? defaultName}`,
      icon: <Icon icon={<Route />} />,
      value,
    };
  });

export const getSelectedPaths = (paths: string[][]): string[][] =>
  paths.filter((path) => path.at(-2) === 'transitions');
