import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../utils/uuid';

import type { WidgetField } from '../../../../../editor/widget-fields';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';

import { NewItemTracker } from '../new-item-tracker';

import { Entry } from './entry';
import type { MultiFieldEntry } from './types';

import * as styles from './multi-field.module.css';

/** @inline */
interface MultiFieldProps {
  /** A list of entries with `id`, `name`, `type` and `value`. Give each entry a unique string ID. */
  field: WidgetField;
}

/**
 * Edit a list of named values. Each row has a type of `string`, `number`,
 * `boolean` or `array` (a list of strings). Users can add and remove rows.
 * For a list with your own row layout, use {@link SortableList}.
 *
 * @function
 * @category Inputs & Layout
 */
export const MultiField: FC<MultiFieldProps> = ({ field }) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);

  const values = field.value as MultiFieldEntry[];

  const handleAddField = useCallback(() => {
    field.append({
      id: uuid(),
      name: '',
      type: 'string',
      value: '',
    });
  }, [field]);

  return (
    <div className={styles.multiField}>
      {!values.length && (
        <div className={styles.noFields}>
          {t('inspector.multifield.noFields.title')}
        </div>
      )}
      <ul className={styles.fields}>
        <NewItemTracker>
          {values.map((entry, index) => (
            <li key={entry.id}>
              <Entry
                field={field}
                id={entry.id}
                type={entry.type}
                order={index}
              />
            </li>
          ))}
        </NewItemTracker>
      </ul>
      <Button className={styles.button} onClick={handleAddField}>
        {t('inspector.multifield.addNew.value.title')}
      </Button>
    </div>
  );
};
