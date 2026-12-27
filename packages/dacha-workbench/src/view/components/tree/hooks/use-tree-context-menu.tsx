import { useState, useCallback, type ReactElement } from 'react';

import type { TreeMenuItems } from '../../../../types/tree-node';
import { ContextMenu } from '../../context-menu';
import type { MenuAnchor } from '../../context-popup';
import type { TreeMenuHandler } from '../menu-handlers';

export interface TreeContextMenu<T> {
  menu: ReactElement | null;
  onContextMenu: TreeMenuHandler<T>;

  /** While open, lets the owner dismiss stale actions and restore tree focus. */
  dismiss?: () => void;
}

export const useTreeContextMenu = <T,>(
  getItems: TreeMenuHandler<T, TreeMenuItems>,
): TreeContextMenu<T> => {
  const [menu, setMenu] = useState<{
    anchor: MenuAnchor;
    items: TreeMenuItems;
  }>();

  const dismiss = useCallback(() => {
    setMenu(undefined);
    menu?.anchor.returnFocus();
  }, [menu]);

  return {
    onContextMenu: (node, selection, anchor): void => {
      const items = getItems(node, selection, anchor);
      setMenu(items.length ? { anchor, items } : undefined);
    },
    dismiss: menu ? dismiss : undefined,
    menu: menu ? (
      <ContextMenu {...menu} onClose={() => setMenu(undefined)} />
    ) : null,
  };
};
