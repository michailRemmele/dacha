import type { ActorConfig, TemplateConfig } from 'dacha';
import type { CommanderStore } from '../../store';
import { getByPath } from '../get-by-path';
import { getTemplateResolver } from '../get-template-resolver';
import { getActorRootPath } from './actor-path';

export const hasEntity = (store: CommanderStore, path: string[]): boolean => {
  if (store.get(path) !== undefined) return true;
  // An inherited child can be selected even though its path exists only in the resolved tree.
  const root = getActorRootPath(path);
  const actor = root && (store.get(root) as ActorConfig | undefined);
  if (!root || !actor) return false;
  const resolver = getTemplateResolver(
    store.get(['templates']) as TemplateConfig[],
  );
  return (
    getByPath(resolver.resolve(actor), path.slice(root.length)) !== undefined
  );
};
