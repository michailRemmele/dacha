import type { Editor } from '../../../../../../../../editor';
import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';
import {
  createFields,
  type Fields,
} from '../../../../../../../../project/fields';
import { editEntries, setInitialState } from '../entries';

test.each(['frames', 'transitions'])(
  'move %s as one edit and reject a missing initial state',
  (kind) => {
    const rows = [{ id: 'one' }, { id: 'two' }];
    const states = ['a', 'b'].map((id, index) => {
      const items = index === 0 ? rows : [];
      return { id, timeline: { frames: items }, transitions: items };
    });
    const editor = createTestEditor({
      assets: [
        {
          id: 'machine',
          name: 'Machine',
          kind: 'animation',
          data: { initialState: 'a', states },
        },
      ],
    });
    const owner = {
      kind: 'asset',
      id: 'machine',
      assetKind: 'animation',
    } as const;
    const fields = createFields(
      editor.getSnapshot().findFields(owner)!,
      owner,
      {},
      (action) => editor.execute(action),
    );
    const notify = jest.fn();
    editor.subscribe(notify);
    const tail = kind === 'frames' ? ['timeline', 'frames'] : ['transitions'];
    const from = ['states', 'id:a', ...tail];
    const to = ['states', 'id:b', ...tail];

    editEntries(fields, [from.concat('id:one'), from.concat('id:two')], {
      kind: 'move',
      destination: to,
    });
    expect(notify).toHaveBeenCalledTimes(1);

    const current = editor.getSnapshot().findFields(owner)!.values
      .states as typeof states;

    const items = (index: number): typeof rows =>
      kind === 'frames'
        ? current[index].timeline.frames
        : current[index].transitions;

    expect(items(0)).toEqual([]);
    expect(items(1)).toEqual(rows);

    editor.undo();
    expect(editor.getSnapshot().findFields(owner)!.values.states).toEqual(
      states,
    );

    fields.get('states').remove('b');
    setInitialState(fields, ['states', 'id:b']);
    expect(editor.getSnapshot().findFields(owner)!.values.initialState).toBe(
      'a',
    );

    editor.undo();
    setInitialState(fields, ['states', 'id:b']);
    expect(editor.getSnapshot().findFields(owner)!.values.initialState).toBe(
      'b',
    );
  },
);

const states = [
  {
    id: 'run',
    name: 'Run',
    type: 'individual',
    timeline: { frames: [{ id: 'frame', fields: [] }], looped: true },
    transitions: [{ id: 'stop', state: 'idle', time: 0, conditions: [] }],
  },
  {
    id: 'idle',
    name: 'Idle',
    type: 'group',
    transitions: [],
    substates: [
      {
        id: 'left',
        name: 'Left',
        timeline: { frames: [{ id: 'rest', fields: [] }], looped: false },
      },
    ],
  },
];
const options = { initialState: 'run', states };

const machine = {
  id: 'machine',
  name: 'Machine',
  kind: 'animation',
  data: options,
};

type Options = typeof options;

const setup = (): { fields: Fields; editor: Editor; read: () => Options } => {
  const editor = createTestEditor({ assets: [machine] });
  const owner = {
    kind: 'asset',
    id: machine.id,
    assetKind: machine.kind,
  } as const;

  const read = (): Options =>
    editor.getSnapshot().findFields(owner)!.values as Options;

  const fields = createFields({ values: read() }, owner, {}, (action) =>
    editor.execute(action),
  );

  return { fields, editor, read };
};

test('removing the initial state clears its ID in the same undo step', () => {
  const { fields, editor, read } = setup();
  const before = read();

  editEntries(fields, [['states', 'id:run']], { kind: 'remove' });
  expect(read().initialState).toBe('');
  expect(read().states.map((state) => state.id)).toEqual(['idle']);

  editor.undo();
  expect(read()).toEqual(before);

  editor.redo();
  expect(read().initialState).toBe('');
});

test('moving an original frame and transition into a copied state keeps each row addressable', () => {
  const { fields, editor, read } = setup();
  const source = ['states', 'id:run'];

  editEntries(fields, [source], { kind: 'copy', destination: ['states'] });
  const copy = read().states[2];
  const target = ['states', 'id:' + copy.id];

  editEntries(fields, [source.concat('timeline', 'frames', 'id:frame')], {
    kind: 'move',
    destination: target.concat('timeline', 'frames'),
  });
  editEntries(fields, [source.concat('transitions', 'id:stop')], {
    kind: 'move',
    destination: target.concat('transitions'),
  });

  const result = read().states[2];
  expect(new Set(result.timeline!.frames.map((frame) => frame.id)).size).toBe(
    2,
  );
  expect(
    new Set(result.transitions.map((transition) => transition.id)).size,
  ).toBe(2);
  expect(result.transitions[1].state).toBe('idle');

  editor.undo();
  editor.undo();
  expect(read().states[2]).toEqual(copy);

  editor.redo();
  editor.redo();
  expect(read().states[2]).toEqual(result);
});

test('copying a group gives its substates and their frames new IDs', () => {
  const { fields, read } = setup();

  editEntries(fields, [['states', 'id:idle']], {
    kind: 'copy',
    destination: ['states'],
  });
  const substate = read().states[2].substates![0];
  expect(substate.id).not.toBe('left');
  expect(substate.timeline.frames[0].id).not.toBe('rest');
});
