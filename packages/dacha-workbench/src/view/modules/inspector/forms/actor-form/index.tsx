import type { FC } from 'react';

import { Form, ComponentList } from '../../components';
import type { FormComponentProps } from '../types';

import { ActorName } from './components/actor-name';
import { TemplateField } from './components/template-field';

export const ActorForm: FC<FormComponentProps> = () => (
  <Form>
    <ActorName />
    <TemplateField />
    <ComponentList />
  </Form>
);
