import { useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from 'dacha-workbench';

import { useAnimationFields, useAnimationValue } from '../../../hooks';
import { PICK_MODE } from '../../../const';
import { AnimationEditorContext } from '../../../providers';
import * as styles from '../inspector.module.css';

export const SubstateInspector: FC = () => {
  const { t } = useTranslation();
  const { inspectedEntity } = useContext(AnimationEditorContext);
  const substatePath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(substatePath);

  const pickMode = useAnimationValue(
    inspectedEntity?.statePath.concat('pickMode'),
  );
  return (
    <form className={styles.form}>
      <Field name="name" type="string" fields={fields} />
      <Field
        name="looped"
        type="boolean"
        fields={fields.get('timeline').object()}
      />
      <Field name="x" type="number" fields={fields} />
      {pickMode === PICK_MODE.TWO_DIMENSIONAL && (
        <Field
          name="y"
          type="number"
          fields={fields}
          label={t('assets.animation.editor.substate.y.title')}
        />
      )}
    </form>
  );
};
