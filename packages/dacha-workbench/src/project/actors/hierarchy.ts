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
  getActorOverride,
  getRemovedChildren,
  getRemovedComponents,
  hasModifiedFields,
  type RemovedChild,
} from './overrides';
import {
  qualifyActorId,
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
  /** Scene placement alone leaves an instance linked. Descendant edits stay on the descendant. */
  readonly status: 'local' | 'linked' | 'modified';
  readonly isNameOverridden: boolean;
  /** Only removals that can be restored in this layer. */
  readonly removedChildren: readonly RemovedChild[];
  readonly removedComponents: readonly string[];
}

/**
 * Locates the list that stores children added to this parent. For an
 * inherited parent, the enclosing instance stores them in addedChildren.
 */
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
 * Maps each visible actor in a scene or template to its effective values
 * and the saved declaration that owns its edits.
 */
export class ActorHierarchy {
  private readonly bindings = new Map<string, ActorBinding>();

  /** Matches resolved roots to saved declarations by position and checks their IDs. */
  constructor(
    readonly context: ActorContext,
    readonly roots: Published<ResolvedActorDefinition[]>,
    sources: Published<ActorDefinition[]>,
    path: string[],
    private readonly templates: Published<TemplateDefinition[]>,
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
  }

  private getRemovalBase(
    source: ActorOwner['declaration'],
  ): ActorHierarchy | undefined {
    if (
      source.templateId === undefined ||
      !Object.values(source.overrides).some(
        (entry) => entry?.removed || entry?.removedComponents?.length,
      )
    ) {
      return;
    }

    const base = findDefinition(source.templateId, this.templates);
    if (!base) {
      throw new Error('Missing template ' + source.templateId);
    }

    return base;
  }

  private bind(
    actor: ActorBinding['actor'],
    owner: ActorOwner,
    ownerId: string,
    parentId?: string,
    inheritedBase?: ActorHierarchy,
  ): void {
    const ref = { context: this.context, id: actor.id };
    const { declaration: source, target } = owner;
    const override = getActorOverride(owner);
    const children = source.children ?? override?.addedChildren;
    const isNameOverridden = target !== '' && override?.name !== undefined;

    const base = target === '' ? this.getRemovalBase(source) : inheritedBase;
    const inherited = base?.get(qualifyActorId(base.context.id, target)).actor;
    const visibleInheritedCount =
      actor.children.length - (children?.length ?? 0);
    const removedChildren = getRemovedChildren(
      inherited,
      source,
      ownerId,
      visibleInheritedCount,
    );
    const removedComponents = getRemovedComponents(
      inherited,
      actor,
      override?.removedComponents,
    );

    let status: ActorBinding['status'] = 'local';
    if (source.templateId !== undefined) {
      // A scene instance owns its placement even under another actor.
      const isSceneInstance = this.context.kind === 'scene' && target === '';
      const modified =
        isNameOverridden ||
        children?.length ||
        override?.addedComponents?.length ||
        removedChildren.length ||
        removedComponents.length ||
        hasModifiedFields(actor, override?.components, isSceneInstance);
      status = modified ? 'modified' : 'linked';
    }

    this.bindings.set(
      actor.id,
      freezeTree({
        ref,
        actor,
        owner,
        parentId,
        ownerId,
        status,
        isNameOverridden,
        removedChildren,
        removedComponents,
      }),
    );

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
        base,
      );
    }
  }

  /** Use when a resolved ID may refer to an actor that is now hidden or deleted. */
  find(id: string): ActorBinding | undefined {
    return this.bindings.get(id);
  }

  /** Throws if the actor is missing so an edit cannot silently skip its target. */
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

/**
 * Resolves a scene's instances and reuses the hierarchy across snapshots
 * while the scene ID, actor list and template resolver stay the same.
 */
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
      templates ?? [],
    );
    entries.set(resolver, tree);
  }

  return tree;
}

function findDefinition(
  id: string,
  templates: Published<TemplateDefinition[]>,
): ActorHierarchy | undefined {
  const resolver = getTemplateResolver(templates);
  let entries = templateHierarchies.get(resolver);
  if (!entries) {
    entries = new Map();
    templateHierarchies.set(resolver, entries);
  }

  let tree = entries.get(id);
  if (!tree) {
    const source = templates.find((item) => item.id === id);
    if (!source) {
      return;
    }

    tree = new ActorHierarchy(
      { kind: 'template', id },
      [resolver.resolveTemplate(id)],
      [source],
      ['templates'],
      templates,
    );
    entries.set(id, tree);
  }

  return tree;
}

/** Use for references whose scene or template may have been deleted. */
export function findHierarchy(
  game: Published<GameDefinition>,
  context: ActorContext,
): ActorHierarchy | undefined {
  if (context.kind === 'scene') {
    const scene = game.scenes?.find((item) => item.id === context.id);
    return scene && resolveScene(scene, game.templates);
  }

  return findDefinition(context.id, game.templates);
}

/** Use when the operation must fail if its scene or template no longer exists. */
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
