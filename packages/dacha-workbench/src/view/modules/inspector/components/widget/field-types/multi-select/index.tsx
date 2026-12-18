import type { FC } from 'react';
import { useFieldOptions, type FieldOptions } from '../use-field-options';
import { LabelledMultiSelect } from '../../../multi-select';
import type { MultiSelectProps } from '../../../../../../../types/inputs';
import type { LabelledProps } from '../../../labelled';

type MultiSelectFieldProps = { options: FieldOptions } & Omit<
  MultiSelectProps,
  'options'
> &
  Omit<LabelledProps, 'children'>;

export const MultiSelectField: FC<MultiSelectFieldProps> = ({
  options,
  ...props
}) => {
  const choices = useFieldOptions(options);
  return <LabelledMultiSelect options={choices} {...props} />;
};
