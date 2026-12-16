import {
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  FC,
} from 'react';
import { useTranslation } from 'react-i18next';

import { EngineContext, EntitySelectionContext } from '../../../../providers';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { useProject, useStore } from '../../../../hooks';
import { EventType } from '../../../../../events';
import type { SelectSceneEvent } from '../../../../../events';
import { Tree } from '../tree';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';

import { parseScenes } from './utils';

interface ScenesTreeProps {
  className?: string;
}

export const ScenesTree: FC<ScenesTreeProps> = ({ className }) => {
  const { world } = useContext(EngineContext);
  const selection = useContext(EntitySelectionContext);
  const { editor } = useStore();

  const templates = useProject((project) => project.game.templates);
  const scenes = useProject((project) => project.scenes.all);

  const [selectedScene, setSelectedScene] = useState<string | undefined>(() =>
    getSavedSelectedSceneId(editor),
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
    return selectedScene &&
      !selection.some(
        (item) => item.kind === 'scene' && item.id === selectedScene,
      )
      ? selectedScene
      : undefined;
  }, [selectedScene, selection]);

  const treeData = useMemo(
    () => parseScenes(scenes, inactiveSelectedSceneId, templates),
    [scenes, inactiveSelectedSceneId, templates],
  );

  const { t } = useTranslation();

  const getContextMenuItems = useCallback<TreeContextMenuItems>(
    (node, refs) => {
      if (!node?.value || refs.length !== 1) {
        return [];
      }

      const target = node.value;
      if (target.kind !== 'actor' && target.kind !== 'scene') {
        return [];
      }

      const context = target.kind === 'actor' ? target.ref.context : target;
      const parent = target.kind === 'actor' ? target.ref.id : undefined;

      return [
        {
          key: 'addActor',
          label: t('explorer.scenes.actionBar.addActor.button.title'),
          onClick: (): void =>
            editor.execute((draft) => {
              draft
                .actors(context)
                .create(t('explorer.scenes.actionBar.actor.new.title'), parent);
            }),
        },
      ];
    },
    [t, editor],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      className={className}
      treeData={treeData}
      persistentStorageKey="explorer.tab.scenes"
      draggable
    />
  );
};
