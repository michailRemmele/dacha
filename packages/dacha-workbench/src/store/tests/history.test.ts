import { Store } from '../store';
import type { Data } from '../types';

test('each direction checks only its next step and preserves its label through project undo and redo', () => {
  const history = new Store({ value: 0 });
  const labels = [undefined, 'A', 'A', undefined, 'B'];

  labels.forEach((label, index) => {
    history.execute((draft) => draft.set(['value'], index + 1), label);
  });

  const notify = jest.fn();
  history.subscribe(notify);

  const expectBlocked = (operation: () => void): void => {
    const before = history.getSnapshot();
    notify.mockClear();

    operation();

    expect(history.getSnapshot()).toBe(before);
    expect(notify).not.toHaveBeenCalled();
  };

  expectBlocked(() => history.undo('A'));
  history.undo('B');
  expect(history.getSnapshot().value).toBe(4);
  expectBlocked(() => history.undo('A'));
  expectBlocked(() => history.redo('A'));

  history.undo();
  expectBlocked(() => history.undo('B'));
  expectBlocked(() => history.redo('B'));

  history.undo('A');
  expect(history.getSnapshot().value).toBe(2);
  history.redo();
  expect(history.getSnapshot().value).toBe(3);
  history.undo('A');
  history.undo();
  expect(history.getSnapshot().value).toBe(1);
  expectBlocked(() => history.undo('A'));
  expectBlocked(() => history.redo('B'));

  history.redo('A');
  history.redo('A');
  expect(history.getSnapshot().value).toBe(3);
  expectBlocked(() => history.redo('A'));
  history.redo();
  history.redo('B');
  expect(history.getSnapshot().value).toBe(5);

  for (let value = 4; value >= 0; value--) {
    history.undo();
    expect(history.getSnapshot().value).toBe(value);
  }

  for (let value = 1; value <= 5; value++) {
    history.redo();
    expect(history.getSnapshot().value).toBe(value);
  }
});

test('group move restores separate positions in multiple lists', () => {
  const item = (id: string): { id: string } => ({ id });
  const history = new Store({
    left: ['a', 'b', 'c', 'd'].map(item),
    right: ['e', 'f'].map(item),
  });
  const original = history.getSnapshot();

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

  const moved = {
    left: ['a', 'c'].map(item),
    right: ['f', 'd', 'e', 'b'].map(item),
  };
  expect(history.getSnapshot()).toEqual(moved);

  for (let cycle = 0; cycle < 2; cycle++) {
    history.undo();
    expect(history.getSnapshot()).toEqual(original);
    history.redo();
    expect(history.getSnapshot()).toEqual(moved);
  }
});

test('same-list move uses final positions and skips an unchanged order', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const history = new Store({ rows });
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
    const neighbor = { id: 'neighbor' };
    const history = new Store({ list: [neighbor] });
    const copy = { id: 'copy', name: 'Animation', states: ['old'] };
    const path = ['list', key + ':' + copy[key]];
    const original = { ...copy };

    history.execute((draft) => draft.insert(path, copy, 0));
    copy.id = 'changed';
    history.execute((draft) => {
      draft.set([...path, 'states'], ['new']);
      draft.insert(['list', 'id:first'], { id: 'first' }, 0);
    });

    const edited = [
      { id: 'first' },
      { ...original, states: ['new'] },
      neighbor,
    ];
    history.undo();
    expect(history.getSnapshot().list).toEqual([original, neighbor]);
    history.undo();
    expect(history.getSnapshot().list).toEqual([neighbor]);
    history.redo();
    expect(history.getSnapshot().list).toEqual([original, neighbor]);
    history.redo();
    expect(history.getSnapshot().list).toEqual(edited);

    history.execute((draft) => {
      draft.remove(path);
      draft.remove(['list', 'id:first']);
    });
    expect(history.getSnapshot().list).toEqual([neighbor]);
    history.undo();
    expect(history.getSnapshot().list).toEqual(edited);
    history.redo();
    expect(history.getSnapshot().list).toEqual([neighbor]);
  },
);

test('positional insert and removal restore a list without IDs', () => {
  const history = new Store({ list: ['a', 'b', 'c'] });
  history.execute((draft) => {
    draft.remove(['list', '1']);
    draft.insert(['list', '0'], 'd', 0);
  });
  history.undo();
  expect(history.getSnapshot().list).toEqual(['a', 'b', 'c']);
  history.redo();
  expect(history.getSnapshot().list).toEqual(['d', 'a', 'c']);
});

test.each<{ description: string; data: Data }>([
  { description: 'missing group', data: {} },
  { description: 'empty group', data: { group: {} } },
  { description: 'empty list', data: { group: { items: [] } } },
])('ensure restores the original structure for $description', ({ data }) => {
  const history = new Store(data);
  const path = ['group', 'items', 'name:x'];
  const item = { name: 'x', values: [1] };

  history.execute((draft) => {
    draft.ensure(['group'], {});
    draft.ensure(['group', 'items'], []);
    draft.ensure(path, item);
    draft.ensure(path, { name: 'x', values: [] });
  });
  path.pop();
  item.values.push(2);

  history.undo();
  expect(history.getSnapshot()).toStrictEqual(data);
  history.redo();
  expect(history.getSnapshot()).toStrictEqual({
    group: { items: [{ name: 'x', values: [1] }] },
  });
});

test('overlapping move sources cannot restore stale descendants', () => {
  const history = new Store({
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
