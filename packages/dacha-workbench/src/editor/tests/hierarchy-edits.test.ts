import { ReferenceWalker, type ActorDefinition } from 'dacha';

import { createTestStore } from '../../store/tests/create-test-store';
import { setValue } from '../../view/commands';
import { relocateSelection } from '../../project/selection/references';
import type { ExplorerRef, ActorContext } from '../../project';

const scene = (id: string) => ({ kind: 'scene', id }) as const;

const template = (id: string) => ({ kind: 'template', id }) as const;

const actor = (context: ActorContext, id: string) =>
  ({ kind: 'actor', ref: { context, id } }) as const;

const plain = (
  id: string,
  children: ActorDefinition[] = [],
): ActorDefinition => ({ id, name: 'Actor', components: [], children });

const instance = (
  id: string,
  templateId = 'torch',
  overrides: Record<string, object> = {},
): ActorDefinition => ({ id, name: id, templateId, overrides });

const torch = plain('torch', [plain('torch'), plain('constructor')]);
const host = instance('host', 'torch', {
  torch: { addedChildren: [instance('local')] },
});

const from = scene('from');
const to = scene('to');
const root = actor(from, 'root');
const parent = actor(to, 'host/torch');

const data = {
  templates: [torch],
  scenes: [
    { id: 'from', name: 'From', actors: [plain('root', [plain('leaf')])] },
    { id: 'to', name: 'To', actors: [host] },
  ],
  startSceneId: 'from',
};

const walker = new ReferenceWalker([]);

test('a local addition starts its own scope below an inherited target', () => {
  const { editor } = createTestStore({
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

test('a draft lookup sees edits while an earlier binding keeps its values', () => {
  const { editor } = createTestStore(data);

  editor.execute((draft) => {
    const actors = draft.actors(to);
    const child = actors.get('local/torch');
    const transform = draft.actor(child.ref).transform;

    expect(child.ownerId).toBe('local');
    expect(child.owner.declaration.id).toBe('local');
    expect(child.owner.target).toBe('torch');

    actors.rename(child.ref.id, 'Edited');
    actors.setOffsets([{ id: child.ref.id, offset: { x: 4, y: 7 } }]);

    expect(child.actor.name).toBe('Actor');
    expect(actors.get(child.ref.id).actor.name).toBe('Edited');
    expect(transform.offset).toEqual({ x: 4, y: 7 });
  });
});

test.each([true, false])(
  'move retains current states across two cycles, scope before undo %p',
  (before) => {
    const animated = plain('root');
    animated.components!.push({ name: 'Animatable', config: { states: [] } });
    const store = createTestStore({
      ...data,
      scenes: [{ ...data.scenes[0], actors: [animated] }, data.scenes[1]],
    });
    const original = ['scenes', 'id:from', 'actors', 'id:root'];
    const moved = [
      'scenes',
      'id:to',
      'actors',
      'id:host',
      'overrides',
      '',
      'addedChildren',
      'id:root',
    ];
    const field = ['components', 'name:Animatable', 'config', 'states'];
    const { editor } = store;

    editor.execute((draft) =>
      draft.transfer('move', [root], actor(to, 'host'), walker),
    );

    expect(store.get(moved.concat('name'))).toBe('Actor 2');

    if (!before) {
      editor.undo();
    }

    const close = store.openScope('animation');
    store.dispatch({
      ...setValue((before ? moved : original).concat(field), ['walk']),
      scope: 'animation',
    });
    close();

    if (!before) {
      editor.redo();
    }

    for (let i = 0; i < 2; i++) {
      editor.undo();

      expect(store.get(original.concat(field))).toEqual(['walk']);
      expect(store.get(moved.slice(0, 6))).toBeUndefined();

      editor.redo();

      expect(store.get(moved.concat(field))).toEqual(['walk']);
    }
  },
);

test('rejects a collision, missing source or inherited source as a group', () => {
  const { editor } = createTestStore(data);
  const project = editor.getSnapshot();

  for (const extra of [
    actor(to, 'local/torch'),
    actor(from, 'missing'),
    actor(to, 'local'),
  ]) {
    const target = extra.ref.id === 'local' ? parent : to;

    expect(project.canTransfer('move', [root, extra], target)).toBe(false);
    expect(() =>
      editor.execute((draft) =>
        draft.transfer('move', [root, extra], target, walker),
      ),
    ).toThrow();
    expect(editor.getSnapshot()).toBe(project);
  }

  const collision = createTestStore({
    ...data,
    scenes: [data.scenes[0], { ...data.scenes[1], actors: [plain('leaf')] }],
  });

  expect(collision.editor.getSnapshot().canTransfer('move', [root], to)).toBe(
    false,
  );
});

test('mixed scene and actor removal filters descendants and resets the start scene once', () => {
  const { editor } = createTestStore(data);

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
  const { editor } = createTestStore(initial);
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
  expect(editor.getSnapshot().actors(to).all).toEqual([]);
  expect(editor.getSnapshot().templates.all).toEqual([]);

  editor.undo();

  expect(editor.getSnapshot().game).toEqual(initial);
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
  const { editor } = createTestStore(initial);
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

  expect(editor.getSnapshot().game).toEqual(initial);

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
  const { editor } = createTestStore(initial);
  const context = template('v');
  const project = editor.getSnapshot();

  expect(project.getRemovedChildren({ context: from, id: 'a/arm' })).toEqual(
    [],
  );
  expect(project.getRemovedChildren({ context, id: 'v/arm' })).toEqual([
    { id: 'v/tip', target: 'tip' },
  ]);
  expect(() =>
    editor.execute((draft) => draft.actors(from).restore('a/arm', 'a/tip')),
  ).toThrow();

  editor.execute((draft) => draft.actors(context).restore('v/arm', 'v/tip'));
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

  expect(editor.getSnapshot().game).toEqual(initial);
});

test('restore with colliding local additions rolls back without publishing', () => {
  const hidden = instance('a', 'torch', {
    torch: { removed: true, addedChildren: [plain('duplicate')] },
  });
  const { editor } = createTestStore({
    ...data,
    scenes: [{ ...data.scenes[0], actors: [hidden, plain('duplicate')] }],
  });
  const project = editor.getSnapshot();
  const notify = jest.fn();
  editor.subscribe(notify);

  expect(() =>
    editor.execute((draft) => draft.actors(from).restore('a', 'a/torch')),
  ).toThrow(/Duplicate/);
  expect(editor.getSnapshot()).toBe(project);
  expect(notify).not.toHaveBeenCalled();
});

test('a drop moves local additions in selection order, preserves subtrees and maps all descendants', () => {
  const { editor } = createTestStore(data);
  const local = actor(to, 'local');
  const selection = [actor(from, 'leaf'), root, local];
  const target = actor(to, 'host/constructor');

  expect(editor.getSnapshot().canTransfer('drop', selection, target)).toBe(
    true,
  );

  editor.execute((draft) => {
    const changes = draft.transfer('drop', selection, target, walker);

    expect(changes).toEqual(
      ['root', 'leaf'].map((id) => ({
        from: { context: from, id },
        to: { context: to, id },
      })),
    );
    expect(relocateSelection(changes, selection, actor(from, 'leaf'))).toEqual({
      entities: [actor(to, 'leaf'), actor(to, 'root'), local],
      entity: actor(to, 'leaf'),
    });

    expect(
      draft
        .actors(to)
        .get('host/constructor')
        .actor.children.map((item) => item.id),
    ).toEqual(['root', 'local']);
    expect(draft.actors(to).get('local/torch').parentId).toBe('local');
    expect(draft.actors(from).find('leaf')).toBeUndefined();
  });
  const after = editor.getSnapshot().game;

  for (let i = 0; i < 2; i++) {
    editor.undo();
    expect(editor.getSnapshot().game).toEqual(data);
    editor.redo();
    expect(editor.getSnapshot().game).toEqual(after);
  }
});

test('one removal hides an inherited child and deletes a local sibling with one undo', () => {
  const { editor } = createTestStore(data);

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

test('cascade restores order and the latest independent edit to a surviving sibling', () => {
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
  const store = createTestStore(initial);
  const refs = [template('torch')];
  const { editor } = store;
  const plan = editor.getSnapshot().planRemoval(refs);
  const notify = jest.fn();
  editor.subscribe(notify);

  editor.execute((draft) => draft.remove(refs, plan));

  expect(notify).toHaveBeenCalledTimes(1);
  const close = store.openScope('animation');
  store.dispatch({
    ...setValue(
      [
        'scenes',
        'id:from',
        'actors',
        'id:middle',
        'overrides',
        '',
        'addedChildren',
        'id:survivor',
        'name',
      ],
      'Edited',
    ),
    scope: 'animation',
  });
  close();

  for (let i = 0; i < 2; i++) {
    editor.undo();
    const tree = editor.getSnapshot().actors(from);

    expect(tree.roots.map((a) => a.id)).toEqual(['first', 'middle', 'last']);
    expect(tree.get('survivor').actor.name).toBe('Edited');
    expect(tree.get('nested').parentId).toBe('middle');

    editor.redo();

    expect(editor.getSnapshot().actors(from).get('survivor').actor.name).toBe(
      'Edited',
    );
  }
});
