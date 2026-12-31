import { useRef, type ComponentRef, type FC } from 'react';
import { InputNumber } from 'antd';

import type { NumberInputProps } from '../../../../../types/inputs';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

import { cx } from '../../../../../utils/cx';

import * as styles from './number-input.module.css';

export const NumberInput: FC<NumberInputProps> = ({
  onChange,
  onAccept,
  onBlur,
  onKeyDown,
  className,
  ...props
}) => {
  const input = useRef<ComponentRef<typeof InputNumber>>(null);
  const {
    onPressEnter: accept,
    onChangeCapture: startEditing,
    ...editing
  } = useInputEditing({
    onAccept,
    onBlur,
    onKeyDown,
  });

  const handleChange = (value: number | null): void => {
    // Step buttons focus the input after onChange. Commit the previous field
    // first, before updating a draft shared by both axes of a vector.
    input.current?.focus();
    startEditing();
    onChange?.(value as number);
  };

  return (
    <InputNumber
      ref={input}
      className={cx(styles.inputNumber, className)}
      type="number"
      onChange={handleChange}
      onPressEnter={accept}
      onStep={accept}
      {...editing}
      {...props}
    />
  );
};

export const LabelledNumberInput: FC<
  NumberInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <NumberInput {...props} />
  </Labelled>
);
