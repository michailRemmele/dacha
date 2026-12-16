import type { FC } from 'react';

export interface FormComponentProps {
  id: string;
  path: string[];
}

export type FormComponent = FC<FormComponentProps>;
