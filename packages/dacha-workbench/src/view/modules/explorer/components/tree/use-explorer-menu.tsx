import { useEffect } from 'react';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';

import type { ExplorerRef } from '../../../../../project';
import { getActorRef } from '../../../../../project/selection/references';
import type {
  GetMenuItemsFn,
  TreeMenuItems,
} from '../../../../../types/tree-node';
import { useEditor } from '../../../../hooks';
import {
  useTreeContextMenu,
  type TreeContextMenu,
} from '../../../../components';

import { getRestoreChildMenu } from './restore-child-menu';
import type { ExplorerActions } from './use-explorer-actions';

export const useExplorerMenu = (
  actions: ExplorerActions,
  getContextMenuItems?: GetMenuItemsFn,
): TreeContextMenu<ExplorerRef> => {
  const { t } = useTranslation();
  const editor = useEditor();
  const [messages, messageHolder] = message.useMessage();

  const handleRestore = (target: ExplorerRef, ids: string[]): void => {
    try {
      actions.restore(target, ids);
    } catch {
      messages.error(
        t('explorer.actor.restoreChild.error', { count: ids.length }),
      );
    }
  };

  const getActorItems = (target: ExplorerRef): TreeMenuItems => {
    if (target.kind === 'asset') {
      return [];
    }

    const parent = getActorRef(target);
    const context = target.kind === 'actor' ? target.ref.context : target;
    const inScene = context.kind === 'scene';

    const items: TreeMenuItems = [
      {
        key: 'addActor',
        label: inScene
          ? t('explorer.scenes.actionBar.addActor.button.title')
          : t('explorer.templates.addChild'),
        onClick: (): void => {
          const name = inScene
            ? t('explorer.scenes.actionBar.actor.new.title')
            : t('explorer.templates.actionBar.template.new.title');
          actions.addActor(context, name, parent?.id);
        },
      },
    ];

    if (target.kind === 'template') {
      items.push({
        key: 'variant',
        label: t('explorer.templates.createVariant'),
        onClick: (): void =>
          editor.execute((draft) => {
            const { name } = draft.templates.get(target.id);
            draft.templates.createVariant(
              target.id,
              t('explorer.templates.variantName', { name }),
            );
          }),
      });
    }

    if (parent) {
      const children = editor.getSnapshot().getRemovedChildren(parent);
      if (children.length) {
        items.push(
          getRestoreChildMenu(children, (ids) => handleRestore(target, ids), t),
        );
      }
    }

    return items;
  };

  const getItems: GetMenuItemsFn = (node, refs) => {
    if (node?.selectable === false) {
      return getContextMenuItems?.(node, refs) ?? [];
    }

    const items = refs.length === 1 ? getActorItems(refs[0]) : [];
    if (items.length) {
      items.push({ type: 'divider' });
    }

    const canCopy = actions.canRun('copy', refs);
    if (canCopy && actions.canRun('cut', refs)) {
      items.push({
        key: 'cut',
        label: t('explorer.actionBar.cut.button.title'),
        onClick: () => actions.cut(refs),
      });
    }

    if (canCopy) {
      items.push({
        key: 'copy',
        label: t('explorer.actionBar.copy.button.title'),
        onClick: () => actions.copy(refs),
      });
    }

    const target = node?.value ? [node.value] : [];
    items.push({
      key: 'paste',
      label: t('explorer.actionBar.paste.button.title'),
      disabled: !actions.canPaste(target),
      onClick: () => actions.paste(target),
    });

    if (actions.canRun('delete', refs)) {
      items.push({
        key: 'delete',
        label: t('explorer.actionBar.delete.button.title'),
        onClick: () => actions.remove(refs),
      });
    }

    return items;
  };

  const { menu, onContextMenu, dismiss } = useTreeContextMenu(getItems);

  useEffect(() => {
    if (dismiss) {
      return editor.subscribe(dismiss);
    }
  }, [editor, dismiss]);

  return {
    onContextMenu,
    dismiss,
    menu: (
      <>
        {messageHolder}
        {menu}
      </>
    ),
  };
};
