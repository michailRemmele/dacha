import {
  useCallback,
  useContext,
  useState,
  useEffect,
  type FC,
  type PropsWithChildren,
} from 'react';
import {
  SCENE_PATH_LENGTH,
  SCENES_PATH_LENGTH,
} from '../../../../../consts/paths';
import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../../components';
import { canMoveBetweenScenes } from '../../../../commands/scenes/move-by-paths';
import * as scenes from '../../../../commands/scenes';
import * as templates from '../../../../commands/templates';
import { getIdByPath } from '../../../../../utils/entity-paths/get-id-by-path';

import { CHILDREN_FIELD_MAP } from '../../consts';
import { resolveHierarchyDestination } from '../../../../../actor-config/hierarchy-destination';
import {
  explorerTarget,
  prepareExplorerRemoval,
  removeSceneSelection,
  type ExplorerRemoval,
} from '../../../../commands/remove-explorer-nodes';
import {
  SchemasContext,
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
  assets: { copy: undefined, move: undefined },
};

export const ExplorerSection: FC<
  PropsWithChildren<{ collection: keyof typeof actions }>
> = ({ collection, children }) => {
  const { walker } = useContext(SchemasContext);
  const { paths } = useContext(EntitySelectionContext);
  const { t } = useTranslation();
  const [pending, setPending] = useState<ExplorerRemoval>();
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
          const sceneId = getSavedSelectedSceneId(store.editor);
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
        return paths.length > 0 && paths.every((path) => !!resolveTarget(path));
      }
      if (
        action === 'cut' &&
        (!move || paths.some((path) => path.length === 2))
      ) {
        return false;
      }
      return canEditPaths(paths);
    },
    [resolveTarget, canEditPaths, move],
  );

  const handleRemove = useCallback(
    (paths: string[][]) => {
      if (collection === 'assets') {
        store.editor.execute((project) => {
          for (const path of paths) {
            project.assets.remove(getIdByPath(path));
          }
        });
        return;
      }
      if (
        collection === 'scenes' &&
        paths.some((path) => path.length === SCENE_PATH_LENGTH)
      ) {
        removeSceneSelection(store, paths, walker);
        return;
      }
      const plan = prepareExplorerRemoval((path) => store.get(path), paths);
      if (!plan) {
        return;
      }
      if (plan.counts) {
        setPending(plan);
      } else {
        dispatch(plan.remove);
      }
    },
    [dispatch, store, collection, walker],
  );

  // A project reload can change the dependencies while the confirmation is open.
  useEffect(() => {
    if (pending) {
      const { templates, scenes } = store.editor.getSnapshot().game;
      return store.subscribe(() => {
        const game = store.editor.getSnapshot().game;
        if (game.templates !== templates || game.scenes !== scenes) {
          setPending(undefined);
        }
      });
    }
  }, [store, pending]);

  const handleCopyTo = useCallback(
    (paths: string[][], destination: string[]) => {
      if (
        collection === 'assets' ||
        (collection === 'scenes' && destination.length === SCENES_PATH_LENGTH)
      ) {
        const ids = paths.map(getIdByPath);
        store.editor.execute((project) =>
          project[collection].copy(ids, walker),
        );
        return;
      }
      if (copy) {
        dispatch(copy(storedPaths(paths), destination));
      }
    },
    [dispatch, copy, storedPaths, collection, store, walker],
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
      {pending?.counts && (
        <Modal
          open
          title={t('explorer.templates.delete.title')}
          width={400}
          onCancel={() => setPending(undefined)}
        >
          <Flex vertical gap="middle" style={{ padding: 16 }}>
            <div>{t('explorer.templates.delete.counts', pending.counts)}</div>
            <Flex justify="end" gap="small">
              <Button onClick={() => setPending(undefined)}>
                {t('explorer.templates.delete.cancel')}
              </Button>
              <Button
                danger
                type="primary"
                onClick={() => {
                  setPending(undefined);
                  dispatch(pending.remove);
                }}
              >
                {t('explorer.actionBar.delete.button.title')}
              </Button>
            </Flex>
          </Flex>
        </Modal>
      )}
    </HotkeysSectionProvider>
  );
};
