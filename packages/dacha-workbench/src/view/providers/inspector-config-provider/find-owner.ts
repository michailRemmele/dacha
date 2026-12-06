import type { ActorConfig } from 'dacha';
import { getByPath } from '../../../utils/get-by-path';

// Follow the displayed ancestors until we reach the last locally stored actor.
// Inherited IDs contain their owning instance ID, even across nested templates.
export function findOwner(
  root: ActorConfig,
  rootPath: string[],
  path: string[],
): { actor: ActorConfig; savedPath: string[]; target: string } {
  let actor = root;
  let savedPath = rootPath;
  let target = '';
  for (let i = rootPath.length; i < path.length; i += 2) {
    const selector = path[i + 1];
    const id = selector.slice(3);
    if (actor.templateId !== undefined && id.startsWith(actor.id + '/')) {
      target = id.slice(actor.id.length + 1);
      continue;
    }
    const childrenPath =
      actor.templateId === undefined
        ? ['children']
        : ['overrides', target, 'addedChildren'];
    const child = getByPath(actor, [...childrenPath, selector]) as
      ActorConfig | undefined;
    if (!child) throw new Error(`Missing saved actor "${id}"`);
    savedPath = savedPath.concat(childrenPath, selector);
    actor = child;
    target = '';
  }
  return { actor, savedPath, target };
}
