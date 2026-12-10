import isEqual from 'lodash.isequal';
import {
  ADD_VALUE,
  ADD_VALUES,
  DELETE,
  DELETE_BY_PATHS,
  SET,
} from '../command-types';
import { findIndexByKey, getByPath } from '../utils/get-by-path';
import type { CommandPayload } from '../store/types';

/** A no-op on an inherited field must keep it linked to future template edits. */
export function wouldChangeField(
  command: CommandPayload,
  effectiveValue: unknown,
  paths: string[][],
): boolean {
  const options = command.options as { value: unknown; values: unknown };
  const path = paths[0];
  const current = getByPath(effectiveValue, path);
  switch (command.command) {
    case DELETE:
    case DELETE_BY_PATHS:
      return paths.some((p) => getByPath(effectiveValue, p) !== undefined);
    case ADD_VALUE:
      return Array.isArray(current);
    case ADD_VALUES:
      return (
        Array.isArray(current) &&
        (!Array.isArray(options.values) || options.values.length > 0)
      );
    case SET: {
      if (isEqual(current, options.value)) {
        return false;
      }
      if (!path.length) {
        return true;
      }
      const parent = getByPath(effectiveValue, path.slice(0, -1));
      return Array.isArray(parent)
        ? findIndexByKey(parent, path.at(-1)!) !== -1
        : parent !== null && typeof parent === 'object';
    }
    default:
      return false;
  }
}
