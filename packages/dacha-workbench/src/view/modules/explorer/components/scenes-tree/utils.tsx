import { Boxes3 } from '@gravity-ui/icons';

import type { Project } from '../../../../../project';
import { parseActor } from '../tree/parse-actor';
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

    node.children = project
      .actors(value)
      .roots.map((actor) => parseActor(actor, value, node));

    return node;
  });
