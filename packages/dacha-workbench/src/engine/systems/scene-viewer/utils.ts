import type { Published } from '../../../project/types';
import type { ResolvedActorDefinition, Scene } from 'dacha';

import { ALLOWED_COMPONENTS } from './consts';

const ALLOWED_COMPONENT_NAMES = new Set(
  ALLOWED_COMPONENTS.map((entry) => entry.componentName),
);

/**
 * Leaves only necessary components to display actor in scene viewer
 */
export const filterPreviewComponents = (
  entity: Published<ResolvedActorDefinition>,
): ResolvedActorDefinition => ({
  ...entity,
  children: entity.children.map(filterPreviewComponents),
  components: entity.components.filter((component) =>
    ALLOWED_COMPONENT_NAMES.has(component.name),
  ),
});

export const removeAllChildren = (scene: Scene, mainActorId: string): void => {
  let index = 0;
  while (index < scene.children.length) {
    if (scene.children[index].id !== mainActorId) {
      scene.children[index].remove();
    } else {
      index += 1;
    }
  }
};
