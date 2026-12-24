import isEqual from 'lodash.isequal';

export type ItemKey = string | number;

export function requireList(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected list');
  }
  return value;
}

/** A resolver may clone an unchanged array when a sibling field changes. */
export function resolveIndex(
  items: unknown[],
  key: ItemKey,
  snapshot: unknown,
): number {
  let index: number;
  if (typeof key === 'number') {
    if (!isEqual(items, snapshot)) {
      throw new Error('Stale list index');
    }
    index = key;
  } else {
    index = items.findIndex((item) => (item as { id?: string })?.id === key);
  }

  if (!Number.isInteger(index) || index < 0 || index >= items.length) {
    throw new Error('Missing list item ' + key);
  }
  return index;
}

export interface ListActions {
  /** Append to the current list. An absent list starts empty. */
  append(value: unknown): void;
  /** Resolve all keys against the same list before removing any rows. */
  remove(...keys: ItemKey[]): void;
  /** Move a row to the target row's original position. */
  move(from: ItemKey, to: ItemKey): void;
  /** Replace one entry in a positional list. */
  replace(index: number, value: unknown): void;
}

export function bindList(
  snapshot: unknown,
  update: (change: (current: unknown) => unknown[]) => void,
): ListActions {
  return {
    append(value): void {
      update((current) => [
        ...requireList(current === undefined ? [] : current),
        value,
      ]);
    },
    remove(...keys): void {
      update((current) => {
        const items = requireList(current);
        const indices = new Set(
          keys.map((key) => resolveIndex(items, key, snapshot)),
        );
        return items.filter((_, index) => !indices.has(index));
      });
    },
    move(from, to): void {
      update((current) => {
        const items = requireList(current);
        const start = resolveIndex(items, from, snapshot);
        const end = resolveIndex(items, to, snapshot);
        const next = items.slice();
        const [item] = next.splice(start, 1);
        next.splice(end, 0, item);
        return next;
      });
    },
    replace(index, value): void {
      update((current) => {
        const items = requireList(current);
        const next = items.slice();
        next[resolveIndex(items, index, snapshot)] = value;
        return next;
      });
    },
  };
}
