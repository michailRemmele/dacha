import type { Fields } from '../../project/fields';
import { bind, setup } from './field-fixture';

test('nested script edits own only the outer field and reject a replaced class', () => {
  const editor = setup();
  const mesh = bind(editor, 'Mesh');
  const child = mesh.get('material').script({}).get('shader').script({});
  child.get('speed').set(2);
  expect(bind(editor, 'Mesh').overridden).toEqual(['material']);
  mesh.get('material').set({ name: 'Other', options: {} });
  expect(() => child.get('speed').set(3)).toThrow(/Script changed/);
  editor.undo();
  expect(bind(editor, 'Mesh').values.material).toMatchObject({
    options: { shader: { options: { speed: 2 } } },
  });
  mesh.get('material').set(null);
  expect(bind(editor, 'Mesh').values.material).toBeNull();
  mesh.get('material').revert();
  expect(bind(editor, 'Mesh').values).toEqual(mesh.values);
});

test('ID edits follow the row and positional removal checks the snapshot', () => {
  const editor = setup();
  const fields = (): Fields => bind(editor, 'KeyboardControl');
  const bindings = fields().get('inputEventBindings');
  const attrs = bindings.item('x').get('attrs').item('k');
  bindings.set([...(bindings.value as unknown[])].reverse());
  attrs.edit((draft) => {
    draft.set('type', 'boolean');
    draft.set('value', false);
  });
  expect(fields().get('inputEventBindings').item('x').values.attrs).toEqual([
    { id: 'k', type: 'boolean', value: false },
  ]);
  bindings.remove('x');
  expect(() => attrs.get('value').set(true)).toThrow(/Missing list item/);
  const numbers = fields().get('numbers');
  numbers.remove(1, 2, 1);
  expect(fields().values.numbers).toEqual([1, 4]);
  expect(() => numbers.remove(0)).toThrow(/Stale/);
  editor.undo();
  expect(fields().values.numbers).toEqual([1, 2, 3, 4]);
});

test('a failed or asynchronous nested edit never publishes its intermediate values', () => {
  const editor = setup();
  const nested = bind(editor, 'Mesh').get('material').script({});
  const before = editor.getSnapshot();
  expect(() =>
    nested.edit(async (draft) => {
      draft.set('x', 1);
    }),
  ).toThrow(/synchronous/);
  expect(() =>
    nested.edit((draft) => {
      draft.set('x', 2);
      try {
        draft.set('bad', undefined);
      } catch {
        /* The outer transaction must still fail. */
      }
    }),
  ).toThrow(/null/);
  expect(editor.getSnapshot()).toBe(before);
});

test('moving a binding by ID keeps edits made after the list was rendered', () => {
  const editor = setup();
  const bindings = bind(editor, 'KeyboardControl').get('inputEventBindings');

  bindings.item('x').get('key').set('Space');
  bindings.move('x', 'y');

  const current = bind(editor, 'KeyboardControl').get('inputEventBindings');
  expect(current.value).toMatchObject([{ id: 'y' }, { id: 'x', key: 'Space' }]);
  editor.undo();
  expect(
    bind(editor, 'KeyboardControl').get('inputEventBindings').value,
  ).toMatchObject([{ id: 'x', key: 'Space' }, { id: 'y' }]);
});

test('positional edits survive sibling changes and reject a changed list', () => {
  const editor = setup();
  const fields = bind(editor, 'KeyboardControl');
  const numbers = fields.get('numbers');

  fields.get('inputEventBindings').remove('x');
  numbers.replace(1, 7);
  expect(() => numbers.move(1, 3)).toThrow(/Stale/);
  expect(bind(editor, 'KeyboardControl').values.numbers).toEqual([1, 7, 3, 4]);
});
