import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ActorName } from '../actor-name';
import { Form, ComponentList, TemplateField } from '../../components';
import type { FormComponentProps } from '../types';

export const TemplateForm: FC<FormComponentProps> = () => {
  const { t } = useTranslation();

  return (
    <Form>
      <ActorName label={t('inspector.templateForm.field.name.label')} />
      <TemplateField />

      <ComponentList />
    </Form>
  );
};
