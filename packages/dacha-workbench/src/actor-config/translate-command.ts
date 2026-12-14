import type { ComponentConfig, ResolvedActorDefinition } from 'dacha';
import { ADD_VALUE, DELETE, DELETE_BY_PATHS, SET } from '../command-types';
import type { ActorOwner } from '../utils/entity-paths/find-owner';
import { getByPath } from '../utils/get-by-path';
import { includesArray } from '../utils/includes-array';
import type { CommandPayload } from '../store/types';
import { addComponent, removeComponent } from './component-edits';
import { ActorEdits } from './edit-list';
import { editField, type FieldEdit } from './field-edits';

function renameActor(
  edits: ActorEdits,
  owner: ActorOwner,
  value: unknown,
): void {
  let path = owner.savedPath;
  if (owner.target) {
    path = path.concat('overrides', owner.target);
    edits.ensure(path, {});
  }
  edits.commands.push({
    command: SET,
    options: { path: path.concat('name'), value },
  });
}

type ActorTarget =
  | { kind: 'name' | 'components' | 'unsupported' | 'missing' }
  | { kind: 'component'; component: ComponentConfig }
  | {
      kind: 'field';
      component: ComponentConfig;
      field: string;
      tail: string[];
    };

function resolveActorTarget(
  actor: ResolvedActorDefinition,
  relativePath: string[],
): ActorTarget {
  const [property, selector, config, field, ...tail] = relativePath;
  if (property === 'name' && selector === undefined) {
    return { kind: 'name' };
  }
  if (property !== 'components') {
    return { kind: 'unsupported' };
  }
  if (selector === undefined) {
    return { kind: 'components' };
  }
  const component = getByPath(actor.components, [selector]) as
    ComponentConfig | undefined;
  if (!component) {
    return { kind: 'missing' };
  }
  if (config === undefined) {
    return { kind: 'component', component };
  }
  if (config === 'config' && field !== undefined) {
    return { kind: 'field', component, field, tail };
  }
  return { kind: 'unsupported' };
}

function deleteByPaths(
  edits: ActorEdits,
  owner: ActorOwner,
  actorPath: string[],
  selected: ResolvedActorDefinition,
  command: CommandPayload,
  paths: string[][],
): void {
  const fields = new Map<string, FieldEdit>();
  const removed = new Set<string>();
  const outside: string[][] = [];

  for (const path of paths) {
    if (!includesArray(path, actorPath)) {
      outside.push(path);
      continue;
    }
    const target = resolveActorTarget(selected, path.slice(actorPath.length));
    if (target.kind === 'component') {
      removed.add(target.component.name);
    } else if (target.kind === 'field') {
      const key = JSON.stringify([target.component.name, target.field]);
      const group = fields.get(key);
      if (group) {
        group.tails.push(target.tail);
      } else {
        fields.set(key, {
          component: target.component,
          field: target.field,
          tails: [target.tail],
        });
      }
    } else if (target.kind !== 'missing') {
      // A bulk delete with an unsupported structural target must leave the entire action untouched.
      return;
    }
  }

  for (const name of removed) {
    removeComponent(edits, owner, name);
  }
  for (const edit of fields.values()) {
    if (!removed.has(edit.component.name)) {
      editField(edits, owner, command, edit);
    }
  }
  if (outside.length) {
    edits.commands.push({
      command: DELETE_BY_PATHS,
      options: { paths: outside },
    });
  }
}

/** Translates one widget action against the displayed actor into writes to its saved owner. */
export function translateActorCommand(
  command: CommandPayload,
  owner: ActorOwner,
  actorPath: string[],
  selected: ResolvedActorDefinition,
): CommandPayload[] {
  const edits = new ActorEdits((path) =>
    getByPath(owner.actor, path.slice(owner.savedPath.length)),
  );
  if (command.command === DELETE_BY_PATHS) {
    const { paths } = command.options as { paths: string[][] };
    if (!paths.some((path) => includesArray(path, actorPath))) {
      return [command];
    }
    deleteByPaths(edits, owner, actorPath, selected, command, paths);
    return edits.commands;
  }

  const { path, value } = command.options as {
    path?: string[];
    value?: unknown;
  };
  if (!path || !includesArray(path, actorPath)) {
    return [command];
  }
  const target = resolveActorTarget(selected, path.slice(actorPath.length));
  switch (target.kind) {
    case 'name':
      if (command.command === SET && value !== selected.name) {
        renameActor(edits, owner, value);
      }
      break;
    case 'components':
      if (command.command === ADD_VALUE) {
        addComponent(edits, owner, value as ComponentConfig);
      }
      break;
    case 'component':
      if (command.command === DELETE) {
        removeComponent(edits, owner, target.component.name);
      }
      break;
    case 'field':
      editField(edits, owner, command, { ...target, tails: [target.tail] });
      break;
    case 'missing':
      break;
    default:
      return [command];
  }
  return edits.commands;
}
