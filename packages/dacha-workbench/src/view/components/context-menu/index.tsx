import { createPortal } from 'react-dom';
import { Dropdown, type MenuProps } from 'antd';
import { useCallback, type FC } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  items: MenuProps['items'];
  onClose: () => void;
  returnFocus: () => void;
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
      menu={{ items, onClick: closeAndFocus, onKeyDown: handleKeyDown }}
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
