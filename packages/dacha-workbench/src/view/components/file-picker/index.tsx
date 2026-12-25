import { useRef, type FC, type KeyboardEventHandler } from 'react';
import { Input, Button, Space, ConfigProvider } from 'antd';
import { FolderOpen } from '@gravity-ui/icons';

import type { InputProps } from '../../../types/inputs';
import { Icon } from '../icon';

import * as styles from './file-picker.module.css';

const BUTTON_THEME = {
  components: {
    Button: { defaultColor: 'var(--ant-color-text-secondary)' },
  },
};

interface FilePickerProps extends InputProps {
  openDialog: () => Promise<string | undefined>;
  onPressEnter?: KeyboardEventHandler<HTMLInputElement>;
}

export const FilePicker: FC<FilePickerProps> = ({
  openDialog,
  value,
  onChange,
  onAccept,
  ...props
}) => {
  const currentValue = useRef(value);
  currentValue.current = value;

  const choosePath = async (): Promise<void> => {
    const path = await openDialog();

    // The native dialog can stay open while the field changes.
    if (path !== undefined && currentValue.current === value) {
      onChange?.(path);
      onAccept?.();
    }
  };

  return (
    <Space.Compact className={styles.spaceCompact}>
      <Input
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        {...props}
      />
      <ConfigProvider theme={BUTTON_THEME}>
        <Button icon={<Icon icon={<FolderOpen />} />} onClick={choosePath} />
      </ConfigProvider>
    </Space.Compact>
  );
};
