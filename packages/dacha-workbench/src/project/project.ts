import type {
  Field,
  TemplateDefinition,
  ResolvedActorDefinition,
  GameDefinition,
  SceneDefinition,
  AssetDefinition,
  SystemConfig,
  GlobalOption,
} from 'dacha';

import type { ProjectSchemas } from '../schema/project-schemas';
import type { FieldOwner, FieldSnapshot } from './fields/owner';
import { findTarget, resolveTarget, type FieldRef } from './fields/target';
import type { Published } from './types';

import { Collection } from './collections/collection';

import type { RemovedChild } from './actors/overrides';
import type { ActorContext, ActorRef } from './actors/identity';
import type { ActorHierarchy, HierarchyResolver } from './actors/hierarchy';
import type { ExplorerRef } from './selection/references';
import {
  resolveSources,
  planTransfer,
  type TransferAction,
} from './selection/transfer';
import { resolveTemplateSource } from './selection/create-template';
import { planRemoval, type RemovalPreview } from './selection/removal';

/**
 * Read-only view of one project revision. Resolve an ActorRef against the
 * latest snapshot to see edits made since this one was published.
 */
export class Project {
  readonly templates = new Collection<TemplateDefinition>(
    () => this.game.templates,
    (item) => item.id,
  );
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

  constructor(
    readonly game: Published<GameDefinition>,
    readonly schemas: ProjectSchemas,
  ) {}

  get resolver(): HierarchyResolver {
    return this.schemas.getResolver(this.game.templates);
  }

  get startSceneId(): string | null {
    return this.game.startSceneId;
  }

  /** Returns the visible tree, or undefined if the scene or template is gone. */
  findActors(context: ActorContext): ActorHierarchy | undefined {
    if (context.kind === 'scene') {
      const scene = this.scenes.find(context.id);
      return scene && this.resolver.resolveScene(scene);
    }

    return this.resolver.findDefinition(context.id);
  }

  /** Returns the visible tree. Throws if the scene or template is missing. */
  actors(context: ActorContext): ActorHierarchy {
    const tree = this.findActors(context);
    if (!tree) {
      throw new Error('Missing ' + context.kind + ' ' + context.id);
    }

    return tree;
  }

  /** Resolve a temporary instance without inserting it into a scene. */
  resolveInstance(templateId: string, id: string): ResolvedActorDefinition {
    return this.resolver.templates.resolveInstance(templateId, id);
  }

  /** Require a stable path and explain invalid steps to the caller. */
  requireFields(ref: FieldRef, schemas: Field[][] = []): FieldSnapshot {
    return resolveTarget(this, ref, schemas).source;
  }

  /** Effective fields and local authorship, if the owner and path still exist. */
  findFields(
    ref: FieldOwner | FieldRef,
    schemas: Field[][] = [],
  ): FieldSnapshot | undefined {
    const target = 'owner' in ref ? ref : { owner: ref, steps: [] };
    return findTarget(this, target, schemas)?.source;
  }

  /**
   * Lists direct children hidden in this layer, in base order with their names after restore.
   */
  getRemovedChildren({ context, id }: ActorRef): RemovedChild[] {
    return [...this.actors(context).get(id).removedChildren];
  }

  getRemovedComponents({ context, id }: ActorRef): string[] {
    return [...this.actors(context).get(id).removedComponents];
  }

  /** Whether the selection is one local scene actor that can become a linked instance. */
  canCreateTemplateFrom(selection: readonly ExplorerRef[]): boolean {
    return !!resolveTemplateSource(this, selection);
  }

  canTransfer(
    action: TransferAction,
    refs: ExplorerRef[],
    target?: ExplorerRef,
  ): boolean {
    return !!planTransfer(this, action, refs, target);
  }

  /** Preserve selection order and skip descendants of selected parents. */
  resolveClipboardSources(
    refs: ExplorerRef[],
    action: 'copy' | 'move',
  ): ExplorerRef[] | undefined {
    return resolveSources(this, refs, action)?.roots;
  }

  /** Ask for confirmation when the preview includes dependent items. */
  planRemoval(refs: ExplorerRef[]): RemovalPreview | undefined {
    return planRemoval(this, refs);
  }
}
