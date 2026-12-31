import {
  DefineAsset,
  DefineComponent,
  TemplateResolver,
  type GameDefinition,
} from 'dacha';

import { Editor } from '..';
import {
  reconcileConfig,
  type ReconcileSchemas,
} from '../../schema/reconcile-config';
import { createTestSchemas } from './create-test-schemas';
import { expectHistoryRoundTrip } from './expect-history';

@DefineComponent({
  name: 'Wire',
  fields: [
    { name: 'door', type: 'actor' },
    { name: 'restart', type: 'scene' },
    { name: 'external', type: 'scene' },
  ],
})
class Wire {}

@DefineAsset({
  name: 'item',
  fields: [
    { name: 'icon', type: 'asset', kind: 'item' },
    { name: 'other', type: 'asset', kind: 'item' },
    { name: 'scene', type: 'scene' },
  ],
})
class Item {}

const projectSchemas = createTestSchemas({ Wire, Item });
const game: GameDefinition = {
  scenes: ['one', 'two'].map((id) => ({
    id,
    name: id,
    actors: [
      {
        id: 'one',
        name: 'Instance',
        templateId: 'one',
        overrides: {
          '': {
            components: {
              Wire: { door: 'one/flame', restart: 'two', external: 'outside' },
            },
          },
          stale: {
            addedComponents: [{ name: 'Wire', config: { door: 'local' } }],
            addedChildren: [
              { id: 'local', name: 'Local', children: [], components: [] },
            ],
          },
        },
      },
    ],
  })),
  templates: [
    {
      id: 'one',
      name: 'Lamp',
      components: [{ name: 'Wire', config: {} }],
      children: [{ id: 'flame', name: 'Flame', components: [], children: [] }],
    },
  ],
  startSceneId: 'one',
  assets: ['one', 'two'].map((id, index) => ({
    id,
    name: id,
    kind: 'item',
    data: { icon: index ? 'one' : 'two', other: 'outside', scene: 'one' },
  })),
  systems: [
    { name: 'A', options: { speed: 1 } },
    { name: 'B', options: {} },
  ],
  globalOptions: [{ name: 'physics', options: { keep: true } }],
};

test('a scene rename needs no resolution and leaves the active hierarchy stable', () => {
  const editor = new Editor(game);
  const resolve = jest.spyOn(TemplateResolver.prototype, 'resolveActors');
  try {
    editor.execute((p) => p.scenes.rename('one', 'First'));
    expect(resolve).not.toHaveBeenCalled();
    const hierarchy = editor.getSnapshot().actors({ kind: 'scene', id: 'one' });
    editor.undo();
    expect(editor.getSnapshot().actors({ kind: 'scene', id: 'one' })).toBe(
      hierarchy,
    );
  } finally {
    resolve.mockRestore();
  }
});

test('scenes share a map of copied scenes but have separate maps of local declarations', () => {
  const editor = new Editor(game, projectSchemas);
  editor.execute((p) => p.scenes.copy(['one', 'two']));
  const after = editor.getSnapshot();
  const copies = after.scenes.all.slice(2);
  expect(copies).toHaveLength(2);
  expect(copies[0].actors[0].id).not.toBe(copies[1].actors[0].id);
  for (const scene of copies) {
    const actor = scene.actors[0];
    expect(actor.templateId).toBe('one');
    expect(actor.id).not.toBe('one');
    expect(actor.overrides!['']!.components!.Wire).toEqual({
      door: actor.id + '/flame',
      restart: copies[1].id,
      external: 'outside',
    });
    const stale = actor.overrides!.stale!;
    expect(stale.addedChildren![0].id).not.toBe('local');
    expect(stale.addedComponents![0].config.door).toBe(
      stale.addedChildren![0].id,
    );
  }
  expect(after.startSceneId).toBe('one');
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(game);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(after.game);
});

test('asset copies keep external and cross-kind references and remap both directions', () => {
  const editor = new Editor(game, projectSchemas);
  editor.execute((p) => p.assets.copy(['one', 'two']));
  const after = editor.getSnapshot();
  const [first, second] = after.assets.all.slice(2);
  expect(first.name).toBe('one 2');
  expect(first.data).toEqual({
    icon: second.id,
    other: 'outside',
    scene: 'one',
  });
  expect(second.data.icon).toBe(first.id);
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(game);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(after.game);
});

test('reads track edits, removal clears the start ID, and failed lookups abort the group', () => {
  const editor = new Editor(game, projectSchemas);
  editor.execute((p) => {
    const id = p.scenes.create('one');
    expect(p.scenes.get(id).name).toBe('one 2');
    p.startSceneId = id;
    p.scenes.remove('one');
    expect(p.startSceneId).toBe(id);
    p.scenes.remove(id);
    expect(p.startSceneId).toBeNull();
    expect(p.scenes.find(id)).toBeUndefined();
  });
  const after = editor.getSnapshot();
  expect(() =>
    editor.execute((p) => {
      p.assets.remove('two');
      expect(() => p.assets.copy(['one', 'two'])).toThrow();
    }),
  ).toThrow();
  expect(() =>
    editor.execute((p) => {
      p.startSceneId = 'missing';
    }),
  ).toThrow();
  expect(editor.getSnapshot()).toBe(after);
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(game);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(after.game);
});

test('assets, settings and systems use schema defaults and one history', () => {
  const editor = new Editor(game);
  editor.execute((p) => {
    const id = p.assets.create('texture', [
      { name: 'src', type: 'file', extensions: ['png'] },
      { name: 'filterMode', type: 'string', initialValue: 'nearest' },
    ]);
    p.assets.rename(id, 'Icon');
    expect(p.assets.get(id)).toEqual({
      id,
      name: 'Icon',
      kind: 'texture',
      data: { src: '', filterMode: 'nearest' },
    });
    const item = p.assets.create('item', [
      { name: 'damage', type: 'number', initialValue: 5 },
    ]);
    expect(p.assets.get(item).data).toEqual({ damage: 5 });
    p.systems.add('C', [{ name: 'speed', type: 'number', initialValue: 3 }]);
    p.systems.remove('B');
    p.systems.move('C', 0);
    p.settings.update('physics', { layers: [] });
  });
  const after = editor.getSnapshot();
  expect(after.systems.all.map((entry) => entry.name)).toEqual(['C', 'A']);
  expect(after.systems.get('C').options).toEqual({ speed: 3 });
  expect(after.settings.get('physics').options).toEqual({
    keep: true,
    layers: [],
  });
  expect(Object.isFrozen(after.settings.get('physics').options.layers)).toBe(
    true,
  );
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(game);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(after.game);
});

test('moving a system and editing its options are separate steps', () => {
  const editor = new Editor(game);
  const before = editor.getSnapshot();

  editor.execute((draft) => draft.systems.move('A', 1));
  const moved = editor.getSnapshot();
  expect(moved.systems.all).toEqual([game.systems[1], game.systems[0]]);

  editor.execute((draft) =>
    draft.fields({ kind: 'system', name: 'A' }, []).set('speed', 42),
  );
  const edited = editor.getSnapshot();
  expect(edited.systems.all[1]).toEqual({ name: 'A', options: { speed: 42 } });

  expectHistoryRoundTrip(editor, [before, moved, edited]);
});

test('collision layers and their symmetric matrix change together without losing unrelated options', () => {
  const initial = {
    ...game,
    globalOptions: [
      {
        name: 'physics',
        options: {
          keep: true,
          collisionLayers: [],
          collisionMatrix: { default: { default: false } },
        },
      },
    ],
  };
  const editor = new Editor(initial);
  editor.execute((p) => {
    p.settings.physics.setCollisionLayers([{ id: 'ice', name: 'Ice' }]);
    p.settings.physics.setCollision('default', 'ice', false);
  });
  const withIce = editor.getSnapshot();
  expect(withIce.settings.get('physics').options.collisionMatrix).toEqual({
    default: { default: false, ice: false },
    ice: { default: false, ice: true },
  });
  editor.execute((p) => p.settings.physics.setCollisionLayers([]));
  expect(editor.getSnapshot().game).toEqual(initial);
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(withIce.game);
});

test('reconcile addresses scripts without IDs by position and publishes only the complete repair', () => {
  const instance = {
    id: 'instance',
    name: 'Instance',
    templateId: 'one',
    overrides: {
      '': {
        components: { Wire: { door: 'instance/flame' } },
        addedComponents: [
          {
            name: 'Scripts',
            config: {
              list: [
                { name: 'Patrol' },
                { name: 'Patrol', options: { speed: 7 } },
              ],
            },
          },
        ],
      },
    },
  };
  const editor = new Editor({
    ...game,
    scenes: [{ id: 'one', name: 'Level', actors: [instance] }],
  });
  const schemas: ReconcileSchemas = {
    components: {
      Wire: { fields: [{ name: 'unused', type: 'number' }] },
      Scripts: {
        fields: [
          { name: 'list', type: 'script', kind: 'behavior', multiple: true },
        ],
      },
    },
    scripts: {
      behavior: {
        Patrol: {
          fields: [{ name: 'speed', type: 'number', initialValue: 2 }],
        },
      },
      shader: {},
      filterEffect: {},
    },
    assets: {},
    systems: {},
    globalOptions: {},
  };
  editor.execute((draft) => draft.scenes.rename('one', 'First'));
  editor.execute((draft) => draft.scenes.rename('one', 'Second'));
  editor.undo();

  const published = jest.fn(() => editor.getSnapshot());
  const dirty = jest.fn();
  editor.subscribe(published);
  editor.subscribe(dirty, { gameOnly: true });
  editor.reconcile(
    reconcileConfig(editor.getSnapshot().game, schemas),
    projectSchemas,
  );
  const result = editor.getSnapshot();
  const patch = result.scenes.get('one').actors[0].overrides!['']!;
  expect(patch.components).toEqual({ Wire: { door: 'instance/flame' } });
  expect(patch.addedComponents![0].config.list).toEqual([
    { name: 'Patrol', options: { speed: 2 } },
    { name: 'Patrol', options: { speed: 7 } },
  ]);
  expect(reconcileConfig(result.game, schemas)).toEqual([]);
  expect(published).toHaveBeenCalledTimes(1);
  expect(published).toHaveReturnedWith(result);
  expect(result.schemas).toBe(projectSchemas);
  expect(dirty).toHaveBeenCalledTimes(1);
  editor.redo();
  expect(editor.getSnapshot()).toBe(result);
  editor.undo();
  expect(editor.getSnapshot()).toBe(result);
});
