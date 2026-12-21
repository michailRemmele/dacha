import type { FC } from 'react';

import type { FileInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { FileInput } from '../../../file-input';

export const FileField: FC<FileInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <FileInput {...props} />
  </FieldRow>
);
