import type { GameDefinition } from 'dacha';
import {
  findSceneActors,
  requireSceneActors,
  type ActorHierarchy,
} from './actors/hierarchy';
import { readTransform } from './actors/transform';
import type { ActorRef, TransformValues } from './actors/types';

export class Project {
  constructor(readonly game: GameDefinition) {}

  findActors(sceneId: string): ActorHierarchy | undefined {
    return findSceneActors(this.game, sceneId);
  }

  actors(sceneId: string): ActorHierarchy {
    return requireSceneActors(this.game, sceneId);
  }

  findTransform({ context, id }: ActorRef): TransformValues | undefined {
    const binding = this.findActors(context.id)?.find(id);
    if (binding) {
      return readTransform(binding.actor);
    }
  }

  actor({ context, id }: ActorRef): { readonly transform: TransformValues } {
    return { transform: readTransform(this.actors(context.id).get(id).actor) };
  }
}
