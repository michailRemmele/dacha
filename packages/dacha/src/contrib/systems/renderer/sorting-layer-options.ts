import type { GetFieldOptionsFn } from '../../../engine/decorators';
import type { SortingLayer } from './types';

/**
 * Lists the sorting layer names from the project configuration, for the
 * `sortingLayer` field of drawable components.
 */
export const sortingLayerOptions: GetFieldOptionsFn = ({ globalOptions }) =>
  (
    (globalOptions.sorting?.layers as readonly SortingLayer[] | undefined) ?? []
  ).map((layer) => layer.name);
