import { useSyncExternalStore } from 'react';
import type { Project } from '../../project';
import { useStore } from './use-store';

/**
 * Return a primitive or a stable reference. A fresh array or object on each
 * read can trigger a render loop. Derive those values with useMemo instead.
 */
export function useProject<T>(select: (project: Project) => T): T {
  const { editor } = useStore();
  return useSyncExternalStore(editor.subscribe, () =>
    select(editor.getSnapshot()),
  );
}
