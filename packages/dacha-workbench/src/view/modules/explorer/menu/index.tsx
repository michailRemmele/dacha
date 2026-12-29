import { FilePlus } from '@gravity-ui/icons';
import type { TFunction } from 'i18next';

import type { ExplorerRef, Project } from '../../../../project';
import type {
  ExplorerDataNode,
  TreeMenuItems,
} from '../../../../types/tree-node';
import { Icon } from '../../../components';
import type { ExplorerActions } from '../hooks/use-explorer-actions';

import { getActorItems } from './actor-items';
import { getCommonItems } from './common-items';

export interface MenuContext {
  project: Project;
  actions: ExplorerActions;
  t: TFunction;
  openPicker(
    templates: Project['templates']['all'],
    onSelect: (id: string) => void,
  ): void;
}

const getAssetFolderItems = (
  { actions, t }: MenuContext,
  kind?: string,
): TreeMenuItems => {
  if (!kind) {
    return [];
  }

  return [
    {
      key: 'add',
      icon: <Icon icon={<FilePlus />} />,
      label: t('explorer.assets.actionBar.addAsset.button.title'),
      onClick: () => actions.addAsset(kind),
    },
  ];
};

/** Selection commands use the whole group. Paste always targets the clicked row or background. */
export const getExplorerMenuItems = (
  context: MenuContext,
  node: ExplorerDataNode | undefined,
  selection: ExplorerRef[],
): TreeMenuItems => {
  if (node?.selectable === false) {
    return getAssetFolderItems(context, node.assetKind);
  }

  const items =
    selection.length === 1 ? getActorItems(context, selection[0]) : [];
  const common = getCommonItems(context, selection, node?.value);
  if (items.length && common.length) {
    items.push({ type: 'divider' });
  }
  return [...items, ...common];
};
