import { DEFAULT_LAYER_ID } from '../../../../../../project/settings/draft-physics-settings';
export const PHYSICS_SETTINGS_PATH = [
  'globalOptions',
  'name:physics',
  'options',
];

export const COLLISION_LAYERS_PATH = [
  ...PHYSICS_SETTINGS_PATH,
  'collisionLayers',
];
export { DEFAULT_LAYER_ID };

export const DEFAULT_LAYER = {
  id: DEFAULT_LAYER_ID,
  name: DEFAULT_LAYER_ID,
};
