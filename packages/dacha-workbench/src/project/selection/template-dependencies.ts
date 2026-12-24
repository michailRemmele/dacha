import type { ActorDefinition, GameDefinition } from 'dacha';

import type { Published } from '../types';
import { visitDeclarations } from '../actors/declarations';

export function reachesTemplate(
  game: Published<GameDefinition>,
  id: string,
  target: string,
): boolean {
  const pending = new Set([id]);

  for (const current of pending) {
    if (current === target) {
      return true;
    }

    const source = game.templates.find((item) => item.id === current);
    if (source) {
      visitDeclarations([source as ActorDefinition], [], {
        actor(node) {
          if (node.templateId !== undefined) {
            pending.add(node.templateId);
          }
        },
      });
    }
  }

  return false;
}

export interface TemplateDependent {
  kind: 'variant' | 'sceneInstance' | 'nested';
  path: string[];
}

/** Includes transitive variants and saved instances, even under stale overrides. */
export function collectTemplateDependents(
  game: Published<GameDefinition>,
  roots: string[],
): TemplateDependent[] {
  const ids = new Set(roots);
  const dependents: TemplateDependent[] = [];

  for (const id of ids) {
    for (const template of game.templates) {
      if (template.templateId === id && !ids.has(template.id)) {
        ids.add(template.id);
        dependents.push({
          kind: 'variant',
          path: ['templates', 'id:' + template.id],
        });
      }
    }
  }

  const usesSelectedTemplate = (actor: ActorDefinition): boolean =>
    actor.templateId !== undefined && ids.has(actor.templateId);

  visitDeclarations(game.templates as ActorDefinition[], ['templates'], {
    actor(node, path) {
      // Root references are variants, already collected above.
      if (path.length > 2 && usesSelectedTemplate(node)) {
        dependents.push({ kind: 'nested', path });
      }
    },
  });

  for (const scene of game.scenes) {
    visitDeclarations(
      scene.actors as ActorDefinition[],
      ['scenes', 'id:' + scene.id, 'actors'],
      {
        actor(node, path) {
          if (usesSelectedTemplate(node)) {
            dependents.push({ kind: 'sceneInstance', path });
          }
        },
      },
    );
  }

  return dependents;
}
