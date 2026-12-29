import { ArrowRotateLeft } from '@gravity-ui/icons';
import type { SubMenuType } from 'antd/es/menu/interface';
import type { TFunction } from 'i18next';

import { Icon } from '../../../components';
import type { RemovedChild } from '../../../../project/actors/overrides';

import { getDuplicateNames } from '../duplicate-names';
import * as styles from './restore-child-menu.module.css';

export const getRestoreChildMenu = (
  children: readonly RemovedChild[],
  restore: (ids: string[]) => void,
  t: TFunction,
): SubMenuType => {
  const icon = <Icon icon={<ArrowRotateLeft />} />;
  const duplicates = getDuplicateNames(children);
  const items: SubMenuType['children'] = children.map(({ id, name }) => ({
    key: 'restore:' + id,
    icon,
    label: (
      <span className={styles.childName}>
        {name}
        {duplicates.has(name) && ` (${id})`}
      </span>
    ),
    onClick: () => restore([id]),
  }));

  if (children.length > 1) {
    items.push(
      { type: 'divider' },
      {
        key: 'restoreAll',
        icon,
        label: t('explorer.actor.restoreAll'),
        onClick: () => restore(children.map(({ id }) => id)),
      },
    );
  }

  return {
    key: 'restoreChild',
    icon,
    label: t('explorer.actor.restoreChild'),
    children: items,
  };
};
