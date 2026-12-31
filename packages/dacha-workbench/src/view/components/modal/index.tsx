import type { FC, ReactElement } from 'react';
import { Modal as AntdModal, ModalProps as AntdModalProps } from 'antd';

import {
  HotkeysScopeProvider,
  type HotkeysScope,
} from '../../providers/hotkeys-provider';

import * as styles from './modal.module.css';

const defaultStyles: AntdModalProps['styles'] = {
  container: {
    padding: 0,
    border: '1px solid var(--ant-color-border)',
    overflow: 'hidden',
  },
  close: {
    right: '5px',
    top: '5px',
    height: '20px',
    width: '20px',
  },
  header: {
    padding: '4px 8px',
    margin: 0,
    backgroundColor: 'var(--ant-color-bg-container)',
    borderBottom: '1px solid var(--ant-color-border)',
  },
};

const sizedClasses = {
  container: styles.container,
  header: styles.header,
  body: styles.body,
};

interface ModalProps {
  scope?: HotkeysScope;
  title: string;
  open: boolean;
  onCancel: () => void;
  width?: string | number;
  height?: string | number;
  maskClosable?: boolean;
  children: ReactElement | ReactElement[];
}

export const Modal: FC<ModalProps> = ({
  scope,
  title,
  open,
  onCancel,
  width,
  height,
  maskClosable,
  children,
}) => (
  <AntdModal
    styles={defaultStyles}
    className={height === undefined ? undefined : styles.sized}
    classNames={height === undefined ? undefined : sizedClasses}
    style={{ height }}
    mask={maskClosable === undefined ? undefined : { closable: maskClosable }}
    wrapClassName="modal"
    width={width}
    title={title}
    open={open}
    onCancel={onCancel}
    footer={null}
    centered
    destroyOnHidden
  >
    <HotkeysScopeProvider scope={scope}>{children}</HotkeysScopeProvider>
  </AntdModal>
);
