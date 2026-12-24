import type { FC } from 'react';

import type { FileInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { FileInput } from '../../../file-input';

export const FileField: FC<FileInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <FileInput {...props} />
  </WidgetFieldRow>
);
