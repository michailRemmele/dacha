import type { FC } from 'react';
import type { MenuProps } from 'antd';

import { ContextPopup, type MenuAnchor } from '../context-popup';

import * as styles from './context-menu.module.css';

interface ContextMenuProps {
  anchor: MenuAnchor;
  items: MenuProps['items'];
  onClose: () => void;
}

export const ContextMenu: FC<ContextMenuProps> = ({
  anchor,
  items,
  onClose,
}) => {
  const closeAndFocus = (): void => {
    onClose();
    anchor.returnFocus();
  };

  return (
    <ContextPopup
      anchor={anchor}
      autoFocus
      onClose={onClose}
      menu={{
        items,
        onClick: closeAndFocus,
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            closeAndFocus();
          }
        },
        rootClassName: styles.menu,
      }}
    />
  );
};
