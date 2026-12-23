import type { FC } from 'react';

import type { CheckboxProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { Checkbox } from '../../../checkbox';

export const BooleanField: FC<CheckboxProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <Checkbox {...props} />
  </WidgetFieldRow>
);
