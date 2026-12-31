import type { FC } from 'react';
import { Input } from 'antd';

import type { InputProps } from '../../../../../types/inputs';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

/**
 * Edit one line of text. `onChange` reports each change. Press Enter or leave
 * the input to trigger `onAccept`. Use {@link TextArea} for multiple lines.
 *
 * @function
 * @category Inputs & Layout
 */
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

/**
 * Show a {@link TextInput} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledTextInput: FC<
  InputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <TextInput {...props} />
  </Labelled>
);
