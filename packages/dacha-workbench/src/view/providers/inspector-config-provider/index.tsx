import { useMemo, type PropsWithChildren, type ReactElement } from 'react';

import { createActorConfigView } from '../../../actor-config';
import type { ActorRef } from '../../../project';
import { useStore } from '../../hooks/use-store';

import { InspectorConfigContext } from './context';

export const InspectorConfigProvider = ({
  actor,
  path,
  children,
}: PropsWithChildren<{ actor?: ActorRef; path?: string[] }>): ReactElement => {
  const store = useStore();
  const config = useMemo(
    () => createActorConfigView((key) => store.get(key), actor, path),
    [store, actor, path],
  );
  return (
    <InspectorConfigContext.Provider value={config}>
      {children}
    </InspectorConfigContext.Provider>
  );
};
