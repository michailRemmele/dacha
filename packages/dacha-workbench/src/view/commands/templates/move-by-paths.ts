import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { moveHierarchyValues } from '../hierarchy-values';
import type { TemplateDefinition } from 'dacha';

import { includesArray } from '../../../utils/includes-array';
import type { DispatchFn, GetStateFn } from '../../hooks/use-commander';
import { getUniqueName } from '../../../utils/get-unique-name';
import { arraysEqual } from '../../../utils/arrays-equal';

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
    const values: TemplateDefinition[] = [];
    for (const path of paths) {
      const value = getState(path) as TemplateDefinition | undefined;
      if (!value) {
        return;
      }
      const moved = { ...value, name: getUniqueName(value.name, siblings) };
      values.push(moved);
      siblings.push(moved);
    }

    if (!values.length) {
      return;
    }

    dispatch(moveHierarchyValues(paths, destination.savedListPath, values));
  };
