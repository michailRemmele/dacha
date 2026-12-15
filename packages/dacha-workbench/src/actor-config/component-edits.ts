import { Transform, type ComponentConfig } from 'dacha';
import { DELETE } from '../command-types';
import type { ActorOwner } from '../utils/entity-paths/find-owner';
import { resolveComponentStorage } from '../project/actors/component-storage';
import type { ActorEdits } from './edit-list';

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
  if (name === Transform.componentName) {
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
