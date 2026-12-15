import { findIndexByKey } from '../utils/get-by-path';
import type { Data, DataValue, DataObjectValue } from './types';

// Writes `value` under `key` of an array or an object. In an array only an
// existing item is replaced. Returns whether anything changed.
export const setByKey = (
  container: DataValue | Data,
  key: string,
  value: DataValue,
): boolean => {
  if (Array.isArray(container)) {
    const index = findIndexByKey(container, key);
    if (index === -1) {
      return false;
    }
    container[index] = value;
    return true;
  }
  if (typeof container === 'object' && container !== null) {
    Object.defineProperty(container, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
    return true;
  }
  return false;
};

// Removes `key` from an array or an object. Returns whether anything changed.
export const deleteByKey = (
  container: DataValue | Data | undefined,
  key: string,
): boolean => {
  if (Array.isArray(container)) {
    const index = findIndexByKey(container, key);
    if (index === -1) {
      return false;
    }
    container.splice(index, 1);
    return true;
  }
  if (
    typeof container === 'object' &&
    container !== null &&
    Object.hasOwn(container, key)
  ) {
    delete (container as Data)[key];
    return true;
  }
  return false;
};

export function copyBranch(
  data: Data,
  path: readonly string[],
): {
  root: Data;
  target: DataValue | Data | undefined;
} {
  const root = { ...data };
  return { root, target: getImmutable(root, path) };
}

export const getImmutable = (
  data: DataValue | Data,
  path: readonly string[],
  parent?: DataObjectValue | DataValue[] | Data,
  parentKey?: string | number,
  index = 0,
): DataValue | Data | undefined => {
  let copyData = data;
  const key = path[index];

  if (parent !== undefined && parentKey !== undefined) {
    if (Array.isArray(data)) {
      (parent as Data)[parentKey] = [...data];
    } else if (typeof data === 'object' && data !== null) {
      (parent as Data)[parentKey] = { ...(data as DataObjectValue) };
    }

    copyData = (parent as Data)[parentKey] as DataValue | Data;
  }

  if (index === path.length) {
    return copyData;
  }

  if (Array.isArray(copyData)) {
    const nodeIndex = findIndexByKey(copyData, key);

    if (nodeIndex !== -1) {
      return getImmutable(
        copyData[nodeIndex],
        path,
        copyData,
        nodeIndex,
        index + 1,
      );
    }
  } else if (
    typeof copyData === 'object' &&
    copyData !== null &&
    Object.hasOwn(copyData, key)
  ) {
    return getImmutable(copyData[key], path, copyData, key, index + 1);
  }

  return undefined;
};

export const getCommonPath = (paths: string[][]): string[] => {
  const commonPath: string[] = [];

  if (!paths.length) {
    return commonPath;
  }

  for (let i = 0; i < paths[0].length; i += 1) {
    const segment = paths[0][i];
    if (paths.every((path) => path[i] === segment)) {
      commonPath.push(segment);
    } else {
      break;
    }
  }
  return commonPath;
};
