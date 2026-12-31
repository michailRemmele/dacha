import { useContext, type FC } from 'react';
import { MultiField } from 'dacha-workbench';

import { useAnimationFields } from '../../../hooks';
import { AnimationEditorContext } from '../../../providers';
import * as styles from '../inspector.module.css';

export const FrameInspector: FC = () => {
  const { inspectedEntity } = useContext(AnimationEditorContext);

  const framePath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(framePath);

  return (
    <form className={styles.form}>
      <MultiField field={fields.get('fields')} />
    </form>
  );
};
