import {
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  FC,
} from 'react';
import type { SceneDefinition, TemplateDefinition } from 'dacha';

import {
  EngineContext,
  InspectedEntityContext,
  EntitySelectionContext,
} from '../../../../providers';
import { useTranslation } from 'react-i18next';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { addActor } from '../../../../commands/scenes';
import { useCommander, useConfig, useStore } from '../../../../hooks';
import { EventType } from '../../../../../events';
import type { SelectSceneEvent } from '../../../../../events';
import { Tree } from '../tree';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';
import { getIdByPath } from '../../../../../utils/entity-paths/get-id-by-path';
import { CHILDREN_FIELD_MAP } from '../../consts';

import { parseScenes, getInspectedKey, getSelectedPaths } from './utils';

interface ScenesTreeProps {
  className?: string;
}

export const ScenesTree: FC<ScenesTreeProps> = ({ className }) => {
  const { world } = useContext(EngineContext);
  const { path: inspectedEntityPath } = useContext(InspectedEntityContext);
  const { paths: selectedEntitiesPaths } = useContext(EntitySelectionContext);
  const store = useStore();

  const templates = useConfig('templates') as TemplateDefinition[];
  const scenes = useConfig('scenes') as SceneDefinition[];

  const [selectedScene, setSelectedScene] = useState<string | undefined>(() =>
    getSavedSelectedSceneId(store.editor),
  );

  useEffect(() => {
    const handleSceneChange = (event: SelectSceneEvent): void => {
      if (event.sceneId !== selectedScene) {
        setSelectedScene(event.sceneId);
      }
    };

    world.addEventListener(EventType.SelectScene, handleSceneChange);

    return (): void =>
      world.removeEventListener(EventType.SelectScene, handleSceneChange);
  }, [selectedScene]);

  const inactiveSelectedSceneId = useMemo(() => {
    const selectedIds = selectedEntitiesPaths.map((path) => getIdByPath(path));
    return selectedScene && !selectedIds.includes(selectedScene)
      ? selectedScene
      : undefined;
  }, [selectedScene, selectedEntitiesPaths]);

  const treeData = useMemo(
    () => parseScenes(scenes, inactiveSelectedSceneId, templates),
    [scenes, inactiveSelectedSceneId, templates],
  );

  const { t } = useTranslation();
  const { dispatch } = useCommander();
  const getContextMenuItems = useCallback<TreeContextMenuItems>(
    (node, paths) => {
      if (!node || paths.length !== 1) {
        return [];
      }
      const destination = node.path.concat(
        node.path.length === 2 ? 'actors' : 'children',
      );
      return [
        {
          key: 'addActor',
          label: t('explorer.scenes.actionBar.addActor.button.title'),
          onClick: (): void => dispatch(addActor(destination)),
        },
      ];
    },
    [t, dispatch],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      className={className}
      treeData={treeData}
      inspectedKey={getInspectedKey(inspectedEntityPath)}
      selectedPaths={getSelectedPaths(selectedEntitiesPaths)}
      persistentStorageKey="explorer.tab.scenes"
      draggable
      childrenFieldMap={CHILDREN_FIELD_MAP}
    />
  );
};
