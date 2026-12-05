import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react';

import { includesArray } from '../../../utils/includes-array';
import { ConfigReaderContext } from '../../providers/inspector-config-provider/context';
import { useStore } from '../use-store';

const unsubscribeNothing = (): void => {};

export const useConfig = (path?: string[] | string): unknown => {
  const reader = useContext(ConfigReaderContext);
  const store = useStore();
  const parsedPath = useMemo(() => {
    if (!path) return undefined;
    return Array.isArray(path) ? path : path.split('.');
  }, [path]);
  const source = parsedPath && reader?.handles(parsedPath) ? reader : store;
  const subscribe = useCallback(
    (notify: () => void) => {
      // The provider publishes a new reader through context when its source data changes.
      if (!parsedPath || source !== store) return unsubscribeNothing;
      return store.subscribe((updatedPath) => {
        if (
          includesArray(updatedPath, parsedPath) ||
          includesArray(parsedPath, updatedPath)
        ) {
          notify();
        }
      });
    },
    [store, parsedPath, source],
  );

  const getSnapshot = (): unknown => {
    return parsedPath ? source.get(parsedPath) : undefined;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
