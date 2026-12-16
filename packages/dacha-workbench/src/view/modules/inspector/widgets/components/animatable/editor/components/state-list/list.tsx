import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { Animation } from 'dacha';

import { CHILDREN_FIELD_MAP } from '../../const';
import { filterNestedPaths } from '../../../../../../../../../utils/filter-nested-paths';
import { arraysEqual } from '../../../../../../../../../utils/arrays-equal';
import { HotkeysSectionContext } from '../../../../../../../../providers';
import { getStatePath, getSubstatePath } from '../../utils/paths';
import { getIdByPath } from '../../../../../../../../../utils/entity-paths/get-id-by-path';
import { useConfig } from '../../../../../../../../hooks';
import { AnimationEditorContext } from '../../providers';
import { Tree } from '../../../../../../../../components';
import { cx } from '../../../../../../../../../utils/cx';

import { parseStates, getSelectedPaths } from './utils';

import * as editorStyles from '../../editor.module.css';
import * as styles from './state-list.module.css';

export interface StateListProps {
  onDrop?: (sourcePaths: string[][], destinationPath: string[]) => void;
}

export const List: FC<StateListProps> = ({ onDrop }) => {
  const { t } = useTranslation();
  const {
    path,
    inspectedEntity,
    inspectEntity,
    selectEntities,
    entitySelection,
  } = useContext(AnimationEditorContext);

  const statePath = inspectedEntity
    ? getStatePath(inspectedEntity.path)
    : undefined;
  const substatePath = inspectedEntity
    ? getSubstatePath(inspectedEntity.path)
    : undefined;

  const initialStatePath = useMemo(() => path.concat('initialState'), [path]);
  const statesPath = useMemo(() => path.concat('states'), [path]);

  const initialState = useConfig(initialStatePath) as string;

  const states = useConfig(statesPath) as Animation.StateConfig[];

  const treeData = useMemo(
    () =>
      parseStates(
        states,
        path,
        initialState,
        t('components.animatable.editor.state.initial.title'),
      ),
    [states, initialState, path],
  );

  const { clipboard, isCut } = useContext(HotkeysSectionContext);

  const handleClickOutside = useCallback(() => {
    if (
      inspectedEntity?.type === 'state' ||
      inspectedEntity?.type === 'substate'
    ) {
      selectEntities([]);
      inspectEntity(undefined);
    }
  }, [inspectedEntity, inspectEntity, selectEntities]);

  const selectedPath = substatePath ?? statePath;
  const selectedKey = selectedPath ? getIdByPath(selectedPath) : undefined;
  const inspectedKey = inspectedEntity?.path
    ? getIdByPath(inspectedEntity?.path)
    : undefined;
  const isInactive = selectedKey !== inspectedKey;

  return (
    <Tree
      className={cx(
        editorStyles.tree,
        styles.tree,
        isInactive && styles.treeInactive,
      )}
      treeData={treeData}
      itemKey={getIdByPath}
      cutKeys={isCut ? clipboard?.map(getIdByPath) : undefined}
      selection={getSelectedPaths(entitySelection.paths, inspectedEntity)}
      inspectedKey={selectedKey}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
      draggable
      onDrop={(paths, target) => {
        const field = CHILDREN_FIELD_MAP[target.at(-2) as string];
        if (!field) {
          return;
        }

        const destination = target.concat(field);
        const roots = filterNestedPaths(paths);
        if (
          roots.some(
            (path) =>
              arraysEqual(path, target) ||
              arraysEqual(path.slice(0, -1), destination),
          )
        ) {
          return;
        }

        onDrop?.(roots, destination);
      }}
    />
  );
};
