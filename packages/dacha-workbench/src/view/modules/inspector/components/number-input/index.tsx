import { useRef, type ComponentRef, type FC } from 'react';
import { InputNumber } from 'antd';

import type { NumberInputProps } from '../../../../../types/inputs';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

import { cx } from '../../../../../utils/cx';

import * as styles from './number-input.module.css';

/**
 * Edit a number using the keyboard or step buttons. Pass the current `value`
 * and update it in `onChange`. To bind the input to a form field, use {@link InputField}.
 *
 * The input calls `onAccept` when you press Enter, leave the input or step
 * through values. Supply an `aria-label` when there is no visible label.
 * Use {@link LabelledNumberInput} for a standard Inspector label.
 *
 * @example
 * ```tsx
 * import React, { useState } from 'react';
 * import { NumberInput } from 'dacha-workbench';
 *
 * const SpeedInput = () => {
 *   const [speed, setSpeed] = useState(60);
 *   return (
 *     <NumberInput aria-label="Speed" value={speed} onChange={setSpeed} />
 *   );
 * };
 * ```
 *
 * @function
 * @category Inputs & Layout
 */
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

/**
 * Show a {@link NumberInput} with a visible label.
 *
 * @example
 * ```tsx
 * import React, { useState } from 'react';
 * import { LabelledNumberInput } from 'dacha-workbench';
 *
 * const SpeedInput = () => {
 *   const [speed, setSpeed] = useState(60);
 *   return (
 *     <LabelledNumberInput
 *       label="Speed"
 *       value={speed}
 *       onChange={setSpeed}
 *     />
 *   );
 * };
 * ```
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledNumberInput: FC<
  NumberInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <NumberInput {...props} />
  </Labelled>
);
