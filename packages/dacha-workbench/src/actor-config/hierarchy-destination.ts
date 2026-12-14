import type { ActorDefinition, TemplateDefinition, ResolvedActorDefinition } from 'dacha';
import type { ExplorerEntity } from '../types/explorer-entity';
import { getByPath } from '../utils/get-by-path';
import { getActorRootPath } from '../utils/entity-paths/actor-path';
import { getChildListPath } from '../utils/entity-paths/find-owner';
import { resolveAuthoringRoot } from '../utils/get-template-resolver';
import type { GetStateFn } from '../store/types';

interface HierarchyDestination {
  savedListPath: string[];
  visibleChildren: ExplorerEntity[];
}

/** Resolve a displayed list for sibling naming and persistence. */
export function resolveHierarchyDestination(
  read: GetStateFn,
  path: string[],
): HierarchyDestination | undefined {
  const local = read(path);
  if (Array.isArray(local)) {
    return { savedListPath: path, visibleChildren: local };
  }
  const rootPath = getActorRootPath(path);
  if (!rootPath || path.at(-1) !== 'children') {
    return undefined;
  }
  const root = read(rootPath) as ActorDefinition | undefined;
  if (!root) {
    return undefined;
  }
  const templates = read(['templates']) as TemplateDefinition[];
  const resolved = resolveAuthoringRoot(templates, root, rootPath);
  const children = getByPath(resolved, path.slice(rootPath.length)) as
    ResolvedActorDefinition[] | undefined;
  if (!children) {
    return undefined;
  }
  const savedListPath = getChildListPath(read, path);
  if (savedListPath) {
    return { savedListPath, visibleChildren: children };
  }
  return undefined;
}
