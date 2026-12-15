import { Collection } from './collections/collection';
import type { Published } from './types';
import type {
  GameDefinition,
  SceneDefinition,
  AssetDefinition,
  SystemConfig,
  GlobalOption,
} from 'dacha';
import {
  findSceneActors,
  requireSceneActors,
  type ActorHierarchy,
} from './actors/hierarchy';
import { readTransform } from './actors/transform';
import type { ActorRef, TransformValues } from './actors/types';

export class Project {
  readonly scenes = new Collection<SceneDefinition>(
    () => this.game.scenes,
    (scene) => scene.id,
  );
  readonly assets = new Collection<AssetDefinition>(
    () => this.game.assets,
    (asset) => asset.id,
  );
  readonly systems = new Collection<SystemConfig>(
    () => this.game.systems,
    (system) => system.name,
  );
  readonly settings = new Collection<GlobalOption>(
    () => this.game.globalOptions,
    (group) => group.name,
  );

  constructor(readonly game: Published<GameDefinition>) {}

  get startSceneId(): string | null {
    return this.game.startSceneId;
  }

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
