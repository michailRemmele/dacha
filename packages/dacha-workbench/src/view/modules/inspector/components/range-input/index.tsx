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
 * A slider for choosing a number within a range.
 * onChange reports each step. onAccept runs when the interaction ends.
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

/** A numeric slider with a visible label that also names the control for screen readers. */
export const LabelledRangeInput: FC<
  RangeInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <RangeInput aria-label={label} {...props} />
  </Labelled>
);
