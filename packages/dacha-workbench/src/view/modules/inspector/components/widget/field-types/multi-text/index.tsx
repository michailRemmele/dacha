import type { FC } from 'react';

import type { MultiTextInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { MultiTextInput } from '../../../multi-text-input';

export const MultiTextField: FC<MultiTextInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <MultiTextInput {...props} />
  </WidgetFieldRow>
);
