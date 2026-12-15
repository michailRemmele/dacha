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
  find(path: Path): unknown;
  get(path: Path): unknown;
  set(path: Path, value: DataValue): void;
  ensure(path: Path, seed: DataValue): void;
  insert(path: Path, value: DataValue, index: number): void;
  remove(path: Path): void;
  move(paths: readonly Path[], destination: Path, index: number): void;
}

interface Scope {
  execute(action: Action): void;
  undo(): void;
  redo(): void;
  close(): void;
}

class Transaction {
  private closed = false;
  private failure?: { error: unknown };
  private inverse: Change[] = [];
  private state: WritableState;

  constructor(root: Data) {
    this.state = new WritableState(root);
  }

  reject(error: unknown): never {
    this.failure ??= { error };
    throw error;
  }

  private guard<T>(operation: () => T): T {
    if (this.closed) {
      throw new Error('Draft is closed');
    }
    if (this.failure) {
      throw this.failure.error;
    }
    try {
      return operation();
    } catch (error) {
      this.reject(error);
    }
  }

  private apply(change: Change): void {
    const inverse = change(this.state);
    if (inverse) {
      this.inverse.push(inverse);
    }
  }

  private createDraft(): Draft {
    return {
      find: (path) => this.guard(() => this.state.find(path)),
      get: (path) =>
        this.guard(() => {
          const value = this.state.find(path);
          if (value === undefined) {
            throw new Error(`Get failed at ${JSON.stringify(path)}`);
          }
          return value;
        }),
      set: (path, value) =>
        this.guard(() => this.apply(set([...path], structuredClone(value)))),
      ensure: (path, seed) =>
        this.guard(() =>
          this.apply(ensure([...path], freezeTree(structuredClone(seed)))),
        ),
      insert: (path, value, index) =>
        this.guard(() =>
          this.apply(insert([...path], structuredClone(value), index)),
        ),
      remove: (path) => this.guard(() => this.apply(remove([...path]))),
      move: (paths, destination, index) =>
        this.guard(() => this.apply(move(paths, destination, index))),
    };
  }

  run(action: Action | Change[]): { root: Data; inverse: Change[] } {
    try {
      if (Array.isArray(action)) {
        for (const change of action) {
          this.apply(change);
        }
      } else {
        const result: unknown = action(this.createDraft());
        if (
          result &&
          typeof (result as PromiseLike<unknown>).then === 'function'
        ) {
          void Promise.resolve(result).catch(() => undefined);
          throw new Error('Actions must be synchronous');
        }
      }
      if (this.failure) {
        throw this.failure.error;
      }
      return { root: this.state.root, inverse: this.inverse.reverse() };
    } finally {
      this.closed = true;
    }
  }
}

class Stacks {
  undo: Change[][] = [];
  redo: Change[][] = [];
}

const HISTORY_SIZE = 100;

export class History {
  private root: Data;
  private main = new Stacks();
  private active = this.main;
  private transaction?: Transaction;
  private publishing = false;
  private listeners = new Set<() => void>();

  constructor(
    data: Data,
    private report: (error: unknown) => void = console.error,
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
    return this.main.undo.length > 0;
  }

  get canRedo(): boolean {
    return this.main.redo.length > 0;
  }

  execute(action: Action): void {
    this.run(this.main, 'execute', action);
  }

  undo(): void {
    this.run(this.main, 'undo');
  }

  redo(): void {
    this.run(this.main, 'redo');
  }

  openScope(): Scope {
    this.checkActive(this.main);
    const stacks = new Stacks();
    this.active = stacks;
    return {
      execute: (action: Action) => this.run(stacks, 'execute', action),
      undo: () => this.run(stacks, 'undo'),
      redo: () => this.run(stacks, 'redo'),
      close: (): void => {
        this.checkActive(stacks);
        stacks.undo.length = 0;
        stacks.redo.length = 0;
        this.active = this.main;
      },
    };
  }

  private checkActive(stacks: Stacks): void {
    if (this.transaction) {
      this.transaction.reject(new Error('Nested history operation'));
    }
    if (this.publishing) {
      throw new Error('Cannot write during publication');
    }
    if (stacks !== this.active) {
      throw new Error('Inactive history scope');
    }
  }

  private run(
    stacks: Stacks,
    operation: 'execute' | 'undo' | 'redo',
    action?: Action,
  ): void {
    this.checkActive(stacks);
    const source = operation === 'execute' ? undefined : stacks[operation];
    const work = action ?? source?.at(-1);
    if (!work) {
      return;
    }
    this.transaction = new Transaction(this.root);
    try {
      const { root, inverse } = this.transaction.run(work);
      if (!inverse.length) {
        return;
      }
      this.root = root;
      source?.pop();
      if (operation === 'execute') {
        stacks.redo.length = 0;
      }
      const target = operation === 'undo' ? stacks.redo : stacks.undo;
      target.push(inverse);
      if (target.length > HISTORY_SIZE) {
        target.shift();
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
          this.report(error);
        }
      }
    } finally {
      this.publishing = false;
    }
  }
}
