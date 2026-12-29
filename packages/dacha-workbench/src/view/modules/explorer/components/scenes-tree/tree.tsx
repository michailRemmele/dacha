import { useContext, useMemo, useState, useEffect, FC } from 'react';

import { EngineContext, EntitySelectionContext } from '../../../../providers';
import { useProject, useEditor } from '../../../../hooks';
import { EventType } from '../../../../../events';
import type { SelectSceneEvent } from '../../../../../events';
import { ExplorerTree } from '../explorer-tree';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';

import { parseScenes } from './utils';

interface ScenesTreeProps {
  className?: string;
}

export const ScenesTree: FC<ScenesTreeProps> = ({ className }) => {
  const { world } = useContext(EngineContext);
  const selection = useContext(EntitySelectionContext);
  const editor = useEditor();

  const project = useProject(
    (snapshot) => snapshot,
    (a, b) =>
      a.scenes.all === b.scenes.all && a.templates.all === b.templates.all,
  );

  const [selectedScene, setSelectedScene] = useState<string | undefined>(() =>
    getSavedSelectedSceneId(editor),
  );

  useEffect(() => {
    const handleSceneChange = (event: SelectSceneEvent): void => {
      setSelectedScene(event.sceneId);
    };

    world.addEventListener(EventType.SelectScene, handleSceneChange);

    return (): void =>
      world.removeEventListener(EventType.SelectScene, handleSceneChange);
  }, [world]);

  const inactiveSelectedSceneId = useMemo(() => {
    return selectedScene &&
      !selection.some(
        (item) => item.kind === 'scene' && item.id === selectedScene,
      )
      ? selectedScene
      : undefined;
  }, [selectedScene, selection]);

  const treeData = useMemo(
    () => parseScenes(project, inactiveSelectedSceneId),
    [project, inactiveSelectedSceneId],
  );

  return (
    <ExplorerTree
      className={className}
      treeData={treeData}
      section="scenes"
      draggable
    />
  );
};
