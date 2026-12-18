import { useCallback, useState, useRef, FC, HTMLProps } from 'react';
import isEqual from 'lodash.isequal';

import type { WidgetField } from '../../../../../project/fields';

interface ControlProps extends Omit<
  HTMLProps<HTMLElement>,
  'onBlur' | 'onChange'
> {
  onBlur?: (value: unknown) => void;
  onChange?: (value: unknown) => void;
  onAccept?: (value: unknown) => void;
  validate?: (value: unknown) => boolean;
  // comment: Allow to pass any component to InputField
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: FC<any>;
  [key: string]: unknown;
}

export interface InputFieldProps extends ControlProps {
  field: WidgetField;
  commit?: (value: unknown) => void;
}

export const InputField: FC<InputFieldProps> = ({
  field,
  commit = field.set,
  ...props
}) => <FieldControl {...props} initialValue={field.value} commit={commit} />;

export const FieldControl: FC<
  ControlProps & { initialValue: unknown; commit: (value: unknown) => void }
> = ({
  component,
  initialValue,
  commit,
  onBlur = (): void => void 0,
  onChange = (): void => void 0,
  onAccept = (): void => void 0,
  validate,
  ...props
}) => {
  const valueRef = useRef(initialValue);
  const [value, setValue] = useState(initialValue);

  const InputComponent = component;

  const [previous, setPrevious] = useState(initialValue);
  if (!Object.is(previous, initialValue)) {
    setPrevious(initialValue);
    valueRef.current = initialValue;
    setValue(initialValue);
  }

  const handleBlur = useCallback(() => {
    onBlur(valueRef.current);
  }, [onBlur]);

  const handleChange = useCallback(
    (newValue: unknown) => {
      valueRef.current = newValue;
      setValue(newValue);
      onChange(newValue);
    },
    [onChange],
  );

  const handleAccept = useCallback(() => {
    if (validate && !validate(valueRef.current)) {
      valueRef.current = initialValue;
      setValue(initialValue);
      return;
    }

    if (!isEqual(valueRef.current, initialValue)) {
      commit(valueRef.current);
      onAccept(valueRef.current);
    }
  }, [onAccept, commit, initialValue, validate]);

  return (
    <InputComponent
      value={value}
      onBlur={handleBlur}
      onChange={handleChange}
      onAccept={handleAccept}
      {...props}
    />
  );
};
