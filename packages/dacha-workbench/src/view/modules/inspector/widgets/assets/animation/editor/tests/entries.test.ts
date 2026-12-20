import { Animation, getSchema } from 'dacha';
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

const machine = {
  id: 'machine',
  name: 'Machine',
  kind: 'animation',
  data: options,
};

type Options = typeof options;

function openMachine(
  editor = createTestEditor({ assets: [machine] }),
  id = machine.id,
): {
  fields: Fields;
  modal: ReturnType<Editor['openScope']>;
  read: () => Options;
} {
  const owner = {
    kind: 'asset',
    id,
    assetKind: 'animation',
  } as const;
  const modal = editor.openScope();

  function read(): Options {
    return editor.getSnapshot().findFields(owner)!.values as typeof options;
  }

  const fields = createFields({ values: read() }, owner, {}, modal.execute);

  return { fields, modal, read };
}

test('redo of asset creation restores the edits made in the window', () => {
  const editor = createTestEditor({});
  editor.execute((project) => {
    project.assets.create('animation', getSchema(Animation)!.fields);
  });
  const { id } = editor.getSnapshot().assets.all[0];
  const { fields, modal, read } = openMachine(editor, id);
  fields.get('states').append(states[0]);
  setInitialState(fields, ['states', 'id:run']);
  modal.close();

  editor.undo();
  expect(editor.getSnapshot().assets.find(id)).toBeUndefined();
  editor.redo();
  expect(read()).toEqual({ states: [states[0]], initialState: 'run' });
});

test('undo and redo of an actor reference preserve edits in the window', () => {
  const editor = createTestEditor({
    assets: [machine],
    templates: [
      {
        id: 'hero',
        name: 'Hero',
        children: [],
        components: [{ name: 'Animatable', config: { animation: machine.id } }],
      },
    ],
  });
  const owner = {
    kind: 'component',
    name: 'Animatable',
    actor: { id: 'hero', context: { kind: 'template', id: 'hero' } },
  } as const;
  editor.execute((project) => project.fields(owner, []).set('animation', ''));
  editor.undo();

  const { fields, modal, read } = openMachine(editor);
  setInitialState(fields, ['states', 'id:idle']);
  modal.close();
  expect(() => setInitialState(fields, ['states', 'id:run'])).toThrow(
    /Inactive/,
  );

  editor.redo();
  expect(editor.getSnapshot().findFields(owner)?.values.animation).toBe('');
  editor.undo();
  expect(editor.getSnapshot().findFields(owner)?.values.animation).toBe(
    machine.id,
  );
  expect(read().initialState).toBe('idle');
});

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
