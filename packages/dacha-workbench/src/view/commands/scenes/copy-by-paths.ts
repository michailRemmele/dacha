import type { ActorDefinition } from 'dacha';
import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { SCENE_PATH_LENGTH } from '../../../consts/paths';
import { getUniqueName } from '../../../utils/get-unique-name';
import { renewActorIds, remapActorReferences } from '../../../project/copy';
import type { ThunkFn } from '../../hooks/use-commander';
import { appendHierarchyValues } from '../hierarchy-values';

export const copyByPaths =
  (sourcePaths: string[][], destinationPath: string[]): ThunkFn =>
  (dispatch, read, { walker }) => {
    const destination = resolveHierarchyDestination(read, destinationPath);
    if (!destination || destinationPath.length === 1) {
      return;
    }

    const siblings = destination.visibleChildren.slice();
    const values: ActorDefinition[] = [];

    const actorsBySourceScene = new Map<string, ActorDefinition[]>();

    for (const path of sourcePaths) {
      if (path.length <= SCENE_PATH_LENGTH) {
        continue;
      }
      const source = read(path) as ActorDefinition | undefined;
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
      actors.push(copy);
    }
    for (const actors of actorsBySourceScene.values()) {
      remapActorReferences(walker, actors, renewActorIds(actors));
    }
    if (values.length) {
      dispatch(appendHierarchyValues(destination.savedListPath, values));
    }
  };
