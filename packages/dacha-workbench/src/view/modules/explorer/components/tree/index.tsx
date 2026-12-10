import type { TreeProps as AntTreeProps } from 'antd';
import { useStore, useCommander } from '../../../../hooks';
import { resolveDrop, dropActors } from '../../../../commands/drop-actors';
import { getExplorerKey } from './key';
import { useContext, useCallback, FC } from 'react';

import { useTranslation } from 'react-i18next';
import { EngineContext, HotkeysSectionContext } from '../../../../providers';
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
  selectedPaths?: string[][];
  inspectedKey?: string;
  persistentStorageKey: string;
  draggable?: boolean;
  childrenFieldMap?: Record<string, string | undefined>;
}

export const Tree: FC<TreeProps> = ({
  getContextMenuItems,
  className,
  treeData,
  inspectedKey,
  selectedPaths,
  persistentStorageKey,
  draggable,
  childrenFieldMap,
}) => {
  const { dispatch } = useCommander();
  const store = useStore();
  const allowDrop = useCallback<
    NonNullable<AntTreeProps<ExplorerDataNode>['allowDrop']>
  >(
    ({ dragNode, dropNode, dropPosition }) =>
      dropPosition === 0 &&
      !!resolveDrop((p) => store.get(p), [dragNode.path], dropNode.path),
    [store],
  );
  const handleDrop = useCallback(
    (sources: string[][], destination: string[]) =>
      dispatch(dropActors(sources, destination)),
    [dispatch],
  );
  const { world } = useContext(EngineContext);

  const { t } = useTranslation();
  const { canRun, cut, copy, remove, paste, getPastePath } = useContext(
    HotkeysSectionContext,
  );
  const getMenuItems = useCallback<TreeContextMenuItems>(
    (node, paths) => {
      const items = getContextMenuItems?.(node, paths) ?? [];
      if (node?.selectable === false) {
        return items;
      }
      if (items.length) {
        items.push({ type: 'divider' });
      }
      if (canRun('copy', paths)) {
        if (canRun('cut', paths)) {
          items.push({
            key: 'cut',
            label: t('explorer.actionBar.cut.button.title'),
            onClick: () => cut(paths),
          });
        }
        items.push({
          key: 'copy',
          label: t('explorer.actionBar.copy.button.title'),
          onClick: () => copy(paths),
        });
      }
      const target = node ? [node.path] : [];
      items.push({
        key: 'paste',
        label: t('explorer.actionBar.paste.button.title'),
        disabled: !getPastePath(target),
        onClick: () => paste(target),
      });
      if (canRun('delete', paths)) {
        items.push({
          key: 'delete',
          label: t('explorer.actionBar.delete.button.title'),
          onClick: () => remove(paths),
        });
      }
      return items;
    },
    [getContextMenuItems, canRun, cut, copy, paste, remove, getPastePath, t],
  );

  const handleSelect = useCallback(
    (paths: string[][]) => {
      world.dispatchEvent(EventType.SelectEntities, { paths });
    },
    [world],
  );

  const handleInspect = useCallback(
    (path: string[] | undefined) => {
      world.dispatchEvent(EventType.InspectEntity, { path });
    },
    [world],
  );

  const handleClickOutside = useCallback(() => {
    world.dispatchEvent(EventType.SelectEntities, { paths: [] });
    world.dispatchEvent(EventType.InspectEntity, { path: undefined });
  }, [world]);

  return (
    <BaseTree
      getContextMenuItems={getMenuItems}
      className={className}
      inspectedKey={inspectedKey}
      selectedPaths={selectedPaths}
      onSelect={handleSelect}
      onInspect={handleInspect}
      allowDrop={draggable ? allowDrop : undefined}
      onDrop={draggable ? handleDrop : undefined}
      onClickOutside={handleClickOutside}
      getKeyForPath={getExplorerKey}
      treeData={treeData}
      draggable={draggable}
      persistentStorageKey={persistentStorageKey}
      childrenFieldMap={childrenFieldMap}
    />
  );
};
