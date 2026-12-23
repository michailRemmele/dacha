import { createPortal } from 'react-dom';
import { Dropdown, type MenuProps } from 'antd';
import { useCallback, type FC } from 'react';

import * as styles from './context-menu.module.css';

export interface MenuAnchor {
  x: number;
  y: number;
  returnFocus: () => void;
}

interface ContextMenuProps extends MenuAnchor {
  items: MenuProps['items'];
  onClose: () => void;
}

export const ContextMenu: FC<ContextMenuProps> = ({
  x,
  y,
  items,
  onClose,
  returnFocus,
}) => {
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose],
  );

  const closeAndFocus = useCallback(() => {
    onClose();
    returnFocus();
  }, [onClose, returnFocus]);

  const handleKeyDown = useCallback<NonNullable<MenuProps['onKeyDown']>>(
    (event) => {
      if (event.key === 'Escape') {
        closeAndFocus();
      }
    },
    [closeAndFocus],
  );

  return createPortal(
    <Dropdown
      open
      autoFocus
      trigger={['click']}
      onOpenChange={handleOpenChange}
      menu={{
        items,
        onClick: closeAndFocus,
        onKeyDown: handleKeyDown,
        rootClassName: styles.menu,
      }}
    >
      <span
        style={{
          position: 'fixed',
          left: x,
          top: y,
          width: 1,
          height: 1,
          pointerEvents: 'none',
        }}
      />
    </Dropdown>,
    document.body,
  );
};
