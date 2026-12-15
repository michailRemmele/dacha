import type { Draft } from '../store/store';
import type { ActorRef } from './actors/types';
import type { DraftTransform } from './actors/transform';
import { DraftActors } from './actors/draft-actors';

export class ProjectDraft {
  constructor(private draft: Draft) {}

  actors(sceneId: string): DraftActors {
    return this.draft.guard(() => new DraftActors(this.draft, sceneId));
  }

  actor({ context, id }: ActorRef): { readonly transform: DraftTransform } {
    return { transform: this.actors(context.id).transform(id) };
  }
}
