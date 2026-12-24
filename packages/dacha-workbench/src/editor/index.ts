import type { GameDefinition } from 'dacha';
import { Store } from '../store/store';
import type { ReconcileFix } from '../schema/reconcile-config';
import type { Data, DataValue } from '../store/types';
import { Project, ProjectDraft, validateGame } from '../project';

export class Editor {
  private readonly store: Store;
  private snapshot?: Project;

  constructor(game: GameDefinition) {
    this.store = new Store(
      game as unknown as Data,
      console.error,
      (next, previous) => {
        validateGame(
          next as unknown as GameDefinition,
          previous as unknown as GameDefinition,
        );
      },
    );
  }

  /** Returns the same read-only project until the store publishes a change. */
  getSnapshot = (): Project => {
    const game = this.store.getSnapshot() as unknown as GameDefinition;
    if (this.snapshot?.game !== game) {
      this.snapshot = new Project(game);
    }
    return this.snapshot;
  };

  subscribe = (listener: () => void): (() => void) =>
    this.store.subscribe(listener);

  /**
   * Runs synchronous edits as one undoable transaction. The draft expires when
   * the callback returns.
   */
  execute(action: (project: ProjectDraft) => void): void {
    this.store.execute((draft) => action(new ProjectDraft(draft)));
  }

  /** A modal owns this history until close. Its callbacks cannot write to a later window. */
  openScope(): Pick<Editor, 'execute' | 'undo' | 'redo'> & { close(): void } {
    const scope = this.store.openScope();
    return {
      execute: (action: (project: ProjectDraft) => void): void =>
        scope.execute((draft) => action(new ProjectDraft(draft))),
      undo: scope.undo,
      redo: scope.redo,
      close: scope.close,
    };
  }

  reconcile(fixes: readonly ReconcileFix[]): void {
    if (!fixes.length) {
      return;
    }
    this.store.reconcile((draft) => {
      for (const { path, value } of fixes) {
        draft.set(path, value as DataValue);
      }
    });
  }

  undo(): void {
    this.store.undo();
  }

  redo(): void {
    this.store.redo();
  }
}
