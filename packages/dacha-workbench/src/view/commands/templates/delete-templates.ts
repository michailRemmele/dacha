import type { ActorConfig, SceneConfig, TemplateConfig } from 'dacha';

import { deleteValue } from '..';
import { getIdByPath } from '../../../utils/entity-paths/get-id-by-path';
import type { ThunkFn } from '../../hooks/use-commander';
import { canDeleteTemplates } from './utils';

function collectInstancePaths(
  actors: ActorConfig[],
  listPath: string[],
  templateIds: Set<string>,
  paths: string[][],
): void {
  for (const actor of actors) {
    const path = listPath.concat('id:' + actor.id);
    if (actor.templateId === undefined) {
      collectInstancePaths(
        actor.children,
        path.concat('children'),
        templateIds,
        paths,
      );
      continue;
    }

    if (templateIds.has(actor.templateId)) {
      paths.push(path);
      continue;
    }

    for (const [target, override] of Object.entries(actor.overrides)) {
      if (override?.addedChildren) {
        const children = path.concat('overrides', target, 'addedChildren');
        collectInstancePaths(
          override.addedChildren,
          children,
          templateIds,
          paths,
        );
      }
    }
  }
}

export const deleteTemplates =
  (paths: string[][]): ThunkFn =>
  (dispatch, read) => {
    const templates = read(['templates']) as TemplateConfig[];
    if (!canDeleteTemplates(templates, paths)) {
      return;
    }

    const templateIds = new Set(
      paths.filter((path) => path.length === 2).map(getIdByPath),
    );
    const removals: string[][] = [];
    if (templateIds.size > 0) {
      const scenes = read(['scenes']) as SceneConfig[];
      for (const scene of scenes) {
        const actors = ['scenes', 'id:' + scene.id, 'actors'];
        collectInstancePaths(scene.actors, actors, templateIds, removals);
      }
    }

    removals.push(...paths);
    for (const [index, path] of removals.entries()) {
      dispatch(deleteValue(path, index > 0));
    }
  };
