import type { ReactElement } from 'react';
import type { AssetDefinition } from 'dacha';
import { FileCode } from '@gravity-ui/icons';

import type { SchemaEntry } from '../../../../../schema/collect-schemas';
import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { getRefKey } from '../../../../../project/selection/references';
import { formatWidgetName } from '../../../../../utils/format-widget-name';
import { Icon } from '../../../../components';
import { resolveIcon } from '../../../../components/icon/resolve-icon';
import { renderFolderIcon } from '../tree/render-folder-icon';

export const getAssetIcon = (name?: string): ReactElement => {
  const icon = name && resolveIcon(name);
  return <Icon icon={icon || <FileCode />} />;
};

export const parseAssets = (
  assets: readonly AssetDefinition[],
  schemas: readonly SchemaEntry[],
): ExplorerDataNode[] => {
  const icons = new Map(schemas.map(({ name, schema }) => [name, schema.icon]));
  const groups = new Map<string, AssetDefinition[]>();

  assets.forEach((asset) => {
    const list = groups.get(asset.kind) ?? [];
    list.push(asset);
    groups.set(asset.kind, list);
  });

  return Array.from(groups.entries()).map(([kind, list]): ExplorerDataNode => ({
    key: `kind:${kind}`,
    title: formatWidgetName(kind),

    selectable: false,
    icon: renderFolderIcon,
    children: list.map((asset): ExplorerDataNode => ({
      key: getRefKey({ kind: 'asset', id: asset.id }),
      title: asset.name,
      value: { kind: 'asset', id: asset.id },
      icon: getAssetIcon(icons.get(kind)),
      isLeaf: true,
    })),
  }));
};
