import type { FC } from 'react';

import type { ColorInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { ColorInput } from '../../../color-input';

export const ColorField: FC<ColorInputProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <ColorInput {...props} />
  </WidgetFieldRow>
);
