import {
  AudioSource,
  Engine,
  Sprite,
  Transform,
  WorldSystem,
  type Scene,
  type GameDefinition,
  TemplateResolver,
} from 'dacha';
import { Editor } from '..';

import fixture from '../../../../../tests/fixtures/template-overrides.json';
import { CommanderStore } from '../../store';
import { DELETE } from '../../command-types';
import type { ActorRef } from '../../project';

const flame: ActorRef = {
  context: { kind: 'scene', id: 'village' },
  id: 'house-2/n-torch/n-fire',
};
const offset = { x: 23, y: 45 };

test('an inherited Transform survives JSON and a fresh engine, independently of its sibling', async () => {
  const editor = new Editor(structuredClone(fixture));
  const before = editor.getSnapshot();
  const published = jest.fn();
  editor.subscribe(published);
  let read!: () => unknown;
  editor.execute((project) => {
    const actor = project.actor(flame);
    read = (): unknown => actor.transform.offset;
    expect(read()).toEqual({ x: 0, y: 0 });
    actor.transform.set('offset', offset);
    expect(read()).toEqual(offset);
    expect(editor.getSnapshot()).toBe(before);
  });
  expect(read).toThrow(/closed/);
  const after = editor.getSnapshot();
  expect(after.actor(flame).transform.offset).toEqual(offset);
  expect(after.game.scenes[0].actors[0]).toBe(before.game.scenes[0].actors[0]);
  expect(after.game.scenes[0].actors[1].overrides).toEqual({
    'n-torch/n-fire': { components: { Transform: { offset } } },
  });
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(fixture);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(after.game);
  editor.execute((project) =>
    project.actor(flame).transform.set('offset', offset),
  );
  expect(published).toHaveBeenCalledTimes(3);

  let entered!: Scene;
  class Probe extends WorldSystem {
    static systemName = 'Probe';

    onSceneEnter(scene: Scene): void {
      entered = scene;
    }
  }
  const game: GameDefinition = JSON.parse(JSON.stringify(after.game));
  game.systems.push({ name: 'Probe', options: {} });
  const engine = new Engine({
    game,
    systems: [Probe],
    components: [Sprite, AudioSource],
    assets: [],
  });
  await engine.play();
  try {
    expect(
      entered.findChildById(flame.id)!.getComponent(Transform).local.position,
    ).toMatchObject(offset);
    expect(
      entered.findChildById('house-1/n-torch/n-fire')!.getComponent(Transform)
        .local.position,
    ).toMatchObject({ x: 0, y: 0 });
  } finally {
    engine.stop();
  }
});

test('a missing target aborts even a caught failure and preserves redo', () => {
  const editor = new Editor(fixture);
  const commands = new CommanderStore(editor);
  const selection = [flame.id, 'house-1'].map((id) => ({ id, offset }));
  const hierarchy = editor
    .getSnapshot()
    .actors({ kind: 'scene', id: 'village' });
  const removed = hierarchy.get('house-1').owner.savedPath;
  commands.dispatch({
    scope: 'root',
    command: DELETE,
    options: { path: removed },
  });
  editor.execute((draft) => draft.actor(flame).transform.set('offset', offset));
  editor.undo();
  const before = editor.getSnapshot();
  const changed = jest.fn();
  editor.subscribe(changed);
  expect(() =>
    editor.execute((draft) => {
      draft.actor(flame).transform.set('offset', offset);
      expect(() =>
        draft.actors({ kind: 'scene', id: 'village' }).setOffsets(selection),
      ).toThrow(/house-1/);
    }),
  ).toThrow(/house-1/);
  expect(changed).not.toHaveBeenCalled();
  expect(editor.getSnapshot()).toBe(before);
  editor.redo();
  expect(editor.getSnapshot().actor(flame).transform.offset).toEqual(offset);
});

test.each([1, 20])(
  'one cold read and one validation including subscribers for %i of 100 houses',
  (size) => {
    const actors = Array.from({ length: 100 }, (_, i) => ({
      id: 'h' + i,
      name: 'House',
      templateId: 'house',
      overrides: {},
    }));
    const editor = new Editor({
      ...fixture,
      scenes: [{ ...fixture.scenes[0], actors }],
    });
    const moved = actors
      .slice(0, size)
      .map(({ id }, i) => ({ id, offset: { x: i + 1, y: 1 } }));
    const resolve = jest.spyOn(TemplateResolver.prototype, 'resolveActors');
    try {
      editor.subscribe(
        () =>
          editor.getSnapshot().actors({ kind: 'scene', id: 'village' }).roots,
      );
      editor.subscribe(() => {
        for (const { id } of moved) {
          editor.getSnapshot().actor({ ...flame, id });
        }
      });
      editor.execute((draft) =>
        draft.actors({ kind: 'scene', id: 'village' }).setOffsets(moved),
      );
      for (const { id, offset } of moved) {
        expect(
          editor.getSnapshot().actor({ ...flame, id }).transform.offset,
        ).toEqual(offset);
      }
      expect(resolve.mock.calls.map(([roots]) => roots.length)).toEqual([
        100, 100,
      ]);
    } finally {
      resolve.mockRestore();
    }
  },
);

test('an unchanged default creates no local containers and a failed validation preserves redo', () => {
  const editor = new Editor(fixture);
  const before = editor.getSnapshot();
  editor.execute((project) =>
    project.actor(flame).transform.set('offset', { x: 0, y: 0 }),
  );
  expect(editor.getSnapshot()).toBe(before);
  expect(editor.store.canUndo).toBe(false);
  editor.execute((project) =>
    project.actor(flame).transform.set('offset', offset),
  );
  editor.undo();
  const current = editor.getSnapshot();
  expect(() =>
    editor.reconcile([
      {
        path: ['scenes', 'id:village', 'actors'],
        value: [fixture.scenes[0].actors[0], fixture.scenes[0].actors[0]],
      },
    ]),
  ).toThrow(/Duplicate/);
  expect(editor.getSnapshot()).toBe(current);
  editor.redo();
  expect(editor.getSnapshot().actor(flame).transform.offset).toEqual(offset);
});
