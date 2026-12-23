import type { Field, GameDefinition } from 'dacha';

import { Editor } from '..';
import type { ActorRef } from '../../project';
import { createFields, type Fields } from '../../project/fields';

export const context = { kind: 'scene', id: 's' } as const;
export const actor = { context, id: 'a' };

export function setup(type = 'box', radius?: number): Editor {
  const game = {
    startSceneId: 's',
    globalOptions: [],
    systems: [],
    assets: [],
    scenes: [
      {
        id: 's',
        name: 'Scene',
        actors: [
          ...['a', 'b'].map((id) => ({
            id,
            name: id,
            templateId: 'base',
            overrides: {},
          })),
          { id: 'plain', name: 'Plain', components: [], children: [] },
        ],
      },
    ],
    templates: [
      {
        id: 'base',
        name: 'Base',
        children: [],
        components: [
          { name: 'Health', config: { points: 50, armor: 1 } },
          {
            name: 'Collider',
            config: { type, ...(radius === undefined ? {} : { radius }) },
          },
          {
            name: 'KeyboardControl',
            config: {
              inputEventBindings: [
                { id: 'x', attrs: [{ id: 'k', value: 1 }] },
                { id: 'y', attrs: [] },
              ],
              numbers: [1, 2, 3, 4],
            },
          },
          {
            name: 'Mesh',
            config: {
              material: {
                name: 'A',
                options: { shader: { name: 'B', options: { speed: 1 } } },
              },
            },
          },
        ],
      },
    ],
  } as GameDefinition;
  return new Editor(game);
}

export function bind(
  editor: Editor,
  name: string,
  schema: Field[] = [],
  target: ActorRef = actor,
): Fields {
  const owner = { kind: 'component', actor: target, name } as const;
  const source = editor.getSnapshot().findFields(owner);
  if (!source) {
    throw new Error('Missing component');
  }
  return createFields(source, owner, { fields: schema }, (action) =>
    editor.execute(action),
  );
}
