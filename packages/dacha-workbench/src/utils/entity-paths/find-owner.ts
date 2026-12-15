import type { Published } from '../../project/types';
import type { ActorDefinition } from 'dacha';
import { getByPath } from '../get-by-path';
import { getActorRootPath } from './actor-path';

type ReadConfig = (path: string[]) => unknown;

export interface ActorOwner {
  actor: Published<ActorDefinition>;
  savedPath: string[];
  target: string;
}

/** Find the saved actor and relative override key for a displayed actor. */
export function findOwner(
  root: Published<ActorDefinition>,
  rootPath: string[],
  path: string[],
): ActorOwner {
  let actor = root;
  let savedPath = rootPath;
  let instanceId = root.id;
  let target = '';
  const scope = path[0] === 'templates' ? root.id + '/' : '';
  for (let i = rootPath.length; i < path.length; i += 2) {
    const id = path[i + 1].slice(3);
    const children = childList(actor, target);
    const selector = 'id:' + id.slice(scope.length);
    const local = getByPath(actor, [...children, selector]) as
      ActorDefinition | undefined;
    if (local) {
      actor = local;
      savedPath = savedPath.concat(children, selector);
      instanceId = id;
      target = '';
    } else {
      if (!actor.templateId || !id.startsWith(instanceId + '/')) {
        throw new Error(`Missing saved actor "${id}"`);
      }
      target = id.slice(instanceId.length + 1);
    }
  }
  return { actor, savedPath, target };
}

const childList = (
  actor: Published<ActorDefinition>,
  target: string,
): string[] =>
  actor.templateId === undefined
    ? ['children']
    : ['overrides', target, 'addedChildren'];

export const getActorOwner = (
  read: ReadConfig,
  path: string[],
): ActorOwner | undefined => {
  const rootPath = getActorRootPath(path);
  const root = rootPath && (read(rootPath) as ActorDefinition | undefined);
  return root && rootPath ? findOwner(root, rootPath, path) : undefined;
};

export const getChildListPath = (
  read: ReadConfig,
  destination: string[],
): string[] | undefined => {
  if (destination.at(-1) !== 'children') {
    return destination;
  }
  const owner = getActorOwner(read, destination.slice(0, -1));
  return owner && owner.savedPath.concat(childList(owner.actor, owner.target));
};
