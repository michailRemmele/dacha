import { useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { LabelledSelect } from '../../../components/select';
import { LabelledTextInput } from '../../../components/text-input';
import { MultiField } from '../../../components/multi-field';
import { Field } from '../../../components/field';
import { Section } from '../../../components/section';
import { useExtension } from '../../../../../hooks';
import type { WidgetField } from '../../../../../../editor/widget-fields';

import * as styles from './mouse-control.module.css';

const dependentField = {
  type: 'number',
  name: 'button',
  dependency: { name: 'event', value: 'mousedown|mouseup' },
} as const;

export interface InputBindProps {
  bindings: WidgetField;
  id: string;
  value: string;
  eventType: string;
  order: number;
  options: { title: string; value: string }[];
  selectedOptions: string[];
}

export const InputBind: FC<InputBindProps> = ({
  bindings,
  id,
  value,
  eventType,
  order,
  options,
  selectedOptions,
}) => {
  const { t } = useTranslation();

  const { events } = useExtension();

  const fields = bindings.item(id, { fields: [dependentField] });
  const title =
    value || eventType
      ? `${value || '—'} → ${eventType || '—'}`
      : t('components.mouseControl.bind.title', { index: order + 1 });

  const inputEvents = useMemo(
    () =>
      options.filter(
        (option) =>
          !selectedOptions.includes(option.value) || option.value === value,
      ),
    [value, options, selectedOptions],
  );

  const handleDeleteBind = useCallback(() => {
    bindings.remove(id);
  }, [bindings, id]);

  return (
    <Section title={title} onDelete={handleDeleteBind}>
      <Field
        name="event"
        component={LabelledSelect}
        options={inputEvents}
        fields={fields}
      />
      <Field {...dependentField} fields={fields} />
      <Field
        name="eventType"
        component={events ? LabelledSelect : LabelledTextInput}
        options={events}
        fields={fields}
      />
      <span className={styles.sectionHeader}>
        {t('components.mouseControl.bind.attributes.title')}
      </span>
      <MultiField field={fields.get('attrs')} />
    </Section>
  );
};
