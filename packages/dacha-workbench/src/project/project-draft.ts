import { DraftAssets } from './collections/draft-assets';
import { DraftScenes } from './collections/draft-scenes';
import { DraftSystems } from './collections/draft-systems';
import { DraftSettings } from './settings/draft-settings';
import type { Draft } from '../store/store';
import type { ActorRef } from './actors/types';
import type { DraftTransform } from './actors/transform';
import { DraftActors } from './actors/draft-actors';

export class ProjectDraft {
  readonly scenes: DraftScenes;
  readonly assets: DraftAssets;
  readonly systems: DraftSystems;
  readonly settings: DraftSettings;

  constructor(private draft: Draft) {
    this.scenes = new DraftScenes(draft);
    this.assets = new DraftAssets(draft);
    this.systems = new DraftSystems(draft);
    this.settings = new DraftSettings(draft);
  }

  get startSceneId(): string | null {
    return this.draft.get(['startSceneId']) as string | null;
  }

  set startSceneId(id: string | null) {
    if (id !== null) {
      this.scenes.get(id);
    }
    this.draft.set(['startSceneId'], id);
  }

  actors(sceneId: string): DraftActors {
    return this.draft.guard(() => new DraftActors(this.draft, sceneId));
  }

  actor({ context, id }: ActorRef): { readonly transform: DraftTransform } {
    return { transform: this.actors(context.id).transform(id) };
  }
}
