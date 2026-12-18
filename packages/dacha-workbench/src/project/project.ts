import type {
  TemplateDefinition,
  GameDefinition,
  SceneDefinition,
  AssetDefinition,
  SystemConfig,
  GlobalOption,
} from 'dacha';

import { removedComponents } from './actors/components/edit';
import {
  resolveFields,
  type FieldOwner,
  type FieldSnapshot,
} from './fields/owner';
import type { Published } from './types';

import { Collection } from './collections/collection';

import {
  getRemovedChildren,
  type RemovedChild,
} from './actors/removed-children';
import type { ActorContext, ActorRef } from './actors/identity';
import {
  findHierarchy,
  requireHierarchy,
  type ActorHierarchy,
} from './actors/hierarchy';
import {
  readTransform,
  type TransformValues,
} from './actors/components/transform';

import type { ExplorerRef } from './selection/references';
import {
  resolveSources,
  planTransfer,
  type TransferAction,
} from './selection/transfer';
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

  constructor(readonly game: Published<GameDefinition>) {}

  get startSceneId(): string | null {
    return this.game.startSceneId;
  }

  /** Returns the visible tree, or undefined if the scene or template is gone. */
  findActors(context: ActorContext): ActorHierarchy | undefined {
    return findHierarchy(this.game, context);
  }

  /** Returns the visible tree. Throws if the scene or template is missing. */
  actors(context: ActorContext): ActorHierarchy {
    return requireHierarchy(this.game, context);
  }

  /** Effective fields and local authorship in this revision, if the owner still exists. */
  findFields(owner: FieldOwner): FieldSnapshot | undefined {
    const source = resolveFields(this.game, owner);
    if (!source) {
      return;
    }
    const { values, overrides, added } = source;
    return { values, overrides, added };
  }

  findTransform({ context, id }: ActorRef): TransformValues | undefined {
    const binding = this.findActors(context)?.find(id);
    if (binding) {
      return readTransform(binding.actor);
    }
  }

  actor({ context, id }: ActorRef): { readonly transform: TransformValues } {
    return { transform: readTransform(this.actors(context).get(id).actor) };
  }

  /**
   * Lists direct children hidden by this instance that still exist in its base.
   */
  getRemovedChildren({ context, id }: ActorRef): RemovedChild[] {
    return getRemovedChildren(this.game, this.actors(context).get(id));
  }

  getRemovedComponents({ context, id }: ActorRef): string[] {
    return removedComponents(this.game, this.actors(context).get(id));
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
