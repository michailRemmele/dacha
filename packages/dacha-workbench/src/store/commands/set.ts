import { Command } from './command';
import type { DataValue } from '../types';

interface SetCommandOptions {
  path: string[];
  value: DataValue;
}

export class SetCmd extends Command {
  execute({ path, value }: SetCommandOptions): () => void {
    const oldValue = this.store.get(path) as DataValue;
    const parent = this.store.get(path.slice(0, -1));
    const key = path.at(-1);
    const createsKey =
      key !== undefined &&
      parent !== null &&
      typeof parent === 'object' &&
      !Array.isArray(parent) &&
      !Object.hasOwn(parent, key);
    this.store.set(path, value);

    return () => {
      if (createsKey) this.store.delete(path);
      else this.store.set(path, oldValue);
    };
  }
}
