import { ActorEdits } from '../../actor-config/edit-list';
import { SET } from '../../command-types';
import { getActorOwner } from '../../utils/entity-paths/find-owner';
import { hasEntity } from '../../utils/entity-paths/has-entity';
import { filterNestedPaths } from '../../utils/filter-nested-paths';
import type { GetStateFn, ThunkFn } from '../hooks/use-commander';
import { deleteByPaths } from './base/delete-by-paths';
import { deleteValue } from './base/delete';
import { templateDependents } from './templates/template-dependents';
import { includesArray } from '../../utils/includes-array';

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

export interface ExplorerRemoval {
  counts?: { variants: number; actors: number; nested: number };
  remove: ThunkFn;
}

export function prepareExplorerRemoval(
  read: GetStateFn,
  paths: string[][],
): ExplorerRemoval | undefined {
  const saved: string[][] = [];
  const inherited: { savedPath: string[]; target: string }[] = [];
  for (const path of filterNestedPaths(paths)) {
    const owner = explorerTarget(read, path);
    if (!owner) {
      return;
    }
    if (owner.target) {
      inherited.push(owner);
    } else {
      saved.push(owner.savedPath);
    }
  }

  const roots = saved.filter(
    (path) => path[0] === 'templates' && path.length === 2,
  );
  const dependencies = roots.length
    ? templateDependents(read, roots)
    : undefined;
  const removals = dependencies
    ? filterNestedPaths([
        ...saved,
        ...dependencies.variants,
        ...dependencies.nested,
        ...dependencies.actors,
      ])
    : saved;
  const edits = new ActorEdits(read);
  for (const { savedPath, target } of inherited) {
    if (removals.some((path) => includesArray(savedPath, path))) {
      continue;
    }
    const entry = savedPath.concat('overrides', target);
    edits.ensure(entry, {});
    edits.commands.push({
      command: SET,
      options: { path: entry.concat('removed'), value: true },
    });
  }

  const remove: ThunkFn = (dispatch) => {
    if (saved[0]?.[0] === 'templates') {
      removals.forEach((path, index) => dispatch(deleteValue(path, index > 0)));
    } else if (saved.length) {
      dispatch(deleteByPaths(saved));
    }
    for (const command of edits.toGroupedCommands(removals.length > 0)) {
      dispatch(command);
    }
  };
  if (dependencies) {
    const { variants, actors, nested } = dependencies;
    if (variants.length || actors.length || nested.length) {
      return {
        counts: {
          variants: variants.length,
          actors: actors.length,
          nested: nested.length,
        },
        remove,
      };
    }
  }
  return { remove };
}
