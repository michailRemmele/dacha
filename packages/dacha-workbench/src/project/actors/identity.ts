/**
 * The scene or template in which the resolver assigns actor IDs. The same ID
 * can identify different actors in different contexts.
 */
export type ActorContext =
  | { readonly kind: 'scene'; readonly id: string }
  | { readonly kind: 'template'; readonly id: string };

/**
 * Identifies a visible actor across snapshots without storing its path.
 * Reparenting preserves the reference within a scene or template.
 */
export interface ActorRef {
  readonly context: ActorContext;
  readonly id: string;
}

export function isSameContext(a: ActorContext, b: ActorContext): boolean {
  return a.kind === b.kind && a.id === b.id;
}

export function qualifyActorId(instanceId: string, target: string): string {
  return target ? instanceId + '/' + target : instanceId;
}

export function remapTemplateActorId(
  id: string,
  source: string,
  copy: string,
): string | undefined {
  if (id === source || id.startsWith(source + '/')) {
    return copy + id.slice(source.length);
  }
}

/** Scene declarations keep their ID. Template children use the definition's prefix. */
export function qualifyLocalActorId(context: ActorContext, id: string): string {
  if (context.kind === 'template') {
    return qualifyActorId(context.id, id);
  }
  return id;
}

export function getRelativeTarget(instanceId: string, id: string): string {
  const prefix = instanceId + '/';
  if (!id.startsWith(prefix)) {
    throw new Error('Unmatched instance ' + instanceId + ' for ' + id);
  }

  return id.slice(prefix.length);
}

// Only the first local segment belongs to the copied declarations. Nested
// definitions own the remaining segments, even if a local ID matches one.
export function remapActorId(
  id: string,
  ids: ReadonlyMap<string, string>,
  definition?: string,
): string | undefined {
  if (definition && id === definition) {
    return;
  }

  const prefix =
    definition && id.startsWith(definition + '/') ? definition + '/' : '';
  const local = id.slice(prefix.length);
  const [root] = local.split('/', 1);
  const next = ids.get(root);
  if (next) {
    return prefix + next + local.slice(root.length);
  }
}
