import type { FC } from 'react';

import type { VectorInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { VectorInput } from '../../../vector-input';

export const VectorField: FC<VectorInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <VectorInput {...props} />
  </FieldRow>
);
