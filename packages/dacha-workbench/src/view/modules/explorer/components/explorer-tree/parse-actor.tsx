import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@gravity-ui/icons';

import type {
  ActorBinding,
  ActorHierarchy,
} from '../../../../../project/actors/hierarchy';
import type { ExplorerDataNode } from '../../../../../types/tree-node';
import { Icon } from '../../../../components';
import { getRefKey } from '../../../../../project/selection/references';
import type { ExplorerRef } from '../../../../../project';

const actorColors = {
  local: 'var(--ant-color-actor-local)',
  linked: 'var(--ant-color-actor-linked)',
  modified: 'var(--ant-color-override)',
};

const ActorIcon: FC<{ status: ActorBinding['status'] }> = ({ status }) => {
  const { t } = useTranslation();
  const description = t(`explorer.actor.status.${status}`);

  return (
    <Icon
      icon={<Box aria-hidden />}
      role="img"
      aria-label={description}
      title={description}
      style={{ color: actorColors[status] }}
    />
  );
};

export const parseActor = (
  tree: ActorHierarchy,
  id: string,
  parent?: ExplorerDataNode,
): ExplorerDataNode => {
  const { actor, ref, status } = tree.get(id);
  const { context } = ref;
  const isLeaf = actor.children.length === 0;
  const value: ExplorerRef =
    context.kind === 'template' && actor.id === context.id
      ? context
      : { kind: 'actor', ref };

  const node: ExplorerDataNode = {
    key: getRefKey(value),
    title: actor.name,
    value,
    parent,
    icon: <ActorIcon status={status} />,
    isLeaf,
  };

  if (!isLeaf) {
    node.children = actor.children.map((child) =>
      parseActor(tree, child.id, node),
    );
  }

  return node;
};
