import { forwardRef } from 'react';
import { Button } from 'antd';
import type { ButtonProps } from 'antd';

import { cx } from '../../../utils/cx';

import * as styles from './icon-button.module.css';

export type IconButtonProps = ButtonProps;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ type = 'text', className, ...rest }, ref) => (
    <Button
      ref={ref}
      type={type}
      className={cx(styles.iconButton, className)}
      {...rest}
    />
  ),
);
