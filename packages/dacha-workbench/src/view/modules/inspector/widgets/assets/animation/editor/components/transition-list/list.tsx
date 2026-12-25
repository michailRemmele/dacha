import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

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
    selectedPaths,
    commands,
    selectEntities,
  } = useContext(AnimationEditorContext);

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
      cutKeys={commands.cutPaths
        .filter(
          (path) => path.at(-2) === 'transitions' && path[1] === statePath[1],
        )
        .map(getIdByPath)}
      selection={getSelectedPaths(selectedPaths)}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
    />
  );
};
