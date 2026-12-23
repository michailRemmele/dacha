import type { FC } from 'react';

import type { NumberInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { NumberInput } from '../../../number-input';

export const NumberField: FC<NumberInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <NumberInput {...props} />
  </WidgetFieldRow>
);
