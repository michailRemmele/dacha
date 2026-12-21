import type { FC, ReactElement } from 'react';

import { cx } from '../../../../../utils/cx';

import * as styles from './labelled.module.css';

export interface LabelledProps {
  label: string;
  children: ReactElement;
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
}) => (
  <div className={styles.row}>
    <label className={styles.labelled}>
      <span
        className={cx(styles.label, highlighted && styles.highlighted)}
        title={label}
      >
        {label}
      </span>
      <span className={styles.input}>{children}</span>
    </label>
    {action && <span className={styles.action}>{action}</span>}
  </div>
);
