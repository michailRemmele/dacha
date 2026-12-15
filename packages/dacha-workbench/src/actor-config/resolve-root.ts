import type { Published } from '../project/types';
import type {
  ActorDefinition,
  ResolvedActorDefinition,
  SceneDefinition,
  TemplateDefinition,
} from 'dacha';
import { resolveScene } from '../project/actors/hierarchy';
import { getTemplateResolver } from '../utils/get-template-resolver';
import type { GetStateFn } from '../store/types';

/** Look up the displayed root for remaining path-based widgets and Explorer actions. */
export function resolveAuthoringRoot(
  read: GetStateFn,
  rootPath: string[],
  root: ActorDefinition,
  templates?: TemplateDefinition[],
): Published<ResolvedActorDefinition> {
  if (rootPath[0] === 'templates') {
    return getTemplateResolver(templates).resolveTemplate(root.id);
  }
  const scene = read(rootPath.slice(0, 2)) as SceneDefinition;
  return resolveScene(scene, templates).get(root.id).actor;
}
