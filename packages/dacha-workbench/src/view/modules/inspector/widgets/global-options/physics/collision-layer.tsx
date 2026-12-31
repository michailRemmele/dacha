import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { TrashBin, Copy } from '@gravity-ui/icons';

import type { Fields } from '../../../../../../editor/widget-fields';
import { Icon, IconButton } from '../../../../../components';

import { Field } from '../../../components/field';

import * as styles from './physics.module.css';

export interface CollisionLayerFieldProps {
  fields: Fields;
  id: string;
  index: number;
  onDelete: (id: string) => void;
}

export const CollisionLayerField: FC<CollisionLayerFieldProps> = ({
  fields,
  id,
  index,
  onDelete,
}) => {
  const { t } = useTranslation();

  const handleCopyId = useCallback(() => {
    void navigator.clipboard.writeText(id);
  }, [id]);

  return (
    <div className={styles.layer}>
      <div className={styles.fieldWrapper}>
        <Field
          name="name"
          description="The name shown in the Collider layer list. Renaming a layer keeps its ID and collision settings."
          type="string"
          label={t('globalOptions.physics.collisionLayers.name.title', {
            index,
          })}
          fields={fields}
        />
      </div>

      <IconButton
        className={styles.fieldButton}
        icon={<Icon icon={<Copy />} />}
        onClick={handleCopyId}
        title={t('globalOptions.physics.collisionLayers.copy.title')}
      />

      <IconButton
        className={styles.fieldButton}
        icon={<Icon icon={<TrashBin />} />}
        onClick={() => onDelete(id)}
        title={t('globalOptions.physics.collisionLayers.delete.title')}
      />
    </div>
  );
};
