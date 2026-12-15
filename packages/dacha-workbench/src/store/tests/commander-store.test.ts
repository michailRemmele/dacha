import { createTestStore } from './create-test-store';
import type { Data } from '../types';
import { CREATE_IF_MISSING, DELETE_BY_PATHS, SET } from '../../command-types';
import { ROOT_SCOPE } from '../../consts/scopes';

describe('CommanderStore', () => {
  it('reconciles fixes atomically and invalidates history before publication', () => {
    const store = createTestStore({ a: 0, b: 0 });
    store.dispatch({
      command: SET,
      options: { path: ['a'], value: 1 },
      scope: ROOT_SCOPE,
    });
    const seen: unknown[] = [];
    store.subscribe(() =>
      seen.push([store.get([]), store.editor.store.canUndo]),
    );
    store.editor.store.reconcile((draft) => {
      draft.set(['a'], 2);
      draft.set(['b'], 3);
    });
    store.undo({ scope: ROOT_SCOPE });
    expect(seen).toEqual([[{ a: 2, b: 3 }, false]]);
  });

  it('undo restores several deleted items', () => {
    const store = createTestStore({
      assets: [{ id: 'x' }, { id: 'y' }],
      templates: [{ id: 't', name: 'T', children: [], components: [] }],
      scenes: [],
    } as unknown as Data);

    store.dispatch({
      command: DELETE_BY_PATHS,
      scope: ROOT_SCOPE,
      options: {
        paths: [
          ['assets', 'id:x'],
          ['templates', 'id:t'],
        ],
      },
    });
    expect(store.get(['assets'])).toEqual([{ id: 'y' }]);
    expect(store.get(['templates'])).toEqual([]);

    store.undo({ scope: ROOT_SCOPE });

    expect(store.get(['assets'])).toEqual([{ id: 'x' }, { id: 'y' }]);
    expect(store.get(['templates'])).toEqual([
      { id: 't', name: 'T', children: [], components: [] },
    ]);
  });

  it('undo and redo notify listeners once the whole operation is applied', () => {
    const store = createTestStore({ a: 0, b: 0 } as unknown as Data);
    store.dispatch({
      command: SET,
      scope: ROOT_SCOPE,
      options: { path: ['a'], value: 1 },
    });
    store.dispatch({
      command: SET,
      scope: ROOT_SCOPE,
      isEffect: true,
      options: { path: ['b'], value: 1 },
    });

    const seen: unknown[] = [];
    store.subscribe(() => seen.push(store.get([])));
    store.undo({ scope: ROOT_SCOPE });
    store.redo({ scope: ROOT_SCOPE });
    expect(seen).toEqual([
      { a: 0, b: 0 },
      { a: 1, b: 1 },
    ]);
  });
});

test('a skipped preparation at the start of a group keeps undo separate from the preceding action', () => {
  const store = createTestStore({ existing: {}, value: 0 });
  store.dispatch({
    scope: 'root',
    command: SET,
    options: { path: ['value'], value: 1 },
  });
  store.dispatch({
    scope: 'root',
    commands: [
      {
        command: CREATE_IF_MISSING,
        options: { path: ['existing'], value: {} },
      },
      { command: SET, options: { path: ['value'], value: 2 } },
    ],
  });
  store.undo({ scope: 'root' });
  expect(store.get(['value'])).toBe(1);
  store.redo({ scope: 'root' });
  expect(store.get(['value'])).toBe(2);
});

test('all commands dispatched as an effect share the previous undo in that scope', () => {
  const store = createTestStore({ a: 0, b: 0, c: 0 });
  store.dispatch({
    scope: 'root',
    command: SET,
    options: { path: ['a'], value: 1 },
  });
  store.dispatch({
    scope: 'root',
    isEffect: true,
    commands: [
      { command: SET, options: { path: ['b'], value: 2 } },
      { command: SET, options: { path: ['c'], value: 3 } },
    ],
  });
  store.undo({ scope: 'root' });
  expect(store.get([])).toEqual({ a: 0, b: 0, c: 0 });
  store.redo({ scope: 'root' });
  expect(store.get([])).toEqual({ a: 1, b: 2, c: 3 });
});
