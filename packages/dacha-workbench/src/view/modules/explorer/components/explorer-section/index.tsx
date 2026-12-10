import {
  useCallback,
  useContext,
  type FC,
  type PropsWithChildren,
} from 'react';
import {
  SCENE_PATH_LENGTH,
  SCENES_PATH_LENGTH,
} from '../../../../../consts/paths';
import type { TemplateConfig } from 'dacha';
import { canMoveBetweenScenes } from '../../../../commands/scenes/move-by-paths';
import * as scenes from '../../../../commands/scenes';
import * as templates from '../../../../commands/templates';
import { canDeleteTemplates } from '../../../../commands/templates/utils';
import { copyAssets } from '../../../../commands/assets';
import { CHILDREN_FIELD_MAP } from '../../consts';
import { resolveHierarchyDestination } from '../../../../../actor-config/hierarchy-destination';
import {
  explorerTarget,
  removeExplorerNodes,
} from '../../../../commands/remove-explorer-nodes';
import {
  EntitySelectionContext,
  HotkeysSectionProvider,
} from '../../../../providers';
import { useCommander, useStore } from '../../../../hooks';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';
import { includesArray } from '../../../../../utils/includes-array';
import { arraysEqual } from '../../../../../utils/arrays-equal';

const actions = {
  scenes: {
    copy: scenes.copyByPaths,
    move: scenes.moveByPaths,
  },
  templates: {
    copy: templates.copyByPaths,
    move: templates.moveByPaths,
  },
  assets: { copy: copyAssets, move: undefined },
};

export const ExplorerSection: FC<
  PropsWithChildren<{ collection: keyof typeof actions }>
> = ({ collection, children }) => {
  const { paths } = useContext(EntitySelectionContext);
  const { copy, move } = actions[collection];
  const store = useStore();
  const { dispatch } = useCommander();
  const resolveTarget = useCallback(
    (path: string[]) => explorerTarget((p) => store.get(p), path),
    [store],
  );
  const storedPaths = useCallback(
    (paths: string[][]) =>
      paths.flatMap((path) => {
        const owner = resolveTarget(path);
        return owner && !owner.target ? [owner.savedPath] : [];
      }),
    [resolveTarget],
  );
  const canEditPaths = useCallback(
    (paths: string[][]) =>
      paths.length > 0 && storedPaths(paths).length === paths.length,
    [storedPaths],
  );
  const resolvePastePath = useCallback(
    (sources: string[][], destination: string[], isCut: boolean) => {
      const savedSources = storedPaths(sources);
      if (!sources.length || savedSources.length !== sources.length) {
        return undefined;
      }
      let path = destination;
      if (path[0] === 'scenes') {
        const copyingScenes = sources.some(
          (source) => source.length === SCENE_PATH_LENGTH,
        );
        if (copyingScenes) {
          const includesActors = sources.some(
            (source) => source.length > SCENE_PATH_LENGTH,
          );
          if (includesActors || path.length !== SCENES_PATH_LENGTH) {
            return undefined;
          }
        } else if (path.length === SCENES_PATH_LENGTH) {
          const sceneId = getSavedSelectedSceneId(store);
          if (!sceneId) {
            return undefined;
          }
          path = ['scenes', 'id:' + sceneId, 'actors'];
        }
      }
      if (
        path[0] === 'templates' &&
        sources.some((source) =>
          source.length === 2 ? path.length !== 1 : source[1] !== path[1],
        )
      ) {
        return undefined;
      }
      if (
        isCut &&
        sources.some(
          (source) =>
            includesArray(path, source) ||
            arraysEqual(path, source.slice(0, -1)),
        )
      ) {
        return undefined;
      }
      const read = (p: string[]): unknown => store.get(p);
      if (
        isCut &&
        path[0] === 'scenes' &&
        !canMoveBetweenScenes(read, savedSources, path)
      ) {
        return undefined;
      }
      return resolveHierarchyDestination(read, path) ? path : undefined;
    },
    [store, storedPaths],
  );
  const canRun = useCallback(
    (action: 'copy' | 'cut' | 'delete', paths: string[][]) => {
      if (action === 'delete') {
        return (
          paths.length > 0 &&
          paths.every((path) => !!resolveTarget(path)) &&
          (collection !== 'templates' ||
            canDeleteTemplates(
              store.get(['templates']) as TemplateConfig[],
              paths,
            ))
        );
      }
      if (
        action === 'cut' &&
        (!move || paths.some((path) => path.length === 2))
      ) {
        return false;
      }
      return canEditPaths(paths);
    },
    [store, resolveTarget, canEditPaths, collection, move],
  );

  const handleRemove = useCallback(
    (paths: string[][]) => dispatch(removeExplorerNodes(paths)),
    [dispatch],
  );

  const handleCopyTo = useCallback(
    (paths: string[][], destination: string[]) =>
      dispatch(copy(storedPaths(paths), destination)),
    [dispatch, copy, storedPaths],
  );
  const handleMoveTo = useCallback(
    (paths: string[][], destination: string[]) =>
      move && dispatch(move(storedPaths(paths), destination)),
    [dispatch, move, storedPaths],
  );

  return (
    <HotkeysSectionProvider
      rootPath={[collection]}
      selectedPaths={paths.filter((path) => path[0] === collection)}
      childrenFieldMap={CHILDREN_FIELD_MAP}
      canRun={canRun}
      resolvePastePath={resolvePastePath}
      onRemove={handleRemove}
      onCopyTo={handleCopyTo}
      onMoveTo={move && handleMoveTo}
    >
      {children}
    </HotkeysSectionProvider>
  );
};
