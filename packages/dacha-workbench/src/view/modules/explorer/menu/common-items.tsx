import { Copy, Files, Scissors, TrashBin } from '@gravity-ui/icons';

import type { ExplorerRef } from '../../../../project';
import type { TreeMenuItems } from '../../../../types/tree-node';
import { Icon } from '../../../components';

import type { MenuContext } from '.';

export const getCommonItems = (
  { project, actions, t }: MenuContext,
  refs: ExplorerRef[],
  target?: ExplorerRef,
): TreeMenuItems => {
  const items: TreeMenuItems = [];
  if (project.resolveClipboardSources(refs, 'copy')) {
    if (project.resolveClipboardSources(refs, 'move')) {
      items.push({
        key: 'cut',
        icon: <Icon icon={<Scissors />} />,
        label: t('explorer.actionBar.cut.button.title'),
        onClick: () => actions.cut(refs),
      });
    }
    items.push({
      key: 'copy',
      icon: <Icon icon={<Copy />} />,
      label: t('explorer.actionBar.copy.button.title'),
      onClick: () => actions.copy(refs),
    });
  }

  const targets = target ? [target] : [];
  items.push({
    key: 'paste',
    icon: <Icon icon={<Files />} />,
    label: t('explorer.actionBar.paste.button.title'),
    disabled: !actions.canPaste(targets),
    onClick: () => actions.paste(targets),
  });

  if (project.planRemoval(refs)) {
    items.push({
      key: 'delete',
      icon: <Icon icon={<TrashBin />} />,
      label: t('explorer.actionBar.delete.button.title'),
      onClick: () => actions.remove(refs),
    });
  }

  return items;
};
