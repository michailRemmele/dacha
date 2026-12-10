import type { TemplateConfig } from 'dacha';
import { ActorEdits } from '../../actor-config/edit-list';
import { SET } from '../../command-types';
import { getActorOwner } from '../../utils/entity-paths/find-owner';
import { hasEntity } from '../../utils/entity-paths/has-entity';
import { filterNestedPaths } from '../../utils/filter-nested-paths';
import type { GetStateFn, ThunkFn } from '../hooks/use-commander';
import { deleteByPaths } from './base/delete-by-paths';
import { deleteTemplates } from './templates/delete-templates';
import { canDeleteTemplates } from './templates/utils';

export function explorerTarget(
  read: GetStateFn,
  path: string[],
): { savedPath: string[]; target: string } | undefined {
  if (path.length < 2) {
    return undefined;
  }
  if (read(path) !== undefined) {
    return { savedPath: path, target: '' };
  }
  if (hasEntity({ get: read }, path)) {
    return getActorOwner(read, path);
  }
  return undefined;
}

export const removeExplorerNodes =
  (paths: string[][]): ThunkFn =>
  (dispatch, read) => {
    const saved: string[][] = [];
    const edits = new ActorEdits(read);
    for (const path of filterNestedPaths(paths)) {
      const owner = explorerTarget(read, path);
      if (!owner) {
        return;
      }
      if (owner.target) {
        const entry = owner.savedPath.concat('overrides', owner.target);
        edits.ensure(entry, {});
        edits.commands.push({
          command: SET,
          options: { path: entry.concat('removed'), value: true },
        });
      } else {
        saved.push(owner.savedPath);
      }
    }

    if (saved.length) {
      if (saved[0][0] === 'templates') {
        if (
          !canDeleteTemplates(read(['templates']) as TemplateConfig[], saved)
        ) {
          return;
        }
        dispatch(deleteTemplates(saved));
      } else {
        dispatch(deleteByPaths(saved));
      }
    }
    for (const command of edits.toGroupedCommands(saved.length > 0)) {
      dispatch(command);
    }
  };
