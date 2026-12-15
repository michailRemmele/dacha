import { createTestStore } from '../../../store/tests/create-test-store';
import {
  ReferenceWalker,
  TemplateResolver,
  type ActorDefinition,
  type SceneDefinition,
} from 'dacha';
import { ROOT_SCOPE } from '../../../consts/scopes';
import { moveByPaths } from '../scenes/move-by-paths';
import { setValue } from '../base/set';
import { addActor } from '../scenes/add-actor';
import {
  prepareExplorerRemoval,
  removeSceneSelection,
} from '../remove-explorer-nodes';
import { executeThunk } from '../../hooks/use-commander/execute-thunk';
import type { CommandContext } from '../../hooks/use-commander';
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
  });
  executeThunk(
    store,
    ROOT_SCOPE,
    moveByPaths([source.concat('id:root')], destination),
    {} as CommandContext,
  );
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
  const store = runCommand(project, addActor(children));
  const read = (path: string[]): unknown => store.get(path);
  const [local] = read(added) as ActorDefinition[];
  expect(local.name).toBe('Actor 2');
  const removal = prepareExplorerRemoval(read, [
    children.concat('id:' + local.id),
    children.concat('id:group/leaf'),
  ])!;
  executeThunk(store, ROOT_SCOPE, removal.remove, {} as CommandContext);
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
  const close = store.openScope('animation');
  store.dispatch({ ...setValue(siblingName, 'Edited'), scope: 'animation' });
  close();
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

test('undoing a real move returns the current actor after a modal edit', () => {
  const root = source.concat('id:root');
  const moved = group.concat('overrides', '', 'addedChildren', 'id:root');
  const data: { scenes: SceneDefinition[]; templates: ActorDefinition[] } =
    structuredClone(project);
  data.scenes[0].actors[0].components!.push({
    name: 'Animatable',
    config: { states: [] },
  });
  const store = runCommand(data, moveByPaths([root], group.concat('children')));
  const field = ['components', 'name:Animatable', 'config', 'states'];
  const close = store.openScope('modal');
  store.dispatch({
    ...setValue(moved.concat(field), [{ id: 'walk' }]),
    scope: 'modal',
  });
  close();
  store.editor.undo();
  expect(store.get(root.concat(field))).toEqual([{ id: 'walk' }]);
  expect(store.get(group.concat('overrides'))).toEqual({});
  store.editor.redo();
  expect(store.get(moved.concat(field))).toEqual([{ id: 'walk' }]);
});

test('removing the start scene and an actor in another scene is one undo step', () => {
  const initial = { ...project, startSceneId: 'from' };
  const store = createTestStore(initial);
  removeSceneSelection(
    store,
    [['scenes', 'id:from'], group],
    new ReferenceWalker([]),
  );
  expect(store.get(['startSceneId'])).toBeNull();
  expect(store.get(destination)).toEqual([]);
  store.undo(history);
  expect(store.get([])).toEqual(initial);
  store.redo(history);
  expect(store.get(['startSceneId'])).toBeNull();
  expect(store.get(destination)).toEqual([]);
});
