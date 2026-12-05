import { useMemo, type PropsWithChildren, type ReactElement } from 'react';
import type { ActorConfig, TemplateConfig } from 'dacha';

import { getByPath } from '../../../utils/get-by-path';
import { getTemplateResolver } from '../../../utils/get-template-resolver';
import { getActorRootPath } from '../../../utils/entity-paths/actor-path';
import { includesArray } from '../../../utils/includes-array';
import { useConfig } from '../../hooks/use-config';
import { ConfigReaderContext } from './context';

export const InspectorConfigProvider = ({
  path,
  children,
}: PropsWithChildren<{ path?: string[] }>): ReactElement => {
  const rootPath = useMemo(() => getActorRootPath(path), [path]);
  const root = useConfig(rootPath) as ActorConfig | undefined;
  const templates = useConfig(rootPath && 'templates') as
    TemplateConfig[] | undefined;

  const reader = useMemo(() => {
    if (!root || !rootPath || !path) return undefined;
    const resolved = getTemplateResolver(templates).resolve(root);
    return {
      handles: (requested: string[]): boolean => includesArray(requested, path),
      get: (requested: string[]): unknown =>
        getByPath(resolved, requested.slice(rootPath.length)),
    };
  }, [root, rootPath, templates, path]);

  return (
    <ConfigReaderContext.Provider value={reader}>
      {children}
    </ConfigReaderContext.Provider>
  );
};
