import type { GameDefinition } from 'dacha';
import type { ProjectSchemas } from '../../schema/project-schemas';
import { Editor } from '..';

export const createTestEditor = (
  game: Partial<GameDefinition>,
  schemas?: ProjectSchemas,
): Editor => {
  return new Editor(
    {
      scenes: [],
      templates: [],
      assets: [],
      systems: [],
      globalOptions: [],
      startSceneId: null,
      ...game,
    },
    schemas,
  );
};
