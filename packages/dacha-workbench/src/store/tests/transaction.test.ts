import { History, type Draft } from '../history';

test('copies only edited branches and isolates input, snapshots and captured paths', () => {
  const data = { rows: [{ id: 'a' }, { id: 'b' }], other: {} };
  const history = new History(data);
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
  const history = new History({ '': { value: null } });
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

function withRedo(): History {
  const history = new History({ value: 0, list: [1] });
  history.execute((draft) => draft.set(['value'], 1));
  history.execute((draft) => draft.set(['value'], 2));
  history.undo();
  return history;
}

function checkStacks(history: History): void {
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

const failures: Record<string, (draft: Draft, history: History) => unknown> = {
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

test('failed undo and redo keep the mandatory step available for retry', () => {
  const history = new History({ items: [], flag: false });
  history.execute((draft) => {
    draft.insert(['items', 'id:a'], { id: 'a' }, 0);
    draft.set(['flag'], true);
  });
  const toggle = (): void => {
    const modal = history.openScope();
    modal.execute((draft) => {
      if (draft.find(['items', 'id:a'])) {
        draft.remove(['items', 'id:a']);
      } else {
        draft.insert(['items', 'id:a'], { id: 'a' }, 0);
      }
    });
    modal.close();
  };
  toggle();
  const before = history.getSnapshot();
  expect(() => history.undo()).toThrow(/Remove.*id:a/);
  expect(history.getSnapshot()).toBe(before);
  expect(history.canRedo).toBe(false);
  toggle();
  history.undo();
  toggle();
  const undone = history.getSnapshot();
  expect(() => history.redo()).toThrow(/Insert.*id:a/);
  expect(history.getSnapshot()).toBe(undone);
  expect(history.canUndo).toBe(false);
  toggle();
  history.redo();
  expect(history.getSnapshot()).toEqual({ items: [{ id: 'a' }], flag: true });
});

test('modal scope blocks the root, keeps its redo and expires on close', () => {
  const history = withRedo();
  const modal = history.openScope();
  expect(() => history.undo()).toThrow(/Inactive/);
  expect(() => history.execute(() => {})).toThrow(/Inactive/);
  modal.execute((draft) => draft.set(['modal'], true));
  modal.undo();
  expect(history.getSnapshot().modal).toBeUndefined();
  modal.redo();
  modal.close();
  const next = history.openScope();
  expect(() => modal.execute(() => {})).toThrow(/Inactive/);
  next.undo();
  next.close();
  checkStacks(history);
  expect(history.getSnapshot().modal).toBe(true);
});

test('the last 100 actions are undoable per scope', () => {
  const history = new History({ value: 0 });
  const modal = history.openScope();
  for (let i = 1; i <= 101; i++) {
    modal.execute((draft) => draft.set(['value'], i));
  }
  for (let i = 0; i < 101; i++) {
    modal.undo();
  }
  expect(history.getSnapshot().value).toBe(1);
  modal.close();
  expect(history.canUndo).toBe(false);
});

test('both listeners observe committed stacks, closed draft and blocked reentry', () => {
  const report = jest.fn();
  const history = new History({ value: 0 }, report);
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

test('a successful edit clears redo only in the active scope', () => {
  const history = withRedo();
  const modal = history.openScope();
  modal.execute((draft) => draft.set(['field'], 1));
  modal.undo();
  modal.execute((draft) => draft.set(['field'], 2));
  modal.redo();
  expect(history.getSnapshot().field).toBe(2);
  modal.close();
  expect(history.canRedo).toBe(true);
  history.execute((draft) => draft.set(['value'], 3));
  history.redo();
  expect(history.getSnapshot().value).toBe(3);
  expect(history.canRedo).toBe(false);
});
