import {
  AudioSource,
  DefineComponent,
  Engine,
  Sprite,
  Transform,
  WorldSystem,
  type Scene,
  type GameDefinition,
  TemplateResolver,
} from 'dacha';
import { Editor } from '..';
import { ProjectSchemas } from '../../schema/project-schemas';

import fixture from '../../../../../tests/fixtures/template-overrides.json';
import type { ActorRef } from '../../project';
import { createTestSchemas } from './create-test-schemas';

const flame: ActorRef = {
  context: { kind: 'scene', id: 'village' },
  id: 'house-2/n-torch/n-fire',
};
const transform = (actor: ActorRef) =>
  ({ kind: 'component', actor, name: 'Transform' }) as const;
const offset = { x: 23, y: 45 };

test('an inherited Transform survives JSON and a fresh engine, independently of its sibling', async () => {
  const editor = new Editor(structuredClone(fixture));
  const before = editor.getSnapshot();
  const published = jest.fn();
  editor.subscribe(published);
  let read!: () => unknown;
  editor.execute((project) => {
    const fields = project.fields(transform(flame), []);
    read = (): unknown => fields.get('offset');
    expect(read()).toEqual({ x: 0, y: 0 });
    fields.set('offset', offset);
    expect(read()).toEqual(offset);
    expect(editor.getSnapshot()).toBe(before);
  });
  expect(read).toThrow(/closed/);
  const after = editor.getSnapshot();
  expect(after.findFields(transform(flame))!.values.offset).toEqual(offset);
  expect(after.game.scenes[0].actors[0]).toBe(before.game.scenes[0].actors[0]);
  expect(after.game.scenes[0].actors[1].overrides).toEqual({
    'n-torch/n-fire': { components: { Transform: { offset } } },
  });
  editor.undo();
  expect(editor.getSnapshot().game).toStrictEqual(fixture);
  editor.redo();
  expect(editor.getSnapshot().game).toStrictEqual(after.game);
  editor.execute((project) =>
    project.fields(transform(flame), []).set('offset', offset),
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
  const selection = [flame.id, 'house-1'].map((id) => ({ id, offset }));
  editor.execute((project) =>
    project.remove([
      { kind: 'actor', ref: { context: flame.context, id: 'house-1' } },
    ]),
  );
  editor.execute((draft) =>
    draft.fields(transform(flame), []).set('offset', offset),
  );
  editor.undo();
  const before = editor.getSnapshot();
  const changed = jest.fn();
  editor.subscribe(changed);
  expect(() =>
    editor.execute((draft) => {
      draft.fields(transform(flame), []).set('offset', offset);
      expect(() =>
        draft.actors({ kind: 'scene', id: 'village' }).setOffsets(selection),
      ).toThrow(/house-1/);
    }),
  ).toThrow(/house-1/);
  expect(changed).not.toHaveBeenCalled();
  expect(editor.getSnapshot()).toBe(before);
  editor.redo();
  expect(
    editor.getSnapshot().findFields(transform(flame))!.values.offset,
  ).toEqual(offset);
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
    const resolveTemplate = jest.spyOn(
      TemplateResolver.prototype,
      'resolveTemplate',
    );
    try {
      editor.subscribe(
        () =>
          editor.getSnapshot().actors({ kind: 'scene', id: 'village' }).roots,
      );
      editor.subscribe(() => {
        for (const { id } of moved) {
          editor.getSnapshot().findFields(transform({ ...flame, id }));
        }
      });
      editor.execute((draft) =>
        draft.actors({ kind: 'scene', id: 'village' }).setOffsets(moved),
      );
      for (const { id, offset } of moved) {
        expect(
          editor.getSnapshot().findFields(transform({ ...flame, id }))!.values
            .offset,
        ).toEqual(offset);
      }
      const tree = editor.getSnapshot().actors(flame.context);
      expect(tree.get('h0').status).toBe('linked');
      expect(tree.get('h99').status).toBe('linked');
      expect(resolveTemplate).not.toHaveBeenCalled();
      expect(resolve.mock.calls.map(([roots]) => roots.length)).toEqual([
        100, 100,
      ]);
    } finally {
      resolveTemplate.mockRestore();
      resolve.mockRestore();
    }
  },
);

test('an unchanged default creates no local containers and a failed validation preserves redo', () => {
  const editor = new Editor(fixture);
  const before = editor.getSnapshot();
  editor.execute((project) =>
    project.fields(transform(flame), []).set('offset', { x: 0, y: 0 }),
  );
  expect(editor.getSnapshot()).toBe(before);

  editor.execute((project) =>
    project.fields(transform(flame), []).set('offset', offset),
  );
  editor.undo();
  const current = editor.getSnapshot();
  const notify = jest.fn();
  editor.subscribe(notify);

  expect(() =>
    editor.reconcile(
      [
        { path: ['scenes', 'id:village', 'name'], value: 'Renamed' },
        {
          path: ['scenes', 'id:village', 'actors'],
          value: [fixture.scenes[0].actors[0], fixture.scenes[0].actors[0]],
        },
      ],
      new ProjectSchemas(),
    ),
  ).toThrow(/Duplicate/);
  expect(editor.getSnapshot()).toBe(current);
  expect(notify).not.toHaveBeenCalled();

  editor.redo();
  expect(
    editor.getSnapshot().findFields(transform(flame))!.values.offset,
  ).toEqual(offset);
});

test('reloading schemas refreshes inherited references without changing data or losing redo', () => {
  @DefineComponent({
    name: 'Link',
    fields: [{ name: 'target', type: 'actor' }],
  })
  class Link {}

  const game: GameDefinition = structuredClone(fixture);
  const house = game.templates.find(({ id }) => id === 'house')!;
  house.components!.push({ name: 'Link', config: { target: 'house/n-stand' } });
  const owner = {
    kind: 'component',
    actor: { context: flame.context, id: 'house-2' },
    name: 'Link',
  } as const;

  const editor = new Editor(game);
  editor.execute((draft) =>
    draft.actors(flame.context).rename('house-2', 'Renamed'),
  );
  editor.undo();
  const before = editor.getSnapshot();
  expect(before.findFields(owner)?.values.target).toBe('house/n-stand');

  const dirty = jest.fn();
  editor.subscribe(dirty, { gameOnly: true });
  editor.reconcile([], createTestSchemas({ Link }));
  const known = editor.getSnapshot();
  expect(known.game).toBe(before.game);
  expect(known.findFields(owner)?.values.target).toBe('house-2/n-stand');
  editor.execute((draft) => {
    const fields = draft.fields(owner, []);
    expect(fields.get('target')).toBe('house-2/n-stand');
    fields.set('target', 'house-2/n-stand');
  });

  editor.reconcile([], before.schemas);
  expect(editor.getSnapshot().findFields(owner)?.values.target).toBe(
    'house/n-stand',
  );
  expect(known.findFields(owner)?.values.target).toBe('house-2/n-stand');
  expect(dirty).not.toHaveBeenCalled();
  editor.redo();
  expect(
    editor.getSnapshot().actors(flame.context).get('house-2').actor.name,
  ).toBe('Renamed');
});

test('schema-only updates isolate listener errors and block edits during publication', () => {
  const report = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const editor = new Editor(fixture);
    const schemas = new ProjectSchemas();
    const seen = jest.fn(() => editor.getSnapshot().schemas);

    editor.subscribe(() =>
      editor.execute((draft) => {
        draft.startSceneId = null;
      }),
    );
    editor.subscribe(seen);
    editor.reconcile([], schemas);

    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Cannot write during publication' }),
    );
    expect(seen).toHaveReturnedWith(schemas);
    expect(editor.getSnapshot().game).toEqual(fixture);
  } finally {
    report.mockRestore();
  }
});
