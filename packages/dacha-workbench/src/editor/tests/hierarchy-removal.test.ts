import type { ExplorerRef } from '../../project';

import { createTestEditor } from './create-test-editor';
import {
  actor,
  data,
  from,
  host,
  instance,
  parent,
  plain,
  root,
  template,
  to,
  torch,
} from './hierarchy-fixture';

test('mixed scene and actor removal filters descendants and resets the start scene once', () => {
  const editor = createTestEditor(data);

  editor.execute((draft) =>
    draft.remove([root, from, parent, actor(to, 'local')]),
  );

  expect(editor.getSnapshot().startSceneId).toBeNull();
  expect(editor.getSnapshot().actors(to).find('local')).toBeUndefined();

  editor.undo();

  expect(editor.getSnapshot().game).toEqual(data);

  editor.redo();

  expect(editor.getSnapshot().actors(to).find('host/torch')).toBeUndefined();
});

test('the preview excludes instances removed explicitly or with their scene', () => {
  const initial = {
    ...data,
    scenes: [
      { ...data.scenes[0], actors: [instance('first')] },
      { ...data.scenes[1], actors: [host, instance('last')] },
    ],
  };
  const editor = createTestEditor(initial);
  const refs = [template('torch'), from, actor(to, 'host')];
  const project = editor.getSnapshot();
  const preview = project.planRemoval(refs);

  expect(preview?.counts).toEqual({
    variants: 0,
    sceneInstances: 1,
    nested: 0,
  });
  expect(
    project.planRemoval([...refs, actor(to, 'last')])?.counts,
  ).toBeUndefined();

  editor.execute((draft) => draft.remove(refs, preview));

  expect(editor.getSnapshot().startSceneId).toBeNull();
  expect(editor.getSnapshot().scenes.find('from')).toBeUndefined();
  expect(editor.getSnapshot().actors(to).roots).toEqual([]);
  expect(editor.getSnapshot().templates.all).toEqual([]);

  editor.undo();

  expect(editor.getSnapshot().game).toEqual(project.game);
});

test('stale additions participate in cycles and cascade, nested removals count once', () => {
  const templates = [
    instance('last', 'variant'),
    instance('variant'),
    torch,
    plain('other'),
    instance('container', 'other', {
      stale: { addedChildren: [instance('nested', 'last')] },
    }),
  ];
  const initial = { ...data, templates };
  const editor = createTestEditor(initial);
  const refs: ExplorerRef[] = [template('torch')];
  const project = editor.getSnapshot();

  expect(
    project.canTransfer('drop', [template('container')], template('torch')),
  ).toBe(false);
  const plan = project.planRemoval(refs)!;

  expect(plan.counts).toEqual({ variants: 2, sceneInstances: 1, nested: 1 });
  expect(
    project.planRemoval([...refs, template('variant')])!.counts?.variants,
  ).toBe(1);
  expect(plan.isCurrent(project)).toBe(true);
  expect(() =>
    editor.execute((draft) => draft.remove([...refs, template('other')], plan)),
  ).toThrow(/stale removal/);
  expect(editor.getSnapshot()).toBe(project);

  editor.execute((draft) => draft.scenes.rename('to', 'New'));

  expect(plan.isCurrent(editor.getSnapshot())).toBe(false);
  expect(() => editor.execute((draft) => draft.remove(refs, plan))).toThrow();

  editor.undo();

  editor.execute((draft) =>
    draft.remove(refs, editor.getSnapshot().planRemoval(refs)),
  );

  expect(editor.getSnapshot().templates.all.map((t) => t.id)).toEqual([
    'other',
    'container',
  ]);

  editor.undo();

  expect(editor.getSnapshot().game).toEqual(project.game);

  editor.redo();

  expect(editor.getSnapshot().actors(to).roots).toEqual([]);
});

test('restore only exposes direct local markers and revert reveals the current base', () => {
  const base = plain('base', [plain('arm', [plain('tip')])]);
  const variant = instance('v', 'base', {
    tip: { removed: true, name: 'Override' },
    stale: { removed: true },
  });
  const initial = {
    templates: [base, variant],
    scenes: [{ ...data.scenes[0], actors: [instance('a', 'v')] }],
  };
  const editor = createTestEditor(initial);
  const context = template('v');
  const project = editor.getSnapshot();

  expect(project.getRemovedChildren({ context: from, id: 'a/arm' })).toEqual(
    [],
  );
  expect(project.getRemovedChildren({ context, id: 'v/arm' })).toEqual([
    { id: 'v/tip', name: 'Override' },
  ]);
  expect(() =>
    editor.execute((draft) => draft.actors(from).restore('a/arm', ['a/tip'])),
  ).toThrow();

  editor.execute((draft) => draft.actors(context).restore('v/arm', ['v/tip']));
  editor.execute((draft) =>
    draft.actors(template('base')).rename('base/tip', 'Latest'),
  );
  editor.execute((draft) => draft.actors(context).revertName('v/tip'));

  expect(editor.getSnapshot().actors(from).get('a/tip').actor.name).toBe(
    'Latest',
  );

  editor.undo();

  expect(editor.getSnapshot().actors(from).get('a/tip').actor.name).toBe(
    'Override',
  );

  editor.undo();
  editor.undo();

  expect(editor.getSnapshot().game).toEqual(project.game);
});

test('restoring siblings keeps edits and separate removals in a nested instance', () => {
  const base = plain('base', [instance('lamp'), plain('stand')]);
  const hidden = instance('a', 'base', {
    lamp: { removed: true },
    stand: { removed: true, name: 'Local stand' },
    'lamp/constructor': { removed: true, name: 'Smoke' },
    'lamp/torch': { name: 'Flame' },
  });
  const editor = createTestEditor({
    templates: [torch, base],
    scenes: [{ ...data.scenes[0], actors: [hidden] }],
  });

  editor.execute((draft) =>
    draft.actors(template('base')).rename('base/lamp', 'New lamp'),
  );
  expect(
    editor.getSnapshot().getRemovedChildren({ context: from, id: 'a' }),
  ).toEqual([
    { id: 'a/lamp', name: 'New lamp' },
    { id: 'a/stand', name: 'Local stand' },
  ]);

  editor.execute((draft) =>
    draft.actors(from).restore('a', ['a/lamp', 'a/stand']),
  );

  const tree = editor.getSnapshot().actors(from);
  expect(tree.get('a/stand').actor.name).toBe('Local stand');
  expect(tree.get('a').status).toBe('linked');
  expect(tree.get('a/lamp')).toMatchObject({
    actor: { name: 'New lamp' },
    removedChildren: [{ id: 'a/lamp/constructor', name: 'Smoke' }],
    status: 'modified',
  });
  expect(tree.get('a/lamp/torch').actor.name).toBe('Flame');
  expect(tree.find('a/lamp/constructor')).toBeUndefined();
});

test('restore with colliding local additions rolls back without publishing', () => {
  const hidden = instance('a', 'torch', {
    constructor: { removed: true },
    torch: { removed: true, addedChildren: [plain('duplicate')] },
  });
  const editor = createTestEditor({
    ...data,
    scenes: [{ ...data.scenes[0], actors: [hidden, plain('duplicate')] }],
  });
  const project = editor.getSnapshot();
  const notify = jest.fn();
  editor.subscribe(notify);

  expect(() =>
    editor.execute((draft) =>
      draft.actors(from).restore('a', ['a/constructor', 'a/torch']),
    ),
  ).toThrow(/Duplicate/);
  expect(editor.getSnapshot()).toBe(project);
  expect(notify).not.toHaveBeenCalled();
});

test('one removal hides an inherited child and deletes a local sibling with one undo', () => {
  const editor = createTestEditor(data);

  editor.execute((draft) =>
    draft.remove([actor(to, 'local'), actor(to, 'host/constructor')]),
  );
  const tree = editor.getSnapshot().actors(to);

  expect(tree.find('local')).toBeUndefined();
  expect(tree.find('host/constructor')).toBeUndefined();
  expect(tree.find('host/torch')).toBeDefined();

  editor.undo();

  expect(editor.getSnapshot().game).toEqual(data);
});

test('undoing a sibling edit and a cascade restores the original order', () => {
  const sibling = plain('survivor');
  const initial = {
    templates: [torch, plain('other')],
    scenes: [
      {
        ...data.scenes[0],
        actors: [
          instance('first'),
          instance('middle', 'other', {
            '': { addedChildren: [sibling, instance('nested')] },
          }),
          instance('last'),
        ],
      },
    ],
  };
  const editor = createTestEditor(initial);
  const refs = [template('torch')];

  const plan = editor.getSnapshot().planRemoval(refs);
  const notify = jest.fn();
  editor.subscribe(notify);

  editor.execute((draft) => draft.remove(refs, plan));

  expect(notify).toHaveBeenCalledTimes(1);
  const removed = editor.getSnapshot().game;
  editor.execute((draft) => draft.actors(from).rename('survivor', 'Edited'));

  for (let i = 0; i < 2; i++) {
    editor.undo();
    expect(editor.getSnapshot().game).toEqual(removed);
    editor.undo();
    const tree = editor.getSnapshot().actors(from);

    expect(tree.roots.map((a) => a.id)).toEqual(['first', 'middle', 'last']);
    expect(tree.get('survivor').actor.name).toBe(sibling.name);
    expect(tree.get('nested').parentId).toBe('middle');

    editor.redo();
    expect(editor.getSnapshot().game).toEqual(removed);
    editor.redo();
    expect(editor.getSnapshot().actors(from).get('survivor').actor.name).toBe(
      'Edited',
    );
  }
});
