import { TemplateResolver, type ActorDefinition, type SceneDefinition } from 'dacha';
import { ROOT_SCOPE } from '../../../consts/scopes';
import { moveByPaths } from '../scenes/move-by-paths';
import { setValue } from '../base/set';
import { addActor } from '../scenes/add-actor';
import { prepareExplorerRemoval } from '../remove-explorer-nodes';
import { runCommand } from './run-command';

jest.mock('i18next', () => ({ t: (): string => 'Actor' }));

function actor(id: string, children: ActorDefinition[] = []): ActorDefinition {
  return { id, name: 'Actor', components: [], children };
}

const source = ['scenes', 'id:from', 'actors'];
const destination = ['scenes', 'id:to', 'actors'];
const base = actor('base', [actor('leaf')]);
const instance = {
  id: 'group',
  name: 'Group',
  templateId: 'base',
  overrides: {},
};
const project = {
  templates: [base],
  scenes: [
    { id: 'from', name: 'From', actors: [actor('root', [actor('leaf')])] },
    { id: 'to', name: 'To', actors: [instance] },
  ],
};
const group = destination.concat('id:group');
const history = { scope: ROOT_SCOPE };

test('a descendant ID collision rejects the entire move and preserves history', () => {
  const store = runCommand(project, (dispatch) => {
    dispatch(setValue(destination, [actor('leaf')]));
    dispatch(moveByPaths([source.concat('id:root')], destination));
  });
  expect(store.get(source)).toEqual(project.scenes[0].actors);
  expect(store.get(destination)).toEqual([actor('leaf')]);
  store.undo(history);
  expect(store.get(destination)).toEqual([instance]);
});

test('moving an actor beside an inherited child uses visible names and supports undo', () => {
  const store = runCommand(
    project,
    moveByPaths([source.concat('id:root')], group.concat('children')),
  );
  const scene = store.get(destination.slice(0, -1)) as SceneDefinition;
  const [resolved] = new TemplateResolver([base]).resolveActors(scene.actors);
  expect(resolved.children.map((child) => child.name)).toEqual([
    'Actor',
    'Actor 2',
  ]);
  expect(store.get(source)).toEqual([]);
  store.undo(history);
  expect(store.get(['scenes'])).toEqual(project.scenes);
  store.redo(history);
  expect(
    store.get(
      group.concat('overrides', '', 'addedChildren', 'id:root', 'name'),
    ),
  ).toBe('Actor 2');
});

test('one removal of a local and an inherited child can be undone and redone', () => {
  const children = group.concat('children');
  const added = group.concat('overrides', '', 'addedChildren');
  const store = runCommand(project, (dispatch, read) => {
    dispatch(addActor(children));
    const [local] = read(added) as ActorDefinition[];
    expect(local.name).toBe('Actor 2');
    dispatch(
      prepareExplorerRemoval(read, [
        children.concat('id:' + local.id),
        children.concat('id:group/leaf'),
      ])!.remove,
    );
  });
  expect(store.get(added)).toEqual([]);
  expect(store.get(group.concat('overrides', 'leaf'))).toEqual({
    removed: true,
  });
  store.undo(history);
  expect(store.get(added)).toEqual([
    expect.objectContaining({ name: 'Actor 2' }),
  ]);
  expect(store.get(group.concat('overrides', 'leaf'))).toBeUndefined();
  store.redo(history);
  expect(store.get(added)).toEqual([]);
  expect(store.get(group.concat('overrides', 'leaf'))).toEqual({
    removed: true,
  });
});

test('undoing template deletion restores instance order and preserves independent edits', () => {
  const sibling = actor('survivor');
  const nested = { ...instance, id: 'nested' };
  const host = {
    id: 'host',
    name: 'Host',
    templateId: 'other',
    overrides: { '': { addedChildren: [sibling, nested] } },
  };
  const actors = [instance, host, { ...instance, id: 'last' }];
  const store = runCommand(
    {
      templates: [base, actor('other')],
      scenes: [{ id: 'to', name: 'To', actors }],
    },
    (dispatch, read) =>
      dispatch(
        prepareExplorerRemoval(read, [['templates', 'id:base']])!.remove,
      ),
  );

  const added = destination.concat('id:host', 'overrides', '', 'addedChildren');
  const siblingName = added.concat('id:survivor', 'name');
  expect(store.get(added)).toEqual([sibling]);
  store.dispatch({ ...setValue(siblingName, 'Edited'), scope: 'animation' });
  store.undo(history);
  expect(store.get(['templates', 'id:base'])).toEqual(base);
  expect(
    (store.get(destination) as ActorDefinition[]).map((child) => child.id),
  ).toEqual(['group', 'host', 'last']);
  expect(store.get(added)).toEqual([{ ...sibling, name: 'Edited' }, nested]);

  store.redo(history);
  expect(store.get(['templates', 'id:base'])).toBeUndefined();
  expect(store.get(added)).toEqual([{ ...sibling, name: 'Edited' }]);
});

test('deleting selected roots follows indirect variants and saved references even in stale overrides', () => {
  const ref = (id: string, templateId: string): ActorDefinition => ({
    id,
    name: id,
    templateId,
    overrides: {},
  });
  const unrelated = actor('unrelated');
  const host = {
    ...ref('host', 'unrelated'),
    overrides: {
      'missing/target': { addedChildren: [ref('nested', 'grandchild')] },
    },
  };
  const templates = [
    ref('grandchild', 'variant'),
    host,
    ref('variant', 'base'),
    base,
    unrelated,
  ];
  const actors = [
    ref('a', 'grandchild'),
    actor('local', [ref('b', 'variant')]),
    ref('c', 'host'),
  ];
  const data = { templates, scenes: [{ id: 'to', name: 'To', actors }] };
  const store = runCommand(data, (dispatch, read) => {
    const plan = prepareExplorerRemoval(read, [
      ['templates', 'id:base'],
      ['templates', 'id:variant'],
    ])!;
    expect(plan.counts).toEqual({ variants: 1, actors: 2, nested: 1 });
    const baseOnly = prepareExplorerRemoval(read, [['templates', 'id:base']])!;
    expect(baseOnly.counts).toEqual({ variants: 2, actors: 2, nested: 1 });
    dispatch(plan.remove);
  });

  expect(store.get(['templates'])).toEqual([
    { ...host, overrides: { 'missing/target': { addedChildren: [] } } },
    unrelated,
  ]);
  expect(store.get(destination)).toEqual([actor('local'), actors[2]]);
  store.undo(history);
  expect(store.get(['templates'])).toEqual(templates);
  expect(store.get(destination)).toEqual(actors);
  store.redo(history);
  const remaining = store.get(['templates']) as ActorDefinition[];
  expect(() =>
    new TemplateResolver(remaining).resolveActors(
      store.get(destination) as ActorDefinition[],
    ),
  ).not.toThrow();
});
