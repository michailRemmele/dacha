import { History } from '../history';

test('moving an actor back and forth keeps the latest modal edit', () => {
  const actors = ['scenes', 'id:s', 'actors'];
  const children = [...actors, 'id:b', 'children'];
  const states = ['components', 'name:Animatable', 'config', 'states'];
  const a = {
    id: 'a',
    name: 'A',
    components: [{ name: 'Animatable', config: { states: [] } }],
  };
  const b = { id: 'b', children: [] };
  const history = new History({ scenes: [{ id: 's', actors: [a, b] }] });
  history.execute((draft) => {
    draft.move([[...actors, 'id:a']], children, 0);
    draft.set([...children, 'id:a', 'name'], 'A2');
  });
  const modal = history.openScope();
  modal.execute((draft) =>
    draft.set([...children, 'id:a', ...states], [{ id: 'walk' }]),
  );
  modal.close();

  const edited = {
    ...a,
    components: [{ name: 'Animatable', config: { states: [{ id: 'walk' }] } }],
  };
  for (let cycle = 0; cycle < 2; cycle++) {
    history.undo();
    expect(history.getSnapshot()).toEqual({
      scenes: [{ id: 's', actors: [edited, b] }],
    });
    history.redo();
    expect(history.getSnapshot()).toEqual({
      scenes: [
        { id: 's', actors: [{ ...b, children: [{ ...edited, name: 'A2' }] }] },
      ],
    });
  }
});

test.each([true, false])(
  'conditional redo preserves states, modal before undo = %s',
  (before) => {
    const history = new History({ overrides: {} });
    const root = ['overrides', ''];
    const components = [...root, 'components'];
    history.execute((draft) => {
      draft.ensure(root, {});
      draft.ensure(components, {});
      draft.set([...components, 'Sprite'], { opacity: 0.5 });
    });

    if (!before) {
      history.undo();
      expect(history.getSnapshot()).toEqual({ overrides: {} });
    }
    const modal = history.openScope();
    modal.execute((draft) => {
      draft.ensure(root, {});
      draft.ensure(components, {});
      draft.set([...components, 'Animatable'], { states: ['walk'] });
    });
    modal.close();
    if (before) {
      history.undo();
    }
    const animation = { Animatable: { states: ['walk'] } };
    expect(history.getSnapshot()).toEqual({
      overrides: { '': { components: animation } },
    });
    history.redo();
    expect(history.getSnapshot()).toEqual({
      overrides: {
        '': { components: { ...animation, Sprite: { opacity: 0.5 } } },
      },
    });
    history.undo();
    expect(history.getSnapshot()).toEqual({
      overrides: { '': { components: animation } },
    });
  },
);

test('group move restores separate positions in multiple lists and keeps sibling edits', () => {
  const item = (id: string): { id: string } => ({ id });
  const history = new History({
    left: ['a', 'b', 'c', 'd'].map(item),
    right: ['e', 'f'].map(item),
  });
  history.execute((draft) =>
    draft.move(
      [
        ['left', 'id:d'],
        ['right', 'id:e'],
        ['left', 'id:b'],
      ],
      ['right'],
      1,
    ),
  );
  const modal = history.openScope();
  modal.execute((draft) => {
    draft.set(['left', 'id:c', 'edit'], true);
    draft.set(['right', 'id:f', 'edit'], true);
  });
  modal.close();
  const c = { id: 'c', edit: true };
  const f = { id: 'f', edit: true };
  for (let cycle = 0; cycle < 2; cycle++) {
    history.undo();
    expect(history.getSnapshot()).toEqual({
      left: [item('a'), item('b'), c, item('d')],
      right: [item('e'), f],
    });
    history.redo();
    expect(history.getSnapshot()).toEqual({
      left: [item('a'), c],
      right: [f, item('d'), item('e'), item('b')],
    });
  }
});

test('same-list move uses final positions and skips an unchanged order', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const history = new History({ rows });
  const original = history.getSnapshot();
  history.execute((draft) =>
    draft.move(
      [
        ['rows', 'id:b'],
        ['rows', 'id:c'],
      ],
      ['rows'],
      1,
    ),
  );
  expect(history.getSnapshot()).toBe(original);
  history.execute((draft) =>
    draft.move(
      [
        ['rows', 'id:d'],
        ['rows', 'id:b'],
      ],
      ['rows'],
      0,
    ),
  );
  for (let cycle = 0; cycle < 2; cycle++) {
    expect(history.getSnapshot().rows).toEqual([
      rows[3],
      rows[1],
      rows[0],
      rows[2],
    ]);
    history.undo();
    expect(history.getSnapshot().rows).toEqual(rows);
    history.redo();
  }
});

test.each(['id', 'name'] as const)(
  'insert and remove preserve the edited declaration by %s',
  (key) => {
    const history = new History({ list: [{ id: 'neighbor' }] });
    const copy = {
      id: '471b028c-6120-4b2c-a050-c4caeda66045',
      name: 'Animation',
      states: ['old'],
    };
    const path = ['list', key + ':' + copy[key]];
    const original = { ...copy };
    history.execute((draft) => draft.insert(path, copy, 0));
    copy.id = 'changed';
    const modal = history.openScope();
    modal.execute((draft) => {
      draft.set([...path, 'states'], ['new']);
      draft.insert(['list', 'id:first'], { id: 'first' }, 0);
    });
    modal.close();
    const neighbors = [{ id: 'first' }, { id: 'neighbor' }];
    const edited = [
      neighbors[0],
      { ...original, states: ['new'] },
      neighbors[1],
    ];
    history.undo();
    expect(history.getSnapshot().list).toEqual(neighbors);
    history.redo();
    expect(history.getSnapshot().list).toEqual(edited);
    history.execute((draft) => draft.remove(path));
    expect(history.getSnapshot().list).toEqual(neighbors);
    history.undo();
    expect(history.getSnapshot().list).toEqual(edited);
    history.redo();
    expect(history.getSnapshot().list).toEqual(neighbors);
  },
);

test('positional insert and removal restore a list without IDs', () => {
  const history = new History({ list: ['a', 'b', 'c'] });
  history.execute((draft) => {
    draft.remove(['list', '1']);
    draft.insert(['list', '0'], 'd', 0);
  });
  history.undo();
  expect(history.getSnapshot().list).toEqual(['a', 'b', 'c']);
  history.redo();
  expect(history.getSnapshot().list).toEqual(['d', 'a', 'c']);
});

test('ensure owns an immutable seed and leaves existing entries unowned on redo', () => {
  const history = new History({ items: [] });
  const seed = { name: 'x', values: [1] };
  const path = ['items', 'name:x'];
  history.execute((draft) => {
    draft.ensure(path, seed);
    draft.set([...path, 'flag'], true);
  });
  seed.values.push(2);
  history.undo();
  expect(history.getSnapshot().items).toEqual([]);
  const modal = history.openScope();
  modal.execute((draft) => draft.insert(path, { name: 'x', values: [1] }, 0));
  modal.close();
  history.redo();
  history.undo();
  expect(history.getSnapshot().items).toEqual([{ name: 'x', values: [1] }]);
});

test('a group of keyed removals restores positions without reverting a neighbor', () => {
  const history = new History({
    rows: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
  });
  history.execute((draft) => {
    draft.remove(['rows', 'id:a']);
    draft.remove(['rows', 'id:c']);
  });
  const modal = history.openScope();
  modal.execute((draft) => draft.set(['rows', 'id:b', 'value'], 1));
  modal.close();
  history.undo();
  expect(history.getSnapshot().rows).toEqual([
    { id: 'a' },
    { id: 'b', value: 1 },
    { id: 'c' },
  ]);
  history.redo();
  expect(history.getSnapshot().rows).toEqual([{ id: 'b', value: 1 }]);
});

test('overlapping move sources cannot restore stale descendants', () => {
  const history = new History({
    rows: [{ id: 'a', children: [{ id: 'b' }] }],
    target: [],
  });
  const before = history.getSnapshot();
  expect(() =>
    history.execute((draft) =>
      draft.move(
        [
          ['rows', 'id:a', 'children', 'id:b'],
          ['rows', 'id:a'],
        ],
        ['target'],
        0,
      ),
    ),
  ).toThrow(/Move/);
  expect(history.getSnapshot()).toBe(before);
  expect(history.canUndo).toBe(false);
});
