import { DraftExecution } from './draft-execution';
import type { Data, DataValue } from './types';
import {
  type Change,
  WritableState,
  freezeTree,
  ensure,
  insert,
  move,
  remove,
  set,
} from './changes';

type Path = readonly string[];

type Action = (draft: Draft) => void;

export interface Draft {
  guard<T>(operation: () => T): T;
  find(path: Path): unknown;
  get(path: Path): unknown;
  set(path: Path, value: DataValue): void;
  ensure(path: Path, seed: DataValue): void;
  insert(path: Path, value: DataValue, index: number): void;
  remove(path: Path): void;
  move(paths: readonly Path[], destination: Path, index: number): void;
}

interface HistoryEntry {
  readonly label?: string;
  readonly changes: Change[];
}

class Transaction {
  readonly execution = new DraftExecution();
  private inverse: Change[] = [];
  private state: WritableState;

  constructor(root: Data) {
    this.state = new WritableState(root);
  }

  private apply(change: Change): void {
    const inverse = change(this.state);
    if (inverse) {
      this.inverse.push(inverse);
    }
  }

  private createDraft(): Draft {
    return {
      guard: this.execution.guard,
      find: (path) => this.execution.guard(() => this.state.find(path)),
      get: (path) =>
        this.execution.guard(() => {
          const value = this.state.find(path);
          if (value === undefined) {
            throw new Error(`Get failed at ${JSON.stringify(path)}`);
          }
          return value;
        }),
      set: (path, value) =>
        this.execution.guard(() =>
          this.apply(set([...path], structuredClone(value))),
        ),
      ensure: (path, seed) =>
        this.execution.guard(() =>
          this.apply(ensure([...path], freezeTree(structuredClone(seed)))),
        ),
      insert: (path, value, index) =>
        this.execution.guard(() =>
          this.apply(insert([...path], structuredClone(value), index)),
        ),
      remove: (path) =>
        this.execution.guard(() => this.apply(remove([...path]))),
      move: (paths, destination, index) =>
        this.execution.guard(() => this.apply(move(paths, destination, index))),
    };
  }

  run(action: Action | Change[]): { root: Data; inverse: Change[] } {
    if (Array.isArray(action)) {
      for (const change of action) {
        this.apply(change);
      }
    } else {
      this.execution.run(() => action(this.createDraft()));
    }
    return { root: this.state.root, inverse: this.inverse.reverse() };
  }
}

const peek = (
  stack: readonly HistoryEntry[],
  label?: string,
): HistoryEntry | undefined => {
  const entry = stack.at(-1);

  if (label !== undefined && entry?.label !== label) {
    return;
  }

  return entry;
};

class Stacks {
  undo: HistoryEntry[] = [];
  redo: HistoryEntry[] = [];

  clear(): void {
    this.undo.length = 0;
    this.redo.length = 0;
  }

  record(operation: 'execute' | 'undo' | 'redo', entry: HistoryEntry): void {
    if (operation === 'execute') {
      this.redo.length = 0;
    }

    const target = operation === 'undo' ? this.redo : this.undo;
    target.push(entry);
    if (target.length > HISTORY_SIZE) {
      target.shift();
    }
  }
}

const HISTORY_SIZE = 100;

export class Store {
  private root: Data;
  private readonly stacks = new Stacks();
  private transaction?: Transaction;
  private publishing = false;
  private listeners = new Set<() => void>();

  constructor(
    data: Data,
    private report: (error: unknown) => void = console.error,
    private validate?: (next: Data, previous: Data) => void,
  ) {
    this.root = freezeTree(structuredClone(data));
  }

  getSnapshot(): Readonly<Data> {
    return this.root;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  get canUndo(): boolean {
    return peek(this.stacks.undo) !== undefined;
  }

  get canRedo(): boolean {
    return peek(this.stacks.redo) !== undefined;
  }

  execute(action: Action, label?: string): void {
    this.run('execute', label, action);
  }

  reconcile(action: Action): void {
    this.run('reconcile', undefined, action);
  }

  undo(label?: string): void {
    this.run('undo', label);
  }

  redo(label?: string): void {
    this.run('redo', label);
  }

  private run(
    operation: 'execute' | 'undo' | 'redo' | 'reconcile',
    label?: string,
    action?: Action,
  ): void {
    if (this.transaction) {
      this.transaction.execution.reject(new Error('Nested history operation'));
    }
    if (this.publishing) {
      throw new Error('Cannot write during publication');
    }

    const source =
      operation === 'undo' || operation === 'redo'
        ? this.stacks[operation]
        : undefined;
    const entry = source && peek(source, label);
    const work = action ?? entry?.changes;

    if (!work) {
      return;
    }

    this.transaction = new Transaction(this.root);
    try {
      const { root, inverse } = this.transaction.run(work);
      if (!inverse.length) {
        // A conditional cleanup that lost ownership must not block older actions.
        source?.pop();
        return;
      }

      this.validate?.(root, this.root);

      this.root = root;
      source?.pop();
      if (operation === 'reconcile') {
        this.stacks.clear();
      } else {
        this.stacks.record(operation, {
          label: entry ? entry.label : label,
          changes: inverse,
        });
      }
    } finally {
      this.transaction = undefined;
    }
    this.publish();
  }

  private publish(): void {
    this.publishing = true;
    try {
      for (const listener of [...this.listeners]) {
        try {
          listener();
        } catch (error) {
          try {
            this.report(error);
          } catch {
            // Diagnostics cannot interrupt delivery of an already committed edit.
          }
        }
      }
    } finally {
      this.publishing = false;
    }
  }
}
