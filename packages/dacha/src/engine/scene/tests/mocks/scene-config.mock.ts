import type { SceneDefinition } from '../../../types';

export const getSceneConfigMock = (id: string): SceneDefinition => ({
  id,
  name: id,
  actors: [],
});
