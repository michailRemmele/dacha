import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useActor } from '../../hooks/use-actor';

import { ActorName } from '../actor-name';
import { Form, ComponentList } from '../../components';
import { useProject } from '../../../../hooks';
import type { FormComponentProps } from '../types';

import { TemplateField } from './template-field';

export const ActorForm: FC<FormComponentProps> = () => {
  const { t } = useTranslation();

  const actor = useActor();
  const templateId = useProject(
    (project) =>
      actor &&
      project.findActors(actor.context)?.find(actor.id)?.actor.templateId,
  );

  return (
    <Form>
      <ActorName label={t('inspector.actorForm.field.name.label')} />
      {templateId ? <TemplateField templateId={templateId} /> : null}

      <ComponentList />
    </Form>
  );
};
