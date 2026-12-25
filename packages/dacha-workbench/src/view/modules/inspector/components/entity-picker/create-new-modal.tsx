import { useCallback, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Typography } from 'antd';
import { File } from '@gravity-ui/icons';

import { LabelledTextInput } from '../text-input';
import { Labelled } from '../labelled';
import { LabelledCheckbox } from '../checkbox';
import { Icon, Modal } from '../../../../components';
import { FilePicker } from '../../../../components/file-picker';
import { toKebabCase } from '../../../../../utils/to-kebab-case';
import { persistentStorage } from '../../../../../persistent-storage';

import { getFileName, getFilePath, getDefaultDirectory } from './utils';
import * as styles from './entity-picker.module.css';

interface CreateNewModalProps {
  open: boolean;
  type: string;
  onClose: () => void;
  onCreate: (name: string, path: string) => void;
}

export const CreateNewModal: FC<CreateNewModalProps> = ({
  open,
  type,
  onClose,
  onCreate,
}) => {
  const { t } = useTranslation();

  const [baseDirectory, setBaseDirectory] = useState(() =>
    persistentStorage.get(
      `inspector.createNewModal.baseDirectory.${type}`,
      getDefaultDirectory(type),
    ),
  );
  const [subdirectory, setSubdirectory] = useState('');
  const [filename, setFilename] = useState('');
  const [name, setName] = useState('');
  const [customizePath, setCustomizePath] = useState(false);

  const handleCreate = useCallback(() => {
    onCreate(name, getFilePath(baseDirectory, subdirectory, filename));

    persistentStorage.set(
      `inspector.createNewModal.baseDirectory.${type}`,
      baseDirectory,
    );

    onClose();
  }, [onCreate, onClose, baseDirectory, subdirectory, filename, name]);

  const handleChangeName = useCallback(
    (value: string) => {
      setName(value);

      if (!customizePath) {
        setFilename(getFileName(value, type));
        setSubdirectory(toKebabCase(value));
      }
    },
    [customizePath, type],
  );

  const handleChangeCustomizePath = useCallback(
    (value: boolean) => {
      setCustomizePath(value);

      if (!value) {
        setFilename(getFileName(name, type));
        setSubdirectory(toKebabCase(name));
      }
    },
    [name, type],
  );

  return (
    <Modal
      title={t(`inspector.entityPicker.createNew.modal.${type}.title`)}
      open={open}
      onCancel={onClose}
      width={640}
    >
      <Typography.Text className={styles.header}>
        <Icon className={styles.headerIcon} icon={<File />} />
        {`${t('inspector.entityPicker.createNew.modal.field.path.label')} "${getFilePath(baseDirectory, subdirectory, filename)}"`}
      </Typography.Text>

      <div className={styles.modalContent}>
        <Labelled
          label={t(
            'inspector.entityPicker.createNew.modal.field.baseDirectory.label',
          )}
        >
          <FilePicker
            value={baseDirectory}
            onChange={setBaseDirectory}
            openDialog={window.electron.openPathSelectionDialog}
          />
        </Labelled>
        <LabelledTextInput
          label={t('inspector.entityPicker.createNew.modal.field.name.label')}
          value={name}
          onChange={handleChangeName}
        />
        <LabelledCheckbox
          label={t(
            'inspector.entityPicker.createNew.modal.field.customizePath.label',
          )}
          value={customizePath}
          onChange={handleChangeCustomizePath}
        />
        <LabelledTextInput
          label={t(
            'inspector.entityPicker.createNew.modal.field.subdirectory.label',
          )}
          value={subdirectory}
          onChange={setSubdirectory}
          disabled={!customizePath}
        />
        <LabelledTextInput
          label={t(
            'inspector.entityPicker.createNew.modal.field.filename.label',
          )}
          value={filename}
          onChange={setFilename}
          disabled={!customizePath}
        />
      </div>

      <div className={styles.modalFooter}>
        <Button className={styles.button} onClick={onClose}>
          {t('inspector.entityPicker.createNew.modal.button.cancel.label')}
        </Button>
        <Button className={styles.button} type="primary" onClick={handleCreate}>
          {t('inspector.entityPicker.createNew.modal.button.create.label')}
        </Button>
      </div>
    </Modal>
  );
};
