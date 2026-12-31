import { Animation, getSchema } from 'dacha';

import { createFields, type Fields, type WidgetField } from '../widget-fields';
import type { WidgetEditor } from '../widget-editor';
import { createTestEditor } from './create-test-editor';

test('animation history stops at project edits and survives restoring the asset', () => {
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
  const open = (): WidgetEditor =>
    editor.openWidget(
      createFields(
        editor.getSnapshot().findFields(owner)!,
        owner,
        {},
        { current: editor },
      ),
    )!;
  const animation = open();
  const context = animation.getHistory()!;
  const bind = (): Fields => animation.getFields(editor.getSnapshot())!;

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

  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(faded);
  editor.undo();
  expect(editor.getSnapshot().game).toEqual(initial);

  editor.undo(context);
  expect(bind().values).toEqual({ states: [run], initialState: '' });
  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(assigned);
  editor.undo(context);
  expect(editor.getSnapshot().game).toEqual(assigned);

  editor.releaseWidget(animation);
  editor.undo();
  editor.undo();
  expect(editor.getSnapshot().assets.find(id)).toBeUndefined();

  editor.redo();
  expect(editor.getSnapshot().findFields(owner)!.values).toEqual({
    states: [],
    initialState: '',
  });
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(assigned);

  const reopened = open();
  editor.redo(reopened.getHistory());
  expect(reopened.getFields(editor.getSnapshot())!.values).toEqual({
    states: [run],
    initialState: '',
  });
  editor.redo(reopened.getHistory());
  expect(editor.getSnapshot().game).toEqual(initial);

  editor.redo();
  expect(editor.getSnapshot().game).toEqual(faded);
  editor.redo();
  expect(editor.getSnapshot().game).toEqual(final);
});

test('graph and table share one target but stop at Inspector edits to the same data', () => {
  const branch = { id: 'start', x: 0, text: 'Hello' };
  const editor = createTestEditor({
    systems: [
      { name: 'Dialogue', options: { intro: { nodes: [branch] }, outro: {} } },
    ],
  });
  const owner = { kind: 'system', name: 'Dialogue' } as const;

  const inspector = (name: string): Fields => {
    const source = editor.getSnapshot().findFields(owner)!;
    const fields = createFields(source, owner, {}, { current: editor });
    return fields.get(name).object();
  };

  const nodes = (widget: WidgetEditor): WidgetField =>
    widget.getFields(editor.getSnapshot())!.get('nodes');

  const graph = editor.openWidget(inspector('intro'))!;
  const graphNodes = nodes(graph);
  graphNodes.item(branch.id).get('x').set(10);
  const moved = { ...branch, x: 10 };
  editor.releaseWidget(graph);

  inspector('intro').get('nodes').item(branch.id).get('text').set('Hi');
  const edited = { ...moved, text: 'Hi' };

  const table = editor.openWidget(inspector('intro'))!;
  nodes(table).remove(branch.id);
  expect(nodes(table).value).toEqual([]);

  const history = table.getHistory()!;
  editor.undo(history);
  const boundary = editor.getSnapshot();
  expect(nodes(table).value).toEqual([edited]);

  graphNodes.remove(branch.id);
  expect(editor.getSnapshot()).toBe(boundary);
  editor.undo(history);
  expect(editor.getSnapshot()).toBe(boundary);
  editor.releaseWidget(table);

  const outro = editor.openWidget(inspector('outro'))!;
  editor.redo(outro.getHistory());
  expect(editor.getSnapshot()).toBe(boundary);
  editor.releaseWidget(outro);

  editor.undo();
  const reopened = editor.openWidget(inspector('intro'))!;
  const current = reopened.getHistory()!;
  expect(current).toEqual(history);
  expect(nodes(reopened).value).toEqual([moved]);
  editor.undo(current);
  expect(nodes(reopened).value).toEqual([branch]);
  editor.redo(current);
  const projectEdit = editor.getSnapshot();
  expect(nodes(reopened).value).toEqual([moved]);
  editor.redo(current);
  expect(editor.getSnapshot()).toBe(projectEdit);

  editor.redo();
  expect(nodes(reopened).value).toEqual([edited]);
  editor.redo(current);
  expect(nodes(reopened).value).toEqual([]);

  editor.undo(current);
  nodes(reopened).item(branch.id).get('x').set(20);
  const changed = editor.getSnapshot();
  expect(nodes(reopened).value).toEqual([{ ...edited, x: 20 }]);
  editor.redo();
  expect(editor.getSnapshot()).toBe(changed);
  editor.releaseWidget(reopened);
});
