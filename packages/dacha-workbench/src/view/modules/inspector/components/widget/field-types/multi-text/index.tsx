import type { FC } from 'react';

import type { MultiTextInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { MultiTextInput } from '../../../multi-text-input';

export const MultiTextField: FC<MultiTextInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <MultiTextInput {...props} />
  </FieldRow>
);
