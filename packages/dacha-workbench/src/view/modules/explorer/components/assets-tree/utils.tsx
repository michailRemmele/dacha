import type { ReactElement } from 'react';
import type { AssetDefinition } from 'dacha';
import { FileCode, VolumeLow, Picture, Font } from '@gravity-ui/icons';

import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { getRefKey } from '../../../../../project/selection/references';
import { formatWidgetName } from '../../../../../utils/format-widget-name';
import { Icon } from '../../../../components';
import { renderFolderIcon } from '../tree/render-folder-icon';

export const getAssetIcon = (kind: string): ReactElement => {
  switch (kind) {
    case 'texture':
      return <Icon icon={<Picture />} />;
    case 'audio':
      return <Icon icon={<VolumeLow />} />;
    case 'bitmapFont':
      return <Icon icon={<Font />} />;
    default:
      return <Icon icon={<FileCode />} />;
  }
};

export const parseAssets = (
  assets: readonly AssetDefinition[],
): ExplorerDataNode[] => {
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
      icon: getAssetIcon(asset.kind),
      isLeaf: true,
    })),
  }));
};
