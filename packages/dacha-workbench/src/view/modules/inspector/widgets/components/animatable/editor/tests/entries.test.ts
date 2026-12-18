import type { Editor } from '../../../../../../../../editor';
import { createTestStore } from '../../../../../../../../store/tests/create-test-store';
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
    const { editor } = createTestStore({
      systems: [{ name: 'Machine', options: { initialState: 'a', states } }],
    });
    const owner = { kind: 'system', name: 'Machine' } as const;
    const modal = editor.openScope();
    const fields = createFields(
      editor.getSnapshot().findFields(owner)!,
      owner,
      {},
      (action) => modal.execute(action),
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
    modal.undo();
    expect(editor.getSnapshot().findFields(owner)!.values.states).toEqual(
      states,
    );
    fields.get('states').remove('b');
    setInitialState(fields, ['states', 'id:b']);
    expect(editor.getSnapshot().findFields(owner)!.values.initialState).toBe(
      'a',
    );
    modal.undo();
    setInitialState(fields, ['states', 'id:b']);
    expect(editor.getSnapshot().findFields(owner)!.values.initialState).toBe(
      'b',
    );
    modal.close();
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

type Options = typeof options;

function openMachine(): {
  fields: Fields;
  modal: ReturnType<Editor['openScope']>;
  read: () => Options;
} {
  const { editor } = createTestStore({
    systems: [{ name: 'Machine', options }],
  });
  const owner = { kind: 'system', name: 'Machine' } as const;
  const modal = editor.openScope();

  function read(): Options {
    return editor.getSnapshot().findFields(owner)!.values as typeof options;
  }

  const fields = createFields({ values: read() }, owner, {}, modal.execute);

  return { fields, modal, read };
}

test('removing the initial state clears its ID in the same undo step', () => {
  const { fields, modal, read } = openMachine();
  const before = read();

  editEntries(fields, [['states', 'id:run']], { kind: 'remove' });
  expect(read().initialState).toBe('');
  expect(read().states.map((state) => state.id)).toEqual(['idle']);

  modal.undo();
  expect(read()).toEqual(before);
  modal.redo();
  expect(read().initialState).toBe('');
  modal.close();
});

test('moving an original frame and transition into a copied state keeps each row addressable', () => {
  const { fields, modal, read } = openMachine();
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

  modal.undo();
  modal.undo();
  expect(read().states[2]).toEqual(copy);
  modal.redo();
  modal.redo();
  expect(read().states[2]).toEqual(result);
  modal.close();
});

test('copying a group gives its substates and their frames new IDs', () => {
  const { fields, modal, read } = openMachine();

  editEntries(fields, [['states', 'id:idle']], {
    kind: 'copy',
    destination: ['states'],
  });
  const substate = read().states[2].substates![0];
  expect(substate.id).not.toBe('left');
  expect(substate.timeline.frames[0].id).not.toBe('rest');
  modal.close();
});
