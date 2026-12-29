import { createPortal } from 'react-dom';
import { Dropdown, type DropdownProps } from 'antd';
import type { FC } from 'react';

import * as styles from './context-popup.module.css';

export interface MenuAnchor {
  x: number;
  y: number;
  returnFocus: () => void;
}

interface ContextPopupProps extends Pick<
  DropdownProps,
  'menu' | 'popupRender' | 'autoFocus'
> {
  anchor: MenuAnchor;
  onClose: () => void;
}

/** Place a popup at a pointer or keyboard anchor and let Dropdown handle the window edges. */
export const ContextPopup: FC<ContextPopupProps> = ({
  anchor,
  onClose,
  ...props
}) =>
  createPortal(
    <Dropdown
      {...props}
      open
      trigger={['click']}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <span
        className={styles.anchor}
        style={{ left: anchor.x, top: anchor.y }}
      />
    </Dropdown>,
    document.body,
  );
