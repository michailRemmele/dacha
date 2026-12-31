import { FC } from 'react';
import { Space } from 'antd';

import { NumberInput } from '../number-input';
import { Labelled, LabelledProps } from '../labelled';
import type { VectorInputProps } from '../../../../../types/inputs';
import { cx } from '../../../../../utils/cx';

import * as styles from './vector-input.module.css';

/**
 * Edit X and Y with two {@link NumberInput} controls. When `value` is absent,
 * the first edit takes the other coordinate from `initialValue` or uses zero.
 *
 * @function
 * @category Inputs & Layout
 */
export const VectorInput: FC<VectorInputProps> = ({
  value,
  'aria-describedby': describedBy,
  initialValue,
  onChange = (): void => void 0,
  onAccept = (): void => void 0,
  onBlur = (): void => void 0,
  className,
}) => {
  const base = value ?? initialValue ?? { x: 0, y: 0 };

  return (
    <div className={cx(styles.vector, className)}>
      <Space.Compact>
        <Space.Addon
          className={styles.axisX}
          onClick={(e): void => e.preventDefault()}
        >
          X
        </Space.Addon>
        <NumberInput
          aria-describedby={describedBy}
          value={value?.x}
          onChange={(x): void => onChange({ ...base, x })}
          onAccept={onAccept}
          onBlur={onBlur}
        />
      </Space.Compact>
      <Space.Compact>
        <Space.Addon
          className={styles.axisY}
          onClick={(e): void => e.preventDefault()}
        >
          Y
        </Space.Addon>
        <NumberInput
          aria-describedby={describedBy}
          value={value?.y}
          onChange={(y): void => onChange({ ...base, y })}
          onAccept={onAccept}
          onBlur={onBlur}
        />
      </Space.Compact>
    </div>
  );
};

/**
 * Show a {@link VectorInput} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledVectorInput: FC<
  VectorInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <VectorInput {...props} />
  </Labelled>
);
