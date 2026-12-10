import { useMemo, type PropsWithChildren, type ReactElement } from 'react';
import { createActorConfigView } from '../../../actor-config';
import { getActorRootPath } from '../../../utils/entity-paths/actor-path';
import { useConfig } from '../../hooks/use-config';
import { useStore } from '../../hooks/use-store';
import { InspectorConfigContext } from './context';

/** Lets widgets read the selected actor with inheritance and edit it through their usual paths. */
export const InspectorConfigProvider = ({
  path,
  children,
}: PropsWithChildren<{ path?: string[] }>): ReactElement => {
  const store = useStore();
  const rootPath = useMemo(() => getActorRootPath(path), [path]);
  const root = useConfig(rootPath);
  const templates = useConfig(rootPath && 'templates');
  const config = useMemo(
    () => createActorConfigView(store, path),
    [store, path, root, templates],
  );

  return (
    <InspectorConfigContext.Provider value={config}>
      {children}
    </InspectorConfigContext.Provider>
  );
};
