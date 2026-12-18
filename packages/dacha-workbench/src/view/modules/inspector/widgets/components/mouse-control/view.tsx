import { useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { NewItemTracker } from '../../../components/new-item-tracker';

import { InputBind } from './input-bind';

import * as styles from './mouse-control.module.css';

export interface EventOption {
  title: string;
  value: string;
}

export interface InputEventBind {
  id: string;
  event: string;
  button?: number;
  eventType: string;
  attrs: unknown[];
}

export type InputEventBindings = Record<string, Omit<InputEventBind, 'event'>>;

const options = [
  'mousedown',
  'mouseup',
  'mousemove',
  'click',
  'contextmenu',
  'dblclick',
  'mouseenter',
  'mouseleave',
].map((value) => ({ title: value, value }));

export const MouseControlWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();
  const bindings = fields.get('inputEventBindings');
  const inputEventBindings = bindings.value as InputEventBind[];
  const selectedOptions = useMemo(
    () =>
      inputEventBindings.map((inputEventBinding) => inputEventBinding.event),
    [inputEventBindings],
  );

  const handleAddNewBind = useCallback(() => {
    const inputEvent = options.find(
      (option) => !selectedOptions.includes(option.value),
    )?.value as string;

    const inputBind: InputEventBind = {
      id: uuid(),
      event: inputEvent,
      eventType: '',
      attrs: [],
    };
    if (inputEvent === 'mousedown' || inputEvent === 'mouseup') {
      inputBind.button = 0;
    }
    bindings.append(inputBind);
  }, [bindings, selectedOptions, options]);

  return (
    <div>
      <ul className={styles.eventList}>
        <NewItemTracker>
          {inputEventBindings.map((inputEventBind, index) => (
            <li key={inputEventBind.id}>
              <InputBind
                bindings={bindings}
                id={inputEventBind.id}
                value={inputEventBind.event}
                eventType={inputEventBind.eventType}
                order={index}
                options={options}
                selectedOptions={selectedOptions}
              />
            </li>
          ))}
        </NewItemTracker>
      </ul>
      <Button
        className={styles.button}
        onClick={handleAddNewBind}
        disabled={selectedOptions.length === options.length}
      >
        {t('components.mouseControl.bind.addNew.title')}
      </Button>
    </div>
  );
};
