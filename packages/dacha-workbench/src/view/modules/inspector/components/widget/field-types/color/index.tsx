import type { FC } from 'react';

import type { ColorInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { ColorInput } from '../../../color-input';

export const ColorField: FC<ColorInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <ColorInput {...props} />
  </FieldRow>
);
