import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

import { CHILDREN_FIELD_MAP } from '../../const';
import { filterNestedPaths } from '../../../../../../../../../utils/filter-nested-paths';
import { arraysEqual } from '../../../../../../../../../utils/arrays-equal';
import { HotkeysSectionContext } from '../../../../../../../../providers';
import { getIdByPath } from '../../../../../../../../../utils/entity-paths/get-id-by-path';
import { AnimationEditorContext } from '../../providers';
import { Tree, useTreeKeys } from '../../../../../../../../components';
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
    fields,
    inspectedEntity,
    inspectEntity,
    selectEntities,
    entitySelection,
  } = useContext(AnimationEditorContext);

  const statePath = inspectedEntity?.statePath;
  const substatePath = inspectedEntity?.substatePath;

  const initialState = fields.values.initialState as string;

  const states = fields.values.states as StateConfig[];

  const treeData = useMemo(
    () =>
      parseStates(
        states,
        initialState,
        t('assets.animation.editor.state.initial.title'),
      ),
    [states, initialState, t],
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

  const { expandedKeys, setExpandedKeys } = useTreeKeys(treeData, selectedKey);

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
      expandedKeys={expandedKeys}
      onExpand={setExpandedKeys}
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
