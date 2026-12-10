import { useCallback, useMemo, useEffect, useRef, useState, FC } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';
import { Tree as AntdTree, TreeProps as AntdTreeProps } from 'antd';
import { CaretDown } from '@gravity-ui/icons';

import { ContextMenu } from '../context-menu';
import { Icon } from '../icon';
import { useTreeKeys } from '../../hooks';
import type {
  ExplorerDataNode,
  TreeContextMenuItems,
  ExpandFn,
  SelectFn,
  DropFn,
} from '../../../types/tree-node';
import { isScrolledIntoView } from '../../../utils/is-scrolled-into-view';
import { getIdByPath } from '../../../utils/entity-paths/get-id-by-path';
import { filterNestedPaths } from '../../../utils/filter-nested-paths';
import { arraysEqual } from '../../../utils/arrays-equal';

import { useTreeData } from './hooks/use-tree-data';
import { ListWrapper } from './list-wrapper';
import { cx } from '../../../utils/cx';

import * as styles from './tree.module.css';

interface TreeNodeTitleProps {
  title?: ReactNode | ((data: ExplorerDataNode) => ReactNode);
  selected: boolean;
  getContainer: () => HTMLDivElement;
}

interface TreeProps {
  allowDrop?: AntdTreeProps<ExplorerDataNode>['allowDrop'];
  getContextMenuItems?: TreeContextMenuItems;
  /** Maps a selected path to the matching node's key in treeData. */
  getKeyForPath?: (path: string[]) => string;
  className?: string;
  treeData: ExplorerDataNode[];
  selectedPaths?: string[][];
  inspectedKey?: string;
  persistentStorageKey?: string;
  draggable?: boolean;
  onDrop?: (sourcePaths: string[][], destinationPath: string[]) => void;
  childrenFieldMap?: Record<string, string | undefined>;
  onSelect?: (paths: string[][]) => void;
  onInspect?: (path: string[] | undefined) => void;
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

export const Tree: FC<TreeProps> = ({
  getContextMenuItems,
  allowDrop,
  className,
  treeData,
  inspectedKey,
  selectedPaths,
  getKeyForPath = getIdByPath,
  persistentStorageKey,
  draggable,
  onDrop,
  childrenFieldMap,
  onSelect,
  onInspect,
  onClickOutside,
  showIcon = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{
    x: number;
    y: number;
    items: ReturnType<TreeContextMenuItems>;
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
  const { treeData: parsedTreeData } = useTreeData(treeData);

  const selectedKeys = useMemo(
    () => selectedPaths?.map(getKeyForPath),
    [selectedPaths, getKeyForPath],
  );

  const handleExpand = useCallback<ExpandFn>((keys) => {
    setExpandedKeys(keys as string[]);
  }, []);

  const handleSelect = useCallback<SelectFn<ExplorerDataNode>>(
    (keys, info) => {
      const { selectedNodes, node } = info;

      onSelect?.(
        selectedNodes.map((selectedNode) => selectedNode.path.slice(0)),
      );
      onInspect?.(selectedNodes.length ? node.path.slice(0) : undefined);
    },
    [onSelect, onInspect],
  );

  const handleDrop = useCallback<DropFn<ExplorerDataNode>>(
    (info) => {
      if (!onDrop || !childrenFieldMap) {
        return;
      }
      const { node, dragNode } = info;

      const isWithinSelection = selectedPaths?.some((path) =>
        arraysEqual(path, dragNode.path),
      );
      const paths = isWithinSelection
        ? (selectedPaths as string[][])
        : [dragNode.path];

      const sourcePaths = filterNestedPaths(paths);
      const childrenField = childrenFieldMap[node.path.at(-2) as string];
      if (!childrenField) {
        return;
      }
      const destinationPath = node.path.concat(childrenField);

      if (
        sourcePaths.some((path) =>
          arraysEqual(path.slice(0, -1), destinationPath),
        )
      ) {
        return;
      }
      if (sourcePaths.some((path) => arraysEqual(path, node.path))) {
        return;
      }

      onDrop(sourcePaths, destinationPath);
    },
    [selectedPaths, onDrop, childrenFieldMap],
  );

  const handleRightClick = useCallback<
    NonNullable<AntdTreeProps<ExplorerDataNode>['onRightClick']>
  >(
    ({ node, event }) => {
      if (!getContextMenuItems) {
        return;
      }
      event.stopPropagation();
      const selected = selectedPaths?.some((path) =>
        arraysEqual(path, node.path),
      );
      if (!selected && node.selectable !== false) {
        onSelect?.([node.path]);
        onInspect?.(node.path);
      }
      const items = getContextMenuItems(
        node,
        selected ? selectedPaths! : [node.path],
      );
      returnFocus.current =
        containerRef.current?.querySelector('[role="tree"]') ?? null;
      setMenu(
        items.length
          ? { x: event.clientX, y: event.clientY, items }
          : undefined,
      );
    },
    [getContextMenuItems, selectedPaths, onSelect, onInspect],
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
        titleRender={(nodeData: ExplorerDataNode): ReactNode => (
          <TreeNodeTitle
            title={nodeData.title}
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
