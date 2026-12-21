import type { FC, ReactElement } from 'react';

import { cx } from '../../../../../utils/cx';

import * as styles from './labelled.module.css';

export interface LabelledProps {
  label: string;
  children?: ReactElement;
}

interface LabelledLayoutProps extends LabelledProps {
  highlighted?: boolean;
  action?: ReactElement;
}

export const Labelled: FC<LabelledLayoutProps> = ({
  label,
  children,
  highlighted,
  action,
}) => {
  const caption = (
    <span
      className={cx(styles.label, highlighted && styles.highlighted)}
      title={label}
    >
      {label}
    </span>
  );

  return (
    <div className={cx(styles.row, !children && styles.heading)}>
      {children ? (
        <label className={styles.labelled}>
          {caption}
          <span className={styles.input}>{children}</span>
        </label>
      ) : (
        caption
      )}
      {action && <span className={styles.action}>{action}</span>}
    </div>
  );
};
