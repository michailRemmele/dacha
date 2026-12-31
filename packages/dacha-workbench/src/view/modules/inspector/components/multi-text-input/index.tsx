import type { FC } from 'react';
import { Select as AntdSelect } from 'antd';

import { useMultiValueEditing } from '../../hooks/use-multi-value-editing';
import { Labelled, type LabelledProps } from '../labelled';
import type { MultiTextInputProps } from '../../../../../types/inputs';

import { cx } from '../../../../../utils/cx';

import * as styles from './multi-text-input.module.css';

/**
 * Enter tags without a predefined list. A space or comma separates tags.
 * Adding or removing a tag calls `onChange` and then `onAccept`.
 *
 * @function
 * @category Inputs & Layout
 */
export const MultiTextInput: FC<MultiTextInputProps> = ({
  className,
  ...props
}) => {
  const selectProps = useMultiValueEditing(props);

  return (
    <AntdSelect
      className={cx(styles.select, className)}
      classNames={{ item: styles.item }}
      tokenSeparators={[' ', ',']}
      mode="tags"
      suffixIcon={null}
      open={false}
      {...selectProps}
    />
  );
};

/**
 * Show a {@link MultiTextInput} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledMultiTextInput: FC<
  MultiTextInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <MultiTextInput {...props} />
  </Labelled>
);
