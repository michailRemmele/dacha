import type { TreeProps as AntTreeProps } from 'antd';
import { useContext, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { useStore } from '../../../../hooks';
import { ExplorerActionsContext } from '../explorer-section/actions';
import { getRefKey } from '../../../../../project/selection/references';
import { EngineContext } from '../../../../providers';
import type {
  ExplorerDataNode,
  TreeContextMenuItems,
} from '../../../../../types/tree-node';
import { EventType } from '../../../../../events';
import { Tree as BaseTree } from '../../../../components';

interface TreeProps {
  getContextMenuItems?: TreeContextMenuItems;
  className?: string;
  treeData: ExplorerDataNode[];
  persistentStorageKey: string;
  draggable?: boolean;
}

export const Tree: FC<TreeProps> = ({
  getContextMenuItems,
  className,
  treeData,
  persistentStorageKey,
  draggable,
}) => {
  const { editor } = useStore();
  const { world } = useContext(EngineContext);
  const { t } = useTranslation();
  const {
    selection,
    inspected,
    canRun,
    cut,
    copy,
    remove,
    paste,
    canPaste,
    transfer,
    cutKeys,
  } = useContext(ExplorerActionsContext)!;

  const allowDrop: AntTreeProps<ExplorerDataNode>['allowDrop'] = ({
    dragNode,
    dropNode,
    dropPosition,
  }) => {
    if (dropPosition !== 0 || !dragNode.value || !dropNode.value) {
      return false;
    }

    const refs = selection.some((item) => getRefKey(item) === dragNode.key)
      ? selection
      : [dragNode.value];

    return editor.getSnapshot().canTransfer('drop', refs, dropNode.value);
  };

  const getMenuItems = useCallback<TreeContextMenuItems>(
    (node, refs) => {
      const items = getContextMenuItems?.(node, refs) ?? [];
      if (node?.selectable === false) {
        return items;
      }

      if (items.length) {
        items.push({ type: 'divider' });
      }

      if (canRun('copy', refs)) {
        if (canRun('cut', refs)) {
          items.push({
            key: 'cut',
            label: t('explorer.actionBar.cut.button.title'),
            onClick: () => cut(refs),
          });
        }

        items.push({
          key: 'copy',
          label: t('explorer.actionBar.copy.button.title'),
          onClick: () => copy(refs),
        });
      }

      const target = node?.value ? [node.value] : [];
      items.push({
        key: 'paste',
        label: t('explorer.actionBar.paste.button.title'),
        disabled: !canPaste(target),
        onClick: () => paste(target),
      });

      if (canRun('delete', refs)) {
        items.push({
          key: 'delete',
          label: t('explorer.actionBar.delete.button.title'),
          onClick: () => remove(refs),
        });
      }

      return items;
    },
    [getContextMenuItems, canRun, cut, copy, paste, remove, canPaste, t],
  );

  return (
    <BaseTree
      getContextMenuItems={getMenuItems}
      className={className}
      inspectedKey={inspected && getRefKey(inspected)}
      selection={selection}
      cutKeys={cutKeys}
      onSelect={(entities) =>
        world.dispatchEvent(EventType.SelectEntities, { entities })
      }
      onInspect={(entity) =>
        world.dispatchEvent(EventType.InspectEntity, { entity })
      }
      allowDrop={draggable ? allowDrop : undefined}
      onDrop={(refs, target) => transfer('drop', refs, target)}
      onClickOutside={() => {
        world.dispatchEvent(EventType.SelectEntities, { entities: [] });
        world.dispatchEvent(EventType.InspectEntity, { entity: undefined });
      }}
      itemKey={getRefKey}
      treeData={treeData}
      draggable={draggable}
      persistentStorageKey={persistentStorageKey}
    />
  );
};
