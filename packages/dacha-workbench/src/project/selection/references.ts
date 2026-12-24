import type { Project } from '../project';
import type { ActorContext, ActorRef } from '../actors/identity';

/**
 * Identifies a selection or clipboard entry across project edits. A template
 * root represents the definition, so deleting it can affect its instances.
 */
export type ExplorerRef =
  | ActorContext
  | { readonly kind: 'asset'; readonly id: string }
  | { readonly kind: 'actor'; readonly ref: ActorRef };

/**
 * Maps a moved actor to its new scene so Explorer can follow the selection,
 * including descendants.
 */
export interface Relocation {
  from: ActorRef;
  to: ActorRef;
}

/** Inspector edits the root actor when Explorer selects a template. */
export function getActorRef(entity?: ExplorerRef): ActorRef | undefined {
  if (entity?.kind === 'actor') {
    return entity.ref;
  }

  if (entity?.kind === 'template') {
    return { context: entity, id: entity.id };
  }
}

export function getSceneId(entity?: ExplorerRef): string | undefined {
  const context = entity?.kind === 'actor' ? entity.ref.context : entity;
  if (context?.kind === 'scene') {
    return context.id;
  }
}

export function getRefKey(entity: ExplorerRef): string {
  if (entity.kind === 'actor') {
    const { context, id } = entity.ref;
    return JSON.stringify([context.kind, context.id, id]);
  }

  return JSON.stringify([entity.kind, entity.id]);
}

export function hasEntity(project: Project, entity: ExplorerRef): boolean {
  switch (entity.kind) {
    case 'scene':
      return !!project.scenes.find(entity.id);
    case 'asset':
      return !!project.assets.find(entity.id);
    case 'template':
      return !!project.templates.find(entity.id);
    case 'actor': {
      const { context, id } = entity.ref;
      if (context.kind === 'template' && id === context.id) {
        return false;
      }

      return !!project.findActors(context)?.find(id);
    }
  }
}

/**
 * Keeps the first occurrence of each selected root in selection order.
 * Skips descendants of selected parents. An empty selection or a missing
 * entry rejects the whole group.
 */
export function resolveSelectionRoots(
  project: Project,
  refs: ExplorerRef[],
): ExplorerRef[] | undefined {
  if (!refs.length || !refs.every((ref) => hasEntity(project, ref))) {
    return;
  }

  const selected = new Map(refs.map((ref) => [getRefKey(ref), ref]));

  return [...selected.values()].filter((entity) => {
    if (entity.kind !== 'actor') {
      return true;
    }

    const { context, id } = entity.ref;
    if (selected.has(getRefKey(context))) {
      return false;
    }

    const tree = project.actors(context);
    let parent = tree.get(id).parentId;

    while (parent !== undefined) {
      const key = getRefKey({ kind: 'actor', ref: { context, id: parent } });
      if (selected.has(key)) {
        return false;
      }

      parent = tree.get(parent).parentId;
    }

    return true;
  });
}

/**
 * Keep the inspected descendant when a selected branch moves to another scene.
 */
export function relocateSelection(
  changes: readonly Relocation[],
  selection: ExplorerRef[],
  inspected?: ExplorerRef,
): { entities: ExplorerRef[]; entity?: ExplorerRef } {
  const moved = new Map<string, ExplorerRef>();

  for (const { from, to } of changes) {
    const key = getRefKey({ kind: 'actor', ref: from });
    moved.set(key, { kind: 'actor', ref: to });
  }

  const entities = selection.map((ref) => moved.get(getRefKey(ref)) ?? ref);
  const entity = inspected && moved.get(getRefKey(inspected));

  return { entities, entity: entity ?? entities.at(-1) };
}
