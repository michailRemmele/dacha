import type { ActorConfig, ComponentConfig, ResolvedActorConfig } from 'dacha';

import {
  CREATE_IF_MISSING,
  DELETE,
  DELETE_BY_PATHS,
  SET,
} from '../../../command-types';
import { findOwner } from './find-owner';
import { wouldChangeField } from './would-change-field';
import { getByPath } from '../../../utils/get-by-path';
import { includesArray } from '../../../utils/includes-array';
import { setValue } from '../../commands/base/set';
import type { Command } from '../../hooks/use-commander';

function atPaths(command: Command, paths: string[][]): Command {
  return {
    ...command,
    options:
      command.command === DELETE_BY_PATHS
        ? { paths }
        : { ...(command.options as object), path: paths[0] },
  };
}

/** Translates a widget edit into one undoable change to the owning config or override. */
export function translateInspectorCommand(
  command: Command,
  root: ActorConfig,
  rootPath: string[],
  path: string[],
  selected: ResolvedActorConfig,
): Command[] {
  const bulk = command.command === DELETE_BY_PATHS;
  const options = command.options as { path: string[]; paths: string[][] };
  const paths = bulk ? options.paths : [options.path];
  if (!paths?.length || !paths.every((p) => includesArray(p, path)))
    return [command];

  const relative = paths.map((p) => p.slice(path.length));
  const rename =
    command.command === SET &&
    relative[0].length === 1 &&
    relative[0][0] === 'name';
  if (
    !rename &&
    !relative.every(
      (p) => p[0] === 'components' && p[2] === 'config' && p.length >= 4,
    )
  )
    return [command];

  const { actor, savedPath, target } = findOwner(root, rootPath, path);
  const override = actor.overrides?.[target];
  const writes: Command[] = [];
  const create = (relativePath: string[], value: unknown): void => {
    if (getByPath(actor, relativePath) === undefined) {
      writes.push({
        command: CREATE_IF_MISSING,
        options: { path: savedPath.concat(relativePath), value },
      });
    }
  };

  if (rename) {
    const { value } = command.options as { value: string };
    if (!target)
      return [setValue([...savedPath, 'name'], value, command.isEffect)];
    const node = ['overrides', target];
    create(node, {});
    writes.push(setValue([...savedPath, ...node, 'name'], value));
  } else {
    // Local fields accept the widget's command directly, including nested array edits.
    if (
      actor.components &&
      relative.every((p) => getByPath(actor, p.slice(0, 4)) !== undefined)
    ) {
      return [
        atPaths(
          command,
          relative.map((p) => savedPath.concat(p)),
        ),
      ];
    }
    const byField = new Map<string, string[][]>();
    for (const p of relative) {
      const key = JSON.stringify(p.slice(0, 4));
      const group = byField.get(key);
      if (group) group.push(p);
      else byField.set(key, [p]);
    }
    for (const paths of byField.values()) {
      const [, selector, , field] = paths[0];
      const component = getByPath(selected, ['components', selector]) as
        ComponentConfig | undefined;
      if (!component) continue;
      const effectiveValue = component.config[field];
      const tails = paths.map((p) => p.slice(4));
      if (!wouldChangeField(command, effectiveValue, tails)) continue;

      const name = 'name:' + component.name;
      const local = actor.components ?? override?.addedComponents;
      const added = local?.some((item) => item.name === component.name);
      const node = ['overrides', target];
      let fieldPath: string[];
      if (actor.components) fieldPath = ['components', name, 'config', field];
      else if (added)
        fieldPath = [...node, 'addedComponents', name, 'config', field];
      else fieldPath = [...node, 'components', component.name, field];

      const stored = savedPath.concat(fieldPath);
      const wholeField = tails.some((tail) => !tail.length);
      if (getByPath(actor, fieldPath) === undefined) {
        if (wholeField && (command.command === DELETE || bulk)) continue;
        if (actor.components && !added) {
          create(['components', name], { name: component.name, config: {} });
        } else if (!actor.components && !added) {
          create(node, {});
          create([...node, 'components'], {});
          create([...node, 'components', component.name], {});
        }
        // A nested edit or list operation needs the inherited field as its starting value.
        if (!(wholeField && command.command === SET))
          create(fieldPath, effectiveValue);
      }
      writes.push(
        atPaths(
          command,
          tails.map((tail) => stored.concat(tail)),
        ),
      );
    }
  }
  return writes.map((write, index) => ({
    ...write,
    isEffect: index > 0 || command.isEffect,
  }));
}
