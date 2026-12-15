import type { Published } from '../../../../../project/types';
import { resolveScene } from '../../../../../project/actors/hierarchy';
import { parseActor } from '../tree/parse-actor';
import type { SceneDefinition, TemplateDefinition } from 'dacha';
import { Boxes3 } from '@gravity-ui/icons';

import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { getExplorerKey } from '../tree/key';
import { Icon } from '../../../../components';

export const parseScenes = (
  scenes: Published<SceneDefinition[]>,
  inactiveSelectedSceneId?: string,
  templates?: Published<TemplateDefinition[]>,
): ExplorerDataNode[] =>
  scenes.map((scene) => {
    const node: ExplorerDataNode = {
      key: getExplorerKey(['scenes', `id:${scene.id}`]),
      title: scene.name,
      path: ['scenes', `id:${scene.id}`],
      className:
        inactiveSelectedSceneId === scene.id
          ? 'scenes-tree__scene_inactive'
          : undefined,
      icon: <Icon icon={<Boxes3 />} />,
    };

    node.children = resolveScene(scene, templates).roots.map((actor) =>
      parseActor(actor, ['scenes', `id:${scene.id}`, 'actors'], node),
    );

    return node;
  });

export const getInspectedKey = (path?: string[]): string | undefined => {
  if (!path || path[0] !== 'scenes') {
    return void '';
  }

  return getExplorerKey(path);
};

export const getSelectedPaths = (paths: string[][]): string[][] =>
  paths.filter((path) => path[0] === 'scenes');
