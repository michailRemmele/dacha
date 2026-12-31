import type { FC, ReactElement } from 'react';

import { cx } from '../../../../../utils/cx';

import { FieldCaption } from './field-caption';
import * as styles from './labelled.module.css';

/** @inline */
export interface LabelledProps {
  /** Visible label for the control. */
  label: string;
  /** The control to place beside the label. Omit it to draw a heading. */
  children?: ReactElement;
}

interface LabelledLayoutProps extends LabelledProps {
  description?: string;
  highlighted?: boolean;
  action?: ReactElement;
}

export const Labelled: FC<LabelledLayoutProps> = ({
  label,
  children,
  highlighted,
  action,
  description,
}) => {
  const caption = (
    <FieldCaption
      key={description ?? label}
      className={cx(styles.label, highlighted && styles.highlighted)}
      label={label}
      description={description}
    />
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
