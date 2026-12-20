import type { Picker } from './picker';
import { OneDimensionalPicker } from './one-dimensional-picker';
import { TwoDimensionalPicker } from './two-dimensional-picker';

export const substatePickers: Record<'1D' | '2D', Picker> = {
  '1D': new OneDimensionalPicker(),
  '2D': new TwoDimensionalPicker(),
};
