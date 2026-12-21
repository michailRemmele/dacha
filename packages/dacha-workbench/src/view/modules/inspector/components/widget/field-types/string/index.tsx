import type { FC } from 'react';

import type { InputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { TextInput } from '../../../text-input';

export const StringField: FC<InputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <TextInput {...props} />
  </FieldRow>
);
