import { findIndexByKey } from '../../utils/get-by-path';
import { Command } from './command';
import type { DataValue } from '../types';

interface DeleteCommandOptions {
  path: string[];
}

export class DeleteCmd extends Command {
  execute({ path }: DeleteCommandOptions): (() => void) | undefined {
    const key = path.at(-1);
    if (key === undefined) {
      return;
    }

    const parentPath = path.slice(0, -1);
    const parent = this.store.get(parentPath);
    if (Array.isArray(parent)) {
      const index = findIndexByKey(parent, key);
      if (index < 0) {
        return;
      }

      const removed = parent[index];
      this.store.delete(path);
      return () => {
        // Other history scopes may have edited the surviving siblings.
        const current = this.store.get(parentPath);
        if (Array.isArray(current)) {
          const restored = current.slice();
          restored.splice(index, 0, removed);
          this.store.set(parentPath, restored);
        }
      };
    }

    if (!parent || typeof parent !== 'object' || !Object.hasOwn(parent, key)) {
      return;
    }
    const removed = this.store.get(path) as DataValue;
    this.store.delete(path);
    return () => this.store.set(path, removed);
  }
}
