import { FC, ReactElement } from 'react';
import { TrashBin } from '@gravity-ui/icons';

import type { WidgetField } from '../../../../../../editor/widget-fields';
import { Icon, IconButton } from '../../../../../components';

import { Field } from '../../../components/field';

import * as styles from './sorting.module.css';

export interface SortingLayerProps {
  list: WidgetField;
  id: string;
  expandExtra: ReactElement;
}

export const SortingLayer: FC<SortingLayerProps> = ({
  list,
  id,
  expandExtra,
}) => {
  const fields = list.item(id);
  const handleDeleteLayer = (): void => list.remove(id);

  return (
    <div className={styles.layer}>
      {expandExtra}

      <div className={styles.fieldWrapper}>
        <Field
          name="name"
          type="string"
          description="Use this name in a component’s Sorting Layer field. If you rename the layer, update the components that use it."
          fields={fields}
        />
      </div>

      <IconButton
        className={styles.removeButton}
        icon={<Icon icon={<TrashBin />} />}
        onClick={handleDeleteLayer}
      />
    </div>
  );
};
