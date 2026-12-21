import type { FC } from 'react';

import type { CheckboxProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { Checkbox } from '../../../checkbox';

export const BooleanField: FC<CheckboxProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <Checkbox {...props} />
  </FieldRow>
);
