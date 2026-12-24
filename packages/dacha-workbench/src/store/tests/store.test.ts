import { Store } from '../store';
test('nested immutable edits preserve siblings, absent keys and IDs with delimiters', () => {
  const store = new Store({
    a: [{ id: 'a:b', nested: { x: 1 } }, { id: 'c' }],
    b: null,
  });
  const old = store.getSnapshot();
  store.execute((draft) => {
    expect(draft.find(['b', 'x'])).toBeUndefined();
    draft.set(['a', 'id:a:b', 'nested', 'x'], 2);
    expect(draft.get(['a', '0', 'nested', 'x'])).toBe(2);
    draft.remove(['a', 'id:a:b', 'nested']);
  });
  const result = store.getSnapshot();
  expect(result.a).toEqual([{ id: 'a:b' }, { id: 'c' }]);
  expect((result.a as unknown[])[1]).toBe((old.a as unknown[])[1]);
  store.undo();
  expect(store.getSnapshot()).toEqual(old);
});

test('a conditional cleanup with no remaining changes cannot strand the previous undo', () => {
  const store = new Store({ a: 0 });
  store.execute((d) => d.set(['a'], 1));
  store.execute((d) => d.ensure(['container'], {}));
  const modal = store.openScope();
  modal.execute((d) => d.set(['container', 'field'], 2));
  modal.close();
  store.undo();
  store.undo();
  expect(store.getSnapshot()).toEqual({ a: 0, container: { field: 2 } });
});

test('even a failing diagnostic cannot interrupt publication', () => {
  const store = new Store({ a: 0 }, () => {
    throw new Error('report');
  });
  const last = jest.fn();
  store.subscribe(() => {
    throw new Error('listener');
  });
  store.subscribe(last);
  store.execute((d) => d.set(['a'], 1));
  store.undo();
  expect(last).toHaveBeenCalledTimes(2);
});

test('reconciliation clears history before publishing the group', () => {
  const store = new Store({ a: 0, b: 0 });
  store.execute((draft) => draft.set(['a'], 1));
  const seen: unknown[] = [];
  store.subscribe(() => seen.push([store.getSnapshot(), store.canUndo]));
  store.reconcile((draft) => {
    draft.set(['a'], 2);
    draft.set(['b'], 3);
  });
  store.undo();
  expect(seen).toEqual([[{ a: 2, b: 3 }, false]]);
});
