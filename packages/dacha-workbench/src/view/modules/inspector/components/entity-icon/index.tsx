import { CSSProperties, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { CirclePlusFill } from '@gravity-ui/icons';

import { Icon } from '../../../../components';
import { getEntityColorHue } from '../../../../../utils/component-color';
import { cx } from '../../../../../utils/cx';

import { resolveIcon } from '../../../../components/icon/resolve-icon';
import * as styles from './entity-icon.module.css';

export interface EntityIconProps {
  name: string;
  icon?: string;
  background?: boolean;
  status?: 'added' | 'removed';
}

export const EntityIcon: FC<EntityIconProps> = ({
  name,
  icon,
  background = true,
  status,
}) => {
  const { t } = useTranslation();
  const hue = getEntityColorHue(name);

  const resolvedIcon = icon ? resolveIcon(icon) : undefined;

  return (
    <span
      className={cx(
        styles.badge,
        !background && styles.plain,
        status === 'removed' && styles.removed,
      )}
      style={{ '--badge-hue': hue } as CSSProperties}
    >
      {resolvedIcon ? <Icon icon={resolvedIcon} size={16} /> : name[0]}
      {status === 'added' && (
        <Icon
          icon={<CirclePlusFill />}
          className={styles.added}
          role="img"
          aria-label={t('inspector.addedComponent')}
          title={t('inspector.addedComponent')}
        />
      )}
    </span>
  );
};
