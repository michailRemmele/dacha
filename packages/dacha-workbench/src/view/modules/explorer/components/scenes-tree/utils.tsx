import { Boxes3 } from '@gravity-ui/icons';

import type { Project } from '../../../../../project';
import { parseActor } from '../explorer-tree/parse-actor';
import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { getRefKey } from '../../../../../project/selection/references';
import { Icon } from '../../../../components';

export const parseScenes = (
  project: Project,
  inactiveSelectedSceneId?: string,
): ExplorerDataNode[] =>
  project.scenes.all.map((scene) => {
    const value = { kind: 'scene', id: scene.id } as const;
    const node: ExplorerDataNode = {
      key: getRefKey(value),
      value,
      title: scene.name,
      className:
        inactiveSelectedSceneId === scene.id
          ? 'scenes-tree__scene_inactive'
          : undefined,
      icon: <Icon icon={<Boxes3 />} />,
    };

    const tree = project.actors(value);
    node.children = tree.roots.map((actor) => parseActor(tree, actor.id, node));

    return node;
  });
