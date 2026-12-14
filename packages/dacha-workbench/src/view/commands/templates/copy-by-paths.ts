import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { appendHierarchyValues } from '../hierarchy-values';
import { uuid } from '../../../utils/uuid';
import type { TemplateDefinition } from 'dacha';

import type {
  CommandContext,
  DispatchFn,
  GetStateFn,
} from '../../hooks/use-commander';
import { getUniqueName } from '../../../utils/get-unique-name';

type IdMap = Map<string, string>;

const renewNodeIds = (node: TemplateDefinition): void => {
  node.id = uuid();
  node.children?.forEach(renewNodeIds);
  for (const entry of Object.values(node.overrides ?? {})) {
    entry?.addedChildren?.forEach(renewNodeIds);
  }
};

export const copyByPaths =
  (sourcePaths: string[][], destinationPath: string[]) =>
  (
    dispatch: DispatchFn,
    getState: GetStateFn,
    { walker }: CommandContext,
  ): void => {
    const destination = resolveHierarchyDestination(getState, destinationPath);
    if (!destination) {
      return;
    }
    const idMap: IdMap = new Map();

    const { values } = sourcePaths.reduce(
      (acc, path) => {
        const value = getState(path) as TemplateDefinition | undefined;
        if (value) {
          const duplicate = structuredClone(value);
          duplicate.name = getUniqueName(value.name, acc.parent);
          if (destinationPath.length === 1) {
            // A new template has its own ID scope. Variant overrides still address the same children.
            duplicate.id = uuid();
            idMap.set(value.id, duplicate.id);
          } else {
            renewNodeIds(duplicate);
          }

          acc.values.push(duplicate);
          acc.parent.push(duplicate);
        }
        return acc;
      },
      {
        values: [] as TemplateDefinition[],
        parent: destination.visibleChildren.slice(),
      },
    );

    if (!values.length) {
      return;
    }

    walker.visit({ templates: values }, ({ type, id }) =>
      type === 'template' ? idMap.get(id) : undefined,
    );

    dispatch(appendHierarchyValues(destination.savedListPath, values));
  };
