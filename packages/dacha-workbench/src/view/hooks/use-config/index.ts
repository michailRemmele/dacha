import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { useInspectorConfig } from '../use-inspector-config';
import { useStore } from '../use-store';

const unsubscribeNothing = (): void => {};

export const useConfig = (path?: string[] | string): unknown => {
  const { get } = useInspectorConfig();
  const store = useStore();
  const parsedPath = useMemo(() => {
    if (!path) {
      return undefined;
    }
    return Array.isArray(path) ? path : path.split('.');
  }, [path]);
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!parsedPath) {
        return unsubscribeNothing;
      }
      return store.subscribe(notify);
    },
    [store, parsedPath],
  );

  const getSnapshot = (): unknown => {
    return parsedPath ? get(parsedPath) : undefined;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
