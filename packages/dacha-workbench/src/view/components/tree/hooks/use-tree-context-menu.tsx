import { useState, useCallback, type ReactElement } from 'react';

import type {
  GetMenuItemsFn,
  TreeMenuItems,
} from '../../../../types/tree-node';
import { ContextMenu, type MenuAnchor } from '../../context-menu';
import type { TreeMenuHandler } from '../menu-handlers';

export interface TreeContextMenu<T> {
  menu: ReactElement | null;
  onContextMenu: TreeMenuHandler<T>;

  /** While open, lets the owner dismiss stale actions and restore tree focus. */
  dismiss?: () => void;
}

export const useTreeContextMenu = <T,>(
  getItems: GetMenuItemsFn<T>,
): TreeContextMenu<T> => {
  const [menu, setMenu] = useState<MenuAnchor & { items: TreeMenuItems }>();

  const dismiss = useCallback(() => {
    setMenu(undefined);
    menu?.returnFocus();
  }, [menu]);

  return {
    onContextMenu: (node, selection, anchor): void => {
      const items = getItems(node, selection);
      setMenu(items.length ? { ...anchor, items } : undefined);
    },
    dismiss: menu ? dismiss : undefined,
    menu: menu ? (
      <ContextMenu {...menu} onClose={() => setMenu(undefined)} />
    ) : null,
  };
};
