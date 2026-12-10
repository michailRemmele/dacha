import { ADD_VALUES, CREATE_IF_MISSING } from '../command-types';
import type { Command, CommandPayload, GetStateFn } from '../store/types';

/** Collects primitive writes against the saved state before a user action starts. */
export class ActorEdits {
  readonly commands: CommandPayload[] = [];
  private readonly created = new Set<string>();

  constructor(private readonly read: GetStateFn) {}

  ensure(path: string[], value: unknown): void {
    const key = JSON.stringify(path);
    if (this.created.has(key) || this.read(path) !== undefined) {
      return;
    }
    this.created.add(key);
    this.commands.push({
      command: CREATE_IF_MISSING,
      options: { path, value },
    });
  }

  append(path: string[], values: unknown[]): void {
    if (this.read(path) === undefined) {
      this.ensure(path.slice(0, -1), {});
      this.ensure(path, []);
    }
    this.commands.push({ command: ADD_VALUES, options: { path, values } });
  }

  toGroupedCommands(isEffect = false): Command[] {
    return this.commands.map((command, index) => ({
      ...command,
      isEffect: isEffect || index > 0,
    }));
  }
}
