import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ActorName } from '../actor-name';
import { Form, ComponentList, TemplateField } from '../../components';
import type { FormComponentProps } from '../types';

export const ActorForm: FC<FormComponentProps> = () => {
  const { t } = useTranslation();

  return (
    <Form>
      <ActorName label={t('inspector.actorForm.field.name.label')} />
      <TemplateField />

      <ComponentList />
    </Form>
  );
};
