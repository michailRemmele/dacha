import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

import { editEntries } from '../../entries';
import { filterNestedPaths } from '../../../../../../../../../utils/filter-nested-paths';
import { arraysEqual } from '../../../../../../../../../utils/arrays-equal';
import { AnimationEditorContext } from '../../providers';
import { Tree, useTreeKeys } from '../../../../../../../../components';
import { cx } from '../../../../../../../../../utils/cx';

import { parseStates, getSelectedPaths, getStateKey } from './utils';

import * as editorStyles from '../../editor.module.css';
import * as styles from './state-list.module.css';

export const List: FC = () => {
  const { t } = useTranslation();
  const {
    fields,
    inspectedEntity,
    inspectEntity,
    selectEntities,
    selectedPaths,
    commands,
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
  const selectedKey = selectedPath ? getStateKey(selectedPath) : undefined;
  const inspectedKey = inspectedEntity?.path
    ? getStateKey(inspectedEntity?.path)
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
      itemKey={getStateKey}
      cutKeys={commands.cutPaths.map(getStateKey)}
      selection={getSelectedPaths(selectedPaths, inspectedEntity)}
      expandedKeys={expandedKeys}
      onExpand={setExpandedKeys}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
      draggable
      onDrop={(paths, target) => {
        if (target.at(-2) !== 'states') {
          return;
        }

        const destination = target.concat('substates');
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

        editEntries(fields, roots, { kind: 'move', destination });
      }}
    />
  );
};
