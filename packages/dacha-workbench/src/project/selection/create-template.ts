import type {
  ActorDefinition,
  ReferenceWalker,
  InlineActorDefinition,
} from 'dacha';

import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { remapActorReferences } from '../copy';
import { qualifyActorId, remapActorId } from '../actors/identity';
import { visitDeclarations } from '../actors/declarations';
import type { Project } from '../project';
import type { Published } from '../types';

import type { ExplorerRef } from './references';

interface TemplateSource {
  sceneId: string;
  savedPath: readonly string[];
  declaration: Published<InlineActorDefinition>;
}

/** Only an inline declaration owned by the scene can become a template. */
export const resolveTemplateSource = (
  project: Project,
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

  const owner = project.findActors(context)?.find(id)?.owner;
  if (!owner || owner.target || owner.declaration.templateId !== undefined) {
    return;
  }

  return {
    sceneId: context.id,
    savedPath: owner.savedPath,
    declaration: owner.declaration,
  };
};

/** Map saved descendants to their new scene IDs. Inherited paths follow their instance. */
export const getPlacementIds = (
  source: TemplateSource,
): Map<string, string> => {
  const { id, children } = source.declaration;
  const ids = new Map<string, string>();

  visitDeclarations(children as ActorDefinition[], [], {
    actor: (actor) => {
      ids.set(actor.id, qualifyActorId(id, actor.id));
    },
  });

  return ids;
};

/** Include the new placement's overrides, along with incoming links elsewhere in the scene. */
export const remapSceneReferences = (
  draft: Draft,
  source: TemplateSource,
  walker: ReferenceWalker,
  ids: Map<string, string>,
): void => {
  if (!ids.size) {
    return;
  }

  const path = ['scenes', 'id:' + source.sceneId, 'actors'];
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
