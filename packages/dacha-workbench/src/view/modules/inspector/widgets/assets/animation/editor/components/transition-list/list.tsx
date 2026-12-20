import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

import { HotkeysSectionContext } from '../../../../../../../../providers';
import { getIdByPath } from '../../../../../../../../../utils/entity-paths/get-id-by-path';
import { Tree } from '../../../../../../../../components';
import { AnimationEditorContext } from '../../providers';

import { parseTransitions, getSelectedPaths } from './utils';

import * as editorStyles from '../../editor.module.css';

export const List: FC<{ state: StateConfig; statePath: string[] }> = ({
  state,
  statePath,
}) => {
  const { t } = useTranslation();
  const {
    fields,
    inspectedEntity,
    inspectEntity,
    entitySelection,
    selectEntities,
  } = useContext(AnimationEditorContext);

  const transitionPath =
    inspectedEntity?.type === 'transition' ? inspectedEntity.path : undefined;

  const statesConfigs = fields.values.states as StateConfig[];
  const statesNames = useMemo(
    () =>
      statesConfigs.reduce(
        (acc, item) => {
          acc[item.id] = item.name;
          return acc;
        },
        {} as Record<string, string>,
      ),
    [statesConfigs],
  );

  const treeData = useMemo(
    () =>
      parseTransitions(
        state.transitions,
        statePath,
        state.name,
        statesNames,
        t('assets.animation.editor.transition.unknown.state.title'),
      ),
    [statePath, state, statesNames],
  );

  const { clipboard, isCut } = useContext(HotkeysSectionContext);

  const handleClickOutside = useCallback(() => {
    if (inspectedEntity?.type === 'transition') {
      selectEntities([]);
      inspectEntity(undefined);
    }
  }, [inspectedEntity, inspectEntity, selectEntities]);

  return (
    <Tree
      className={editorStyles.tree}
      treeData={treeData}
      itemKey={getIdByPath}
      cutKeys={isCut ? clipboard?.map(getIdByPath) : undefined}
      selection={getSelectedPaths(entitySelection.paths)}
      inspectedKey={transitionPath ? getIdByPath(transitionPath) : undefined}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
    />
  );
};
