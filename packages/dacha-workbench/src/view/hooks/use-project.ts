import { useSyncExternalStore } from 'react';
import type { Project } from '../../project';
import { useStore } from './use-store';

// Select an existing value from the snapshot so unchanged branches stay stable.
export function useProject<T>(select: (project: Project) => T): T {
  const { editor } = useStore();
  return useSyncExternalStore(editor.subscribe, () =>
    select(editor.getSnapshot()),
  );
}
