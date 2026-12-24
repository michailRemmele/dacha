import { includesArray } from './includes-array';

/** Keep the first entry at each path and discard entries below it. */
export function filterNestedEntries<T>(
  entries: readonly T[],
  getPath: (entry: T) => string[],
): T[] {
  const sorted = entries
    .slice()
    .sort((a, b) => getPath(a).length - getPath(b).length);
  const roots: T[] = [];

  for (const entry of sorted) {
    const path = getPath(entry);
    if (!roots.some((parent) => includesArray(path, getPath(parent)))) {
      roots.push(entry);
    }
  }

  return roots;
}

export function filterNestedPaths(paths: string[][]): string[][] {
  return filterNestedEntries(paths, (path) => path);
}
