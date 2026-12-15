import {
  ADD_VALUE,
  ADD_VALUES,
  CREATE_IF_MISSING,
  DELETE,
  DELETE_BY_PATHS,
  MOVE,
  SET,
} from '../command-types';
import type { Draft } from './store';
import type { CommandPayload, DataValue } from './types';

function append(draft: Draft, path: string[], values: DataValue[]): void {
  const list = draft.get(path);
  if (!Array.isArray(list)) {
    throw new Error(`Expected list at ${JSON.stringify(path)}`);
  }
  let index = list.length;
  for (const value of values) {
    let key = String(index);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if (typeof value.id === 'string') {
        key = 'id:' + value.id;
      } else if (typeof value.name === 'string' && 'config' in value) {
        key = 'name:' + value.name;
      }
    }
    draft.insert(path.concat(key), value, index);
    index += 1;
  }
}

function removePaths(draft: Draft, paths: string[][]): void {
  const groups = new Map<string, string[][]>();
  for (const path of paths) {
    const parent = JSON.stringify(path.slice(0, -1));
    const group = groups.get(parent) ?? [];
    group.push(path);
    groups.set(parent, group);
  }
  for (const group of groups.values()) {
    const parent = draft.find(group[0].slice(0, -1));
    if (Array.isArray(parent)) {
      group.sort((a, b) => Number(b.at(-1)) - Number(a.at(-1)));
    }
    for (const path of group) {
      if (draft.find(path) !== undefined) {
        draft.remove(path);
      }
    }
  }
}

/** Translate legacy path commands into draft edits. Remove with the last path-based caller. */
export function applyCommand(
  draft: Draft,
  { command, options }: CommandPayload,
): void {
  const { path, value, values, paths, index } = options as {
    index: number;
    path: string[];
    value: DataValue;
    values: DataValue[];
    paths: string[][];
  };
  switch (command) {
    case MOVE:
      draft.move(paths, path, index);
      break;
    case SET:
      draft.set(path, value);
      break;
    case CREATE_IF_MISSING:
      draft.ensure(path, value);
      break;
    case DELETE:
      removePaths(draft, [path]);
      break;
    case DELETE_BY_PATHS:
      removePaths(draft, paths);
      break;
    case ADD_VALUE:
      append(draft, path, [value]);
      break;
    case ADD_VALUES:
      append(draft, path, values);
      break;
    default:
      throw new Error(`Unknown command: ${command}`);
  }
}
