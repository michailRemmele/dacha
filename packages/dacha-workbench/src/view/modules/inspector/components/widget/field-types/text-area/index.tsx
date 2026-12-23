import type { FC } from 'react';

import type { TextAreaProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { TextArea } from '../../../text-area';

export const TextAreaField: FC<TextAreaProps & { label: string }> = ({
  label,
  ...props
}) => (
  <WidgetFieldRow label={label}>
    <TextArea {...props} />
  </WidgetFieldRow>
);
