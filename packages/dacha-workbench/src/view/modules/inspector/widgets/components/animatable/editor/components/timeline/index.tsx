import { useContext, FC } from 'react';
import type { Animation } from 'dacha';

import { useListActions, useAnimationValue } from '../../animation';

import { getStatePath, getSubstatePath } from '../../utils/paths';
import { HotkeysSectionProvider } from '../../../../../../../../providers';
import { CHILDREN_FIELD_MAP } from '../../const';
import { AnimationEditorContext } from '../../providers';

import { getSelectedPaths, getFramesPath } from './utils';
import { ActionBar } from './action-bar';
import { List } from './list';
import * as styles from './timeline.module.css';

interface TimelineProps {
  className?: string;
}

export const Timeline: FC<TimelineProps> = ({ className = '' }) => {
  const { entitySelection, inspectedEntity } = useContext(
    AnimationEditorContext,
  );
  const statePath = inspectedEntity
    ? getStatePath(inspectedEntity.path)
    : undefined;
  const substatePath = inspectedEntity
    ? getSubstatePath(inspectedEntity.path)
    : undefined;
  const state = useAnimationValue(statePath) as
    Animation.StateConfig | undefined;
  const actions = useListActions();

  const framesPath = getFramesPath(state, statePath, substatePath);

  return (
    <HotkeysSectionProvider
      childrenFieldMap={CHILDREN_FIELD_MAP}
      rootPath={framesPath}
      selectedPaths={getSelectedPaths(entitySelection.paths)}
      {...actions}
    >
      <div className={className}>
        <ActionBar />
        <div className={styles.timelineWrapper}>{!!state && <List />}</div>
      </div>
    </HotkeysSectionProvider>
  );
};
