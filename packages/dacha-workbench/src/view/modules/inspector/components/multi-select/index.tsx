import { useMemo, type FC } from 'react';
import { Select as AntdSelect } from 'antd';

import { useMultiValueEditing } from '../../hooks/use-multi-value-editing';
import { Labelled, type LabelledProps } from '../labelled';
import type { MultiSelectProps } from '../../../../../types/inputs';

import { cx } from '../../../../../utils/cx';

import * as styles from './multi-select.module.css';

/**
 * Choose several values from a list. Each addition or removal calls
 * `onChange` with the full selection and then calls `onAccept`.
 *
 * @function
 * @category Inputs & Layout
 */
export const MultiSelect: FC<MultiSelectProps> = ({
  options = [],
  className,
  ...props
}) => {
  const selectProps = useMultiValueEditing(props);

  const selectOptions = useMemo(
    () =>
      options.map((option) =>
        typeof option === 'object'
          ? {
              value: option.value,
              label: option.title,
              disabled: option.disabled,
            }
          : { value: option, label: option },
      ),
    [options],
  );

  return (
    <AntdSelect
      className={cx(styles.select, className)}
      mode="multiple"
      options={selectOptions}
      {...selectProps}
    />
  );
};

/**
 * Show a {@link MultiSelect} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledMultiSelect: FC<
  MultiSelectProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <MultiSelect {...props} />
  </Labelled>
);
