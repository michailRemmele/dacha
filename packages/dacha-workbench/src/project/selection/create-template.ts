import type {
  ActorDefinition,
  ReferenceWalker,
  GameDefinition,
  InlineActorDefinition,
} from 'dacha';

import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { remapActorReferences } from '../copy';
import { qualifyActorId, remapActorId } from '../actors/identity';
import { visitDeclarations } from '../actors/declarations';
import { findHierarchy, type ActorHierarchy } from '../actors/hierarchy';
import type { Published } from '../types';

import type { ExplorerRef } from './references';

interface TemplateSource {
  scene: ActorHierarchy;
  savedPath: readonly string[];
  declaration: Published<InlineActorDefinition>;
}

/** Only an inline declaration owned by the scene can become a template. */
export const resolveTemplateSource = (
  game: Published<GameDefinition>,
  selection: readonly ExplorerRef[],
): TemplateSource | undefined => {
  const [item] = selection;
  if (selection.length !== 1 || item.kind !== 'actor') {
    return;
  }

  const { context, id } = item.ref;
  if (context.kind !== 'scene') {
    return;
  }

  const scene = findHierarchy(game, context);
  const owner = scene?.find(id)?.owner;
  if (
    !scene ||
    !owner ||
    owner.target ||
    owner.declaration.templateId !== undefined
  ) {
    return;
  }

  return {
    scene,
    savedPath: owner.savedPath,
    declaration: owner.declaration,
  };
};

/** Include the new placement's overrides, along with incoming links elsewhere in the scene. */
export const remapSceneReferences = (
  draft: Draft,
  source: TemplateSource,
  walker: ReferenceWalker,
): void => {
  // Local additions, even under inherited parents, move into the root's
  // scope. A hidden addition may share an ID with a visible actor elsewhere.
  const ids = new Map<string, string>();
  visitDeclarations(source.declaration.children as ActorDefinition[], [], {
    actor: (actor) => {
      const visible = source.scene.find(actor.id);
      if (!visible || visible.owner.declaration === actor) {
        ids.set(actor.id, qualifyActorId(source.declaration.id, actor.id));
      }
    },
  });

  if (!ids.size) {
    return;
  }

  const path = ['scenes', 'id:' + source.scene.context.id, 'actors'];
  for (const root of draft.get(path) as ActorDefinition[]) {
    const targets = walker.collect({ actors: [root] }, 'actor');
    if (![...targets].some((id) => remapActorId(id, ids))) {
      continue;
    }

    const copy = structuredClone(root);
    remapActorReferences(walker, [copy], ids);
    draft.set(path.concat('id:' + root.id), copy as unknown as DataValue);
  }
};
