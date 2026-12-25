import type { FC } from 'react';

import type { FileInputProps } from '../../../../../types/inputs';
import { FilePicker } from '../../../../components/file-picker';
import { useInputEditing } from '../../hooks/use-input-editing';
import { Labelled, type LabelledProps } from '../labelled';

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

export const LabelledFileInput: FC<
  FileInputProps & Omit<LabelledProps, 'children'>
> = ({ label, ...props }) => (
  <Labelled label={label}>
    <FileInput {...props} />
  </Labelled>
);
