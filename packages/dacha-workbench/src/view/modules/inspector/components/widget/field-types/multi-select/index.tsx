import type { FC } from 'react';

import type { MultiSelectProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { MultiSelect } from '../../../multi-select';
import { useFieldOptions, type FieldOptions } from '../use-field-options';

type MultiSelectFieldProps = Omit<MultiSelectProps, 'options'> & {
  label: string;
  options: FieldOptions;
};

export const MultiSelectField: FC<MultiSelectFieldProps> = ({
  label,
  options,
  ...props
}) => {
  const choices = useFieldOptions(options);

  return (
    <WidgetFieldRow label={label}>
      <MultiSelect options={choices} {...props} />
    </WidgetFieldRow>
  );
};
