import type { ActorContext } from '../../project';
import { relocateSelection } from '../../project/selection/references';

import { createTestEditor } from './create-test-editor';
import {
  actor,
  data,
  from,
  parent,
  plain,
  root,
  to,
  walker,
} from './hierarchy-fixture';

test.each([true, false])(
  'move retains a field edit across two cycles, scope before undo %p',
  (before) => {
    const source = plain('root');
    source.components!.push({
      name: 'Health',
      config: { points: 0 },
    });
    const editor = createTestEditor({
      ...data,
      scenes: [{ ...data.scenes[0], actors: [source] }, data.scenes[1]],
    });
    const points = (context: ActorContext): unknown =>
      editor.getSnapshot().findFields({
        kind: 'component',
        actor: { context, id: 'root' },
        name: 'Health',
      })?.values.points;

    editor.execute((draft) =>
      draft.transfer('move', [root], actor(to, 'host'), walker),
    );

    expect(editor.getSnapshot().actors(to).get('root').actor.name).toBe(
      'Actor 2',
    );

    if (!before) {
      editor.undo();
    }

    const modal = editor.openScope();
    modal.execute((draft) =>
      draft
        .fields(
          {
            kind: 'component',
            actor: { context: before ? to : from, id: 'root' },
            name: 'Health',
          },
          [],
        )
        .set('points', 40),
    );
    modal.close();

    if (!before) {
      editor.redo();
    }

    for (let i = 0; i < 2; i++) {
      editor.undo();

      expect(points(from)).toBe(40);
      expect(editor.getSnapshot().scenes.get('to')).toEqual(data.scenes[1]);
      expect(editor.getSnapshot().actors(from).get('root').actor.name).toBe(
        'Actor',
      );

      editor.redo();

      expect(points(to)).toBe(40);
    }
  },
);

test('rejects a collision, missing source or inherited source as a group', () => {
  const editor = createTestEditor(data);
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

  const collision = createTestEditor({
    ...data,
    scenes: [data.scenes[0], { ...data.scenes[1], actors: [plain('leaf')] }],
  });

  expect(collision.getSnapshot().canTransfer('move', [root], to)).toBe(false);
});

test('a drop moves local additions in selection order, preserves subtrees and maps all descendants', () => {
  const editor = createTestEditor(data);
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
    const tree = draft.actors(to);
    expect(tree.get('host').status).toBe('linked');
    expect(tree.get('host/torch').status).toBe('linked');
    expect(tree.get('host/constructor').status).toBe('modified');
    expect(tree.get('root').status).toBe('local');
    expect(tree.get('leaf').status).toBe('local');
    expect(tree.get('local').status).toBe('linked');
    expect(tree.get('local/torch').parentId).toBe('local');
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
