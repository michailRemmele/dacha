import type { GameDefinition, ResolvedActorDefinition } from 'dacha';

import type { CommandPayload, GetStateFn } from '../store/types';
import { getByPath } from '../utils/get-by-path';
import { includesArray } from '../utils/includes-array';
import { findHierarchy, type ActorBinding } from '../project/actors/hierarchy';
import type { ActorRef, ExplorerRef } from '../project';

import { translateActorCommand } from './translate-command';

export interface ActorConfigView {
  actor?: ActorRef;
  path?: string[];
  get(path: string[]): unknown;
  toStoreCommands(command: CommandPayload): CommandPayload[];
}

// Only legacy widgets use a path relative to the selected actor.
export function widgetPath(entity: ExplorerRef): string[] {
  if (entity.kind !== 'actor') {
    return [entity.kind + 's', 'id:' + entity.id];
  }

  const { context, id } = entity.ref;

  return [context.kind + 's', 'id:' + context.id, 'actors', 'id:' + id];
}

export function createActorConfigView(
  read: GetStateFn,
  actor?: ActorRef,
  path?: string[],
): ActorConfigView | undefined {
  if (!actor || !path) {
    return;
  }

  const binding = (): ActorBinding | undefined =>
    findHierarchy(read([]) as GameDefinition, actor.context)?.find(actor.id);

  return {
    actor,
    path,
    get(requested): unknown {
      if (!includesArray(requested, path)) {
        return read(requested);
      }
      return getByPath(binding()?.actor, requested.slice(path.length));
    },
    toStoreCommands(command): CommandPayload[] {
      const selected = binding();
      if (!selected) {
        return [];
      }

      return translateActorCommand(
        command,
        selected.owner,
        path,
        selected.actor as ResolvedActorDefinition,
      );
    },
  };
}
