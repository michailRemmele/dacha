import type { FC } from 'react';

import type { ColorInputProps } from '../../../../../types/inputs';
import { ColorPicker } from '../../../../components';
import { useActiveInput } from '../../hooks/use-active-input';
import { Labelled, type LabelledProps } from '../labelled';

export const ColorInput: FC<ColorInputProps> = ({
  onAccept,
  onChange,
  ...props
}) => {
  const draft = useActiveInput(onAccept);

  return (
    <ColorPicker
      onChange={(value) => {
        draft.start();
        onChange?.(value);
      }}
      onOpenChange={(open) => {
        if (!open) {
          draft.accept();
        }
      }}
      {...props}
    />
  );
};

export const LabelledColorInput: FC<
  ColorInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <ColorInput {...props} />
  </Labelled>
);
