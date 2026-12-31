import type { FC } from 'react';
import { Input } from 'antd';

import { useActiveInput } from '../../hooks/use-active-input';
import { Labelled, type LabelledProps } from '../labelled';
import type { TextAreaProps } from '../../../../../types/inputs';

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

export const LabelledTextArea: FC<
  TextAreaProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <TextArea {...props} />
  </Labelled>
);
