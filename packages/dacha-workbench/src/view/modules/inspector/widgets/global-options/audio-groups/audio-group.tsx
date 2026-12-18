import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import type { WidgetField } from '../../../../../../project/fields';

import { Field } from '../../../components/field';
import { Section } from '../../../components/section';

export interface AudioGroupProps {
  list: WidgetField;
  id: string;
  name: string;
}

export const AudioGroup: FC<AudioGroupProps> = ({ list, id, name }) => {
  const { t } = useTranslation();
  const fields = list.item(id);
  const handleDeleteGroup = (): void => list.remove(id);

  return (
    <Section
      title={name || t('globalOptions.audioGroups.panel.name.title')}
      onDelete={handleDeleteGroup}
    >
      <Field name="name" type="string" fields={fields} />
      <Field
        name="volume"
        type="range"
        min={0}
        max={1}
        step={0.01}
        fields={fields}
      />
    </Section>
  );
};
