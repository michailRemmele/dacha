import {
  DefineBehavior,
  DefineShader,
  DefineComponent,
  Mesh,
  Collider,
  getSchema,
} from 'dacha';

import type { Editor } from '..';
import {
  openFieldTarget,
  type Fields,
  type FieldTarget,
  type WidgetField,
} from '../widget-fields';
import { WidgetEditor } from '../widget-editor';
import type { FieldDraft } from '../../project/fields/draft';
import { createTestSchemas } from './create-test-schemas';
import { expectHistoryRoundTrip } from './expect-history';
import { actor, bind, setup } from './field-fixture';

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
  const nested = shader(editor);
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

test('a nested draft expires after a no-op and leaves Redo available', () => {
  const editor = setupScripts();
  const widget = editor.openWidget(material(editor).script({}))!;
  const fields = widget.getFields(editor.getSnapshot())!;
  const nested = fields.get('shader').script({});
  nested.get('speed').set(2);
  const history = widget.getHistory();
  expect(history).toBeDefined();
  editor.undo(history);

  const before = editor.getSnapshot();
  let saved: FieldDraft;
  nested.edit((draft) => {
    saved = draft;
    draft.set('speed', 1);
  });

  expect(() => saved.set('speed', 3)).toThrow(/closed/);
  expect(editor.getSnapshot()).toBe(before);
  editor.redo(history);
  expect(shader(editor).values.speed).toBe(2);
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

@DefineShader({
  name: 'A',
  fields: [
    { type: 'script', name: 'shader', kind: 'shader' },
    { type: 'script', name: 'effects', kind: 'behavior', multiple: true },
  ],
})
class Material {}

@DefineShader({ name: 'B' })
class Shader {}

@DefineBehavior({ name: 'B' })
class Behavior {}

const setupScripts = (): Editor => {
  const editor = setup();
  editor.reconcile([], createTestSchemas({ Mesh, Material, Shader, Behavior }));
  return editor;
};

const material = (editor: Editor): WidgetField =>
  bind(editor, 'Mesh').get('material');

const shader = (editor: Editor): Fields =>
  material(editor).script({}).get('shader').script({});

const open = (editor: Editor, form: Fields): FieldTarget =>
  openFieldTarget(form, editor.getSnapshot());

const rebind = (editor: Editor, target: FieldTarget): Fields =>
  new WidgetEditor(editor, target).getFields(editor.getSnapshot())!;

const expectUnavailable = (
  editor: Editor,
  target: FieldTarget,
  fields: Fields,
): void => {
  const project = editor.getSnapshot();
  const action = jest.fn();
  expect(project.findFields(target.path)).toBeUndefined();
  expect(new WidgetEditor(editor, target).getFields(project)).toBeUndefined();
  fields.edit(action);
  expect(action).not.toHaveBeenCalled();
  expect(editor.getSnapshot()).toBe(project);
};

test('incomplete forms cannot bypass script declarations at any level', () => {
  const editor = setupScripts();
  const root = material(editor);
  const nested = root.script({}).get('shader');
  for (const field of [root, nested]) {
    const options = field.object().get('options').object();
    expect(() => open(editor, options)).toThrow(/script\(schema\)/);
  }
});

test('script options appear on edit and follow the same ID and class', () => {
  const editor = setupScripts();
  const effects = (): WidgetField => material(editor).script({}).get('effects');
  const fx = { id: 'fx', name: 'B' };
  effects().set([fx]);
  const project = editor.getSnapshot();
  expect(() => open(editor, effects().item('fx'))).toThrow(
    /script\(schema, id\)/,
  );
  const target = open(editor, effects().script({}, 'fx'));
  const fields = rebind(editor, target);
  expect(fields.values).toEqual({});
  fields.edit(() => {});
  expect(editor.getSnapshot()).toBe(project);
  fields.get('speed').set(1);
  expect(editor.getSnapshot().findFields(target.path)?.values.speed).toBe(1);

  const other = { ...fx, id: 'other' };
  effects().set([other, { ...fx, options: { fresh: 5 } }]);
  expect(open(editor, effects().script({}, 'other')).key).not.toBe(target.key);
  fields.get('speed').set(4);
  expect(effects().value).toEqual([
    other,
    { ...fx, options: { fresh: 5, speed: 4 } },
  ]);
  effects().set([{ ...fx, name: 'Other' }]);
  expectUnavailable(editor, target, fields);
});

test('a nested target checks the class and schema of its ancestors', () => {
  const editor = setupScripts();
  const form = shader(editor);
  const target = open(editor, form);
  const fields = rebind(editor, target);
  material(editor).set(null);
  expectUnavailable(editor, target, fields);
  editor.undo();

  material(editor).set({ name: 'B', options: { shader: { name: 'B' } } });
  expectUnavailable(editor, target, fields);
  editor.undo();

  for (const classes of [
    { Mesh, Shader },
    { Mesh, Material, Behavior },
  ]) {
    editor.reconcile([], createTestSchemas(classes));
    expectUnavailable(editor, target, fields);
    expect(() => editor.getSnapshot().requireFields(target.path)).toThrow(
      /Missing shader schema/,
    );
  }
});

test('a script of another kind cannot replay either step after a schema reload', () => {
  @DefineComponent({
    name: 'Mesh',
    fields: [{ type: 'script', name: 'material', kind: 'behavior' }],
  })
  class ChangedMesh {}

  @DefineBehavior({
    name: 'A',
    fields: [{ type: 'script', name: 'shader', kind: 'shader' }],
  })
  class ChangedMaterial {}

  const editor = setupScripts();
  const form = shader(editor);
  const target = open(editor, form);
  const fields = rebind(editor, target);
  const speed = fields.get('speed');
  speed.set(2);
  speed.set(3);
  editor.undo(target);
  const before = editor.getSnapshot();

  const schemas = createTestSchemas({
    ChangedMesh,
    ChangedMaterial,
    Material,
    Shader,
  });
  editor.reconcile([], schemas);
  expectUnavailable(editor, target, fields);
  expect(() => editor.getSnapshot().requireFields(target.path)).toThrow(
    /script kind/,
  );
  const changed = open(editor, shader(editor));
  expect(changed.key).not.toBe(target.key);
  const current = editor.getSnapshot();
  expect(current.game).toBe(before.game);
  editor.undo(changed);
  expect(editor.getSnapshot()).toBe(current);
  editor.redo(changed);
  expect(editor.getSnapshot()).toBe(current);

  editor.reconcile([], before.schemas);
  const restored = open(editor, shader(editor));
  editor.redo(restored);
  expect(shader(editor).values.speed).toBe(3);
  editor.undo(restored);
  editor.undo(restored);
  expect(shader(editor).values.speed).toBe(1);
});

test('ordinary objects follow replacements without inferring a script kind', () => {
  const editor = setupScripts();
  const data = (): WidgetField => bind(editor, 'Health').get('data');
  data().set({ name: 'B', options: {} });
  expect(() => open(editor, data().script({}))).toThrow(/script kind/);
  const context = { language: 'en' };
  const script = data().script({}, undefined, { kind: 'shader', context });
  expect(rebind(editor, open(editor, script)).context).toBe(context);

  const options = data().object().get('options').object();
  const target = open(editor, options);
  const fields = rebind(editor, target);

  data().set({ name: 'C', options: { language: 'en' } });
  fields.get('text').set('hello');
  expect(rebind(editor, target).values).toEqual({
    language: 'en',
    text: 'hello',
  });
  data().revert();
  expectUnavailable(editor, target, fields);
  expect(() => data().object()).toThrow(/Expected object/);
});

test('indices are local to the rendered parent even after rebinding', () => {
  const editor = setup();
  const owner = bind(editor, 'KeyboardControl');
  const row = owner.get('inputEventBindings').item(0);
  const nested = row.get('attrs').item('k');
  expect(() => open(editor, nested)).toThrow(/item\(id\).*parent/);

  const list = rebind(editor, open(editor, owner)).get('inputEventBindings');
  const child = list.item(0);
  child.get('key').set('Space');
  expect(() => child.get('key').set('Enter')).toThrow(/Stale list index/);
});

test('a duplicate script ID blocks opening but local edits use the first match', () => {
  const editor = setupScripts();
  const effects = material(editor).script({}).get('effects');
  const first = { id: 'fx', name: 'B' };
  const second = { ...first, options: { speed: 5 } };
  effects.set([first, second]);

  const list = material(editor).script({}).get('effects');
  const local = list.script({}, 'fx');
  expect(() => open(editor, local)).toThrow(/Duplicate/);
  local.get('speed').set(2);
  expect(material(editor).script({}).values.effects).toEqual([
    { ...first, options: { speed: 2 } },
    second,
  ]);
});

test('a nested target follows reordered rows while each ID is unique in its list', () => {
  const editor = setup();
  const list = bind(editor, 'KeyboardControl').get('inputEventBindings');
  const form = list.item('x').get('attrs').item('k');
  const target = open(editor, form);
  const fields = rebind(editor, target);
  const attr = { id: 'k', value: 1 };
  const x = { id: 'x', attrs: [attr] };
  const y = { ...x, id: 'y' };

  const sibling = { id: 'new' };
  const changed = {
    ...x,
    key: 'Space',
    attrs: [sibling, { ...attr, value: 3 }],
  };
  list.set([y, changed]);
  fields.edit((draft) => {
    expect(draft.get('value')).toBe(3);
    draft.set('value', 4);
  });
  expect(bind(editor, 'KeyboardControl').values.inputEventBindings).toEqual([
    y,
    { ...changed, attrs: [sibling, { ...attr, value: 4 }] },
  ]);

  for (const rows of [
    [],
    [y],
    [{ id: 'x', attrs: [] }, y],
    [x, x],
    [{ ...x, attrs: [attr, attr] }],
  ]) {
    list.set(rows);
    expectUnavailable(editor, target, fields);
    expect(() => open(editor, form)).toThrow(/Missing|Duplicate/);
  }
});

test('a field path reads and edits the current row directly in the draft', () => {
  const editor = setup();
  const owner = { kind: 'component', actor, name: 'KeyboardControl' } as const;
  const path = {
    owner,
    ownerFields: [],
    steps: [
      { name: 'inputEventBindings', key: 'x', fields: [] },
      { name: 'attrs', key: 'k', fields: [] },
    ],
  };
  expect(editor.getSnapshot().findFields(path)?.values.value).toBe(1);

  editor.execute((draft) => {
    draft.editFields(path, (field) => field.set('value', 2));
  });
  expect(editor.getSnapshot().findFields(path)?.values.value).toBe(2);

  const action = jest.fn();
  editor.execute((draft) => {
    draft.fields(owner, []).set('inputEventBindings', []);
    draft.editFields(path, action);
  });
  expect(action).not.toHaveBeenCalled();
  expect(editor.getSnapshot().findFields(path)).toBeUndefined();
  editor.undo();
  expect(editor.getSnapshot().findFields(path)?.values.value).toBe(2);
});

test('Undo and Redo restore both creation and update of the outer override', () => {
  const editor = setupScripts();
  const before = editor.getSnapshot();
  const target = open(editor, shader(editor));

  rebind(editor, target).get('speed').set(2);
  const first = editor.getSnapshot();
  expect(shader(editor).values.speed).toBe(2);
  expect(bind(editor, 'Mesh').overridden).toEqual(['material']);

  rebind(editor, target).get('speed').set(9);
  const second = editor.getSnapshot();
  expect(shader(editor).values.speed).toBe(9);
  expect(second.scenes.get('s').actors[1]).toEqual(
    before.scenes.get('s').actors[1],
  );
  expect(second.game.templates).toEqual(before.game.templates);
  expectHistoryRoundTrip(editor, [before, first, second]);
});

test('a failed operation rolls back and keeps nested dependencies usable', () => {
  const editor = setup();
  const schema = { fields: getSchema(Collider)!.fields };
  bind(editor, 'Health').get('shape').set({ type: 'box' });
  const project = editor.getSnapshot();
  const shape = bind(editor, 'Health').get('shape').object(schema);
  const target = open(editor, shape);
  const fields = rebind(editor, target);
  expect(() =>
    fields.edit((draft) => {
      draft.set('type', 'circle');
      throw new Error('Missing field owner');
    }),
  ).toThrow(/Missing field owner/);
  expect(editor.getSnapshot()).toBe(project);
  fields.get('type').set('circle');
  expect(rebind(editor, target).values.radius).toBe(5);
});
