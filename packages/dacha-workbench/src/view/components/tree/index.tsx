import { useCallback, useMemo, useEffect, useRef, useState, FC } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';
import { Tree as AntdTree, TreeProps as AntdTreeProps } from 'antd';
import { CaretDown } from '@gravity-ui/icons';

import { ContextMenu } from '../context-menu';
import { Icon } from '../icon';
import { useTreeKeys } from '../../hooks';
import type {
  ItemNode,
  TreeContextMenuItems,
  ExpandFn,
  SelectFn,
  DropFn,
} from '../../../types/tree-node';
import { isScrolledIntoView } from '../../../utils/is-scrolled-into-view';
import { cx } from '../../../utils/cx';

import { useTreeData } from './hooks/use-tree-data';
import { ListWrapper } from './list-wrapper';

import * as styles from './tree.module.css';

interface TreeNodeTitleProps {
  title?: ReactNode;
  selected: boolean;
  getContainer: () => HTMLDivElement;
}

interface TreeProps<T> {
  allowDrop?: AntdTreeProps<ItemNode<T>>['allowDrop'];
  getContextMenuItems?: TreeContextMenuItems<T>;
  itemKey: (item: T) => string;
  cutKeys?: string[];
  className?: string;
  treeData: ItemNode<T>[];
  selection: T[];
  inspectedKey?: string;
  persistentStorageKey?: string;
  draggable?: boolean;
  onDrop?: (sources: T[], target: T) => void;
  onSelect?: (selection: T[]) => void;
  onInspect?: (item?: T) => void;
  onClickOutside?: () => void;
  showIcon?: boolean;
}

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

export const TreeNodeTitle: FC<TreeNodeTitleProps> = ({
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
      data-testid="explorer-tree-node-title"
      data-selected={selected || undefined}
    >
      {title as string}
    </span>
  );
};

export const Tree = <T,>({
  getContextMenuItems,
  allowDrop,
  className,
  treeData,
  inspectedKey,
  selection,
  itemKey,
  cutKeys,
  persistentStorageKey,
  draggable,
  onDrop,
  onSelect,
  onInspect,
  onClickOutside,
  showIcon = true,
}: TreeProps<T>): React.ReactElement => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{
    x: number;
    y: number;
    items: ReturnType<TreeContextMenuItems<T>>;
  }>();
  const returnFocus = useRef<HTMLElement | null>(null);
  const [containerHeight, setContainerHeight] = useState<number>();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const observer = new ResizeObserver(([entry]) => {
      setContainerHeight(entry.contentRect.height);
    });
    observer.observe(container);

    return (): void => observer.disconnect();
  }, []);

  const { expandedKeys, setExpandedKeys } = useTreeKeys(
    treeData,
    inspectedKey,
    persistentStorageKey ? `${persistentStorageKey}.expandedKeys` : undefined,
  );
  const parsedTreeData = useTreeData(treeData, cutKeys);

  const selectedKeys = useMemo(
    () => selection.map(itemKey),
    [selection, itemKey],
  );

  const handleExpand = useCallback<ExpandFn>((keys) => {
    setExpandedKeys(keys as string[]);
  }, []);

  const handleSelect = useCallback<SelectFn<ItemNode<T>>>(
    (_keys, info) => {
      const { selectedNodes, node } = info;

      const selected = selectedNodes.flatMap((item) =>
        item.value === undefined ? [] : [item.value],
      );
      onSelect?.(selected);
      onInspect?.(info.selected ? node.value : selected.at(-1));
    },
    [onSelect, onInspect],
  );

  const handleDrop = useCallback<DropFn<ItemNode<T>>>(
    (info) => {
      const { node, dragNode } = info;
      if (node.value === undefined || dragNode.value === undefined) {
        return;
      }
      const sources = selectedKeys.includes(String(dragNode.key))
        ? selection
        : [dragNode.value];
      onDrop?.(sources, node.value);
    },
    [selection, onDrop, selectedKeys],
  );
  const handleRightClick = useCallback<
    NonNullable<AntdTreeProps<ItemNode<T>>['onRightClick']>
  >(
    ({ node, event }) => {
      if (!getContextMenuItems) {
        return;
      }
      event.stopPropagation();
      const selected = selectedKeys.includes(String(node.key));
      const itemsForNode = node.value === undefined ? [] : [node.value];
      if (!selected && node.selectable !== false) {
        onSelect?.(itemsForNode);
        onInspect?.(node.value);
      }
      const items = getContextMenuItems(
        node,
        selected ? selection : itemsForNode,
      );
      returnFocus.current =
        containerRef.current?.querySelector('[role="tree"]') ?? null;
      setMenu(
        items.length
          ? { x: event.clientX, y: event.clientY, items }
          : undefined,
      );
    },
    [getContextMenuItems, selectedKeys, selection, onSelect, onInspect],
  );

  const handleBackgroundMenu = useCallback<MouseEventHandler<HTMLDivElement>>(
    (event) => {
      if (
        !getContextMenuItems ||
        !(event.target instanceof Element) ||
        !event.currentTarget.contains(event.target) ||
        event.target.closest('[role="treeitem"]')
      ) {
        return;
      }
      event.preventDefault();
      onClickOutside?.();
      const items = getContextMenuItems(undefined, []);
      returnFocus.current =
        containerRef.current?.querySelector('[role="tree"]') ?? null;
      setMenu(
        items.length
          ? { x: event.clientX, y: event.clientY, items }
          : undefined,
      );
    },
    [getContextMenuItems, onClickOutside],
  );

  const handleKeyDown = useCallback<NonNullable<AntdTreeProps['onKeyDown']>>(
    (event) => {
      if (!(
        event.key === 'ContextMenu' ||
        (event.shiftKey && event.key === 'F10')
      )) {
        return;
      }
      const tree = containerRef.current?.querySelector('[role="tree"]');
      const activeId = tree?.getAttribute('aria-activedescendant');
      const row =
        (activeId && document.getElementById(activeId)) ||
        tree?.querySelector('[role="treeitem"][aria-selected="true"]');
      const title = row && row.querySelector('.ant-tree-node-content-wrapper');
      if (!title) {
        return;
      }
      event.preventDefault();
      const rect = title.getBoundingClientRect();
      title.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: rect.left,
          clientY: rect.bottom,
        }),
      );
    },
    [],
  );

  const handleMenuClose = useCallback(() => setMenu(undefined), []);
  const focusTree = useCallback(() => returnFocus.current?.focus(), []);

  const getContainer = useCallback(
    () => containerRef.current as HTMLDivElement,
    [],
  );

  return (
    <ListWrapper
      ref={containerRef}
      onContextMenu={getContextMenuItems && handleBackgroundMenu}
      onClickOutside={onClickOutside}
    >
      <AntdTree.DirectoryTree
        className={cx(styles.tree, className)}
        styles={defaultStyles}
        height={containerHeight}
        expandedKeys={expandedKeys}
        selectedKeys={selectedKeys}
        onSelect={handleSelect}
        onRightClick={getContextMenuItems && handleRightClick}
        onKeyDown={getContextMenuItems && handleKeyDown}
        onExpand={handleExpand}
        allowDrop={allowDrop}
        onDrop={handleDrop}
        treeData={parsedTreeData}
        expandAction="doubleClick"
        draggable={draggable ? { icon: false } : undefined}
        multiple
        titleRender={(nodeData: ItemNode<T>): ReactNode => (
          <TreeNodeTitle
            title={
              typeof nodeData.title === 'function'
                ? nodeData.title(nodeData)
                : nodeData.title
            }
            selected={selectedKeys?.includes(String(nodeData.key)) ?? false}
            getContainer={getContainer}
          />
        )}
        showIcon={showIcon}
        switcherIcon={<Icon icon={<CaretDown />} />}
      />
      {menu && (
        <ContextMenu
          {...menu}
          onClose={handleMenuClose}
          returnFocus={focusTree}
        />
      )}
    </ListWrapper>
  );
};
