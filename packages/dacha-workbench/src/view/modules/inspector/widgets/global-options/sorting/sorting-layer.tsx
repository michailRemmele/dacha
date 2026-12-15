import { useMemo, useCallback, FC, ReactElement } from 'react';
import { TrashBin } from '@gravity-ui/icons';
import { Icon, IconButton } from '../../../../../components';

import { Field } from '../../../components/field';
import { useStore } from '../../../../../hooks';

import * as styles from './sorting.module.css';
import { LAYERS_PATH } from './consts';

export interface SortingLayerProps {
  id: string;
  expandExtra: ReactElement;
}

export const SortingLayer: FC<SortingLayerProps> = ({ id, expandExtra }) => {
  const { editor } = useStore();

  const layerPath = useMemo(() => LAYERS_PATH.concat(`id:${id}`), [id]);

  const handleDeleteBind = useCallback(() => {
    editor.execute((project) =>
      project.settings.removeItem('sorting', 'layers', id),
    );
  }, [editor, id]);

  return (
    <div className={styles.layer}>
      {expandExtra}

      <div className={styles.fieldWrapper}>
        <Field name="name" type="string" path={layerPath} />
      </div>

      <IconButton
        className={styles.removeButton}
        icon={<Icon icon={<TrashBin />} />}
        onClick={handleDeleteBind}
      />
    </div>
  );
};
