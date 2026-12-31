import { useCallback, useMemo, useContext, type FC } from 'react';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ConditionConfig, StateConfig } from 'dacha/animation';
import { Field, LabelledSelect, NewItemTracker } from 'dacha-workbench';

import { uuid } from '../../../../../../../../../../utils/uuid';
import { useAnimationFields } from '../../../hooks';
import { pathKey } from '../../../selection';
import { AnimationEditorContext } from '../../../providers';
import { CONDITION_TYPE } from '../../../const';

import { Condition } from './condition';
import * as styles from './transition-inspector.module.css';
import * as inspectorStyles from '../inspector.module.css';

export const TransitionInspector: FC = () => {
  const { t } = useTranslation();
  const { fields: machine, inspectedEntity } = useContext(
    AnimationEditorContext,
  );

  const transitionPath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(transitionPath);

  const states = machine.values.states as StateConfig[];
  const statesOptions = useMemo(
    () =>
      states.map((state) => ({
        title: state.name,
        value: state.id,
      })),
    [states],
  );

  const conditions = fields.values.conditions as ConditionConfig[];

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
        <NewItemTracker resetKey={pathKey(transitionPath)}>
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
          {t('assets.animation.editor.condition.add.button.title')}
        </Button>
      </footer>
    </form>
  );
};
