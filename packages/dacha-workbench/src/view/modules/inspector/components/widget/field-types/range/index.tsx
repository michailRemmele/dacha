import type { FC } from 'react';

import type { RangeInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { RangeInput } from '../../../range-input';

export const RangeField: FC<RangeInputProps & { label: string }> = ({
  label,
  'aria-describedby': describedBy,
  min = 0,
  max = 100,
  step = 1,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    {/* antd's slider accepts a handle label but drops aria-describedby. */}
    <div role="group" aria-describedby={describedBy}>
      <RangeInput
        aria-label={label}
        min={min}
        max={max}
        step={step}
        {...props}
      />
    </div>
  </WidgetFieldRow>
);
