import { useRef, useState, type FC } from 'react';
import { ConfigProvider, Dropdown, type MenuProps } from 'antd';
import { Ellipsis } from '@gravity-ui/icons';

import { Icon, IconButton } from '../../../../components';

import * as styles from './collapse-panel.module.css';

const menuConfig = {
  styles: {
    list: { margin: 0, minWidth: 176 },
    itemTitle: { color: 'var(--ant-color-text-secondary)' },
  },
};

interface PanelMenuButtonProps {
  label: string;
  getItems: () => MenuProps['items'];
}

export const PanelMenuButton: FC<PanelMenuButtonProps> = ({
  label,
  getItems,
}) => {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const handleKeyDown: MenuProps['onKeyDown'] = (event) => {
    if (event.key === 'Escape') {
      button.current?.focus();
    }
  };

  const handleClick = (): void => {
    // Reverting the last override removes the button.
    button.current?.closest<HTMLElement>(`.${styles.header}`)?.focus();
  };

  return (
    <ConfigProvider menu={menuConfig}>
      <Dropdown
        autoFocus
        trigger={['click']}
        placement="bottomRight"
        onOpenChange={setOpen}
        menu={{
          className: styles.overrideMenu,
          items: open ? getItems() : [],
          onKeyDown: handleKeyDown,
          onClick: handleClick,
        }}
      >
        <IconButton
          ref={button}
          className={styles.action}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          icon={<Icon icon={<Ellipsis />} />}
        />
      </Dropdown>
    </ConfigProvider>
  );
};
