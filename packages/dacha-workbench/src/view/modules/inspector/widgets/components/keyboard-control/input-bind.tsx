import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { LabelledTextInput } from '../../../components/text-input';
import { LabelledSelect } from '../../../components/select';
import { MultiField } from '../../../components/multi-field';
import { Field } from '../../../components/field';
import { Section } from '../../../components/section';
import { useExtension } from '../../../../../hooks';
import type { WidgetField } from '../../../../../../editor/widget-fields';

import { KeyPicker } from './key-picker';
import * as styles from './keyboard-control.module.css';

const dependentField = {
  type: 'boolean',
  name: 'keepEmit',
  dependency: { name: 'pressed', value: true },
} as const;

export interface InputBindProps {
  bindings: WidgetField;
  id: string;
  inputKey: string;
  inputEventType: string;
  order: number;
}

export const InputBind: FC<InputBindProps> = ({
  bindings,
  id,
  inputKey,
  inputEventType,
  order,
}) => {
  const { t } = useTranslation();

  const { events } = useExtension();

  const fields = bindings.item(id, { fields: [dependentField] });
  const title =
    inputKey || inputEventType
      ? `${inputKey || '—'} → ${inputEventType || '—'}`
      : t('components.keyboardControl.bind.title', { index: order + 1 });

  const handleKeyChange = useCallback(
    (value: string) => {
      fields.get('key').set(value);
    },
    [fields],
  );

  const handleDeleteBind = useCallback(() => {
    bindings.remove(id);
  }, [bindings, id]);

  return (
    <Section title={title} onDelete={handleDeleteBind}>
      <KeyPicker value={inputKey} onChange={handleKeyChange} />
      <Field name="pressed" type="boolean" fields={fields} />
      <Field {...dependentField} fields={fields} />
      <Field
        name="eventType"
        component={events ? LabelledSelect : LabelledTextInput}
        options={events}
        fields={fields}
      />
      <span className={styles.sectionHeader}>
        {t('components.keyboardControl.bind.attributes.title')}
      </span>
      <MultiField field={fields.get('attrs')} />
    </Section>
  );
};
