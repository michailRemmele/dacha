import type { FC } from 'react';
import { Input } from 'antd';

import { Labelled, type LabelledProps } from '../labelled';
import type { TextAreaProps } from '../../../../../types/inputs';

export const TextArea: FC<TextAreaProps> = ({
  onChange,
  onAccept,
  onBlur,
  ...props
}) => (
  <Input.TextArea
    onChange={(event) => onChange?.(event.target.value)}
    onBlur={(event) => {
      onAccept?.();
      onBlur?.(event);
    }}
    rows={3}
    {...props}
  />
);

export const LabelledTextArea: FC<
  TextAreaProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <TextArea {...props} />
  </Labelled>
);
