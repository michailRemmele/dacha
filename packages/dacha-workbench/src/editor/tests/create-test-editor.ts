import type { GameDefinition } from 'dacha';
import { Editor } from '..';

export function createTestEditor(game: Partial<GameDefinition>): Editor {
  return new Editor({
    scenes: [],
    templates: [],
    assets: [],
    systems: [],
    globalOptions: [],
    startSceneId: null,
    ...game,
  });
}
