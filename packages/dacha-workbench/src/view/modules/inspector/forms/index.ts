import { SceneForm } from './scene-form';
import { ActorForm } from './actor-form';
import { AssetForm } from './asset-form';

import type { FormComponent } from './types';

export const forms: Record<string, FormComponent> = {
  scene: SceneForm,
  template: ActorForm,
  actor: ActorForm,
  asset: AssetForm,
};
