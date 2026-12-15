import type { Published } from '../types';
import type {
  GameDefinition,
  SceneDefinition,
  ResolvedActorDefinition,
  TemplateDefinition,
  TemplateResolver,
} from 'dacha';
import { getTemplateResolver } from '../../utils/get-template-resolver';
import { freezeTree } from '../../store/changes';
import {
  findOwner,
  type ActorOwner,
} from '../../utils/entity-paths/find-owner';

export interface ActorBinding {
  readonly actor: Published<ResolvedActorDefinition>;
  readonly path: readonly string[];
  readonly owner: Published<ActorOwner>;
}

export class ActorHierarchy {
  readonly roots: Published<ResolvedActorDefinition[]>;
  private readonly bindings = new Map<string, ActorBinding>();

  readonly sceneId: string;
  constructor(scene: Published<SceneDefinition>, resolver: TemplateResolver) {
    this.sceneId = scene.id;
    this.roots = freezeTree(
      resolver.resolveActors(scene.actors as SceneDefinition['actors']),
    );
    this.roots.forEach((root, index) => {
      const source = scene.actors[index];
      const rootPath = ['scenes', 'id:' + scene.id, 'actors', 'id:' + root.id];
      const visit = (
        actor: Published<ResolvedActorDefinition>,
        path: string[],
      ): void => {
        const owner = findOwner(source, rootPath, path);
        this.bindings.set(actor.id, freezeTree({ actor, path, owner }));
        for (const child of actor.children) {
          visit(child, path.concat('children', 'id:' + child.id));
        }
      };
      visit(root, rootPath);
    });
  }

  // Explorer events still carry displayed paths until the selection migration.
  selectionPath(id: string): string[] {
    return [...this.get(id).path];
  }

  find(id: string): ActorBinding | undefined {
    return this.bindings.get(id);
  }

  get(id: string): ActorBinding {
    const binding = this.find(id);
    if (!binding) {
      throw new Error(`Actor not found: ${id}`);
    }
    return binding;
  }
}

const cache = new WeakMap<
  Published<SceneDefinition['actors']>,
  WeakMap<TemplateResolver, ActorHierarchy>
>();

export function resolveScene(
  scene: Published<SceneDefinition>,
  templates?: Published<TemplateDefinition[]>,
): ActorHierarchy {
  const resolver = getTemplateResolver(templates);
  let entries = cache.get(scene.actors);
  if (!entries) {
    entries = new WeakMap();
    cache.set(scene.actors, entries);
  }
  let hierarchy = entries.get(resolver);
  if (hierarchy?.sceneId !== scene.id) {
    hierarchy = new ActorHierarchy(scene, resolver);
    entries.set(resolver, hierarchy);
  }
  return hierarchy;
}

export function findSceneActors(
  game: Published<GameDefinition>,
  sceneId: string,
): ActorHierarchy | undefined {
  const scene = game.scenes.find((item) => item.id === sceneId);
  if (scene) {
    return resolveScene(scene, game.templates);
  }
}

export function requireSceneActors(
  game: Published<GameDefinition>,
  sceneId: string,
): ActorHierarchy {
  const hierarchy = findSceneActors(game, sceneId);
  if (!hierarchy) {
    throw new Error(`Scene not found: ${sceneId}`);
  }
  return hierarchy;
}
