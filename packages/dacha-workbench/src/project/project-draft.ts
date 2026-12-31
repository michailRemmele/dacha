import type { GameDefinition, Field } from 'dacha';

import { createFieldDraft, type FieldDraft } from './fields/draft';
import { editBranch, type LocalStep } from './fields/nested';
import { findTarget, selectBranch, type FieldRef } from './fields/target';
import type { FieldOwner } from './fields/owner';

import type { ProjectSchemas } from '../schema/project-schemas';
import type { Draft } from '../store/store';

import { Project } from './project';

import { DraftTemplates } from './collections/draft-templates';
import { DraftAssets } from './collections/draft-assets';
import { DraftScenes } from './collections/draft-scenes';
import { DraftSystems } from './collections/draft-systems';

import { DraftSettings } from './settings/draft-settings';

import type { ActorContext } from './actors/identity';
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

  constructor(
    private draft: Draft,
    private schemas: ProjectSchemas,
  ) {
    this.templates = new DraftTemplates(draft, this.readProject);
    this.scenes = new DraftScenes(draft, this.readProject);
    this.assets = new DraftAssets(draft, this.readProject);
    this.systems = new DraftSystems(draft);
    this.settings = new DraftSettings(draft);
  }

  /** Read the project with all edits made so far in this transaction. */
  private readonly readProject = (): Project =>
    new Project(this.draft.get([]) as GameDefinition, this.schemas);

  /** Supply the owner’s schema so direct edits apply the same dependencies as the form. */
  fields(owner: FieldOwner, schema: Field[]): FieldDraft {
    return createFieldDraft(this.draft, this.readProject, owner, schema);
  }

  /**
   * Edit a stable target or one of its local descendants in the current transaction.
   * If the target disappeared, skip the action. Invalid local operations still fail.
   */
  editFields(
    ref: FieldRef,
    schemas: Field[][],
    action: (draft: FieldDraft) => void,
    path: LocalStep[] = [],
  ): void {
    return this.draft.guard(() => {
      const target = findTarget(this.readProject(), ref, schemas);
      if (!target) {
        return;
      }

      const branch = selectBranch(target, path);
      const root = this.fields(ref.owner, schemas[0] ?? []);
      return editBranch(root, branch, action);
    });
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

  /** Resolve each lookup against the latest edits in this transaction. */
  actors(context: ActorContext): DraftActors {
    return this.draft.guard(
      () => new DraftActors(this.draft, context, this.readProject),
    );
  }

  /**
   * Rechecks the group and returns changed references for cross-scene moves,
   * including descendants.
   */
  transfer(
    action: TransferAction,
    refs: ExplorerRef[],
    target: ExplorerRef | undefined,
  ): Relocation[] {
    return this.draft.guard(() => {
      const project = this.readProject();
      const plan = planTransfer(project, action, refs, target);
      if (!plan) {
        throw new Error('Invalid ' + action + ' ' + JSON.stringify(refs));
      }

      if (plan.kind === 'collection') {
        const { kind, ids } = plan.group;
        if (kind === 'asset') {
          this.assets.copy(ids);
        } else if (kind === 'scene') {
          this.scenes.copy(ids);
        } else {
          this.templates.copy(ids);
        }

        return [];
      }

      return transferActors(this.draft, plan, project);
    });
  }

  /**
   * A cascade requires confirmation for the same selection and unchanged scenes
   * and templates.
   */
  remove(refs: ExplorerRef[], confirmation?: RemovalPreview): void {
    this.draft.guard(() => {
      const project = this.readProject();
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
