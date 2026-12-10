import type { ActorConfig, ResolvedActorConfig, TemplateConfig } from 'dacha';
import type { CommanderStore } from '../store';
import type { CommandPayload } from '../store/types';
import { getByPath } from '../utils/get-by-path';
import { getActorRootPath } from '../utils/entity-paths/actor-path';
import { findOwner } from '../utils/entity-paths/find-owner';
import { resolveAuthoringRoot } from '../utils/get-template-resolver';
import { includesArray } from '../utils/includes-array';
import { translateActorCommand } from './translate-command';

export interface ActorConfigView {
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
  let root: ActorConfig | undefined;
  let templates: TemplateConfig[] | undefined;
  let resolved: ResolvedActorConfig | undefined;
  const read = (requested: string[]): unknown => {
    const current = store.get(rootPath) as ActorConfig | undefined;
    if (!current) {
      return undefined;
    }
    const sources = store.get(['templates']) as TemplateConfig[] | undefined;
    if (current !== root || sources !== templates) {
      root = current;
      templates = sources;
      resolved = resolveAuthoringRoot(sources, current, rootPath);
    }
    return getByPath(resolved, requested.slice(rootPath.length));
  };
  return {
    get: (requested): unknown =>
      includesArray(requested, path) ? read(requested) : store.get(requested),
    toStoreCommands: (command): CommandPayload[] => {
      const selected = read(path) as ResolvedActorConfig | undefined;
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
