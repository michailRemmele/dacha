import { useMemo, type FC } from 'react';
import { Select as AntdSelect } from 'antd';

import { useMultiValueEditing } from '../../hooks/use-multi-value-editing';
import { Labelled, type LabelledProps } from '../labelled';
import type { MultiSelectProps } from '../../../../../types/inputs';

import { cx } from '../../../../../utils/cx';

import * as styles from './multi-select.module.css';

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

export const LabelledMultiSelect: FC<
  MultiSelectProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <MultiSelect {...props} />
  </Labelled>
);
