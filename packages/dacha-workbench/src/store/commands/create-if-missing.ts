import isEqual from 'lodash.isequal';
import { Command } from './command';
import type { DataValue } from '../types';
import { findIndexByKey } from '../../utils/get-by-path';

/** Inserts a missing value. Redo leaves an existing value in place. */
export class CreateIfMissingCmd extends Command {
  execute(options: {
    path: string[];
    value: DataValue;
  }): (() => void) | undefined {
    const { path, value } = options;
    const key = path.at(-1);
    if (key === undefined) return;
    const parentPath = path.slice(0, -1);
    const parent = this.store.get(parentPath);
    if (!parent || typeof parent !== 'object') return;
    if (Array.isArray(parent)) {
      // The path must still identify the inserted item on undo.
      const items = [...parent, value];
      if (findIndexByKey(items, key) !== parent.length) return;
      this.store.set(parentPath, items);
    } else {
      if (Object.hasOwn(parent, key)) return;
      this.store.set(path, value);
    }
    return () => {
      // A different history scope may have populated the new record.
      if (isEqual(this.store.get(path), value)) this.store.delete(path);
    };
  }
}
