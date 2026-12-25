import { expectHistoryRoundTrip } from './expect-history';
import { actor, bind, context, setup } from './field-fixture';

test('implicit Transform appears on first change and cannot be removed', () => {
  const editor = setup();
  const initial = editor.getSnapshot();
  const fields = bind(editor, 'Transform', [], { context, id: 'plain' });
  fields.get('rotation').set(0);
  expect(editor.getSnapshot()).toBe(initial);

  fields.get('rotation').set(15);
  const edited = editor.getSnapshot();
  expect(edited.game.scenes[0].actors[2].components).toEqual([
    { name: 'Transform', config: { rotation: 15 } },
  ]);
  expect(() =>
    editor.execute((p) =>
      p.actors(context).components('plain').remove('Transform'),
    ),
  ).toThrow();

  expectHistoryRoundTrip(editor, [initial, edited]);
});

test('an explicit null marks the actor until the field is reverted', () => {
  const editor = setup();
  bind(editor, 'Mesh').get('material').set(null);
  expect(editor.getSnapshot().actors(context).get('a').status).toBe('modified');

  bind(editor, 'Mesh').get('material').revert();
  expect(editor.getSnapshot().actors(context).get('a').status).toBe('linked');
});

test('a removal and its hidden fields stop counting when the base loses the component', () => {
  const editor = setup();
  const status = (): string =>
    editor.getSnapshot().actors(context).get('a').status;
  const base = { kind: 'template', id: 'base' } as const;

  bind(editor, 'Health').get('points').set(88);
  bind(editor, 'Health', [], { context: base, id: 'base' })
    .get('points')
    .set(88);
  expect(status()).toBe('modified');

  editor.execute((draft) =>
    draft.actors(context).components('a').remove('Health'),
  );
  expect(status()).toBe('modified');
  editor.execute((draft) =>
    draft.actors(base).components('base').remove('Health'),
  );
  expect(status()).toBe('linked');
  expect(editor.getSnapshot().getRemovedComponents(actor)).toEqual([]);

  editor.execute((draft) =>
    draft.actors(context).components('a').add('Health', []),
  );
  expect(status()).toBe('modified');
});

test('a replacement owns full values and restore reveals the original patch', () => {
  const editor = setup();
  bind(editor, 'Health').get('points').set(88);
  editor.execute((p) => p.actors(context).components('a').remove('Health'));
  expect(editor.getSnapshot().getRemovedComponents(actor)).toEqual(['Health']);
  editor.execute((p) =>
    p
      .actors(context)
      .components('a')
      .add('Health', [{ type: 'number', name: 'points', initialValue: 20 }]),
  );
  expect(editor.getSnapshot().getRemovedComponents(actor)).toEqual([]);
  expect(editor.getSnapshot().actors(context).get('a').status).toBe('modified');
  const replacement = bind(editor, 'Health');
  expect(replacement.isAdded).toBe(true);
  replacement.get('points').set(30);
  expect(bind(editor, 'Health').overridden).toEqual([]);
  editor.execute((p) => {
    const components = p.actors(context).components('a');
    components.remove('Health');
    components.restore('Health');
  });
  expect(bind(editor, 'Health').values.points).toBe(88);
});

test('a local instance under an inherited parent owns its nested component edit', () => {
  const editor = setup();
  let wall = '';
  editor.execute((project) => {
    wall = project
      .actors({ kind: 'template', id: 'base' })
      .create('Wall', 'base')
      .slice('base/'.length);
  });
  editor.execute((project) =>
    project.actors(context).place('base', { x: 0, y: 0 }, 'a/' + wall),
  );
  const child = editor
    .getSnapshot()
    .actors(context)
    .get('a/' + wall).actor.children[0];
  const fields = bind(editor, 'Health', [], { context, id: child.id });
  fields.get('points').set(23);
  const saved = editor.getSnapshot().game.scenes[0].actors[0];
  expect(saved).toMatchObject({
    overrides: {
      [wall]: {
        addedChildren: [
          {
            id: child.id,
            overrides: { '': { components: { Health: { points: 23 } } } },
          },
        ],
      },
    },
  });
  expect(bind(editor, 'Health').values.points).toBe(50);
});
