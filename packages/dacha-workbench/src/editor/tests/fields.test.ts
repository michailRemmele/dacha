import {
  type Field,
  type GameDefinition,
  getSchema,
  Collider,
  ReferenceWalker,
} from 'dacha';
import { Editor } from '..';
import { createFields, type Fields } from '../../project/fields';

import type { FieldDraft } from '../../project/fields/draft';

const context = { kind: 'scene', id: 's' } as const;
const actor = { context, id: 'a' };
const collider = getSchema(Collider)!.fields;

function setup(type = 'box', radius?: number): Editor {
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
          { name: 'Animatable', config: { initialState: '', states: [] } },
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

function bind(
  editor: Editor,
  name: string,
  schema: Field[] = [],
  target = actor,
  history: Pick<Editor, 'execute'> = editor,
): Fields {
  const owner = { kind: 'component', actor: target, name } as const;
  const source = editor.getSnapshot().findFields(owner);
  if (!source) {
    throw new Error('Missing component');
  }
  return createFields(source, owner, { fields: schema }, (action) =>
    history.execute(action),
  );
}

test('a preset reads its own writes, publishes once and expires', () => {
  const editor = setup();
  const notify = jest.fn();
  editor.subscribe(notify);
  const fields = bind(editor, 'Health');
  const before = editor.getSnapshot();
  fields.get('points').set(50);
  expect(editor.getSnapshot()).toBe(before);
  let captured: FieldDraft;
  fields.edit((draft) => {
    captured = draft;
    draft.set('points', 200);
    expect(draft.get('points')).toBe(200);
    draft.set('armor', 5);
  });
  expect(() => captured.get('armor')).toThrow(/closed/);
  expect(notify).toHaveBeenCalledTimes(1);
  expect(fields.get('points').value).toBe(50);
  expect(bind(editor, 'Health').overridden).toEqual(['points', 'armor']);
  expect(bind(editor, 'Health', [], { context, id: 'b' }).values.points).toBe(
    50,
  );
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(before.game);
});

test('direct changes apply dependencies, revert preserves hidden authored values', () => {
  const editor = setup();
  const fields = (): Fields => bind(editor, 'Collider', collider);
  fields().get('type').set('circle');
  expect(fields().values.radius).toBe(5);
  fields().get('radius').set(12);
  fields().get('type').revert();
  expect(fields().values).toMatchObject({ type: 'box', radius: 12 });
  expect(fields().overridden).toEqual(['radius']);
  fields().revertAll();
  expect(fields().overridden).toEqual([]);
  editor.undo();
  editor.undo();
  expect(fields().values.radius).toBe(12);
  fields().get('type').set('box');
  expect(fields().values.radius).toBeUndefined();
  expect(fields().get('type').isOverridden).toBe(true);
  fields().get('type').revert();
  expect(fields().get('type').isOverridden).toBe(false);
});

test('showing an inherited radius does not author the default', () => {
  const editor = setup('circle', 8);
  const fields = (): Fields => bind(editor, 'Collider', collider);
  fields().get('radius').set(12);
  fields().get('type').set('box');
  fields().get('type').set('circle');
  expect(fields().values.radius).toBe(8);
  expect(fields().get('radius').isOverridden).toBe(false);
});

test('deleteOnHide false keeps the value and dependency cycles abort the group', () => {
  const editor = setup();
  const schema: Field[] = [
    {
      type: 'number',
      name: 'armor',
      dependency: { name: 'points', value: 50 },
      deleteOnHide: false,
    },
  ];
  const fields = bind(editor, 'Health', schema);
  fields.edit((draft) => {
    draft.set('armor', 3);
    draft.set('points', 40);
  });
  expect(bind(editor, 'Health').values.armor).toBe(3);
  const before = editor.getSnapshot();
  const cyclic = bind(editor, 'Health', [
    ...schema,
    { type: 'number', name: 'points', dependency: { name: 'armor', value: 3 } },
  ]);
  expect(() => cyclic.get('points').set(100)).toThrow(/Cyclic/);
  expect(editor.getSnapshot()).toBe(before);
});

test('nested script edits own only the outer field and reject a replaced class', () => {
  const editor = setup();
  const mesh = bind(editor, 'Mesh');
  const child = mesh.get('material').script({}).get('shader').script({});
  child.get('speed').set(2);
  expect(bind(editor, 'Mesh').overridden).toEqual(['material']);
  mesh.get('material').set({ name: 'Other', options: {} });
  expect(() => child.get('speed').set(3)).toThrow(/Script changed/);
  editor.undo();
  expect(bind(editor, 'Mesh').values.material).toMatchObject({
    options: { shader: { options: { speed: 2 } } },
  });
  mesh.get('material').set(null);
  expect(bind(editor, 'Mesh').values.material).toBeNull();
  mesh.get('material').revert();
  expect(bind(editor, 'Mesh').values).toEqual(mesh.values);
});

test('ID edits follow the row and positional removal checks the snapshot', () => {
  const editor = setup();
  const fields = (): Fields => bind(editor, 'KeyboardControl');
  const bindings = fields().get('inputEventBindings');
  const attrs = bindings.item('x').get('attrs').item('k');
  bindings.set([...(bindings.value as unknown[])].reverse());
  attrs.edit((draft) => {
    draft.set('type', 'boolean');
    draft.set('value', false);
  });
  expect(fields().get('inputEventBindings').item('x').values.attrs).toEqual([
    { id: 'k', type: 'boolean', value: false },
  ]);
  bindings.remove('x');
  expect(() => attrs.get('value').set(true)).toThrow(/Missing list item/);
  const numbers = fields().get('numbers');
  numbers.remove(1, 2, 1);
  expect(fields().values.numbers).toEqual([1, 4]);
  expect(() => numbers.remove(0)).toThrow(/Stale/);
  editor.undo();
  expect(fields().values.numbers).toEqual([1, 2, 3, 4]);
});

test('implicit Transform appears on first change and cannot be removed', () => {
  const editor = setup();
  const initial = editor.getSnapshot().game;
  const fields = bind(editor, 'Transform', [], { context, id: 'plain' });
  fields.get('rotation').set(0);
  expect(editor.getSnapshot().game).toBe(initial);
  fields.get('rotation').set(15);
  expect(editor.getSnapshot().game.scenes[0].actors[2].components).toEqual([
    { name: 'Transform', config: { rotation: 15 } },
  ]);
  expect(() =>
    editor.execute((p) =>
      p.actors(context).components('plain').remove('Transform'),
    ),
  ).toThrow();
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(initial);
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

test.each(['a', 'plain'])(
  'redo addition keeps the last modal edit on %s',
  (id) => {
    const editor = setup();
    if (id === 'a') {
      editor.execute((p) =>
        p.actors(context).components(id).remove('Animatable'),
      );
    }
    editor.execute((p) =>
      p
        .actors(context)
        .components(id)
        .add('Animatable', [
          { name: 'states', type: 'data', initialValue: [] },
        ]),
    );
    const modal = editor.openScope();
    const fields = bind(editor, 'Animatable', [], { context, id }, modal);
    fields.get('states').append({ id: 'idle' });
    modal.close();
    const next = editor.openScope();
    expect(() => fields.get('states').append({ id: 'late' })).toThrow(
      /Inactive/,
    );
    next.undo();
    next.close();
    editor.undo();
    editor.redo();
    expect(
      bind(editor, 'Animatable', [], { context, id }).values.states,
    ).toEqual([{ id: 'idle' }]);
  },
);

test.each([true, false])(
  'shared override survives modal edits before first undo %p',
  (before) => {
    const editor = setup();
    bind(editor, 'Health').get('armor').set(10);
    if (!before) {
      editor.undo();
    }
    const modal = editor.openScope();
    bind(editor, 'Animatable', [], actor, modal)
      .get('states')
      .append({ id: 'idle' });
    modal.close();
    if (before) {
      editor.undo();
    }
    const states = (): unknown => bind(editor, 'Animatable').values.states;
    expect(states()).toEqual([{ id: 'idle' }]);
    editor.redo();
    expect(bind(editor, 'Health').values.armor).toBe(10);
    expect(states()).toEqual([{ id: 'idle' }]);
    editor.undo();
    expect(states()).toEqual([{ id: 'idle' }]);
  },
);

test.each(['create', 'copy'])(
  'redo after %s restores the edited machine and actor ID',
  (operation) => {
    const editor = setup();
    let id = '';
    editor.execute((project) => {
      if (operation === 'create') {
        id = project.actors(context).create('Animated');
        project
          .actors(context)
          .components(id)
          .add('Animatable', [
            { name: 'states', type: 'data', initialValue: [] },
          ]);
      } else {
        project.transfer(
          'copy',
          [{ kind: 'actor', ref: actor }],
          context,
          new ReferenceWalker([]),
        );
      }
    });
    if (operation === 'copy') {
      id = editor.getSnapshot().actors(context).roots.at(-1)!.id;
      expect(id).not.toBe(actor.id);
    }

    const modal = editor.openScope();
    const fields = bind(editor, 'Animatable', [], { context, id }, modal);
    fields.edit((draft) => {
      draft.set('states', [{ id: 'walk' }]);
      draft.set('initialState', 'walk');
    });
    modal.close();
    for (let i = 0; i < 2; i++) {
      editor.undo();
      expect(editor.getSnapshot().actors(context).find(id)).toBeUndefined();
      editor.redo();
      expect(bind(editor, 'Animatable', [], { context, id }).values).toEqual({
        initialState: 'walk',
        states: [{ id: 'walk' }],
      });
    }
  },
);

test('revert reads the latest base and undo preserves the previous override', () => {
  const editor = setup();
  const instance = bind(editor, 'Health');
  instance.get('points').set(40);
  const base = {
    context: { kind: 'template', id: 'base' } as const,
    id: 'base',
  };
  editor.execute((project) =>
    project
      .fields({ kind: 'component', actor: base, name: 'Health' }, [])
      .set('points', 70),
  );
  bind(editor, 'Health').get('points').revert();
  expect(bind(editor, 'Health').values.points).toBe(70);
  editor.undo();
  expect(bind(editor, 'Health').values.points).toBe(40);
});

test('a failed or asynchronous nested edit never publishes its intermediate values', () => {
  const editor = setup();
  const nested = bind(editor, 'Mesh').get('material').script({});
  const before = editor.getSnapshot();
  expect(() =>
    nested.edit(async (draft) => {
      draft.set('x', 1);
    }),
  ).toThrow(/synchronous/);
  expect(() =>
    nested.edit((draft) => {
      draft.set('x', 2);
      try {
        draft.set('bad', undefined);
      } catch {
        /* The outer transaction must still fail. */
      }
    }),
  ).toThrow(/null/);
  expect(editor.getSnapshot()).toBe(before);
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

test('moving a binding by ID keeps edits made after the list was rendered', () => {
  const editor = setup();
  const bindings = bind(editor, 'KeyboardControl').get('inputEventBindings');

  bindings.item('x').get('key').set('Space');
  bindings.move('x', 'y');

  const current = bind(editor, 'KeyboardControl').get('inputEventBindings');
  expect(current.value).toMatchObject([{ id: 'y' }, { id: 'x', key: 'Space' }]);
  editor.undo();
  expect(
    bind(editor, 'KeyboardControl').get('inputEventBindings').value,
  ).toMatchObject([{ id: 'x', key: 'Space' }, { id: 'y' }]);
});

test('positional edits survive sibling changes and reject a changed list', () => {
  const editor = setup();
  const fields = bind(editor, 'KeyboardControl');
  const numbers = fields.get('numbers');

  fields.get('inputEventBindings').remove('x');
  numbers.replace(1, 7);
  expect(() => numbers.move(1, 3)).toThrow(/Stale/);
  expect(bind(editor, 'KeyboardControl').values.numbers).toEqual([1, 7, 3, 4]);
});
