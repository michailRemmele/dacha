import type { FC } from 'react';
import { Input } from 'antd';

import type { InputProps } from '../../../../../types/inputs';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

export const TextInput: FC<InputProps> = ({
  onChange,
  onAccept,
  onBlur,
  onKeyDown,
  ...props
}) => {
  const editing = useInputEditing({ onAccept, onBlur, onKeyDown });

  return (
    <Input
      onChange={(event) => onChange?.(event.target.value)}
      {...editing}
      {...props}
    />
  );
};

export const LabelledTextInput: FC<
  InputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <TextInput {...props} />
  </Labelled>
);
