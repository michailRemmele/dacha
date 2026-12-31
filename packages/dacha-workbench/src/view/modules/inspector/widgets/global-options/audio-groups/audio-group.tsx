import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import type { WidgetField } from '../../../../../../editor/widget-fields';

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
      description="Group related sounds, such as music or sound effects, to control their volume together."
      onDelete={handleDeleteGroup}
    >
      <Field
        name="name"
        type="string"
        description="Audio sources select the group by name. “master” is reserved."
        fields={fields}
      />
      <Field
        name="volume"
        description="0 mutes the group. 1 leaves each sound’s volume unchanged."
        type="range"
        min={0}
        max={1}
        step={0.01}
        fields={fields}
      />
    </Section>
  );
};
