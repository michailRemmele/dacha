import type { FC } from 'react';
import { useFieldOptions, type FieldOptions } from '../use-field-options';
import { LabelledSelect } from '../../../select';
import type { SelectProps } from '../../../../../../../types/inputs';
import type { LabelledProps } from '../../../labelled';

type SelectFieldProps = { options: FieldOptions } & Omit<
  SelectProps,
  'options'
> &
  Omit<LabelledProps, 'children'>;

export const SelectField: FC<SelectFieldProps> = ({ options, ...props }) => {
  const choices = useFieldOptions(options);
  return <LabelledSelect options={choices} {...props} />;
};
