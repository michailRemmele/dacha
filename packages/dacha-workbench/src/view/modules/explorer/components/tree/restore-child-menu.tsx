import { ArrowRotateLeft } from '@gravity-ui/icons';
import type { SubMenuType } from 'antd/es/menu/interface';
import type { TFunction } from 'i18next';

import type { RemovedChild } from '../../../../../project/actors/overrides';

import * as styles from './tree.module.css';

export const getRestoreChildMenu = (
  children: readonly RemovedChild[],
  restore: (ids: string[]) => void,
  t: TFunction,
): SubMenuType => {
  const names = new Set<string>();
  const duplicates = new Set<string>();
  for (const { name } of children) {
    if (names.has(name)) {
      duplicates.add(name);
    }
    names.add(name);
  }

  const items: SubMenuType['children'] = children.map(({ id, name }) => ({
    key: id,
    icon: <ArrowRotateLeft />,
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
        icon: <ArrowRotateLeft />,
        label: t('explorer.actor.restoreAll'),
        onClick: () => restore(children.map(({ id }) => id)),
      },
    );
  }

  return {
    key: 'restoreChild',
    label: t('explorer.actor.restoreChild'),
    children: items,
  };
};
