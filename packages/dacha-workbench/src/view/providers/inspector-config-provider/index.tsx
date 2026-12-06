import { useMemo, type PropsWithChildren, type ReactElement } from 'react';
import type { ActorConfig, ResolvedActorConfig, TemplateConfig } from 'dacha';

import { getByPath } from '../../../utils/get-by-path';
import { getTemplateResolver } from '../../../utils/get-template-resolver';
import { getActorRootPath } from '../../../utils/entity-paths/actor-path';
import { includesArray } from '../../../utils/includes-array';
import { useConfig } from '../../hooks/use-config';
import { useStore } from '../../hooks/use-store';
import { translateInspectorCommand } from './translate-inspector-command';
import type { Command } from '../../hooks/use-commander';
import { InspectorConfigContext, type InspectorConfig } from './context';

/** Lets widgets read the selected actor with inheritance and edit it through their usual paths. */
export const InspectorConfigProvider = ({
  path,
  children,
}: PropsWithChildren<{ path?: string[] }>): ReactElement => {
  const store = useStore();
  const rootPath = useMemo(() => getActorRootPath(path), [path]);
  const root = useConfig(rootPath) as ActorConfig | undefined;
  const templates = useConfig(rootPath && 'templates') as
    TemplateConfig[] | undefined;

  const config = useMemo<InspectorConfig | undefined>(() => {
    if (!root || !rootPath || !path) return undefined;
    let lastRoot = root;
    let lastTemplates = templates;
    let resolved = getTemplateResolver(templates).resolve(root);
    // A thunk may dispatch several edits before React renders again.
    const read = (requested: string[]): unknown => {
      const current = store.get(rootPath) as ActorConfig | undefined;
      if (!current) return undefined;
      const sources = store.get(['templates']) as TemplateConfig[] | undefined;
      if (current !== lastRoot || sources !== lastTemplates) {
        resolved = getTemplateResolver(sources).resolve(current);
        lastRoot = current;
        lastTemplates = sources;
      }
      return getByPath(resolved, requested.slice(rootPath.length));
    };
    return {
      get: (requested): unknown =>
        includesArray(requested, path) ? read(requested) : store.get(requested),
      toStoreCommands: (command: Command): Command[] => {
        const selected = read(path) as ResolvedActorConfig | undefined;
        return selected
          ? translateInspectorCommand(command, lastRoot, rootPath, path, selected)
          : [command];
      },
    };
  }, [root, rootPath, templates, path, store]);

  return (
    <InspectorConfigContext.Provider value={config}>
      {children}
    </InspectorConfigContext.Provider>
  );
};
