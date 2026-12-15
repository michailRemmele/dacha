import type { Published } from '../project/types';
import type {
  ActorDefinition,
  ResolvedActorDefinition,
  TemplateDefinition,
} from 'dacha';
import type { CommanderStore } from '../store';
import type { CommandPayload } from '../store/types';
import { getByPath } from '../utils/get-by-path';
import { getActorRootPath } from '../utils/entity-paths/actor-path';
import { findOwner } from '../utils/entity-paths/find-owner';
import { resolveAuthoringRoot } from './resolve-root';
import { includesArray } from '../utils/includes-array';
import { translateActorCommand } from './translate-command';

export interface ActorConfigView {
  path?: string[];
  get(path: string[]): unknown;
  toStoreCommands(command: CommandPayload): CommandPayload[];
}

/** Reads effective actor data and translates edits to the corresponding saved config. */
export const createActorConfigView = (
  store: Pick<CommanderStore, 'get'>,
  path?: string[],
): ActorConfigView | undefined => {
  const rootPath = getActorRootPath(path);
  if (!path || !rootPath) {
    return undefined;
  }
  let root: ActorDefinition | undefined;
  let templates: TemplateDefinition[] | undefined;
  let resolved: Published<ResolvedActorDefinition> | undefined;
  const read = (requested: string[]): unknown => {
    const current = store.get(rootPath) as ActorDefinition | undefined;
    if (!current) {
      return undefined;
    }
    const sources = store.get(['templates']) as
      TemplateDefinition[] | undefined;
    if (current !== root || sources !== templates) {
      root = current;
      templates = sources;
      resolved = resolveAuthoringRoot(
        (key) => store.get(key),
        rootPath,
        current,
        sources,
      );
    }
    return getByPath(resolved, requested.slice(rootPath.length));
  };
  return {
    path,
    get: (requested): unknown =>
      includesArray(requested, path) ? read(requested) : store.get(requested),
    toStoreCommands: (command): CommandPayload[] => {
      const selected = read(path) as ResolvedActorDefinition | undefined;
      if (!selected || !root) {
        return [];
      }
      return translateActorCommand(
        command,
        findOwner(root, rootPath, path),
        path,
        selected,
      );
    },
  };
};
