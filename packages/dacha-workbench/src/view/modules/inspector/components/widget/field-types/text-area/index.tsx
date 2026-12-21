import type { FC } from 'react';

import type { TextAreaProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { TextArea } from '../../../text-area';

export const TextAreaField: FC<TextAreaProps & { label: string }> = ({
  label,
  ...props
}) => (
  <FieldRow label={label}>
    <TextArea {...props} />
  </FieldRow>
);
