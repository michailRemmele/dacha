import type { FC } from 'react';

import type { FileInputProps } from '../../../../../types/inputs';
import { FilePicker } from '../../../../components/file-picker';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

/**
 * Type a path or choose a file in the Workbench dialog. Choosing a file
 * reports its path through `onChange` and then calls `onAccept`.
 *
 * @function
 * @category Inputs & Layout
 */
export const FileInput: FC<FileInputProps> = ({
  extensions,
  onAccept,
  onBlur,
  onKeyDown,
  ...props
}) => {
  const editing = useInputEditing({ onAccept, onBlur, onKeyDown });

  return (
    <FilePicker
      openDialog={() => window.electron.openAssetsDialog(extensions)}
      onAccept={onAccept}
      {...editing}
      {...props}
    />
  );
};

/**
 * Show a {@link FileInput} with a visible label.
 *
 * @function
 * @category Inputs & Layout
 */
export const LabelledFileInput: FC<
  FileInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <FileInput {...props} />
  </Labelled>
);
