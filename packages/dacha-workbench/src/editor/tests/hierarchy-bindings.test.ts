import type { ActorHierarchy } from '../../project/actors/hierarchy';

import { createTestEditor } from './create-test-editor';
import {
  actor,
  data,
  from,
  host,
  instance,
  plain,
  template,
  to,
  torch,
} from './hierarchy-fixture';

test('a local addition starts its own scope below an inherited target', () => {
  const editor = createTestEditor({
    ...data,
    templates: [torch, host, instance('variant', 'host')],
  });
  const project = editor.getSnapshot();

  expect(
    project.actors(template('torch')).get('torch/torch').owner.target,
  ).toBe('');
  expect(
    project.actors(template('host')).get('host/local/torch').owner.target,
  ).toBe('torch');
  expect(
    project.actors(template('variant')).get('variant/local/torch').owner.target,
  ).toBe('local/torch');
  expect(project.actors(to).get('local').parentId).toBe('host/torch');

  editor.execute((draft) =>
    draft.actors(to).rename('host/constructor', 'Edited'),
  );

  expect(
    editor.getSnapshot().actors(to).get('host/constructor').actor.name,
  ).toBe('Edited');
});

test('scene folders and inherited parents preserve independent instance placement', () => {
  const folder = plain('folder', [plain('group', [host])]);
  const editor = createTestEditor({
    templates: [torch],
    scenes: [{ ...data.scenes[1], actors: [folder] }],
  });

  editor.execute((draft) => {
    draft.actors(to).setOffsets([
      { id: 'host', offset: { x: 10, y: 20 } },
      { id: 'local', offset: { x: 3, y: 4 } },
      { id: 'local/torch', offset: { x: 1, y: 2 } },
    ]);
  });

  const tree = editor.getSnapshot().actors(to);
  expect(tree.get('host').status).toBe('linked');
  expect(tree.get('host/torch').status).toBe('modified');
  expect(tree.get('local').status).toBe('linked');
  expect(tree.get('local/torch').status).toBe('modified');
});

test('moving an instance inside a template changes that template alone', () => {
  const house = plain('house', [instance('lamp')]);
  const editor = createTestEditor({
    templates: [torch, house],
    scenes: [{ ...data.scenes[0], actors: [instance('first', 'house')] }],
  });

  editor.execute((draft) =>
    draft
      .actors(template('house'))
      .setOffsets([{ id: 'house/lamp', offset: { x: 10, y: 20 } }]),
  );

  const project = editor.getSnapshot();
  expect(project.actors(template('house')).get('house/lamp').status).toBe(
    'modified',
  );
  expect(project.actors(from).get('first/lamp').status).toBe('linked');

  editor.execute((draft) =>
    draft
      .actors(from)
      .setOffsets([{ id: 'first/lamp', offset: { x: 12, y: 20 } }]),
  );
  expect(editor.getSnapshot().actors(from).get('first/lamp').status).toBe(
    'modified',
  );
});

test('a nested edit belongs only to its own layer across two variants', () => {
  const house = plain('house', [
    instance('lamp', 'torch', {
      torch: { name: 'Flame' },
    }),
  ]);
  const lit = instance('lit', 'house', {
    'lamp/torch': { components: { Transform: { rotation: 30 } } },
  });
  const night = instance('night', 'lit');
  const first = instance('first', 'night', {
    'lamp/torch': { name: 'Flame' },
  });
  const second = instance('second', 'night');
  const editor = createTestEditor({
    templates: [torch, house, lit, night],
    scenes: [{ ...data.scenes[0], actors: [first, second] }],
  });

  editor.execute((draft) => {
    draft.actors(template('night')).rename('night', 'New variant name');
    draft.actors(from).rename('first', 'New instance name');
  });

  const project = editor.getSnapshot();
  const base = project.actors(template('house'));
  expect(base.get('house').status).toBe('local');
  expect(base.get('house/lamp').status).toBe('linked');
  expect(base.get('house/lamp/torch')).toMatchObject({
    status: 'modified',
    isNameOverridden: true,
  });

  const variant = project.actors(template('lit'));
  expect(variant.get('lit/lamp/torch')).toMatchObject({
    status: 'modified',
    isNameOverridden: false,
  });
  expect(variant.get('lit/lamp').status).toBe('linked');
  expect(variant.get('lit').status).toBe('linked');

  const derived = project.actors(template('night'));
  expect(derived.get('night').status).toBe('linked');
  expect(derived.get('night/lamp/torch').status).toBe('linked');

  const scene = project.actors(from);
  expect(scene.get('first')).toMatchObject({
    status: 'linked',
    isNameOverridden: false,
  });
  expect(scene.get('first/lamp/torch')).toMatchObject({
    status: 'modified',
    isNameOverridden: true,
  });
  expect(scene.get('second/lamp/torch').status).toBe('linked');
});

test('a hidden branch changes only its current parent until the base drops it', () => {
  const base = plain('base', [
    plain('left', [plain('branch', [plain('leaf')])]),
    plain('right'),
  ]);
  const hidden = instance('v', 'base', {
    branch: { removed: true, name: 'Hidden' },
    leaf: { removed: true, addedChildren: [plain('hidden')] },
  });
  const editor = createTestEditor({ templates: [base, hidden] });
  const context = template('base');
  const branch = actor(context, 'base/branch');
  const tree = (): ActorHierarchy => editor.getSnapshot().actors(template('v'));

  expect(tree().get('v').status).toBe('linked');
  expect(tree().get('v/left').status).toBe('modified');
  expect(tree().find('v/branch')).toBeUndefined();
  expect(tree().find('v/hidden')).toBeUndefined();

  editor.execute((draft) =>
    draft.transfer('drop', [branch], actor(context, 'base/right')),
  );
  expect(tree().get('v/left').removedChildren).toEqual([]);
  expect(tree().get('v/left').status).toBe('linked');
  expect(tree().get('v/right').removedChildren).toEqual([
    { id: 'v/branch', name: 'Hidden' },
  ]);
  expect(tree().get('v/right').status).toBe('modified');

  editor.execute((draft) => draft.remove([branch]));
  expect(tree().get('v/right').status).toBe('linked');
  expect(editor.getSnapshot().templates.get('v')).toEqual(hidden);

  editor.undo();
  expect(tree().get('v/right').status).toBe('modified');
});

test('scene edits reuse other trees while a template edit refreshes its instances', () => {
  const editor = createTestEditor(data);
  const base = template('torch');
  const before = editor.getSnapshot();
  const scene = before.actors(to);
  const definition = before.actors(base);

  editor.execute((draft) => draft.actors(from).rename('leaf', 'New leaf'));
  const renamed = editor.getSnapshot();
  expect(renamed.actors(to)).toBe(scene);
  expect(renamed.actors(base)).toBe(definition);

  editor.execute((draft) => draft.actors(base).rename('torch/torch', 'Flame'));
  const edited = editor.getSnapshot();
  expect(edited.actors(to).get('host/torch').actor.name).toBe('Flame');
  expect(edited.actors(base).get('torch/torch').actor.name).toBe('Flame');
  expect(scene.get('host/torch').actor.name).toBe('Actor');
});

test('a draft lookup sees edits while an earlier binding keeps its values', () => {
  const editor = createTestEditor(data);

  editor.execute((draft) => {
    const actors = draft.actors(to);
    const child = actors.get('local/torch');
    const transform = draft.fields(
      { kind: 'component', actor: child.ref, name: 'Transform' },
      [],
    );

    expect(child.status).toBe('linked');
    expect(child.ownerId).toBe('local');
    expect(child.owner.declaration.id).toBe('local');
    expect(child.owner.target).toBe('torch');

    actors.rename(child.ref.id, 'Edited');
    actors.setOffsets([{ id: child.ref.id, offset: { x: 4, y: 7 } }]);

    expect(actors.get('local').status).toBe('linked');
    expect(actors.get('local/torch').status).toBe('modified');
    expect(child.actor.name).toBe('Actor');
    expect(actors.get(child.ref.id).actor.name).toBe('Edited');
    expect(transform.get('offset')).toEqual({ x: 4, y: 7 });
  });
});
