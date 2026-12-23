import type { FC } from 'react';

import type { InputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { TextInput } from '../../../text-input';

export const StringField: FC<InputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <TextInput {...props} />
  </WidgetFieldRow>
);
