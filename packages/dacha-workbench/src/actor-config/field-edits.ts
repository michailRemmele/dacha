import type { ComponentConfig } from 'dacha';

import { DELETE, DELETE_BY_PATHS, SET } from '../command-types';
import type { ActorOwner } from '../project/actors/hierarchy';
import { getByPath } from '../utils/get-by-path';
import type { CommandPayload } from '../store/types';
import {
  prepareComponentFields,
  resolveComponentStorage,
} from '../project/actors/components/storage';

import type { ActorEdits } from './edit-list';
import { wouldChangeField } from './would-change-field';

export interface FieldEdit {
  component: ComponentConfig;
  field: string;
  tails: string[][];
}

export function editField(
  edits: ActorEdits,
  owner: ActorOwner,
  command: CommandPayload,
  edit: FieldEdit,
): void {
  const { component, field, tails } = edit;
  const effective = component.config[field];
  if (!wouldChangeField(command, effective, tails)) {
    return;
  }

  const storage = resolveComponentStorage(owner, component.name);
  const path = storage.fields.concat(field);
  const saved = getByPath(owner.declaration, path.slice(owner.savedPath.length));
  const wholeField = tails.some((tail) => tail.length === 0);
  const deleting =
    command.command === DELETE || command.command === DELETE_BY_PATHS;
  if (saved === undefined && wholeField && deleting) {
    return;
  }

  if (saved === undefined) {
    prepareComponentFields(edits, storage, component.name);
    if (!wholeField || command.command !== SET) {
      // Keep the command's redo snapshot independent of the inspector's resolved object.
      edits.ensure(path, structuredClone(effective));
    }
  }

  const paths = tails.map((tail) => path.concat(tail));
  const options =
    command.command === DELETE_BY_PATHS
      ? { paths }
      : { ...(command.options as object), path: paths[0] };
  edits.commands.push({ command: command.command, options });
}
