import type {
  ActorDefinition,
  ResolvedActorDefinition,
  SceneDefinition,
  TemplateDefinition,
} from 'dacha';
import { SCENE_PATH_LENGTH } from '../../../consts/paths';
import { getTemplateResolver } from '../../../utils/get-template-resolver';
import { getUniqueName } from '../../../utils/get-unique-name';
import type { GetStateFn, ThunkFn } from '../../hooks/use-commander';
import { deleteByPaths } from '../base/delete-by-paths';
import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { appendHierarchyValues } from '../hierarchy-values';

function collectIds(actor: ResolvedActorDefinition, ids: Set<string>): boolean {
  if (ids.has(actor.id)) {
    return false;
  }
  ids.add(actor.id);
  return actor.children.every((child) => collectIds(child, ids));
}

export function canMoveBetweenScenes(
  read: GetStateFn,
  sourcePaths: string[][],
  destinationPath: string[],
): boolean {
  const incoming: ActorDefinition[] = [];
  for (const path of sourcePaths) {
    if (path.length > SCENE_PATH_LENGTH && path[1] !== destinationPath[1]) {
      const actor = read(path) as ActorDefinition | undefined;
      if (!actor) {
        return false;
      }
      incoming.push(actor);
    }
  }
  if (incoming.length === 0) {
    return true;
  }

  const scenePath = destinationPath.slice(0, SCENE_PATH_LENGTH);
  const scene = read(scenePath) as SceneDefinition | undefined;
  if (!scene) {
    return false;
  }

  const resolver = getTemplateResolver(read(['templates']) as TemplateDefinition[]);
  const ids = new Set<string>();
  for (const actor of [...scene.actors, ...incoming]) {
    if (!collectIds(resolver.resolve(actor), ids)) {
      return false;
    }
  }
  return true;
}

export const moveByPaths =
  (sourcePaths: string[][], destinationPath: string[]): ThunkFn =>
  (dispatch, read) => {
    const destination = resolveHierarchyDestination(read, destinationPath);
    if (!destination) {
      return;
    }
    const movingScenes = destinationPath.length === 1;
    const siblings = destination.visibleChildren.slice();
    const paths: string[][] = [];
    const moved: (SceneDefinition | ActorDefinition)[] = [];

    for (const path of sourcePaths) {
      if ((path.length === SCENE_PATH_LENGTH) !== movingScenes) {
        continue;
      }
      const entity = read(path) as SceneDefinition | ActorDefinition | undefined;
      if (!entity) {
        continue;
      }
      const value = { ...entity, name: getUniqueName(entity.name, siblings) };
      paths.push(path);
      siblings.push(value);
      moved.push(value);
    }

    if (!paths.length || !canMoveBetweenScenes(read, paths, destinationPath)) {
      return;
    }
    dispatch(deleteByPaths(paths));
    dispatch(appendHierarchyValues(destination.savedListPath, moved, true));
  };
