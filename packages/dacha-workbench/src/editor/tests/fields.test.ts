import { getSchema, Collider, TemplateResolver } from 'dacha';

import type { Fields } from '../../project/fields';
import type { FieldDraft } from '../../project/fields/draft';
import { bind, context, setup } from './field-fixture';

const collider = getSchema(Collider)!.fields;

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

test('Revert all resolves the scene once for the whole component', () => {
  const editor = setup();
  bind(editor, 'Health').edit((draft) => {
    draft.set('points', 100);
    draft.set('armor', 5);
    draft.set('legacy.key', null);
  });
  const before = editor.getSnapshot().game;
  const fields = bind(editor, 'Health');
  const resolve = jest.spyOn(TemplateResolver.prototype, 'resolveActors');

  try {
    fields.revertAll();
    const restored = bind(editor, 'Health');
    expect(restored.overridden).toEqual([]);
    expect(restored.values).toEqual({ points: 50, armor: 1 });
    expect(resolve).toHaveBeenCalledTimes(1);
  } finally {
    resolve.mockRestore();
  }

  editor.undo();
  expect(editor.getSnapshot().game).toEqual(before);
});

test.each([true, false])(
  'only direct Collider type changes apply deleteOnHide=%s',
  (deleteOnHide) => {
    const editor = setup();
    const schema = collider.map((field) =>
      field.name === 'radius' ? { ...field, deleteOnHide } : field,
    );
    const fields = (): Fields => bind(editor, 'Collider', schema);

    fields().get('type').set('circle');
    expect(fields().values.radius).toBe(5);
    fields().get('radius').set(12);
    const circle = editor.getSnapshot().game;

    fields().get('type').set('box');
    expect(fields().get('type').isOverridden).toBe(true);
    expect(fields().get('radius').isOverridden).toBe(!deleteOnHide);
    editor.undo();
    expect(editor.getSnapshot().game).toEqual(circle);

    fields().get('type').revert();
    expect(fields().values).toMatchObject({ type: 'box', radius: 12 });
    expect(fields().overridden).toEqual(['radius']);
    expect(editor.getSnapshot().actors(context).get('a').status).toBe(
      'modified',
    );

    fields().revertAll();
    expect(editor.getSnapshot().actors(context).get('a').status).toBe('linked');
    expect(fields().overridden).toEqual([]);
    editor.undo();
    expect(fields().overridden).toEqual(['radius']);
  },
);

test('showing an inherited radius does not author the default', () => {
  const editor = setup('circle', 8);
  const fields = (): Fields => bind(editor, 'Collider', collider);
  fields().get('radius').set(12);
  fields().get('type').set('box');
  fields().get('type').set('circle');
  expect(fields().values.radius).toBe(8);
  expect(fields().get('radius').isOverridden).toBe(false);
});

test('dependency cycles abort the group', () => {
  const editor = setup();
  const before = editor.getSnapshot();
  const cyclic = bind(editor, 'Health', [
    {
      type: 'number',
      name: 'armor',
      dependency: { name: 'points', value: 50 },
    },
    { type: 'number', name: 'points', dependency: { name: 'armor', value: 3 } },
  ]);
  expect(() => cyclic.get('points').set(100)).toThrow(/Cyclic/);
  expect(editor.getSnapshot()).toBe(before);
});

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
