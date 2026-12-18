import { useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { useAnimationFields, useAnimationValue } from '../../../animation';

import * as styles from '../inspector.module.css';
import {
  Field,
  DependencyField,
  LabelledNumberInput,
  fieldValueValidators,
} from '../../../../../../../components';
import { AnimationEditorContext } from '../../../providers';
import { getStatePath } from '../../../utils/paths';

export const SubstateInspector: FC = () => {
  const { t } = useTranslation();
  const { inspectedEntity } = useContext(AnimationEditorContext);
  const substatePath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(substatePath);
  const statePath = getStatePath(substatePath) as string[];

  const pickMode = useAnimationValue(statePath.concat('pickMode'));
  return (
    <form className={styles.form}>
      <Field name="name" type="string" fields={fields} />
      <Field
        name="looped"
        type="boolean"
        fields={fields.get('timeline').object()}
      />
      <Field name="x" type="number" fields={fields} />
      <DependencyField
        field={fields.get('y')}
        component={LabelledNumberInput}
        label={t('components.animatable.editor.substate.y.title')}
        current={pickMode}
        dependencyValue="2D"
        validate={fieldValueValidators.number}
      />
    </form>
  );
};
