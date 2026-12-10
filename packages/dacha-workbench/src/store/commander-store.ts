import { Store } from './store';
import { commands } from './commands';
import type { Command as CommandHandler } from './commands/command';
import type { Data, DataValue, ListenerFn, CommandPayload } from './types';

const HISTORY_SIZE = 100;

interface HistoryOperationEffect {
  undo: () => void;
  redo: () => void;
}

interface HistoryOperation {
  undo: () => void;
  redo: () => void;
  effects: HistoryOperationEffect[];
}

// History metadata belongs to the enclosing dispatch, including for a single edit.
type CommandStep = CommandPayload & { scope?: never; isEffect?: never };

type CommandEvent = {
  scope: string;
  isEffect?: boolean;
} & (
  | (CommandPayload & { commands?: never })
  | { commands: readonly CommandStep[]; command?: never; options?: never }
);

interface CommandControlEvent {
  scope: string;
}

export class CommanderStore {
  private store: Store;
  private commands: Record<string, CommandHandler>;
  private undoHistory: Record<string, HistoryOperation[]>;
  private redoHistory: Record<string, HistoryOperation[]>;

  constructor(data: Data) {
    this.store = new Store(data);
    this.commands = Object.keys(commands).reduce(
      (acc: Record<string, CommandHandler>, key) => {
        const SomeCommand = commands[key];
        acc[key] = new SomeCommand(this.store);

        return acc;
      },
      {},
    );
    this.undoHistory = {};
    this.redoHistory = {};
  }

  get(path: string[]): unknown {
    return this.store.get(path);
  }

  /**
   * Assigns a value directly to the store without adding the change to the undo/redo history.
   *
   * @param path - The path to the value in the store.
   * @param value - The value to assign.
   */
  assign(path: string[], value: DataValue): void {
    this.store.set(path, value);
  }

  subscribe(listener: ListenerFn): () => void {
    return this.store.subscribe(listener);
  }

  /** Runs `fn` and notifies the listeners once it ends. See {@link Store.batch}. */
  batch(fn: () => void): void {
    this.store.batch(fn);
  }

  /** Records one undoable action, or appends it to the previous action in the scope. */
  dispatch(event: CommandEvent): void {
    const { scope, isEffect = false } = event;
    if (event.commands) {
      this.batch(() => {
        let joinPrevious = isEffect;
        for (const step of event.commands) {
          if (this.record(step, scope, joinPrevious)) {
            joinPrevious = true;
          }
        }
      });
    } else {
      this.record(event, scope, isEffect);
    }
  }

  private record(
    { command, options }: CommandPayload,
    scope: string,
    joinPrevious: boolean,
  ): boolean {
    const cmd = this.commands[command];

    if (!cmd) {
      return false;
    }

    const undo = cmd.execute(options);
    const redo = cmd.execute.bind(cmd, options);

    if (undo === undefined) {
      return false;
    }

    this.undoHistory[scope] ??= [];

    if (joinPrevious && this.undoHistory[scope].length > 0) {
      const lastOperation = this.undoHistory[scope].at(-1) as HistoryOperation;
      lastOperation.effects.push({ undo, redo });
      return true;
    }

    this.undoHistory[scope].push({ undo, redo, effects: [] });

    if (this.undoHistory[scope].length > HISTORY_SIZE) {
      this.undoHistory[scope].shift();
    }

    this.redoHistory[scope] = [];
    return true;
  }

  undo(event: CommandControlEvent): void {
    const { scope } = event;

    if (this.undoHistory[scope]?.length > 0) {
      const operation = this.undoHistory[scope].pop() as HistoryOperation;

      this.store.batch(() => {
        for (let j = operation.effects.length - 1; j >= 0; j -= 1) {
          operation.effects[j].undo();
        }
        operation.undo();
      });

      this.redoHistory[scope].push(operation);
    }
  }

  redo(event: CommandControlEvent): void {
    const { scope } = event;

    if (this.redoHistory[scope]?.length > 0) {
      const operation = this.redoHistory[scope].pop() as HistoryOperation;

      this.store.batch(() => {
        operation.redo();
        operation.effects.forEach((effect) => effect.redo());
      });

      this.undoHistory[scope].push(operation);
    }
  }

  clear(event?: CommandControlEvent): void {
    if (!event) {
      this.undoHistory = {};
      this.redoHistory = {};
      return;
    }

    const { scope } = event;

    delete this.undoHistory[scope];
    delete this.redoHistory[scope];
  }
}
