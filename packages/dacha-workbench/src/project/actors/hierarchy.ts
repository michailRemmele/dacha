import type {
  GameDefinition,
  SceneDefinition,
  ActorDefinition,
  ResolvedActorDefinition,
  TemplateDefinition,
  TemplateResolver,
} from 'dacha';

import type { Published } from '../types';
import { getTemplateResolver } from '../../utils/get-template-resolver';
import { freezeTree } from '../../store/changes';

import {
  qualifyLocalActorId,
  getRelativeTarget,
  type ActorContext,
  type ActorRef,
} from './identity';

/**
 * The saved declaration that receives edits. Inherited edits go to the
 * enclosing instance. A local addition owns its edits.
 */
export interface ActorOwner {
  readonly declaration: Published<ActorDefinition>;
  readonly savedPath: readonly string[];
  /**
   * Relative override key for an inherited child. Empty when the visible
   * actor is the declaration itself, including an instance root.
   */
  readonly target: string;
}

/**
 * A visible actor and the declaration that receives its edits. A binding
 * captures one resolved tree. Keep its ref and look it up again after edits.
 */
export interface ActorBinding {
  readonly ref: ActorRef;
  /** Resolved ID of the owner. Inherited children share it with their instance. */
  readonly ownerId: string;
  /** Visible parent, which can differ from the owner. */
  readonly parentId?: string;
  /** Effective values after inheritance, overrides and defaults. */
  readonly actor: Published<ResolvedActorDefinition>;
  readonly owner: ActorOwner;
}

export function getChildListPath({
  declaration,
  savedPath,
  target,
}: ActorOwner): string[] {
  if (declaration.templateId === undefined) {
    return savedPath.concat('children');
  }
  return savedPath.concat('overrides', target, 'addedChildren');
}

/**
 * Indexes the visible tree of one scene or template after inheritance and
 * overrides. Use it to resolve actor IDs before reading or editing.
 */
export class ActorHierarchy {
  private readonly bindings = new Map<string, ActorBinding>();
  readonly all: readonly ActorBinding[];

  constructor(
    readonly context: ActorContext,
    readonly roots: Published<ResolvedActorDefinition[]>,
    sources: Published<ActorDefinition[]>,
    path: string[],
  ) {
    freezeTree(roots);

    roots.forEach((root, index) => {
      const declaration = sources[index];
      if (declaration.id !== root.id) {
        throw new Error('Unmatched root ' + root.id);
      }

      this.bind(
        root,
        {
          declaration,
          savedPath: path.concat('id:' + declaration.id),
          target: '',
        },
        root.id,
      );
    });

    this.all = Object.freeze([...this.bindings.values()]);
  }

  private bind(
    actor: ActorBinding['actor'],
    owner: ActorOwner,
    ownerId: string,
    parentId?: string,
  ): void {
    const ref = { context: this.context, id: actor.id };
    this.bindings.set(
      actor.id,
      freezeTree({ ref, actor, owner, parentId, ownerId }),
    );

    const source = owner.declaration;
    let children = source.children;
    if (
      source.templateId !== undefined &&
      Object.hasOwn(source.overrides, owner.target)
    ) {
      children = source.overrides[owner.target]?.addedChildren;
    }

    const locals = new Map<string, Published<ActorDefinition>>();
    for (const child of children ?? []) {
      const id = qualifyLocalActorId(this.context, child.id);
      locals.set(id, child);
    }

    for (const child of actor.children) {
      const local = locals.get(child.id);
      if (local) {
        const savedPath = getChildListPath(owner).concat('id:' + local.id);
        this.bind(
          child,
          { declaration: local, savedPath, target: '' },
          child.id,
          actor.id,
        );
        continue;
      }

      if (source.templateId === undefined) {
        throw new Error('Missing declaration for ' + child.id);
      }

      this.bind(
        child,
        { ...owner, target: getRelativeTarget(ownerId, child.id) },
        ownerId,
        actor.id,
      );
    }
  }

  find(id: string): ActorBinding | undefined {
    return this.bindings.get(id);
  }

  get(id: string): ActorBinding {
    const binding = this.find(id);
    if (!binding) {
      throw new Error('Actor not found: ' + id);
    }

    return binding;
  }
}

const sceneHierarchies = new WeakMap<
  Published<SceneDefinition['actors']>,
  WeakMap<TemplateResolver, ActorHierarchy>
>();

const templateHierarchies = new WeakMap<
  TemplateResolver,
  Map<string, ActorHierarchy>
>();

export function resolveScene(
  scene: Published<SceneDefinition>,
  templates?: Published<TemplateDefinition[]>,
): ActorHierarchy {
  const resolver = getTemplateResolver(templates);
  let entries = sceneHierarchies.get(scene.actors);
  if (!entries) {
    entries = new WeakMap();
    sceneHierarchies.set(scene.actors, entries);
  }

  let tree = entries.get(resolver);
  if (tree?.context.id !== scene.id) {
    tree = new ActorHierarchy(
      { kind: 'scene', id: scene.id },
      resolver.resolveActors(scene.actors as SceneDefinition['actors']),
      scene.actors,
      ['scenes', 'id:' + scene.id, 'actors'],
    );
    entries.set(resolver, tree);
  }

  return tree;
}

export function resolveDefinition(
  source: Published<TemplateDefinition>,
  templates: Published<TemplateDefinition[]>,
): ActorHierarchy {
  const resolver = getTemplateResolver(templates);
  let entries = templateHierarchies.get(resolver);
  if (!entries) {
    entries = new Map();
    templateHierarchies.set(resolver, entries);
  }

  let tree = entries.get(source.id);
  if (!tree) {
    tree = new ActorHierarchy(
      { kind: 'template', id: source.id },
      [resolver.resolveTemplate(source.id)],
      [source],
      ['templates'],
    );
    entries.set(source.id, tree);
  }

  return tree;
}

export function findHierarchy(
  game: Published<GameDefinition>,
  context: ActorContext,
): ActorHierarchy | undefined {
  if (context.kind === 'scene') {
    const scene = game.scenes?.find((item) => item.id === context.id);
    return scene && resolveScene(scene, game.templates);
  }

  const template = game.templates?.find((item) => item.id === context.id);

  return template && resolveDefinition(template, game.templates);
}

export function requireHierarchy(
  game: Published<GameDefinition>,
  context: ActorContext,
): ActorHierarchy {
  const hierarchy = findHierarchy(game, context);
  if (!hierarchy) {
    throw new Error('Missing ' + context.kind + ' ' + context.id);
  }

  return hierarchy;
}
