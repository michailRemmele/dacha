import { useContext, type FC } from 'react';
import { Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { AnimationEditorContext } from '../../providers';

import { StateInspector } from './state-inspector';
import { SubstateInspector } from './substate-inspector';
import { TransitionInspector } from './transition-inspector';
import { FrameInspector } from './frame-inspector';

import * as styles from './inspector.module.css';

export const Inspector: FC = () => {
  const { t } = useTranslation();
  const { inspectedEntity } = useContext(AnimationEditorContext);

  return (
    <div className={styles.inspector}>
      <header className={styles.header}>
        {inspectedEntity && (
          <Typography.Text strong>
            {t(
              `assets.animation.editor.inspector.${inspectedEntity.type}.title`,
            )}
          </Typography.Text>
        )}
      </header>
      {inspectedEntity && (
        <div className={styles.inspectorContent}>
          {inspectedEntity.type === 'state' && <StateInspector />}
          {inspectedEntity.type === 'transition' && <TransitionInspector />}
          {inspectedEntity.type === 'frame' && <FrameInspector />}
          {inspectedEntity.type === 'substate' && <SubstateInspector />}
        </div>
      )}
    </div>
  );
};
