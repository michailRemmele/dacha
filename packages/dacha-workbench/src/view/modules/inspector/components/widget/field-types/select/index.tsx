import type { FC } from 'react';

import type { SelectProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { Select } from '../../../select';
import { useFieldOptions, type FieldOptions } from '../use-field-options';

type SelectFieldProps = Omit<SelectProps, 'options'> & {
  label: string;
  options: FieldOptions;
};

export const SelectField: FC<SelectFieldProps> = ({
  label,
  options,
  ...props
}) => {
  const choices = useFieldOptions(options);

  return (
    <FieldRow label={label}>
      <Select options={choices} {...props} />
    </FieldRow>
  );
};
