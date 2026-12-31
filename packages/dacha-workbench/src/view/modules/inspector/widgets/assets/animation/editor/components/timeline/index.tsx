import { useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';

import { pathKey } from '../../selection';
import { AnimationEditorContext } from '../../providers';

import { ListActionBar } from '../list-action-bar';
import { List } from './list';
import * as styles from './timeline.module.css';

interface TimelineProps {
  className?: string;
}

export const Timeline: FC<TimelineProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { framesPath } = useContext(AnimationEditorContext);

  return (
    <div className={className}>
      <ListActionBar
        section="frames"
        path={framesPath}
        title={t('assets.animation.editor.frame.add.button.title')}
      />
      <div className={styles.timelineWrapper}>
        {framesPath && (
          <List key={pathKey(framesPath)} framesPath={framesPath} />
        )}
      </div>
    </div>
  );
};
