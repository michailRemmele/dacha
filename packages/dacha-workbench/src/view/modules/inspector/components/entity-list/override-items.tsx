import { ArrowRotateLeft } from '@gravity-ui/icons';
import type { MenuProps } from 'antd';
import type { TFunction } from 'i18next';

import type { Fields } from '../../../../../editor/widget-fields';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

import * as styles from './entity-list.module.css';

export const getOverrideItems = (
  fields: Fields,
  t: TFunction,
): MenuProps['items'] => {
  const remaining = new Set(fields.overridden);
  const items: MenuProps['items'] = [];

  const addItem = (name: string, label: string): void => {
    items.push({
      key: `field:${name}`,
      label: <span className={styles.overrideLabel}>{label}</span>,
      icon: <ArrowRotateLeft />,
      onClick: fields.get(name).revert,
    });
  };

  for (const field of fields.schema) {
    const { name } = field;
    if (!remaining.delete(name)) {
      continue;
    }

    addItem(name, formatWidgetName(name));
  }

  for (const name of remaining) {
    addItem(name, name);
  }

  return [
    {
      type: 'group',
      label: t('inspector.overrides'),
      children: items,
    },
    { type: 'divider' },
    {
      key: 'all',
      label: t('inspector.revertAll'),
      icon: <ArrowRotateLeft />,
      onClick: fields.revertAll,
    },
  ];
};
