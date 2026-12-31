import { useCallback, useMemo, useEffect, useRef, useState } from 'react';
import type { FC, ReactElement, ReactNode } from 'react';
import { Tree as AntdTree, type TreeProps as AntdTreeProps } from 'antd';
import { CaretDown } from '@gravity-ui/icons';

import { useBlockUndoRedo } from '../../hooks/use-block-undo-redo';
import { Icon } from '../icon';
import type {
  ItemNode,
  SelectFn,
  DragStartFn,
  DropFn,
} from '../../../types/tree-node';
import { isScrolledIntoView } from '../../../utils/is-scrolled-into-view';
import { cx } from '../../../utils/cx';

import { useTreeKeys } from './hooks/use-tree-keys';
import { useTreeData, type InputNode } from './hooks/use-tree-data';
import { createMenuHandlers, type TreeMenuHandler } from './menu-handlers';
import type { TreeProps } from './types';
import { ListWrapper } from './list-wrapper';

import * as styles from './tree.module.css';

export {
  useTreeContextMenu,
  type TreeContextMenu,
} from './hooks/use-tree-context-menu';
export { useTreeKeys };

interface TreeNodeTitleProps {
  title?: ReactNode;
  selected: boolean;
  getContainer: () => HTMLDivElement;
}

type WorkbenchTreeProps<T> = TreeProps<T, InputNode<T>> & {
  allowDrop?: AntdTreeProps<ItemNode<T>>['allowDrop'];
  onContextMenu?: TreeMenuHandler<T>;
};

const defaultStyles: AntdTreeProps['styles'] = {
  item: {
    margin: 0,
  },
  itemSwitcher: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginInlineEnd: 0,
    color: 'var(--ant-color-text-secondary)',
  },
};

const TreeNodeTitle: FC<TreeNodeTitleProps> = ({
  title,
  selected,
  getContainer,
}) => {
  const nodeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!nodeRef.current) {
      return;
    }

    if (selected && !isScrolledIntoView(nodeRef.current, getContainer())) {
      nodeRef.current.scrollIntoView({ block: 'center' });
    }
  }, [selected]);

  return (
    <span
      ref={nodeRef}
      data-tree-title
      data-testid="explorer-tree-node-title"
      data-selected={selected || undefined}
    >
      {title}
    </span>
  );
};

export const Tree = <T,>(props: WorkbenchTreeProps<T>): ReactElement => {
  const {
    allowDrop,
    className,
    treeData,
    activeKey,
    expandedKeys,
    onExpand,
    selection,
    itemKey,
    cutKeys,
    draggable,
    onDrop,
    onSelect,
    onInspect,
    onClickOutside,
    showIcon = true,
  } = props;

  const [dragSources, setDragSources] = useState<T[]>();

  useBlockUndoRedo(dragSources !== undefined);

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState<number>();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setContainerHeight(entry.contentRect.height);
    });
    observer.observe(container);

    return (): void => observer.disconnect();
  }, []);

  const parsedTreeData = useTreeData(treeData, cutKeys);

  const local = useTreeKeys(
    expandedKeys ? undefined : parsedTreeData,
    activeKey,
  );

  const selectedKeys = useMemo(
    () => selection.map(itemKey),
    [selection, itemKey],
  );

  const menuHandlers = createMenuHandlers(props, selectedKeys, containerRef);

  const handleSelect = useCallback<SelectFn<ItemNode<T>>>(
    (keys, info) => {
      const { selectedNodes, node } = info;

      const selected = selectedNodes.flatMap((item) =>
        item.value === undefined || item.disabled || item.selectable === false
          ? []
          : [item.value],
      );
      onSelect?.(selected);
      // DirectoryTree also reports selected=true when toggling a row off.
      onInspect?.(keys.includes(node.key) ? node.value : selected.at(-1));
    },
    [onSelect, onInspect],
  );

  const handleDragStart = useCallback<DragStartFn<ItemNode<T>>>(
    ({ node }) => {
      if (node.value === undefined) {
        return;
      }

      const selected = selectedKeys.includes(String(node.key));
      setDragSources(selected ? [...selection] : [node.value]);
    },
    [selectedKeys, selection],
  );

  const handleDrop = useCallback<DropFn<ItemNode<T>>>(
    (info) => {
      setDragSources(undefined);
      const target = info.node.value;
      if (dragSources && target !== undefined && !info.node.disabled) {
        onDrop?.(dragSources, target);
      }
    },
    [dragSources, onDrop],
  );

  const getContainer = useCallback(
    () => containerRef.current as HTMLDivElement,
    [],
  );

  return (
    <ListWrapper
      ref={containerRef}
      onContextMenu={menuHandlers?.onBackgroundMenu}
      onClickOutside={onClickOutside}
    >
      <AntdTree.DirectoryTree
        className={cx(styles.tree, className)}
        styles={defaultStyles}
        height={containerHeight}
        expandedKeys={expandedKeys ? [...expandedKeys] : local.expandedKeys}
        selectedKeys={selectedKeys}
        onSelect={handleSelect}
        onRightClick={menuHandlers?.onRightClick}
        onKeyDown={menuHandlers?.onKeyDown}
        onExpand={(keys) =>
          (onExpand ?? local.setExpandedKeys)(keys.map(String))
        }
        allowDrop={allowDrop}
        onDragStart={handleDragStart}
        onDragEnd={() => setDragSources(undefined)}
        onDrop={handleDrop}
        treeData={parsedTreeData}
        expandAction="doubleClick"
        draggable={
          draggable
            ? {
                icon: false,
                nodeDraggable: (node: ItemNode<T>) => node.value !== undefined,
              }
            : undefined
        }
        multiple
        titleRender={(nodeData: ItemNode<T>): ReactNode => (
          <TreeNodeTitle
            title={
              typeof nodeData.title === 'function'
                ? nodeData.title(nodeData)
                : nodeData.title
            }
            selected={selectedKeys.includes(String(nodeData.key))}
            getContainer={getContainer}
          />
        )}
        showIcon={showIcon}
        switcherIcon={<Icon icon={<CaretDown />} />}
      />
    </ListWrapper>
  );
};
