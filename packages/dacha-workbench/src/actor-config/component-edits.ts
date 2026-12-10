import type { ComponentConfig } from 'dacha';
import { DELETE } from '../command-types';
import type { ActorOwner } from '../utils/entity-paths/find-owner';
import { getByPath } from '../utils/get-by-path';
import type { ActorEdits } from './edit-list';

export type ComponentStorage =
  | { kind: 'local' | 'added'; componentPath: string[]; fields: string[] }
  | { kind: 'inherited'; overridePath: string[]; fields: string[] };

export function resolveComponentStorage(
  owner: ActorOwner,
  name: string,
): ComponentStorage {
  const { actor, savedPath, target } = owner;
  const selector = 'name:' + name;
  if (actor.templateId === undefined) {
    const componentPath = savedPath.concat('components', selector);
    return {
      kind: 'local',
      componentPath,
      fields: componentPath.concat('config'),
    };
  }

  const overridePath = savedPath.concat('overrides', target);
  const added = getByPath(actor.overrides, [
    target,
    'addedComponents',
    selector,
  ]);
  if (added) {
    const componentPath = overridePath.concat('addedComponents', selector);
    return {
      kind: 'added',
      componentPath,
      fields: componentPath.concat('config'),
    };
  }
  return {
    kind: 'inherited',
    overridePath,
    fields: overridePath.concat('components', name),
  };
}

export function addComponent(
  edits: ActorEdits,
  owner: ActorOwner,
  component: ComponentConfig,
): void {
  const path =
    owner.actor.templateId === undefined
      ? owner.savedPath.concat('components')
      : owner.savedPath.concat('overrides', owner.target, 'addedComponents');
  edits.append(path, [component]);
}

export function removeComponent(
  edits: ActorEdits,
  owner: ActorOwner,
  name: string,
): void {
  if (name === 'Transform') {
    return;
  }
  const storage = resolveComponentStorage(owner, name);
  if (storage.kind === 'inherited') {
    edits.append(storage.overridePath.concat('removedComponents'), [name]);
  } else {
    edits.commands.push({
      command: DELETE,
      options: { path: storage.componentPath },
    });
  }
}

export function prepareComponentFields(
  edits: ActorEdits,
  storage: ComponentStorage,
  name: string,
): void {
  if (storage.kind === 'inherited') {
    edits.ensure(storage.overridePath, {});
    edits.ensure(storage.overridePath.concat('components'), {});
    edits.ensure(storage.fields, {});
  } else if (storage.kind === 'local') {
    // A plain actor can receive its Transform entirely from engine defaults.
    edits.ensure(storage.componentPath, { name, config: {} });
  }
}
