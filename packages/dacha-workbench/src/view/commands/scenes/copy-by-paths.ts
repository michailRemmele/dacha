import type { ActorDefinition, SceneDefinition } from 'dacha';
import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { SCENE_PATH_LENGTH } from '../../../consts/paths';
import { getUniqueName } from '../../../utils/get-unique-name';
import { uuid } from '../../../utils/uuid';
import type { ThunkFn } from '../../hooks/use-commander';
import { appendHierarchyValues } from '../hierarchy-values';

const renewActorIds = (actor: ActorDefinition, ids: Map<string, string>): void => {
  const id = uuid();
  ids.set(actor.id, id);
  actor.id = id;
  actor.children?.forEach((child) => renewActorIds(child, ids));
  for (const override of Object.values(actor.overrides ?? {})) {
    override?.addedChildren?.forEach((child) => renewActorIds(child, ids));
  }
};

const copiedActorId = (
  id: string,
  ids: Map<string, string>,
): string | undefined => {
  // The saved actor owns the first segment. Its template owns the remaining path.
  const slash = id.indexOf('/');
  if (slash < 0) {
    return ids.get(id);
  }
  const owner = ids.get(id.slice(0, slash));
  return owner && owner + id.slice(slash);
};

export const copyByPaths =
  (sourcePaths: string[][], destinationPath: string[]): ThunkFn =>
  (dispatch, read, { walker }) => {
    const destination = resolveHierarchyDestination(read, destinationPath);
    if (!destination) {
      return;
    }
    const copyingScenes = destinationPath.at(-1) === 'scenes';
    const siblings = destination.visibleChildren.slice();
    const values: (ActorDefinition | SceneDefinition)[] = [];
    const sceneIds = new Map<string, string>();
    const actorsBySourceScene = new Map<string, ActorDefinition[]>();

    for (const path of sourcePaths) {
      const isScene = path.length === SCENE_PATH_LENGTH;
      if (path.length < SCENE_PATH_LENGTH || isScene !== copyingScenes) {
        continue;
      }
      const source = read(path) as ActorDefinition | SceneDefinition | undefined;
      if (!source) {
        continue;
      }
      const copy = structuredClone(source);
      copy.name = getUniqueName(copy.name, siblings);
      siblings.push(copy);
      values.push(copy);

      let actors = actorsBySourceScene.get(path[1]);
      if (!actors) {
        actors = [];
        actorsBySourceScene.set(path[1], actors);
      }
      if ('actors' in copy) {
        copy.id = uuid();
        sceneIds.set(source.id, copy.id);
        actors.push(...copy.actors);
      } else {
        actors.push(copy);
      }
    }

    for (const actors of actorsBySourceScene.values()) {
      const ids = new Map<string, string>();
      actors.forEach((actor) => renewActorIds(actor, ids));
      walker.visit({ actors }, ({ type, id }) => {
        if (type === 'scene') {
          return sceneIds.get(id);
        }
        return type === 'actor' ? copiedActorId(id, ids) : undefined;
      });
    }
    if (values.length) {
      dispatch(appendHierarchyValues(destination.savedListPath, values));
    }
  };
