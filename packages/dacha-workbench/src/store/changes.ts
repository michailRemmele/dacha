import isEqual from 'lodash.isequal';
import { findIndexByKey, getByPath } from '../utils/get-by-path';
import type { Data, DataValue } from './types';
import { deleteByKey, copyBranch, setByKey } from './utils';

type Path = readonly string[];
export type Change = (state: WritableState) => Change | undefined;

export function freezeTree<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) {
      freezeTree(child);
    }
    Object.freeze(value);
  }
  return value;
}

function fail(operation: string, path: Path): never {
  throw new Error(`${operation} failed at ${JSON.stringify(path)}`);
}

export class WritableState {
  constructor(public root: Data) {}

  find(path: Path): DataValue | undefined {
    return getByPath(this.root, path) as DataValue | undefined;
  }

  list(path: Path, operation: string): DataValue[] {
    const value = this.find(path);
    if (!Array.isArray(value)) {
      fail(operation, path);
    }
    return value;
  }

  edit(
    path: Path,
    operation: string,
    update: (container: Data | DataValue[]) => void,
  ): void {
    const { root, target: container } = copyBranch(this.root, path);
    if (typeof container !== 'object' || container === null) {
      fail(operation, path);
    }
    update(container);
    this.root = freezeTree(root);
  }
}

export function set(path: Path, value: DataValue): Change {
  return (state) => {
    const previous = state.find(path);
    if (isEqual(previous, value)) {
      return;
    }
    const key = path.at(-1);
    if (key === undefined) {
      fail('Set', path);
    }
    state.edit(path.slice(0, -1), 'Set', (parent) => {
      if (!setByKey(parent, key, value)) {
        fail('Set', path);
      }
      if (Array.isArray(parent) && findIndexByKey(parent, key) === -1) {
        fail('Set', path);
      }
    });
    return previous === undefined ? remove(path) : set(path, previous);
  };
}

export function ensure(path: Path, seed: DataValue): Change {
  return (state) => {
    if (state.find(path) !== undefined) {
      return;
    }
    const parent = state.find(path.slice(0, -1));
    const value = structuredClone(seed);
    if (Array.isArray(parent)) {
      insert(path, value, parent.length)(state);
    } else {
      set(path, value)(state);
    }
    return removeIfUnchanged(path, seed);
  };
}

function removeIfUnchanged(path: Path, seed: DataValue): Change {
  return (state) => {
    if (!isEqual(state.find(path), seed)) {
      return;
    }
    remove(path)(state);
    return ensure(path, seed);
  };
}

// A numeric key is positional. A field:value key follows the item across edits.
export function insert(path: Path, value: DataValue, index: number): Change {
  return (state) => {
    const key = path.at(-1);
    if (key === undefined || !Number.isInteger(index) || index < 0) {
      fail('Insert', path);
    }
    state.edit(path.slice(0, -1), 'Insert', (list) => {
      if (!Array.isArray(list) || index > list.length) {
        fail('Insert', path);
      }
      if (key.includes(':') && findIndexByKey(list, key) !== -1) {
        fail('Insert', path);
      }
      list.splice(index, 0, value);
      if (findIndexByKey(list, key) !== index) {
        fail('Insert', path);
      }
    });
    return remove(path);
  };
}

export function remove(path: Path): Change {
  return (state) => {
    const value = state.find(path);
    const key = path.at(-1);
    if (key === undefined || value === undefined) {
      fail('Remove', path);
    }
    const parentPath = path.slice(0, -1);
    const parent = state.find(parentPath);
    const inverse = Array.isArray(parent)
      ? insert(path, value, findIndexByKey(parent, key))
      : set(path, value);
    state.edit(parentPath, 'Remove', (container) => {
      if (!deleteByKey(container, key)) {
        fail('Remove', path);
      }
    });
    return inverse;
  };
}

interface Transfer {
  from: Path;
  to: Path;
  index: number;
}

// Indices refer to the final lists, after all selected items have been taken out.
function transfer(items: Transfer[]): Change {
  return (state) => {
    if (!items.length) {
      return;
    }
    const moves = items.map(({ from, to, index }) => {
      const key = from.at(-1);
      if (!key?.includes(':')) {
        fail('Move', from);
      }
      const source = state.list(from.slice(0, -1), 'Move');
      const original = findIndexByKey(source, key);
      if (original === -1) {
        fail('Move', from);
      }
      const inverse = { from: to, to: from, index: original };
      return { from, to, index, inverse, value: source[original] };
    });
    if (
      moves.every(
        ({ from, to, index, inverse }) =>
          index === inverse.index && isEqual(from, to),
      )
    ) {
      return;
    }
    for (const { from, value } of moves) {
      // Removing a descendant would invalidate an ancestor captured above.
      if (state.find(from) !== value) {
        fail('Move', from);
      }
      remove(from)(state);
    }
    moves.sort((a, b) => a.index - b.index);
    for (const { to, value, index } of moves) {
      insert(to, value, index)(state);
    }
    return transfer(moves.map((move) => move.inverse));
  };
}

export function move(
  paths: readonly Path[],
  destination: Path,
  index: number,
): Change {
  return transfer(
    paths.map((from, offset) => {
      const key = from.at(-1);
      if (!key?.includes(':')) {
        fail('Move', from);
      }
      return {
        from: [...from],
        to: [...destination, key],
        index: index + offset,
      };
    }),
  );
}
