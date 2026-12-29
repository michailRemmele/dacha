import type { ActorDefinition } from 'dacha';

import type { Project } from '../project';
import type { Draft } from '../../store/store';
import { getUniqueName } from '../../utils/get-unique-name';
import { arraysEqual } from '../../utils/arrays-equal';
import { includesArray } from '../../utils/includes-array';
import { renewActorIds, remapActorReferences } from '../copy';
import type { ActorBinding, ActorHierarchy } from '../actors/hierarchy';
import { isSameContext, type ActorContext } from '../actors/identity';
import {
  type Destination,
  appendActors,
  resolveDestination,
  createTemplateInstance,
  ensureChildList,
} from '../actors/placement';

import {
  resolveSelectionRoots,
  hasEntity,
  getActorRef,
  type ExplorerRef,
  type Relocation,
} from './references';
import { reachesTemplate } from './template-dependencies';

/**
 * Explorer gesture. Dropping a template into another definition creates a
 * nested instance, while dropping actors moves them.
 */
export type TransferAction = 'copy' | 'move' | 'drop';

/**
 * Top-level entries copied together so links between copies can be redirected.
 */
interface CollectionGroup {
  kind: 'asset' | 'scene' | 'template';
  ids: string[];
}

/**
 * Validated selection in user order. Each selected ancestor carries its
 * descendants with it.
 */
type SourceGroup = (
  CollectionGroup | { kind: 'actor'; bindings: ActorBinding[] }
) & { roots: ExplorerRef[] };

/**
 * A resolved insertion into an actor list. The operation determines whether to
 * preserve IDs, allocate copies or instantiate templates.
 */
type ActorTransfer =
  | {
      kind: 'move';
      list: Destination;
      bindings: ActorBinding[];
      changes: Relocation[];
    }
  | {
      kind: 'copy';
      list: Destination;
      bindings: ActorBinding[];
      context: ActorContext;
    }
  | { kind: 'nest'; list: Destination; templates: Project['templates']['all'] };

/**
 * Shared decision for menu availability and execution. Recompute it against the
 * draft before writing.
 */
type TransferPlan =
  ActorTransfer | { kind: 'collection'; group: CollectionGroup };

// Scene actors can cross scenes. Template children stay in their definition.
function canTransferBetween(from: ActorContext, to: ActorContext): boolean {
  return (
    (from.kind === 'scene' && to.kind === 'scene') || isSameContext(from, to)
  );
}

export function resolveSources(
  project: Project,
  refs: ExplorerRef[],
  action: TransferAction,
): SourceGroup | undefined {
  const roots = resolveSelectionRoots(project, refs);
  if (!roots) {
    return;
  }

  const first = roots[0];
  if (first.kind !== 'actor') {
    if (
      action === 'move' ||
      !roots.every(
        (item): item is ActorContext | { kind: 'asset'; id: string } =>
          item.kind === first.kind,
      )
    ) {
      return;
    }

    return { roots, kind: first.kind, ids: roots.map((item) => item.id) };
  }

  const bindings: ActorBinding[] = [];

  for (const item of roots) {
    if (item.kind !== 'actor') {
      return;
    }

    const { context, id } = item.ref;
    if (!canTransferBetween(context, first.ref.context)) {
      return;
    }

    const binding = project.actors(context).get(id);
    if (binding.owner.target) {
      return;
    }

    bindings.push(binding);
  }

  return { roots, kind: 'actor', bindings };
}

const copyBranches = (
  project: Project,
  bindings: ActorBinding[],
  destination: ActorContext,
): ActorDefinition[] => {
  const groups = new Map<string, ActorDefinition[]>();
  const copies = bindings.map(({ ref, owner }) => {
    const copy = structuredClone(owner.declaration) as ActorDefinition;
    const group = groups.get(ref.context.id) ?? [];
    group.push(copy);
    groups.set(ref.context.id, group);

    return copy;
  });

  for (const [id, actors] of groups) {
    const ids = renewActorIds(actors);
    remapActorReferences(project.schemas.walker, actors, ids, {
      scope: destination.kind === 'template' ? id : undefined,
      clearExternal: destination.id !== id,
    });
  }

  return copies;
};

function planRelocations(
  bindings: ActorBinding[],
  context: ActorContext,
  tree: ActorHierarchy,
): Relocation[] | undefined {
  const changes: Relocation[] = [];
  const incoming = new Set<string>();

  function collectRelocations(
    from: ActorContext,
    actor: ActorBinding['actor'],
  ): boolean {
    if (tree.find(actor.id) || incoming.has(actor.id)) {
      return false;
    }

    incoming.add(actor.id);
    changes.push({
      from: { context: from, id: actor.id },
      to: { context, id: actor.id },
    });

    return actor.children.every((child) => collectRelocations(from, child));
  }

  for (const { ref, actor } of bindings) {
    if (isSameContext(ref.context, context)) {
      continue;
    }

    if (!collectRelocations(ref.context, actor)) {
      return;
    }
  }

  return changes;
}

export function planTransfer(
  project: Project,
  action: TransferAction,
  refs: ExplorerRef[],
  target?: ExplorerRef,
): TransferPlan | undefined {
  const group = resolveSources(project, refs, action);
  if (!group) {
    return;
  }

  if (!target) {
    if (action !== 'copy' || group.kind === 'actor') {
      return;
    }
    return { kind: 'collection', group };
  }

  if (target.kind === 'asset' || !hasEntity(project, target)) {
    return;
  }

  const parent = getActorRef(target);
  const context = target.kind === 'actor' ? target.ref.context : target;
  const tree = project.actors(context);
  const list = resolveDestination(tree, parent?.id);

  if (
    group.kind === 'template' &&
    action === 'drop' &&
    context.kind === 'template'
  ) {
    if (group.ids.some((id) => reachesTemplate(project.game, id, context.id))) {
      return;
    }

    return {
      kind: 'nest',
      list,
      templates: group.ids.map((id) => project.templates.get(id)),
    };
  }

  if (group.kind !== 'actor') {
    return;
  }

  const { bindings } = group;

  for (const { ref, owner } of bindings) {
    if (!canTransferBetween(ref.context, context)) {
      return;
    }

    if (
      action !== 'copy' &&
      (includesArray(list.path, [...owner.savedPath]) ||
        arraysEqual(list.path, owner.savedPath.slice(0, -1)))
    ) {
      return;
    }
  }

  if (action === 'copy') {
    return { kind: 'copy', list, bindings, context };
  }

  const changes = planRelocations(bindings, context, tree);
  if (!changes) {
    return;
  }

  return { kind: 'move', list, bindings, changes };
}

export const transferActors = (
  draft: Draft,
  plan: ActorTransfer,
  project: Project,
): Relocation[] => {
  const { list } = plan;
  if (plan.kind === 'nest') {
    appendActors(
      draft,
      list,
      plan.templates.map((item) => createTemplateInstance(item)),
    );

    return [];
  }

  if (plan.kind === 'copy') {
    appendActors(
      draft,
      list,
      copyBranches(project, plan.bindings, plan.context),
    );
    return [];
  }

  const index = ensureChildList(draft, list.path);

  draft.move(
    plan.bindings.map((item) => item.owner.savedPath),
    list.path,
    index,
  );

  const siblings: { name: string }[] = [...list.siblings];

  for (const { owner } of plan.bindings) {
    const name = getUniqueName(owner.declaration.name, siblings);
    siblings.push({ name });

    if (name !== owner.declaration.name) {
      draft.set(list.path.concat('id:' + owner.declaration.id, 'name'), name);
    }
  }

  return plan.changes;
};
