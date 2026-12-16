import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { ActorDefinition } from 'dacha';

import { ActorName } from '../actor-name';
import { Form, ComponentList } from '../../components';
import { useConfig } from '../../../../hooks';
import type { FormComponentProps } from '../types';

import { TemplateField } from './template-field';

export const ActorForm: FC<FormComponentProps> = ({ path }) => {
  const { t } = useTranslation();

  const { templateId } = useConfig(path) as ActorDefinition;

  return (
    <Form>
      <ActorName label={t('inspector.actorForm.field.name.label')} />
      {templateId ? <TemplateField path={path} /> : null}

      <ComponentList />
    </Form>
  );
};
