import { ROOT_SCOPE } from '../consts/scopes';
import type { Editor } from '../editor';
import { getByPath } from '../utils/get-by-path';
import { applyCommand } from './commands';
import type { Draft, Scope } from './store';
import type { CommandPayload } from './types';

type CommandEvent = {
  scope: string;
  isEffect?: boolean;
} & (
  | (CommandPayload & { commands?: never })
  | { commands: readonly CommandPayload[]; command?: never; options?: never }
);

/** Adapter for path-based clients. Remove once they use Editor directly. */
export class CommanderStore {
  private temporaryScope?: { name: string; scope: Scope };

  constructor(readonly editor: Editor) {}

  get(path: string[]): unknown {
    return getByPath(this.editor.getSnapshot().game, path);
  }

  subscribe(listener: () => void): () => void {
    return this.editor.subscribe(listener);
  }

  openScope(name: string): () => void {
    const scope = this.editor.store.openScope();
    this.temporaryScope = { name, scope };
    return () => {
      scope.close();
      this.temporaryScope = undefined;
    };
  }

  private scope(name: string): Omit<Scope, 'close'> {
    if (name === ROOT_SCOPE) {
      return this.editor.store;
    }
    if (this.temporaryScope?.name !== name) {
      throw new Error('Inactive history scope');
    }
    return this.temporaryScope.scope;
  }

  batch(scope: string, action: (draft: Draft) => void): void {
    this.scope(scope).execute(action);
  }

  dispatch(event: CommandEvent): void {
    this.scope(event.scope).execute((draft) => {
      for (const step of event.commands ?? [event]) {
        applyCommand(draft, step);
      }
    }, event.isEffect);
  }

  undo({ scope }: { scope: string }): void {
    this.scope(scope).undo();
  }
  redo({ scope }: { scope: string }): void {
    this.scope(scope).redo();
  }
}
