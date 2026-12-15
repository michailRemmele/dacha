import type { Published } from '../../../../../project/types';
import type { ResolvedActorDefinition } from 'dacha';
import { Box } from '@gravity-ui/icons';
import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { Icon } from '../../../../components';
import { getExplorerKey } from './key';

export const parseActor = (
  actor: Published<ResolvedActorDefinition>,
  path: string[],
  parent?: ExplorerDataNode,
): ExplorerDataNode => {
  const isLeaf = actor.children.length === 0;
  const actorPath = path.concat(`id:${actor.id}`);

  const node: ExplorerDataNode = {
    key: getExplorerKey(actorPath),
    title: actor.name,
    path: actorPath,
    parent,
    icon: <Icon icon={<Box />} />,
    isLeaf,
  };

  if (!isLeaf) {
    const childPath = actorPath.concat('children');
    node.children = actor.children.map((child) =>
      parseActor(child, childPath, node),
    );
  }

  return node;
};
