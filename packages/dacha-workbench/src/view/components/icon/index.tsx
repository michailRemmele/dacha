import type {
  CSSProperties,
  FC,
  ComponentPropsWithoutRef,
  ReactElement,
} from 'react';

import { cx } from '../../../utils/cx';

import * as styles from './icon.module.css';

/** @inline */
interface IconProps extends ComponentPropsWithoutRef<'span'> {
  /** SVG element to display. */
  icon: ReactElement;
  /** Width and height in pixels. Defaults to 16. */
  size?: number;
}

/**
 * Align an SVG icon with other Workbench controls. Pass a rendered element
 * such as `<Star />`. Install `@gravity-ui/icons` separately to use its icons.
 *
 * @function
 * @category Inputs & Layout
 */
export const Icon: FC<IconProps> = ({
  icon,
  size = 16,
  className,
  style,
  ...rest
}) => (
  <span
    className={cx(styles.icon, className)}
    style={{ ...style, '--icon-size': `${size}px` } as CSSProperties}
    {...rest}
  >
    {icon}
  </span>
);
