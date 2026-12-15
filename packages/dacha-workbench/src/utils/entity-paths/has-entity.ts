import type { ActorDefinition, TemplateDefinition } from 'dacha';
import type { CommanderStore } from '../../store';
import { getByPath } from '../get-by-path';
import { resolveAuthoringRoot } from '../../actor-config/resolve-root';
import { getActorRootPath } from './actor-path';

export const hasEntity = (
  store: Pick<CommanderStore, 'get'>,
  path: string[],
): boolean => {
  // An inherited child can be selected even though its path exists only in the resolved tree.
  const root = getActorRootPath(path);
  const actor = root && (store.get(root) as ActorDefinition | undefined);
  if (!root || root.length === path.length) {
    return store.get(path) !== undefined;
  }
  if (!actor) {
    return false;
  }
  const templates = store.get(['templates']) as TemplateDefinition[];
  return (
    getByPath(
      resolveAuthoringRoot((key) => store.get(key), root, actor, templates),
      path.slice(root.length),
    ) !== undefined
  );
};
