import type { ActorDefinition, SceneDefinition, TemplateDefinition } from 'dacha';
import type { GetStateFn } from '../../hooks/use-commander';
import { getIdByPath } from '../../../utils/entity-paths/get-id-by-path';

interface TemplateDependents {
  variants: string[][];
  actors: string[][];
  nested: string[][];
}

export function templateDependents(
  read: GetStateFn,
  roots: string[][],
): TemplateDependents {
  const templates = read(['templates']) as TemplateDefinition[];
  const ids = new Set(roots.map(getIdByPath));
  const variants: string[][] = [];
  const nested: string[][] = [];
  const actors: string[][] = [];

  // Set iteration includes newly discovered variants, regardless of declaration order.
  for (const id of ids) {
    for (const template of templates) {
      if (template.templateId === id && !ids.has(template.id)) {
        ids.add(template.id);
        variants.push(['templates', 'id:' + template.id]);
      }
    }
  }

  function visit(
    actor: ActorDefinition,
    path: string[],
    matches: string[][],
  ): void {
    if (actor.templateId === undefined) {
      for (const child of actor.children) {
        visit(child, path.concat('children', 'id:' + child.id), matches);
      }
      return;
    }
    // Root template references are variants, already counted above.
    if (path.length > 2 && ids.has(actor.templateId)) {
      matches.push(path);
    }
    for (const [target, override] of Object.entries(actor.overrides)) {
      for (const child of override?.addedChildren ?? []) {
        visit(
          child,
          path.concat('overrides', target, 'addedChildren', 'id:' + child.id),
          matches,
        );
      }
    }
  }

  for (const template of templates) {
    visit(template, ['templates', 'id:' + template.id], nested);
  }
  for (const scene of read(['scenes']) as SceneDefinition[]) {
    for (const actor of scene.actors) {
      visit(
        actor,
        ['scenes', 'id:' + scene.id, 'actors', 'id:' + actor.id],
        actors,
      );
    }
  }
  return { variants, actors, nested };
}
