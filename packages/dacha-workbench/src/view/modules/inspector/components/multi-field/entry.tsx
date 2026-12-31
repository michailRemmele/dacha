import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { Field } from '../field';
import { LabelledSelect } from '../select';
import { Section } from '../section';
import type { WidgetField } from '../../../../../editor/widget-fields';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';

import type { MultiFieldEntryType } from './types';

const TYPES = [
  {
    title: 'string',
    value: 'string',
  },
  {
    title: 'number',
    value: 'number',
  },
  {
    title: 'boolean',
    value: 'boolean',
  },
  {
    title: 'array',
    value: 'array',
  },
];

const FIELD_TYPE_MAP = {
  string: 'string',
  number: 'number',
  boolean: 'boolean',
  array: 'multitext',
} as const;

const TYPES_INITIAL_VALUES_MAP = {
  string: '',
  number: 0,
  boolean: false,
  array: [],
};

interface MultiFieldEntryProps {
  field: WidgetField;
  order: number;
  id: string;
  type: MultiFieldEntryType;
}

export const Entry: FC<MultiFieldEntryProps> = ({ field, id, order, type }) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);
  const fields = field.item(id);
  const handleDeleteField = (): void => field.remove(id);
  const handleTypeChange = useCallback(
    (value: unknown) => {
      fields.edit((draft) => {
        draft.set('type', value);
        draft.set(
          'value',
          TYPES_INITIAL_VALUES_MAP[value as MultiFieldEntryType],
        );
      });
    },
    [fields],
  );
  return (
    <Section
      title={t('inspector.multifield.field.title', { index: order + 1 })}
      onDelete={handleDeleteField}
    >
      <Field name="name" type="string" fields={fields} />
      <Field
        name="type"
        component={LabelledSelect}
        options={TYPES}
        commit={handleTypeChange}
        fields={fields}
      />
      <Field
        // Reset component on type change to prevent issues with value mismatch
        key={type}
        name="value"
        type={FIELD_TYPE_MAP[type]}
        fields={fields}
      />
    </Section>
  );
};
