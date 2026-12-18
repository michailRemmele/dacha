import type { GameDefinition, ReferenceWalker, Field } from 'dacha';

import { createFieldDraft, type FieldDraft } from './fields/draft';
import type { FieldOwner } from './fields/owner';

import type { Draft } from '../store/store';

import { Project } from './project';

import { DraftTemplates } from './collections/draft-templates';
import { DraftAssets } from './collections/draft-assets';
import { DraftScenes } from './collections/draft-scenes';
import { DraftSystems } from './collections/draft-systems';

import { DraftSettings } from './settings/draft-settings';

import type { ActorContext, ActorRef } from './actors/identity';
import type { DraftTransform } from './actors/components/transform';
import { DraftActors } from './actors/draft-actors';

import {
  transferActors,
  planTransfer,
  type TransferAction,
} from './selection/transfer';
import type { ExplorerRef, Relocation } from './selection/references';
import { planRemoval, type RemovalPreview } from './selection/removal';

/**
 * The editable project during one `Editor.execute` callback. Reads include
 * earlier edits in the transaction. The draft expires when the callback ends.
 */
export class ProjectDraft {
  readonly templates: DraftTemplates;
  readonly scenes: DraftScenes;
  readonly assets: DraftAssets;
  readonly systems: DraftSystems;
  readonly settings: DraftSettings;

  constructor(private draft: Draft) {
    this.templates = new DraftTemplates(draft);
    this.scenes = new DraftScenes(draft);
    this.assets = new DraftAssets(draft);
    this.systems = new DraftSystems(draft);
    this.settings = new DraftSettings(draft);
  }

  /** Supply the owner’s schema so direct edits apply the same dependencies as the form. */
  fields(owner: FieldOwner, schema: Field[]): FieldDraft {
    return createFieldDraft(this.draft, owner, schema);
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

  /** Reuses the context across edits and resolves actors on each lookup. */
  actors(context: ActorContext): DraftActors {
    return this.draft.guard(
      () => new DraftActors(this.draft, context, this.templates),
    );
  }

  /** Reads the latest values on each access until the transaction ends. */
  actor({ context, id }: ActorRef): { readonly transform: DraftTransform } {
    return { transform: this.actors(context).transform(id) };
  }

  /**
   * Rechecks the group and returns changed references for cross-scene moves,
   * including descendants.
   */
  transfer(
    action: TransferAction,
    refs: ExplorerRef[],
    target: ExplorerRef | undefined,
    walker: ReferenceWalker,
  ): Relocation[] {
    return this.draft.guard(() => {
      const plan = planTransfer(
        new Project(this.draft.get([]) as GameDefinition),
        action,
        refs,
        target,
      );
      if (!plan) {
        throw new Error('Invalid ' + action + ' ' + JSON.stringify(refs));
      }

      if (plan.kind === 'collection') {
        const { kind, ids } = plan.group;
        if (kind === 'asset') {
          this.assets.copy(ids, walker);
        } else if (kind === 'scene') {
          this.scenes.copy(ids, walker);
        } else {
          this.templates.copy(ids, walker);
        }

        return [];
      }

      return transferActors(this.draft, plan, walker);
    });
  }

  /**
   * A cascade requires confirmation for the same selection and unchanged scenes
   * and templates.
   */
  remove(refs: ExplorerRef[], confirmation?: RemovalPreview): void {
    this.draft.guard(() => {
      const project = new Project(this.draft.get([]) as GameDefinition);
      const plan = planRemoval(project, refs);
      const stale =
        confirmation &&
        (!confirmation.isCurrent(project) ||
          !confirmation.matchesSelection(refs));

      if (!plan || stale || (plan.counts && !confirmation)) {
        throw new Error('Invalid or stale removal ' + JSON.stringify(refs));
      }

      plan.apply(this.draft, this.scenes);
    });
  }
}
