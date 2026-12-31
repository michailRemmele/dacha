import type { HTMLProps, ReactNode } from 'react';
import type { Point } from 'dacha';

export interface InputProps extends Omit<
  HTMLProps<HTMLInputElement>,
  'size' | 'ref' | 'onChange'
> {
  value: string;
  onChange?: (value: string) => void;
  onAccept?: () => void;
}

export interface SelectOption<T = string | number> {
  title: string;
  value: T;
  disabled?: boolean;
}

export interface SelectProps extends Omit<InputProps, 'value' | 'onChange'> {
  options: readonly SelectOption[] | string[] | number[];
  value: string | null;
  onChange?: (value: string | null) => void;
  allowEmpty?: boolean;
  searchable?: boolean;
  labelRender?: () => ReactNode;
  size?: 'small' | 'middle' | 'large';
}

export interface MultiTextInputProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  value: string[];
  onChange?: (values: string[]) => void;
}

export interface MultiSelectProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  options: SelectOption[] | string[] | number[];
  value: string[];
  onChange?: (values: string[]) => void;
}

export interface NumberInputProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'max' | 'min' | 'defaultValue' | 'onInput'
> {
  value: number | undefined;
  onChange?: (value: number) => void;
}

export interface CheckboxProps extends Omit<InputProps, 'value' | 'onChange'> {
  value: boolean;
  onChange?: (value: boolean) => void;
}

export interface ColorInputProps extends Omit<
  InputProps,
  'defaultValue' | 'color'
> {
  defaultValue: string;
}

export interface FileInputProps extends InputProps {
  extensions?: string[];
}

export interface RangeInputProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'max' | 'min' | 'defaultValue' | 'step'
> {
  value: number;
  onChange?: (value: number) => void;
  min: number;
  max: number;
  step: number;
}

export interface VectorInputProps extends Omit<
  InputProps,
  'value' | 'onChange'
> {
  value: Point | undefined;
  /** Supplies the other axis on the first edit when the vector is absent. */
  initialValue?: Point;
  onChange?: (value: Point) => void;
}

export interface TextAreaProps extends Omit<
  HTMLProps<HTMLTextAreaElement>,
  'size' | 'ref' | 'onChange' | 'onResize'
> {
  value: string;
  onChange?: (value: string) => void;
  onAccept?: () => void;
}
