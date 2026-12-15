import type { Draft } from '../../store/store';
import type { Published } from '../types';

export class Collection<T extends { name: string }> {
  constructor(
    private read: () => readonly Published<T>[],
    private key: (entry: Published<T>) => string,
    private draft?: Draft,
  ) {}

  get all(): readonly Published<T>[] {
    return this.read();
  }

  find(key: string): Published<T> | undefined {
    return this.all.find((entry) => this.key(entry) === key);
  }

  get(key: string): Published<T> {
    const lookup = (): Published<T> => {
      const entry = this.find(key);
      if (!entry) {
        throw new Error(`Missing declaration "${key}"`);
      }
      return entry;
    };
    return this.draft ? this.draft.guard(lookup) : lookup();
  }
}
