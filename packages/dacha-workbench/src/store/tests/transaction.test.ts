import { Store, type Draft } from '../store';

test('copies only edited branches and isolates input, snapshots and captured paths', () => {
  const data = { rows: [{ id: 'a' }, { id: 'b' }], other: {} };
  const history = new Store(data);
  const old = history.getSnapshot();
  data.rows[0].id = 'external';
  const path = ['rows', 'id:a', ''];
  const value = { nested: [1] };
  history.execute((draft) => {
    expect(draft.get([])).toBe(old);
    expect(draft.find(path)).toBeUndefined();
    draft.set(path, value);
    value.nested.push(2);
    expect(draft.get(path)).toEqual({ nested: [1] });
    expect(Object.isFrozen(draft.get([...path, 'nested']))).toBe(true);
    expect(history.getSnapshot()).toBe(old);
  });
  const current = history.getSnapshot();
  expect(current.other).toBe(old.other);
  expect(current.rows).not.toBe(old.rows);
  const [a, b] = current.rows as unknown[];
  expect(b).toBe((old.rows as unknown[])[1]);
  expect(a).not.toBe((old.rows as unknown[])[0]);
  expect(old.rows).toEqual([{ id: 'a' }, { id: 'b' }]);
  path.pop();
  history.undo();
  expect(history.getSnapshot()).toEqual(old);
  history.redo();
  expect(history.getSnapshot()).toEqual(current);
});

test('absence, null, empty key and constructor survive round trips', () => {
  const history = new Store({ '': { value: null } });
  history.execute((draft) => {
    draft.set(['', 'constructor'], null);
    draft.set(['', 'value'], 1);
  });
  history.undo();
  expect(
    Object.hasOwn(history.getSnapshot()[''] as object, 'constructor'),
  ).toBe(false);
  expect(history.getSnapshot()).toStrictEqual({ '': { value: null } });
  history.redo();
  expect(history.getSnapshot()).toStrictEqual({
    '': { value: 1, constructor: null },
  });
});

function withRedo(): Store {
  const history = new Store({ value: 0, list: [1] });
  history.execute((draft) => draft.set(['value'], 1));
  history.execute((draft) => draft.set(['value'], 2));
  history.undo();
  return history;
}

function checkStacks(history: Store): void {
  history.redo();
  expect(history.getSnapshot().value).toBe(2);
  expect(history.canRedo).toBe(false);
  history.undo();
  expect(history.getSnapshot().value).toBe(1);
  history.undo();
  expect(history.getSnapshot().value).toBe(0);
  expect(history.canUndo).toBe(false);
}

test('empty groups and equal writes retain snapshot and redo', () => {
  const history = withRedo();
  const snapshot = history.getSnapshot();
  const listener = jest.fn();
  history.subscribe(listener);
  history.execute(() => {});
  history.execute((draft) => {
    draft.move([], ['list'], 0);
    draft.set(['list'], [1]);
    draft.ensure(['value'], {});
  });
  expect(listener).not.toHaveBeenCalled();
  expect(history.getSnapshot()).toBe(snapshot);
  checkStacks(history);
});

const failures: Record<string, (draft: Draft, history: Store) => unknown> = {
  missing: (draft) => draft.set(['missing', 'field'], true),
  lookup: (draft) => draft.get(['missing']),
  caught: (draft) => {
    expect(() => draft.remove(['missing'])).toThrow(/Remove.*missing/);
  },
  callback: () => {
    throw new Error('Rejected');
  },
  promise: async (draft) => {
    await Promise.resolve();
    draft.set(['value'], 100);
  },
  nested: (_, history) => {
    expect(() => history.execute(() => {})).toThrow(/Nested/);
  },
  undo: (_, history) => history.undo(),
  redo: (_, history) => history.redo(),
  move: (draft) =>
    draft.move(
      [
        ['rows', 'id:a'],
        ['rows', 'id:missing'],
      ],
      ['rows'],
      0,
    ),
  insert: (draft) => draft.insert(['list', '5'], 5, 5),
};

test.each(Object.keys(failures))(
  'rejects %s without changing either stack',
  (kind) => {
    const history = withRedo();
    const before = history.getSnapshot();
    const listener = jest.fn();
    history.subscribe(listener);
    let captured: Draft;
    expect(() =>
      history.execute((draft) => {
        captured = draft;
        draft.set(['rows'], [{ id: 'a' }]);
        return failures[kind](draft, history);
      }),
    ).toThrow();
    expect(() => captured.get([])).toThrow(/closed/);
    expect(listener).not.toHaveBeenCalled();
    expect(history.getSnapshot()).toBe(before);
    checkStacks(history);
  },
);

test.each(['undo', 'redo'] as const)(
  'failed %s validation keeps both steps available for retry',
  (direction) => {
    const validate = jest.fn();
    const history = new Store({ value: 0 }, console.error, validate);
    history.execute((draft) => draft.set(['value'], 1), 'A');
    history.execute((draft) => draft.set(['value'], 2), 'B');
    history.undo();

    const before = history.getSnapshot();
    const notify = jest.fn();
    history.subscribe(notify);
    validate.mockImplementationOnce(() => {
      throw new Error('Rejected');
    });

    const label = direction === 'undo' ? 'A' : 'B';
    expect(() => history[direction](label)).toThrow('Rejected');
    expect(history.getSnapshot()).toBe(before);
    expect(notify).not.toHaveBeenCalled();
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(true);

    history[direction](label);
    expect(history.getSnapshot().value).toBe(direction === 'undo' ? 0 : 2);
    expect(notify).toHaveBeenCalledTimes(1);

    if (direction === 'undo') {
      history.redo('A');
      history.redo('B');
      expect(history.getSnapshot().value).toBe(2);
    } else {
      history.undo('B');
      history.undo('A');
      expect(history.getSnapshot().value).toBe(0);
    }
  },
);

test('nested history operations abort the edit even with empty stacks', () => {
  const history = new Store({ value: 0 });
  const before = history.getSnapshot();

  expect(() =>
    history.execute((draft) => {
      draft.set(['value'], 1);
      expect(() => history.undo('A')).toThrow(/Nested/);
      expect(() => history.redo('B')).toThrow(/Nested/);
    }),
  ).toThrow(/Nested/);
  expect(history.getSnapshot()).toBe(before);
});

test('the last 100 actions share one limit across labels', () => {
  const history = new Store({ value: 0 });
  const labels = [undefined, 'A', 'B'];

  for (let i = 1; i <= 101; i++) {
    history.execute((draft) => draft.set(['value'], i), labels[i % 3]);
  }

  for (let i = 101; i > 1; i--) {
    history.undo(labels[i % 3]);
  }
  expect(history.getSnapshot().value).toBe(1);
  expect(history.canUndo).toBe(false);
});

test('both listeners observe committed stacks, closed draft and blocked reentry', () => {
  const report = jest.fn();
  const history = new Store({ value: 0 }, report);
  const seen: unknown[] = [];
  let captured: Draft;

  const observe = (): void => {
    seen.push([history.getSnapshot().value, history.canUndo, history.canRedo]);
    expect(() => captured.get([])).toThrow(/closed/);
    expect(() => captured.set(['value'], 99)).toThrow(/closed/);
    expect(() => history.execute(() => {})).toThrow(/publication/);
    expect(() => history.undo()).toThrow(/publication/);
    expect(() => history.redo()).toThrow(/publication/);
  };

  const failure = new Error('reader');
  const unsubscribe = history.subscribe(() => {
    observe();
    throw failure;
  });
  history.subscribe(observe);
  history.execute((draft) => {
    captured = draft;
    draft.set(['value'], 1);
    draft.set(['other'], true);
  });
  history.undo();
  history.redo();
  unsubscribe();
  history.execute((draft) => draft.set(['value'], 2));
  expect(report.mock.calls).toEqual([[failure], [failure], [failure]]);
  const committed = [1, true, false];
  const undone = [0, false, true];
  expect(seen).toEqual([
    committed,
    committed,
    undone,
    undone,
    committed,
    committed,
    [2, true, false],
  ]);
});

test('only a new change clears redo across labels before publication', () => {
  const history = new Store({ value: 0 });
  history.execute((draft) => draft.set(['value'], 1));
  history.execute((draft) => draft.set(['value'], 2), 'A');
  history.undo('A');

  const before = history.getSnapshot();
  const seen: unknown[] = [];
  history.subscribe(() => {
    seen.push([history.getSnapshot().value, history.canUndo, history.canRedo]);
  });

  history.execute(() => {}, 'B');
  history.execute((draft) => draft.set(['value'], 1), 'B');
  expect(() =>
    history.execute((draft) => draft.remove(['missing']), 'B'),
  ).toThrow();
  expect(history.getSnapshot()).toBe(before);
  expect(seen).toEqual([]);

  history.redo('A');
  history.undo();
  history.execute((draft) => draft.set(['value'], 3), 'B');
  history.redo('A');
  history.redo();
  expect(seen).toEqual([
    [2, true, false],
    [1, true, true],
    [3, true, false],
  ]);
  expect(history.getSnapshot().value).toBe(3);
});
