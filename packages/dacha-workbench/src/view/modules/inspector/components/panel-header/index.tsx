import { FC } from 'react';

import { EntityIcon } from '../entity-icon';

import * as styles from './panel-header.module.css';

export interface PanelHeaderProps {
  title: string;
  icon?: string;
  status?: 'added' | 'removed';
  dataTestId?: string;
}

export const PanelHeader: FC<PanelHeaderProps> = ({
  title,
  icon,
  status,
  dataTestId,
}) => (
  <span className={styles.headerLabel} title={title} data-testid={dataTestId}>
    <EntityIcon name={title} icon={icon} status={status} />
    <span className={styles.title}>{title}</span>
  </span>
);
