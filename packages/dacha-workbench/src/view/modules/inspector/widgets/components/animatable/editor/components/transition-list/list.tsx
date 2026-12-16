import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { Animation } from 'dacha';

import { HotkeysSectionContext } from '../../../../../../../../providers';
import { getStatePath } from '../../utils/paths';
import { getIdByPath } from '../../../../../../../../../utils/entity-paths/get-id-by-path';
import { useConfig } from '../../../../../../../../hooks';
import { Tree } from '../../../../../../../../components';
import { AnimationEditorContext } from '../../providers';

import { parseTransitions, getSelectedPaths } from './utils';

import * as editorStyles from '../../editor.module.css';

export const List: FC = () => {
  const { t } = useTranslation();
  const {
    path,
    inspectedEntity,
    inspectEntity,
    entitySelection,
    selectEntities,
  } = useContext(AnimationEditorContext);

  const statePath = getStatePath(inspectedEntity?.path as string[]) as string[];
  const transitionPath =
    inspectedEntity?.type === 'transition' ? inspectedEntity.path : undefined;

  const statesPath = useMemo(() => path.concat('states'), [path]);
  const transitionsPath = useMemo(
    () => statePath.concat('transitions'),
    [statePath],
  );

  const statesConfigs = useConfig(statesPath) as Animation.StateConfig[];
  const stateConfig = useConfig(statePath) as Animation.StateConfig;
  const transitions = useConfig(
    transitionsPath,
  ) as Animation.TransitionConfig[];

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
        transitions,
        statePath,
        stateConfig.name,
        statesNames,
        t('components.animatable.editor.transition.unknown.state.title'),
      ),
    [transitions, statePath, stateConfig, statesNames],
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
