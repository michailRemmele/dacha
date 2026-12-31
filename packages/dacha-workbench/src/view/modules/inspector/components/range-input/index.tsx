import type { FC, ReactNode } from 'react';
import { Slider } from 'antd';

import { Labelled, type LabelledProps } from '../labelled';
import type { RangeInputProps } from '../../../../../types/inputs';

import * as styles from './range-input.module.css';

const tooltip = {
  formatter: (value: number | undefined): ReactNode => (
    <div className={styles.tooltip}>{value}</div>
  ),
};

/**
 * Choose a number with a slider. `onChange` reports each step.
 * `onAccept` runs when the interaction ends.
 *
 * @function
 * @category Inputs & Layout
 */
export const RangeInput: FC<RangeInputProps> = ({
  onAccept,
  'aria-label': label,
  ...props
}) => (
  <Slider
    ariaLabelForHandle={label}
    classNames={{
      root: styles.slider,
      rail: styles.rail,
      track: styles.track,
    }}
    range={false}
    onChangeComplete={onAccept}
    tooltip={tooltip}
    {...props}
  />
);

/**
 * Show a {@link RangeInput} with a label that also names the slider for screen readers.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledRangeInput: FC<
  RangeInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <RangeInput aria-label={label} {...props} />
  </Labelled>
);
