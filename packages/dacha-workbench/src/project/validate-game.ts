import type { GameDefinition } from 'dacha';
import type { ProjectSchemas } from '../schema/project-schemas';

export const validateGame = (
  next: GameDefinition,
  previous: GameDefinition,
  schemas: ProjectSchemas,
): void => {
  const templatesChanged = next.templates !== previous.templates;
  if (!templatesChanged && next.scenes === previous.scenes) {
    return;
  }
  const resolver = schemas.getResolver(next.templates);

  const existing = new Map(
    previous.scenes.map((scene) => [scene.id, scene.actors]),
  );
  const ids = new Set<string>();
  for (const scene of next.scenes) {
    if (ids.has(scene.id)) {
      throw new Error(`Duplicate scene ID "${scene.id}"`);
    }
    ids.add(scene.id);
    if (templatesChanged || existing.get(scene.id) !== scene.actors) {
      resolver.resolveScene(scene);
    }
  }
};
