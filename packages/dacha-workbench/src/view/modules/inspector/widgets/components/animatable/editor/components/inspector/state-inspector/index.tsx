import { useMemo, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { Animation } from 'dacha';

import { useAnimationFields, useAnimationValue } from '../../../animation';

import * as styles from '../inspector.module.css';
import {
  Field,
  LabelledTextInput,
  LabelledCheckbox,
  LabelledSelect,
} from '../../../../../../../components';
import { AnimationEditorContext } from '../../../providers';
import { PICK_MODE, STATE_TYPE } from '../../../const';

import { types } from './types';
import { pickModes } from './pick-modes';

export const StateInspector: FC = () => {
  const { t } = useTranslation();

  const { inspectedEntity, fields: machine } = useContext(
    AnimationEditorContext,
  );

  const statePath = inspectedEntity?.path as string[];
  const fields = useAnimationFields(statePath);
  const state = useAnimationValue(statePath) as Animation.StateConfig;

  const typeOptions = useMemo(
    () => types.map(({ value, title }) => ({ value, title: t(title) })),
    [],
  );
  const pickModeOptions = useMemo(
    () => pickModes.map(({ value, title }) => ({ value, title: t(title) })),
    [],
  );

  const handleTypeChange = (type: unknown): void => {
    machine.edit((draft) => {
      const states = draft.get('states') as Animation.StateConfig[];
      const next = states.map((item) => {
        if (item.id !== state.id) {
          return item;
        }
        const { id, name, speed, transitions } = item;
        const common = { id, name, speed, transitions, type };
        return type === STATE_TYPE.INDIVIDUAL
          ? { ...common, timeline: { frames: [], looped: false } }
          : { ...common, substates: [], pickMode: '1D', pickProps: { x: '' } };
      });

      draft.set('states', next);
    });
  };

  const handlePickModeChange = (mode: unknown): void => {
    fields.edit((draft) => {
      const { x } = draft.get(
        'pickProps',
      ) as Animation.GroupStateConfig['pickProps'];
      const substates = draft.get('substates') as Animation.SubstateConfig[];
      const two = mode === PICK_MODE.TWO_DIMENSIONAL;
      draft.set('pickMode', mode);
      draft.set('pickProps', two ? { x, y: '' } : { x });
      draft.set(
        'substates',
        substates.map(({ y, ...item }) => (two ? { ...item, y: 0 } : item)),
      );
    });
  };

  return (
    <form className={styles.form}>
      <Field name="name" type="string" fields={fields} />
      <Field name="speed" type="number" fields={fields} />
      <LabelledSelect
        label={t('components.animatable.editor.state.type.title')}
        options={typeOptions}
        onChange={handleTypeChange}
        value={state.type}
      />

      {state.type === STATE_TYPE.INDIVIDUAL ? (
        <Field
          fields={fields.get('timeline').object()}
          name="looped"
          component={LabelledCheckbox}
          label={t('components.animatable.editor.state.looped.title')}
        />
      ) : (
        <>
          <Field
            fields={fields}
            name="pickMode"
            component={LabelledSelect}
            options={pickModeOptions}
            commit={handlePickModeChange}
            label={t('components.animatable.editor.state.pickMode.title')}
          />
          <Field
            fields={fields.get('pickProps').object()}
            name="x"
            component={LabelledTextInput}
            label={t('components.animatable.editor.state.pickProps.x.title')}
          />
          {fields.values.pickMode === PICK_MODE.TWO_DIMENSIONAL && (
            <Field
              fields={fields.get('pickProps').object()}
              name="y"
              component={LabelledTextInput}
              label={t('components.animatable.editor.state.pickProps.y.title')}
            />
          )}
        </>
      )}
    </form>
  );
};
