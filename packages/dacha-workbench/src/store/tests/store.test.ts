import { Store } from '../store';
import { createTestStore } from './create-test-store';
import { ADD_VALUES, DELETE_BY_PATHS } from '../../command-types';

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

test.each([{ list: [] }, { list: [{ id: 'before' }] }])(
  'append a group to %j and undo it',
  ({ list }) => {
    const store = createTestStore({ list });
    const values = [{ id: 'x' }, { id: 'y' }];
    store.dispatch({
      scope: 'root',
      command: ADD_VALUES,
      options: { path: ['list'], values },
    });
    expect(store.get(['list'])).toEqual([...list, ...values]);
    store.undo({ scope: 'root' });
    expect(store.get(['list'])).toEqual(list);
  },
);

test('positional removal in a single list keeps original indices and publishes once', () => {
  const store = createTestStore({ items: ['a', 'b', 'c', 'd'] });
  const notify = jest.fn();
  store.subscribe(notify);
  store.dispatch({
    scope: 'root',
    command: DELETE_BY_PATHS,
    options: {
      paths: [
        ['items', '1'],
        ['items', '2'],
      ],
    },
  });
  expect(store.get(['items'])).toEqual(['a', 'd']);
  expect(notify).toHaveBeenCalledTimes(1);
  store.undo({ scope: 'root' });
  expect(store.get(['items'])).toEqual(['a', 'b', 'c', 'd']);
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
