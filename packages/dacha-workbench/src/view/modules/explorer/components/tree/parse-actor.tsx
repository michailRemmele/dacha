import type { ResolvedActorDefinition } from 'dacha';
import { Box } from '@gravity-ui/icons';

import type { Published } from '../../../../../project/types';
import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { Icon } from '../../../../components';
import { getRefKey } from '../../../../../project/selection/references';
import type { ActorContext, ExplorerRef } from '../../../../../project';

export const parseActor = (
  actor: Published<ResolvedActorDefinition>,
  context: ActorContext,
  parent?: ExplorerDataNode,
): ExplorerDataNode => {
  const isLeaf = actor.children.length === 0;
  const value: ExplorerRef =
    context.kind === 'template' && actor.id === context.id
      ? context
      : { kind: 'actor', ref: { context, id: actor.id } };

  const node: ExplorerDataNode = {
    key: getRefKey(value),
    title: actor.name,
    value,
    parent,
    icon: <Icon icon={<Box />} />,
    isLeaf,
  };

  if (!isLeaf) {
    node.children = actor.children.map((child) =>
      parseActor(child, context, node),
    );
  }

  return node;
};
