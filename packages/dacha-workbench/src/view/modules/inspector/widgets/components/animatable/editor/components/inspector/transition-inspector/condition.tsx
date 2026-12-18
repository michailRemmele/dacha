import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { Animation } from 'dacha';

import {
  Field,
  LabelledTextInput,
  LabelledSelect,
  Section,
} from '../../../../../../../components';
import { useExtension } from '../../../../../../../../../hooks';
import type { WidgetField } from '../../../../../../../../../../project/fields';
import { COMPARATOR_VALUE, CONDITION_TYPE } from '../../../const';

import { conditionTypes } from './condition-types';
import {
  comparatorValues,
  COMPARATOR_TYPES_MAP,
  COMPARATOR_INITIAL_VALUES_MAP,
} from './comparator-values';
import { operationTypes } from './operation-types';

type ArgType = Animation.ComparatorConditionArg['type'];

export interface ConditionProps {
  conditions: WidgetField;
  id: string;
  order: number;
}

export const Condition: FC<ConditionProps> = ({ conditions, id, order }) => {
  const { t } = useTranslation();
  const { events } = useExtension();
  const fields = conditions.item(id);
  const props = fields.get('props').object();
  const type = fields.get('type').value;
  const handleTypeChange = (next: unknown): void =>
    fields.edit((draft) => {
      draft.set('type', next);
      draft.set(
        'props',
        next === CONDITION_TYPE.EVENT
          ? { eventType: '' }
          : {
              arg1: { type: COMPARATOR_VALUE.NUMBER, value: 0 },
              arg2: { type: COMPARATOR_VALUE.NUMBER, value: 0 },
              operation: 'equals',
            },
      );
    });

  function renderArgument(name: 'arg1' | 'arg2'): React.ReactElement {
    const arg = props.get(name).object();
    const kind = arg.values.type as ArgType;
    const change = (value: unknown): void =>
      arg.edit((draft) => {
        draft.set('type', value);
        draft.set('value', COMPARATOR_INITIAL_VALUES_MAP[value as ArgType]);
      });
    return (
      <>
        <Field
          fields={arg}
          name="type"
          component={LabelledSelect}
          label={t(
            'components.animatable.editor.condition.' + name + '.type.title',
          )}
          options={comparatorValues}
          commit={change}
        />
        <Field
          fields={arg}
          key={kind}
          name="value"
          component={COMPARATOR_TYPES_MAP[kind]}
          label={t(
            'components.animatable.editor.condition.' + name + '.value.title',
          )}
        />
      </>
    );
  }
  return (
    <Section
      title={t('components.animatable.editor.condition.title', {
        index: order + 1,
      })}
      onDelete={() => conditions.remove(id)}
    >
      <LabelledSelect
        label={t('components.animatable.editor.condition.type.title')}
        options={conditionTypes}
        onChange={handleTypeChange}
        value={type as string}
      />

      {type === CONDITION_TYPE.EVENT ? (
        <Field
          fields={props}
          name="eventType"
          component={events ? LabelledSelect : LabelledTextInput}
          label={t('components.animatable.editor.condition.eventType.title')}
          options={events}
        />
      ) : (
        <>
          {renderArgument('arg1')}
          <Field
            fields={props}
            name="operation"
            component={LabelledSelect}
            label={t('components.animatable.editor.condition.operation.title')}
            options={operationTypes}
          />
          {renderArgument('arg2')}
        </>
      )}
    </Section>
  );
};
