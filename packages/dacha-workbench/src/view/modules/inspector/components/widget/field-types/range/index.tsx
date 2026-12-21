import type { FC } from 'react';

import type { RangeInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { RangeInput } from '../../../range-input';

export const RangeField: FC<RangeInputProps & { label: string }> = ({
  label,
  min = 0,
  max = 100,
  step = 1,
  ...props
}) => (
  <FieldRow label={label}>
    <RangeInput min={min} max={max} step={step} {...props} />
  </FieldRow>
);
