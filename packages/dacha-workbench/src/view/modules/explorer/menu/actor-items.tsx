import { Box, BranchesRight, CirclePlus, CopyPlus } from '@gravity-ui/icons';

import type { ExplorerRef } from '../../../../project';
import { getActorRef } from '../../../../project/selection/references';
import type { TreeMenuItems } from '../../../../types/tree-node';
import { Icon } from '../../../components';

import type { MenuContext } from '.';
import { getRestoreChildMenu } from './restore-child-menu';

export const getActorItems = (
  { project, actions, t, openPicker }: MenuContext,
  target: ExplorerRef,
): TreeMenuItems => {
  if (target.kind === 'asset') {
    return [];
  }

  const parent = getActorRef(target);
  const context = target.kind === 'actor' ? target.ref.context : target;
  const inScene = context.kind === 'scene';
  const items: TreeMenuItems = [
    {
      key: 'addActor',
      icon: <Icon icon={<CirclePlus />} />,
      label: inScene
        ? t('explorer.scenes.actionBar.addActor.button.title')
        : t('explorer.templates.addChild'),
      onClick: (): void => {
        const name = inScene
          ? t('explorer.scenes.actionBar.actor.new.title')
          : t('explorer.templates.actionBar.template.new.title');
        actions.addActor(context, { name }, parent?.id);
      },
    },
  ];

  const templates = project.templates.all;
  const canNest = ({ id }: { id: string }): boolean =>
    project.canTransfer('drop', [{ kind: 'template', id }], target);

  const addInstance = {
    key: 'addInstance',
    icon: <Icon icon={<CopyPlus />} />,
    label: t('explorer.templates.addInstance'),
    onClick: (): void => {
      if (inScene) {
        openPicker(templates, (templateId) =>
          actions.addActor(context, { templateId }, parent?.id),
        );
        return;
      }

      openPicker(templates.filter(canNest), (id) =>
        actions.transfer('drop', [{ kind: 'template', id }], target),
      );
    },
  };

  if (inScene && templates.length) {
    items.push(addInstance);
  }

  if (project.canCreateTemplateFrom([target])) {
    items.push({
      key: 'createTemplate',
      icon: <Icon icon={<Box />} />,
      label: t('explorer.scenes.createTemplate'),
      onClick: () => actions.createTemplate(target),
    });
  }

  if (target.kind === 'template') {
    items.push({
      key: 'variant',
      icon: <Icon icon={<BranchesRight />} />,
      label: t('explorer.templates.createVariant'),
      onClick: () => actions.createVariant(target.id),
    });
  }

  if (parent) {
    const children = project.getRemovedChildren(parent);
    if (children.length) {
      items.push(
        getRestoreChildMenu(children, (ids) => actions.restore(target, ids), t),
      );
    }
  }

  if (!inScene && templates.some(canNest)) {
    items.push(addInstance);
  }

  return items;
};
