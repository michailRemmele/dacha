import type { FC } from 'react';

import type { ColorInputProps } from '../../../../../types/inputs';
import { ColorPicker } from '../../../../components';
import { useActiveInput } from '../../hooks/use-active-input';
import { Labelled, type LabelledProps } from '../labelled';

/**
 * Pick a CSS color. `onChange` reports the color as you adjust it.
 * Closing the picker triggers `onAccept`.
 *
 * @function
 * @category Inputs & Layout
 */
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

/**
 * Show a {@link ColorInput} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledColorInput: FC<
  ColorInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <ColorInput {...props} />
  </Labelled>
);
