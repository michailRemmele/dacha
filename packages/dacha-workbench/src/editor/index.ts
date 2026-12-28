import type { GameDefinition } from 'dacha';
import { ProjectSchemas } from '../schema/project-schemas';
import { Store } from '../store/store';
import type { ReconcileFix } from '../schema/reconcile-config';
import type { Data, DataValue } from '../store/types';
import { Project, ProjectDraft, validateGame } from '../project';

/**
 * Omit the context to record a project edit or replay any next step.
 * An asset editor can only replay the next step for its own asset.
 */
export interface HistoryContext {
  readonly assetId: string;
}

export class Editor {
  private readonly store: Store;
  private snapshot?: Project;

  constructor(
    game: GameDefinition,
    private schemas = new ProjectSchemas(),
  ) {
    this.store = new Store(
      game as unknown as Data,
      console.error,
      (next, previous) => {
        validateGame(
          next as unknown as GameDefinition,
          previous as unknown as GameDefinition,
          this.schemas,
        );
      },
    );
  }

  /** Returns the same read-only project until the data or schemas change. */
  getSnapshot = (): Project => {
    const game = this.store.getSnapshot() as unknown as GameDefinition;
    if (
      this.snapshot?.game !== game ||
      this.snapshot.schemas !== this.schemas
    ) {
      this.snapshot = new Project(game, this.schemas);
    }
    return this.snapshot;
  };

  /**
   * Subscribes to changes in game data and schemas. Set `gameOnly` to skip
   * schema reloads that leave game data unchanged. Returns an unsubscribe function.
   */
  subscribe = (
    listener: () => void,
    { gameOnly = false } = {},
  ): (() => void) => {
    if (!gameOnly) {
      return this.store.subscribe(listener);
    }

    let previous = this.store.getSnapshot();
    return this.store.subscribe(() => {
      const current = this.store.getSnapshot();
      if (current !== previous) {
        previous = current;
        listener();
      }
    });
  };

  /**
   * Runs synchronous edits as one undoable transaction. The draft expires when
   * the callback returns.
   */
  execute(
    action: (project: ProjectDraft) => void,
    context?: HistoryContext,
  ): void {
    this.store.execute(
      (draft) => action(new ProjectDraft(draft, this.schemas)),
      context?.assetId,
    );
  }

  /** Publish new schemas and any repairs together. Only repairs reset history. */
  reconcile(fixes: readonly ReconcileFix[], schemas = this.schemas): void {
    const previous = this.schemas;
    this.schemas = schemas;
    try {
      this.store.reconcile(
        (draft) => {
          for (const { path, value } of fixes) {
            draft.set(path, value as DataValue);
          }
        },
        { notifyIfUnchanged: previous !== schemas },
      );
    } catch (error) {
      this.schemas = previous;
      throw error;
    }
  }

  undo(context?: HistoryContext): void {
    this.store.undo(context?.assetId);
  }

  redo(context?: HistoryContext): void {
    this.store.redo(context?.assetId);
  }
}
