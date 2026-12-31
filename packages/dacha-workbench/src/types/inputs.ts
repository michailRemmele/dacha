import type { HTMLProps, ReactNode } from 'react';
import type { Point } from 'dacha';

/** @inline */
export interface InputProps extends Omit<
  HTMLProps<HTMLInputElement>,
  'size' | 'ref' | 'onChange'
> {
  /** Current value to display. */
  value: string;
  /** Receive the new value when the user changes it. */
  onChange?: (value: string) => void;
  /** Called when the user finishes editing. Use `onChange` to track the value. */
  onAccept?: () => void;
}

/** @inline */
export interface SelectOption<T = string | number> {
  /** Text shown in the menu. */
  title: string;
  /** Value returned when selected. */
  value: T;
  /** Show the option without allowing selection. */
  disabled?: boolean;
}

/** @inline */
export interface SelectProps extends Omit<InputProps, 'value' | 'onChange'> {
  /** Choices as plain values or objects with a title and value. */
  options: readonly SelectOption[] | string[] | number[];
  /** Selected value, or null for no selection. */
  value: string | null;
  /** Receive the selected value or null when cleared. */
  onChange?: (value: string | null) => void;
  /** Add a choice that clears the selection. This reserves the empty string. */
  allowEmpty?: boolean;
  /** Let users filter options by their displayed text. */
  searchable?: boolean;
  /** Customize how the selected option appears in the closed control. */
  labelRender?: () => ReactNode;
  /** Control size. */
  size?: 'small' | 'middle' | 'large';
}

/** @inline */
export interface MultiTextInputProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  /** Current tags. */
  value: string[];
  /** Receive the full list after a tag is added or removed. */
  onChange?: (values: string[]) => void;
}

/** @inline */
export interface MultiSelectProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  /** Available choices. Use objects to show a title for each value. */
  options: SelectOption[] | string[] | number[];
  /** Selected values. */
  value: string[];
  /** Receive the full selection after each change. */
  onChange?: (values: string[]) => void;
}

/** @inline */
export interface NumberInputProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'max' | 'min' | 'defaultValue' | 'onInput'
> {
  /** Current number. Pass undefined for an empty input. */
  value: number | undefined;
  /** Receive the new value as the user types or steps through numbers. */
  onChange?: (value: number) => void;
}

/** @inline */
export interface CheckboxProps extends Omit<InputProps, 'value' | 'onChange'> {
  /** True when checked. */
  value: boolean;
  /** Receive the new checked state. */
  onChange?: (value: boolean) => void;
}

/** @inline */
export interface ColorInputProps extends Omit<
  InputProps,
  'defaultValue' | 'color'
> {
  /** Initial CSS color for the picker. */
  defaultValue: string;
}

/** @inline */
export interface FileInputProps extends InputProps {
  /** File extensions to show in the dialog, such as `['png', 'jpg']`. */
  extensions?: string[];
}

/** @inline */
export interface RangeInputProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'max' | 'min' | 'defaultValue' | 'step'
> {
  /** Current position on the slider. */
  value: number;
  /** Receive the number at each step. */
  onChange?: (value: number) => void;
  /** Lowest selectable number. */
  min: number;
  /** Highest selectable number. */
  max: number;
  /** Distance between adjacent values. */
  step: number;
}

/** @inline */
export interface VectorInputProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  /** Current coordinates. Pass undefined to show two empty inputs. */
  value: Point | undefined;
  /** Supplies the other axis on the first edit when the vector is absent. */
  initialValue?: Point;
  /** Receive both coordinates when either axis changes. */
  onChange?: (value: Point) => void;
}

/** @inline */
export interface TextAreaProps extends Omit<
  HTMLProps<HTMLTextAreaElement>,
  'size' | 'ref' | 'onChange' | 'onResize'
> {
  /** Current text, including line breaks. */
  value: string;
  /** Receive the full text as the user types. */
  onChange?: (value: string) => void;
  /** Called when the user leaves the input. */
  onAccept?: () => void;
}
