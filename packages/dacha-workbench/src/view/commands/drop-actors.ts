import type { TemplateDefinition } from 'dacha';
import { getIdByPath } from '../../utils/entity-paths/get-id-by-path';
import { getActorOwner } from '../../utils/entity-paths/find-owner';
import { getUniqueName } from '../../utils/get-unique-name';
import { buildActorConfig } from '../../utils/build-actor-config';
import { includesArray } from '../../utils/includes-array';
import type { GetStateFn, ThunkFn } from '../hooks/use-commander';
import { resolveHierarchyDestination } from '../../actor-config/hierarchy-destination';
import { appendHierarchyValues } from './hierarchy-values';
import { moveByPaths as moveActors } from './scenes/move-by-paths';
import { moveByPaths as moveTemplates } from './templates/move-by-paths';
import { canNestTemplate } from './templates/utils';

type DropOperation =
  | { kind: 'nestTemplates'; templates: TemplateDefinition[] }
  | { kind: 'moveActors'; paths: string[][] }
  | { kind: 'moveTemplateChildren'; paths: string[][] };

export function resolveDrop(
  read: GetStateFn,
  sources: string[][],
  parent: string[],
): DropOperation | undefined {
  const paths: string[][] = [];
  const templatesToNest: TemplateDefinition[] = [];

  for (const source of sources) {
    if (source[0] !== parent[0] || includesArray(parent, source)) {
      return undefined;
    }

    if (source[0] === 'templates') {
      const destinationTemplate = parent.slice(0, 2);
      if (source.length === 2) {
        const templates = read(['templates']) as TemplateDefinition[];
        const template = read(source) as TemplateDefinition | undefined;
        if (
          !template ||
          !canNestTemplate(
            templates,
            template.id,
            getIdByPath(destinationTemplate),
          )
        ) {
          return undefined;
        }
        templatesToNest.push(template);
        continue;
      }

      if (source[1] !== parent[1]) {
        return undefined;
      }
    }

    const owner = getActorOwner(read, source);
    if (!owner || owner.target) {
      return undefined;
    }
    paths.push(owner.savedPath);
  }

  if (templatesToNest.length > 0) {
    if (paths.length > 0) {
      return undefined;
    }
    return { kind: 'nestTemplates', templates: templatesToNest };
  }
  if (paths.length === 0) {
    return undefined;
  }
  const kind =
    parent[0] === 'templates' ? 'moveTemplateChildren' : 'moveActors';
  return { kind, paths };
}

export const dropActors =
  (sources: string[][], destination: string[]): ThunkFn =>
  (dispatch, read) => {
    const operation = resolveDrop(read, sources, destination.slice(0, -1));
    if (!operation) {
      return;
    }
    if (operation.kind === 'moveActors') {
      dispatch(moveActors(operation.paths, destination));
      return;
    }
    if (operation.kind === 'moveTemplateChildren') {
      dispatch(moveTemplates(operation.paths, destination));
      return;
    }

    const target = resolveHierarchyDestination(read, destination);
    if (!target) {
      return;
    }
    const siblings = target.visibleChildren.slice();
    const instances = operation.templates.map((template) => {
      const instance = buildActorConfig(template);
      instance.name = getUniqueName(instance.name, siblings);
      siblings.push(instance);
      return instance;
    });
    dispatch(appendHierarchyValues(target.savedListPath, instances));
  };
