import { Animation, getSchema } from 'dacha';

import { createFields, type Fields } from '../../project/fields';
import { createTestEditor } from './create-test-editor';

test('asset history stops at project edits, including edits to the same field', () => {
  const editor = createTestEditor({
    templates: [
      {
        id: 'hero',
        name: 'Hero',
        children: [],
        components: [
          { name: 'Animatable', config: { animation: '' } },
          { name: 'Sprite', config: { alpha: 1 } },
        ],
      },
    ],
  });
  const actor = {
    id: 'hero',
    context: { kind: 'template', id: 'hero' },
  } as const;
  const animatable = { kind: 'component', name: 'Animatable', actor } as const;
  const sprite = { kind: 'component', name: 'Sprite', actor } as const;

  editor.execute((draft) => {
    draft.assets.create(Animation.assetName, getSchema(Animation)!.fields);
  });
  const { id } = editor.getSnapshot().assets.all[0];
  const owner = { kind: 'asset', id, assetKind: Animation.assetName } as const;
  const context = { assetId: id };

  const bind = (): Fields =>
    createFields(editor.getSnapshot().findFields(owner)!, owner, {}, (action) =>
      editor.execute(action, { assetId: id }),
    );

  const run = { id: 'run', name: 'Run', speed: 1, timeline: { frames: [] } };
  const frame = { id: 'first', fields: [] };

  editor.execute((draft) => draft.fields(animatable, []).set('animation', id));
  const assigned = editor.getSnapshot().game;

  bind().get('states').append(run);
  bind().get('initialState').set(run.id);
  const initial = editor.getSnapshot().game;

  editor.execute((draft) => draft.fields(sprite, []).set('alpha', 0.5));
  const faded = editor.getSnapshot().game;

  const timeline = bind().get('states').item(run.id).get('timeline').object();
  timeline.get('frames').append(frame);
  const final = editor.getSnapshot().game;

  editor.undo({ assetId: 'enemy' });
  expect(editor.getSnapshot().game).toBe(final);
  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(faded);

  const boundary = editor.getSnapshot();
  editor.undo(context);
  editor.redo({ assetId: 'enemy' });
  expect(editor.getSnapshot()).toBe(boundary);

  editor.undo();
  expect(editor.getSnapshot().game).toEqual(initial);

  editor.redo(context);
  expect(editor.getSnapshot().game).toEqual(initial);

  editor.undo(context);
  expect(bind().values).toEqual({ states: [run], initialState: '' });
  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(assigned);
  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(assigned);

  editor.undo();
  editor.undo();
  expect(editor.getSnapshot().assets.find(id)).toBeUndefined();

  editor.redo();
  expect(bind().values).toEqual({ states: [], initialState: '' });
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(assigned);

  editor.redo(context);
  expect(bind().values).toEqual({ states: [run], initialState: '' });
  editor.redo(context);
  expect(editor.getSnapshot().game).toEqual(initial);
  editor.redo(context);
  expect(editor.getSnapshot().game).toEqual(initial);

  editor.redo();
  expect(editor.getSnapshot().game).toEqual(faded);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(final);

  editor.undo(context);
  bind().get('states').item(run.id).get('speed').set(2);
  editor.redo();
  expect(bind().values.states).toEqual([{ ...run, speed: 2 }]);

  const source = editor.getSnapshot().findFields(owner)!;
  const inspector = createFields(source, owner, {}, (action) =>
    editor.execute(action),
  );
  const animation = bind();

  inspector.get('states').item(run.id).get('speed').set(3);
  animation.get('states').item(run.id).get('speed').set(4);
  expect(bind().values.states).toEqual([{ ...run, speed: 4 }]);

  editor.undo(context);
  expect(bind().values.states).toEqual([{ ...run, speed: 3 }]);

  const projectEdit = editor.getSnapshot();
  editor.undo(context);
  expect(editor.getSnapshot()).toBe(projectEdit);

  editor.undo();
  expect(bind().values.states).toEqual([{ ...run, speed: 2 }]);
  editor.redo(context);
  expect(bind().values.states).toEqual([{ ...run, speed: 2 }]);

  editor.redo();
  editor.redo(context);
  expect(bind().values.states).toEqual([{ ...run, speed: 4 }]);
});
