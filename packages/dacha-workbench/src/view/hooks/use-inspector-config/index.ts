import { useContext, useMemo } from 'react';

import {
  InspectorConfigContext,
  type InspectorConfig,
} from '../../providers/inspector-config-provider/context';
import { useStore } from '../use-store';

export const useInspectorConfig = (): InspectorConfig => {
  const config = useContext(InspectorConfigContext);
  const store = useStore();
  return useMemo<InspectorConfig>(
    () =>
      config ?? {
        get: (path) => store.get(path),
        toStoreCommands: (command) => [command],
      },
    [config, store],
  );
};
