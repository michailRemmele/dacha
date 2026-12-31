import type { FC } from 'react';
import { Input } from 'antd';

import { useActiveInput } from '../../hooks/use-active-input';
import { Labelled, type LabelledProps } from '../labelled';
import type { TextAreaProps } from '../../../../../types/inputs';

/**
 * Edit multiple lines of text. Enter adds a line break. Leaving the input
 * triggers `onAccept`. Use {@link TextInput} for a single line.
 *
 * @function
 * @category Inputs & Layout
 */
export const TextArea: FC<TextAreaProps> = ({
  onChange,
  onAccept,
  onBlur,
  ...props
}) => {
  const draft = useActiveInput(onAccept);

  return (
    <Input.TextArea
      onChange={(event) => {
        draft.start();
        onChange?.(event.target.value);
      }}
      onBlur={(event) => {
        draft.accept();
        onBlur?.(event);
      }}
      rows={3}
      {...props}
    />
  );
};

/**
 * Show a {@link TextArea} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledTextArea: FC<
  TextAreaProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <TextArea {...props} />
  </Labelled>
);
