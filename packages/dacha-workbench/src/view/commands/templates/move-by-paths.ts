import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { appendHierarchyValues } from '../hierarchy-values';
import type { TemplateDefinition } from 'dacha';

import { includesArray } from '../../../utils/includes-array';
import type { DispatchFn, GetStateFn } from '../../hooks/use-commander';
import { getUniqueName } from '../../../utils/get-unique-name';
import { arraysEqual } from '../../../utils/arrays-equal';
import { deleteByPaths } from '..';

export const moveByPaths =
  (sourcePaths: string[][], destinationPath: string[]) =>
  (dispatch: DispatchFn, getState: GetStateFn): void => {
    const destination = resolveHierarchyDestination(getState, destinationPath);
    if (!destination) {
      return;
    }

    const paths = sourcePaths.filter(
      (path) =>
        path.length > 2 &&
        path[1] === destinationPath[1] &&
        !includesArray(destination.savedListPath, path) &&
        !arraysEqual(path.slice(0, -1), destination.savedListPath),
    );

    const siblings = destination.visibleChildren.slice();
    const values = paths.reduce((acc, path) => {
      const value = getState(path) as TemplateDefinition | undefined;
      if (value) {
        const moved = structuredClone(value);
        moved.name = getUniqueName(moved.name, siblings);
        acc.push(moved);
        siblings.push(moved);
      }
      return acc;
    }, [] as TemplateDefinition[]);

    if (!values.length) {
      return;
    }

    dispatch(deleteByPaths(paths));
    dispatch(appendHierarchyValues(destination.savedListPath, values, true));
  };
