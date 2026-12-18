import { useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { NewItemTracker } from '../../../components/new-item-tracker';

import * as styles from './keyboard-control.module.css';
import { InputBind } from './input-bind';
import type { InputEventBind } from './types';

export const KeyboardControlWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();
  const bindings = fields.get('inputEventBindings');
  const inputEventBindings = bindings.value as InputEventBind[];
  const addedKeys = useMemo(
    () =>
      inputEventBindings.map((inputBind) => ({
        id: inputBind.id,
        key: inputBind.key,
        eventType: inputBind.eventType,
      })),
    [inputEventBindings],
  );

  const handleAddNewBind = useCallback(() => {
    bindings.append({
      id: uuid(),
      key: '',
      pressed: true,
      keepEmit: false,
      eventType: '',
      attrs: [],
    });
  }, [bindings]);

  return (
    <div>
      <ul className={styles.eventList}>
        <NewItemTracker>
          {addedKeys.map(({ id, key, eventType }, index) => (
            <li key={id}>
              <InputBind
                bindings={bindings}
                id={id}
                inputKey={key}
                inputEventType={eventType}
                order={index}
              />
            </li>
          ))}
        </NewItemTracker>
      </ul>
      <Button className={styles.button} onClick={handleAddNewBind}>
        {t('components.keyboardControl.bind.addNew.title')}
      </Button>
    </div>
  );
};
