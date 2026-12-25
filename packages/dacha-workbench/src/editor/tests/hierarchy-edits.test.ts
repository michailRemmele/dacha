import { relocateSelection } from '../../project/selection/references';

import { createTestEditor } from './create-test-editor';
import { expectHistoryRoundTrip } from './expect-history';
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

test('moving an actor and editing it at its destination undo separately across two cycles', () => {
  const source = plain('root');
  source.components!.push({
    name: 'Health',
    config: { points: 0 },
  });
  const editor = createTestEditor({
    ...data,
    scenes: [{ ...data.scenes[0], actors: [source] }, data.scenes[1]],
  });
  const before = editor.getSnapshot();
  const health = {
    kind: 'component',
    actor: { context: to, id: 'root' },
    name: 'Health',
  } as const;

  editor.execute((draft) =>
    draft.transfer('move', [root], actor(to, 'host'), walker),
  );
  const moved = editor.getSnapshot();
  expect(moved.actors(to).get('root').actor.name).toBe('Actor 2');
  expect(moved.findFields(health)?.values.points).toBe(0);

  editor.execute((draft) => draft.fields(health, []).set('points', 40));
  const edited = editor.getSnapshot();
  expect(edited.findFields(health)?.values.points).toBe(40);

  expectHistoryRoundTrip(editor, [before, moved, edited]);
});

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
  const before = editor.getSnapshot();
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

  expectHistoryRoundTrip(editor, [before, editor.getSnapshot()]);
});
