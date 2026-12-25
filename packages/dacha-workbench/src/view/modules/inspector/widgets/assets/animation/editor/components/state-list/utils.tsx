import type { ReactNode } from 'react';
import type {
  GroupStateConfig,
  StateConfig,
  SubstateConfig,
} from 'dacha/animation';
import type { DataNode } from 'antd/lib/tree';
import { Square, Layers, ArrowsExpand } from '@gravity-ui/icons';

import { getParentState, type InspectedEntity } from '../../selection';
import { Icon } from '../../../../../../../../components';
import { STATE_TYPE } from '../../const';

import * as styles from './state-list.module.css';

export interface StateDataNode extends DataNode {
  parent?: StateDataNode;
  value: string[];
}

export const getStateKey = (path: string[]): string => JSON.stringify(path);

const parseSubstate = (
  { id, name, x, y }: SubstateConfig,
  path: string[],
  parent: StateDataNode,
): StateDataNode => ({
  key: getStateKey(path.concat('substates', `id:${id}`)),
  title: `${name} (x: ${x}${y !== undefined ? `, y: ${y}` : ''})`,
  icon: <Icon icon={<ArrowsExpand />} />,
  isLeaf: true,
  parent,
  value: path.concat('substates', `id:${id}`),
});

export const parseStates = (
  states: StateConfig[],
  initialState: string,
  initialSuffix: string,
): StateDataNode[] =>
  states.map((state) => {
    const statePath = ['states', `id:${state.id}`];

    const node: StateDataNode = {
      key: getStateKey(statePath),
      title: (): ReactNode => {
        if (state.id === initialState) {
          return (
            <>
              <span className={styles.listItemInitial}>{state.name}</span>
              <span className={styles.listItemSuffix}>{initialSuffix}</span>
            </>
          );
        }
        return state.name;
      },
      icon: (
        <Icon
          icon={state.type === STATE_TYPE.GROUP ? <Layers /> : <Square />}
        />
      ),
      value: statePath,
    };

    node.children = (state as GroupStateConfig)?.substates?.map((substate) =>
      parseSubstate(substate, statePath, node),
    );

    return node;
  });

export const getSelectedPaths = (
  paths: string[][],
  inspectedEntity?: InspectedEntity,
): string[][] => {
  const selectedPaths = paths.filter(
    (path) => path.at(-2) === 'states' || path.at(-2) === 'substates',
  );

  const parent = getParentState(inspectedEntity);
  return !selectedPaths.length && parent ? [parent] : selectedPaths;
};
