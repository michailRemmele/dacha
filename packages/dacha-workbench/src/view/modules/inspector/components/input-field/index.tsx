import {
  createContext,
  useCallback,
  useState,
  useRef,
  type FC,
  type HTMLProps,
} from 'react';
import isEqual from 'lodash.isequal';

import type { WidgetField } from '../../../../../editor/widget-fields';

export const ResetDraftContext = createContext<(() => void) | undefined>(
  undefined,
);

interface ControlProps extends Omit<
  HTMLProps<HTMLElement>,
  'onBlur' | 'onChange'
> {
  /** Receive the current value when the input loses focus. */
  onBlur?: (value: unknown) => void;
  /** Observe changes to the draft before validation. */
  onChange?: (value: unknown) => void;
  /** Receive a changed value after a successful commit. */
  onAccept?: (value: unknown) => void;
  /** Return false to discard the draft and restore the original value. */
  validate?: (value: unknown) => boolean;
  /** Control that receives `value`, `onChange`, `onAccept` and `onBlur`. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: FC<any>;
  [key: string]: unknown;
}

/** @inline */
export interface InputFieldProps extends ControlProps {
  /** The field to read and update. */
  field: WidgetField;
  /** Handle an accepted change yourself. Defaults to `field.set`. */
  commit?: (value: unknown) => void;
}

/**
 * Bind a control to one field. The binding keeps a draft as the control
 * calls `onChange`. When the control calls `onAccept`, the binding validates
 * the draft and writes it only if the value changed.
 *
 * Use {@link FieldRow} for a label and Revert action. To keep the field out of
 * the generated form, use the [`data` field type](/game-code/inspector-fields/#choosing-the-widget)
 * and set `initialValue`.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { InputField, RangeInput, type WidgetProps } from 'dacha-workbench';
 *
 * const Volume = ({ fields }: WidgetProps) => (
 *   <InputField
 *     field={fields.get('volume')}
 *     component={RangeInput}
 *     aria-label="Volume"
 *     min={0}
 *     max={100}
 *     step={1}
 *   />
 * );
 * ```
 *
 * @function
 * @category Fields & Project
 */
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

  const resetDraft = useCallback(() => {
    valueRef.current = initialValue;
    setValue(initialValue);
  }, [initialValue]);

  const [previous, setPrevious] = useState(initialValue);
  if (!Object.is(previous, initialValue)) {
    setPrevious(initialValue);
    resetDraft();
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
      resetDraft();
      return;
    }

    if (!isEqual(valueRef.current, initialValue)) {
      commit(valueRef.current);
      onAccept(valueRef.current);
    }
  }, [onAccept, commit, initialValue, resetDraft, validate]);

  return (
    <ResetDraftContext.Provider value={resetDraft}>
      <InputComponent
        value={value}
        onBlur={handleBlur}
        onChange={handleChange}
        onAccept={handleAccept}
        {...props}
      />
    </ResetDraftContext.Provider>
  );
};
