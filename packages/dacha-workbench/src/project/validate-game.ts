import type { GameDefinition } from 'dacha';
import { getTemplateResolver } from '../utils/get-template-resolver';
import { resolveScene } from './actors/hierarchy';

export function validateGame(
  next: GameDefinition,
  previous: GameDefinition,
): void {
  const templatesChanged = next.templates !== previous.templates;
  if (!templatesChanged && next.scenes === previous.scenes) {
    return;
  }
  if (templatesChanged) {
    getTemplateResolver(next.templates);
  }
  const existing = new Set(previous.scenes);
  const ids = new Set<string>();
  for (const scene of next.scenes) {
    if (ids.has(scene.id)) {
      throw new Error(`Duplicate scene ID "${scene.id}"`);
    }
    ids.add(scene.id);
    if (templatesChanged || !existing.has(scene)) {
      resolveScene(scene, next.templates);
    }
  }
}
