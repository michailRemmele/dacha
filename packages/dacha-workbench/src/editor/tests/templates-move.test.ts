import type { TemplateDefinition } from 'dacha';
import { ReferenceWalker } from 'dacha';

import { createTestEditor } from './create-test-editor';

const template = (
  id: string,
  children: TemplateDefinition[] = [],
): TemplateDefinition => ({ id, name: id, components: [], children });

const project = {
  templates: [
    template('enemy', [
      template('weapon', [template('scope')]),
      template('hand'),
    ]),
    template('boss'),
  ],
  scenes: [
    {
      id: 'level',
      name: 'Level',
      actors: [
        { id: 'enemy-1', name: 'Enemy', templateId: 'enemy', overrides: {} },
      ],
    },
  ],
};

const enemy = { kind: 'template', id: 'enemy' } as const;
const weapon = {
  kind: 'actor',
  ref: { context: enemy, id: 'enemy/weapon' },
} as const;
const hand = {
  kind: 'actor',
  ref: { context: enemy, id: 'enemy/hand' },
} as const;

test('moving within a definition preserves descendants and instances', () => {
  const editor = createTestEditor(project);
  const before = editor.getSnapshot().game;

  editor.execute((draft) =>
    draft.transfer('move', [weapon], hand, new ReferenceWalker([])),
  );

  const snapshot = editor.getSnapshot();
  expect(snapshot.game.scenes).toEqual(project.scenes);
  expect(snapshot.actors(enemy).get('enemy/weapon').parentId).toBe(
    'enemy/hand',
  );
  expect(
    snapshot.actors({ kind: 'scene', id: 'level' }).get('enemy-1/scope')
      .parentId,
  ).toBe('enemy-1/weapon');

  editor.undo();
  expect(editor.getSnapshot().game).toEqual(before);
});

test('rejects moving between templates and nesting in self', () => {
  const snapshot = createTestEditor(project).getSnapshot();

  expect(
    snapshot.canTransfer('move', [weapon], { kind: 'template', id: 'boss' }),
  ).toBe(false);
  expect(snapshot.canTransfer('drop', [enemy], weapon)).toBe(false);
});
