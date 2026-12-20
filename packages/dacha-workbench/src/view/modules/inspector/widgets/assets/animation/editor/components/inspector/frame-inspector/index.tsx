import { useContext, FC } from 'react';

import { useAnimationFields } from '../../../animation';

import * as styles from '../inspector.module.css';
import { MultiField } from '../../../../../../../components/multi-field';
import { AnimationEditorContext } from '../../../providers';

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
