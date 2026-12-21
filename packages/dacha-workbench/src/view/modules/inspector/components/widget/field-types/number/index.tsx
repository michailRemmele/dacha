import type { FC } from 'react';

import type { NumberInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { NumberInput } from '../../../number-input';

export const NumberField: FC<NumberInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <NumberInput {...props} />
  </FieldRow>
);
