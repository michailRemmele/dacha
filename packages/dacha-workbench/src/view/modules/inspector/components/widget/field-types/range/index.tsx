import type { FC } from 'react';

import type { RangeInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { RangeInput } from '../../../range-input';

export const RangeField: FC<RangeInputProps & { label: string }> = ({
  label,
  min = 0,
  max = 100,
  step = 1,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <RangeInput min={min} max={max} step={step} {...props} />
  </WidgetFieldRow>
);
