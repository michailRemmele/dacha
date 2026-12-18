import { useCallback, useMemo, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import type { Animation } from 'dacha';

import { useAnimationFields, useAnimationValue } from '../../../animation';
import { uuid } from '../../../../../../../../../../utils/uuid';

import * as inspectorStyles from '../inspector.module.css';
import {
  Field,
  LabelledSelect,
  NewItemTracker,
} from '../../../../../../../components';
import { AnimationEditorContext } from '../../../providers';
import { CONDITION_TYPE } from '../../../const';

import { Condition } from './condition';
import * as styles from './transition-inspector.module.css';

export const TransitionInspector: FC = () => {
  const { t } = useTranslation();
  const { fields: machine, inspectedEntity } = useContext(
    AnimationEditorContext,
  );

  const transitionPath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(transitionPath);

  const conditionsPath = useMemo(
    () => transitionPath.concat('conditions'),
    [transitionPath],
  );

  const states = machine.values.states as Animation.StateConfig[];
  const statesOptions = useMemo(
    () =>
      states.map((state) => ({
        title: state.name,
        value: state.id,
      })),
    [states],
  );

  const conditions = useAnimationValue(
    conditionsPath,
  ) as Animation.ConditionConfig[];

  const handleAddCondition = useCallback(() => {
    fields.get('conditions').append({
      id: uuid(),
      type: CONDITION_TYPE.EVENT,
      props: {
        eventType: '',
      },
    });
  }, [fields]);

  return (
    <form className={inspectorStyles.form}>
      <Field
        name="state"
        component={LabelledSelect}
        options={statesOptions}
        fields={fields}
      />
      <Field name="time" type="number" fields={fields} />

      <ul className={styles.conditions}>
        <NewItemTracker resetKey={conditionsPath.join('.')}>
          {conditions.map((condition, index) => (
            <li className={styles.condition} key={condition.id}>
              <Condition
                conditions={fields.get('conditions')}
                id={condition.id}
                order={index}
              />
            </li>
          ))}
        </NewItemTracker>
      </ul>

      <footer className={inspectorStyles.footer}>
        <Button className={inspectorStyles.button} onClick={handleAddCondition}>
          {t('components.animatable.editor.condition.add.button.title')}
        </Button>
      </footer>
    </form>
  );
};
