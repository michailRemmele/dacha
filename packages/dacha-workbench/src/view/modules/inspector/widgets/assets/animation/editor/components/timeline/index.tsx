import { useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

import { useListActions, useAnimationValue } from '../../animation';

import { HotkeysSectionProvider } from '../../../../../../../../providers';
import { CHILDREN_FIELD_MAP } from '../../const';
import { AnimationEditorContext } from '../../providers';

import { getSelectedPaths, getFramesPath } from './utils';
import { ListActionBar } from '../list-action-bar';
import { List } from './list';
import * as styles from './timeline.module.css';

interface TimelineProps {
  className?: string;
}

export const Timeline: FC<TimelineProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { entitySelection, inspectedEntity } = useContext(
    AnimationEditorContext,
  );
  const statePath = inspectedEntity?.statePath;
  const substatePath = inspectedEntity?.substatePath;
  const state = useAnimationValue(statePath) as StateConfig | undefined;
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
        <ListActionBar
          path={framesPath}
          title={t('assets.animation.editor.frame.add.button.title')}
        />
        <div className={styles.timelineWrapper}>
          {framesPath && <List framesPath={framesPath} />}
        </div>
      </div>
    </HotkeysSectionProvider>
  );
};
