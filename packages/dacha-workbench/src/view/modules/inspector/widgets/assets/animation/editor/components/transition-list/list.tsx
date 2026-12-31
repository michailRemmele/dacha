import { useCallback, useContext, useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';
import { Tree } from 'dacha-workbench';

import { pathKey } from '../../selection';
import { AnimationEditorContext } from '../../providers';

import { parseTransitions, getSelectedPaths } from './utils';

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
    [statePath, state, statesNames, t],
  );

  const handleClickOutside = useCallback(() => {
    if (inspectedEntity?.type === 'transition') {
      selectEntities([]);
      inspectEntity(undefined);
    }
  }, [inspectedEntity, inspectEntity, selectEntities]);

  return (
    <Tree
      treeData={treeData}
      itemKey={pathKey}
      cutKeys={commands.cutPaths.map(pathKey)}
      selection={getSelectedPaths(selectedPaths)}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
    />
  );
};
