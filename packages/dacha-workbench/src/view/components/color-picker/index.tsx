import { useCallback, useEffect, useState } from 'react';
import type { FC } from 'react';
import { ColorPicker as ColorPickerAntd } from 'antd';
import type { ColorPickerProps as ColorPickerAntdProps } from 'antd';

import { useBlockUndoRedo } from '../../hooks/use-block-undo-redo';

const CLOSE_CODES = ['Escape', 'Enter'];

interface ColorPickerProps extends Omit<
  ColorPickerAntdProps,
  'onChange' | 'value'
> {
  onChange?: (value: string) => void;
  value: string | undefined;
}

export const ColorPicker: FC<ColorPickerProps> = ({
  onChange,
  onOpenChange,
  value,
  ...props
}) => {
  const [open, setOpen] = useState(false);
  useBlockUndoRedo(open);

  const handleChange = useCallback<Required<ColorPickerAntdProps>['onChange']>(
    (_color, css) => {
      onChange?.(css);
    },
    [onChange],
  );

  const handleOpenChange = useCallback(
    (visible: boolean) => {
      setOpen(visible);
      onOpenChange?.(visible);
    },
    [onOpenChange],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleClose = (event: KeyboardEvent): void => {
      if (CLOSE_CODES.includes(event.code)) {
        handleOpenChange(false);
      }
    };

    window.addEventListener('keydown', handleClose);

    return (): void => window.removeEventListener('keydown', handleClose);
  }, [open, handleOpenChange]);

  return (
    <ColorPickerAntd
      onChange={handleChange}
      onOpenChange={handleOpenChange}
      arrow={false}
      open={open}
      value={value ?? null}
      {...props}
    />
  );
};
