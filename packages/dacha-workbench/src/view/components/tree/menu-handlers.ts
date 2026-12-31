import type { MouseEventHandler, RefObject } from 'react';
import type { TreeProps } from 'antd';

import type { ItemNode } from '../../../types/tree-node';
import type { MenuAnchor } from '../context-popup';

import type { TreeProps as ViewProps } from './types';

export type TreeMenuHandler<T, Result = void> = (
  node: ItemNode<T> | undefined,
  selection: T[],
  anchor: MenuAnchor,
) => Result;

type TreeSelectionProps<T> = Pick<
  ViewProps<T>,
  'selection' | 'onSelect' | 'onInspect' | 'onClickOutside'
> & {
  onContextMenu?: TreeMenuHandler<T>;
};

interface MenuHandlers<T> {
  onRightClick: TreeProps<ItemNode<T>>['onRightClick'];
  onBackgroundMenu: MouseEventHandler<HTMLDivElement>;
  onKeyDown: TreeProps['onKeyDown'];
}

export const createMenuHandlers = <T>(
  {
    onContextMenu,
    selection,
    onSelect,
    onInspect,
    onClickOutside,
  }: TreeSelectionProps<T>,
  selectedKeys: string[],
  containerRef: RefObject<HTMLDivElement | null>,
): MenuHandlers<T> | undefined => {
  if (!onContextMenu) {
    return;
  }

  const getTree = (): HTMLElement | null =>
    containerRef.current?.querySelector('[role="tree"]') ?? null;

  const getAnchor = (event: React.MouseEvent): MenuAnchor => ({
    x: event.clientX,
    y: event.clientY,
    returnFocus: () => getTree()?.focus(),
  });

  return {
    onRightClick: ({ node, event }): void => {
      event.stopPropagation();

      const selected = selectedKeys.includes(String(node.key));
      const clicked = node.value === undefined ? [] : [node.value];
      const targets = selected ? [...selection] : clicked;

      if (!selected && node.selectable !== false) {
        onSelect?.(targets);
        onInspect?.(node.value);
      }

      onContextMenu(node, targets, getAnchor(event));
    },

    onBackgroundMenu: (event): void => {
      if (
        !(event.target instanceof Element) ||
        event.target.closest('[role="treeitem"]')
      ) {
        return;
      }

      event.preventDefault();
      onClickOutside?.();
      onContextMenu(undefined, [], getAnchor(event));
    },

    onKeyDown: (event): void => {
      if (
        event.key !== 'ContextMenu' &&
        !(event.shiftKey && event.key === 'F10')
      ) {
        return;
      }

      const tree = getTree();
      const activeId = tree?.getAttribute('aria-activedescendant');
      const row =
        (activeId && document.getElementById(activeId)) ||
        tree?.querySelector('[role="treeitem"][aria-selected="true"]');
      const title = row?.querySelector('[data-tree-title]');
      if (!title) {
        return;
      }

      // Let DirectoryTree resolve the active row just as it does for a pointer.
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
  };
};
