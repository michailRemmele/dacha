import type {
  GroupStateConfig,
  StateConfig,
  SubstateConfig,
} from 'dacha/animation';
import { Icon, type TreeNode } from 'dacha-workbench';
import { Square, Layers, ArrowsExpand } from '@gravity-ui/icons';

import { getParentState, pathKey, type InspectedEntity } from '../../selection';
import { STATE_TYPE } from '../../const';

import * as styles from './state-list.module.css';

const parseSubstate = (
  { id, name, x, y }: SubstateConfig,
  statePath: string[],
): TreeNode<string[]> => {
  const path = statePath.concat('substates', `id:${id}`);
  return {
    key: pathKey(path),
    title: `${name} (x: ${x}${y !== undefined ? `, y: ${y}` : ''})`,
    icon: <Icon icon={<ArrowsExpand />} />,
    value: path,
  };
};

export const parseStates = (
  states: StateConfig[],
  initialState: string,
  initialSuffix: string,
): TreeNode<string[]>[] =>
  states.map((state) => {
    const path = ['states', `id:${state.id}`];
    return {
      key: pathKey(path),
      title:
        state.id === initialState ? (
          <>
            <span className={styles.listItemInitial}>{state.name}</span>
            <span className={styles.listItemSuffix}>{initialSuffix}</span>
          </>
        ) : (
          state.name
        ),
      icon: (
        <Icon
          icon={state.type === STATE_TYPE.GROUP ? <Layers /> : <Square />}
        />
      ),
      value: path,
      children: (state as GroupStateConfig).substates?.map((substate) =>
        parseSubstate(substate, path),
      ),
    };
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
