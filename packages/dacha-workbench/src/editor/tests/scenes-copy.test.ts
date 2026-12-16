import { DefineComponent, ReferenceWalker } from 'dacha';
import type { ActorDefinition, SceneDefinition } from 'dacha';

import fixture from '../../../../../tests/fixtures/template-overrides.json';
import { ROOT_SCOPE } from '../../consts/scopes';
import { createTestStore } from '../../store/tests/create-test-store';

@DefineComponent({
  name: 'Wire',
  fields: [
    { name: 'door', type: 'actor' },
    { name: 'restart', type: 'scene' },
    { name: 'doors', type: 'actor', multiple: true },
  ],
})
class Wire {}

const context = { walker: new ReferenceWalker([Wire]) };

const wired = (
  id: string,
  config: Record<string, unknown>,
): ActorDefinition => ({
  id,
  name: id,
  children: [],
  components: [{ name: 'Wire', config }],
});

const project = {
  scenes: [
    {
      id: 'level',
      name: 'Level',
      actors: [
        wired('lever', { door: 'door', restart: 'level' }),
        wired('door', { door: '', restart: '' }),
      ],
    },
  ],
  templates: [],
};

const LEVEL_ACTORS = ['scenes', 'id:level', 'actors'];

const wire = (actor: ActorDefinition): Record<string, unknown> =>
  actor.components?.[0].config ?? {};

const copyActors = (ids: string[]): ActorDefinition[] => {
  const store = createTestStore(project);
  const level = { kind: 'scene', id: 'level' } as const;
  store.editor.execute((draft) =>
    draft.transfer(
      'copy',
      ids.map((id) => ({ kind: 'actor', ref: { context: level, id } })),
      level,
      context.walker,
    ),
  );
  return (store.get(LEVEL_ACTORS) as ActorDefinition[]).slice(2);
};

describe('scenes copy', () => {
  it('points actors copied together at each other', () => {
    const [lever, door] = copyActors(['lever', 'door']);

    expect(door.id).not.toBe('door');
    expect(wire(lever).door).toBe(door.id);
  });

  it('copies qualified actor references and restores the same IDs on redo', () => {
    const scene = structuredClone(fixture.scenes[0]) as SceneDefinition;
    const source = scene.actors[0];
    const target = 'n-torch/n-fire';
    const doors = [
      'house-1/n-side-torch/n-fire',
      'scene-torch/n-fire',
      'house-2/n-torch/n-fire',
    ];
    source.overrides![target]!.addedComponents = [
      { name: 'Wire', config: { doors } },
    ];
    const actorsPath = ['scenes', 'id:village', 'actors'];
    const store = createTestStore({
      scenes: [scene],
      templates: fixture.templates,
    });
    const village = { kind: 'scene', id: scene.id } as const;
    store.editor.execute((draft) =>
      draft.transfer(
        'copy',
        [{ kind: 'actor', ref: { context: village, id: 'house-1' } }],
        village,
        context.walker,
      ),
    );

    const actors = store.get(actorsPath) as ActorDefinition[];
    const copy = actors[2];
    const edit = copy.overrides![target]!;
    const added = edit.addedChildren![0];
    expect(copy.templateId).toBe('lit-house');
    expect(copy.id).not.toBe(source.id);
    expect(added.id).not.toBe('scene-torch');
    expect(edit.addedComponents![0].config.doors).toEqual([
      copy.id + '/n-side-torch/n-fire',
      added.id + '/n-fire',
      doors[2],
    ]);
    const expected = structuredClone(actors);
    store.undo({ scope: ROOT_SCOPE });
    expect(store.get(actorsPath)).toEqual(scene.actors);
    store.redo({ scope: ROOT_SCOPE });
    expect(store.get(actorsPath)).toEqual(expected);
  });

  it('keeps a reference to an actor that was not copied', () => {
    const [lever] = copyActors(['lever']);

    expect(wire(lever).door).toBe('door');
  });
});

test('one copy allocates independent IDs for identical branches in two scenes', () => {
  const scenes = ['a', 'b', 'c'].map((id) => ({
    id,
    name: id,
    actors:
      id === 'c'
        ? []
        : [wired('lever', { door: 'door' }), wired('door', { door: 'lever' })],
  }));
  const store = createTestStore({ templates: [], scenes });
  const target = { kind: 'scene', id: 'c' } as const;
  const refs = ['a', 'b'].flatMap((scene) =>
    ['lever', 'door'].map(
      (id) =>
        ({
          kind: 'actor',
          ref: { context: { kind: 'scene', id: scene }, id },
        }) as const,
    ),
  );
  const { editor } = store;
  editor.execute((draft) =>
    draft.transfer('copy', refs, target, context.walker),
  );
  const copies = editor.getSnapshot().actors(target).roots;
  expect(new Set(copies.map((c) => c.id)).size).toBe(4);
  for (const i of [0, 1, 2, 3]) {
    expect(copies[i].components[0].config.door).toBe(copies[i ^ 1].id);
  }
  const close = store.openScope('animation');
  store.dispatch({
    command: 'SET',
    scope: 'animation',
    options: {
      path: ['scenes', 'id:c', 'actors', 'id:' + copies[0].id, 'name'],
      value: 'Edited',
    },
  });
  close();
  for (let i = 0; i < 2; i++) {
    editor.undo();
    expect(editor.getSnapshot().actors(target).roots).toEqual([]);
    editor.redo();
    expect(
      editor.getSnapshot().actors(target).get(copies[0].id).actor.name,
    ).toBe('Edited');
  }
});

test('copying a definition preserves local IDs, copying a branch renews them in its own scope', () => {
  const tree = wired('tree', { door: 'tree/tree' });
  tree.children!.push(
    wired('tree', {
      doors: ['tree', 'tree/tree', 'tree/tree/nested', 'outside/tree'],
    }),
  );
  const { editor } = createTestStore({ templates: [tree], scenes: [] });
  const target = { kind: 'template', id: 'tree' } as const;
  const source = {
    kind: 'actor',
    ref: { context: target, id: 'tree/tree' },
  } as const;
  editor.execute((draft) =>
    draft.transfer('copy', [source], target, context.walker),
  );
  const copy = editor.getSnapshot().actors(target).roots[0].children[1];
  expect(copy.id).not.toBe('tree/tree');
  expect(copy.components[0].config.doors).toEqual([
    'tree',
    copy.id,
    copy.id + '/nested',
    'outside/tree',
  ]);
  editor.undo();
  editor.execute((draft) =>
    draft.transfer('copy', [target], undefined, context.walker),
  );
  const cloned = editor.getSnapshot().templates.all[1];
  expect(cloned.children?.[0].id).toBe('tree');
  expect(cloned.components?.[0].config.door).toBe(cloned.id + '/tree');
});
