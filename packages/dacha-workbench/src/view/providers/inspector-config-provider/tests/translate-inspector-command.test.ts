import {
  TemplateResolver,
  type ActorConfig,
  type ResolvedActorConfig,
} from 'dacha';
import { DELETE_BY_PATHS } from '../../../../command-types';
import { CommanderStore } from '../../../../store';
import type { Data } from '../../../../store';
import { getByPath } from '../../../../utils/get-by-path';
import { deleteValue } from '../../../commands/base/delete';
import { setValue } from '../../../commands/base/set';
import { translateInspectorCommand } from '../translate-inspector-command';

test('fields on a locally nested instance and its added component go to their saved owner', () => {
  const base: ActorConfig = {
    id: 'base',
    name: 'Base',
    components: [],
    children: [{ id: 'leaf', name: 'Leaf', components: [], children: [] }],
  };
  const nested: ActorConfig = {
    id: 'nested',
    name: 'Nested',
    templateId: 'base',
    overrides: {
      leaf: { addedComponents: [{ name: 'Health', config: { hp: 3 } }] },
    },
  };
  const root: ActorConfig = {
    id: 'outer',
    name: 'Outer',
    templateId: 'base',
    overrides: { '': { addedChildren: [nested] } },
  };
  const rootPath = ['templates', 'id:outer'];
  const children = ['children', 'id:nested', 'children', 'id:nested/leaf'];
  const path = rootPath.concat(children);
  const store = new CommanderStore({ templates: [root] } as unknown as Data);
  const resolver = new TemplateResolver([base]);
  const edit = (component: string, field: string, value: number): void => {
    const saved = store.get(rootPath) as ActorConfig;
    const selected = getByPath(
      resolver.resolve(saved),
      children,
    ) as ResolvedActorConfig;
    const cmd = setValue(
      path.concat('components', 'name:' + component, 'config', field),
      value,
    );
    const commands = translateInspectorCommand(cmd, saved, rootPath, path, selected);
    for (const command of commands)
      store.dispatch({ ...command, scope: 'root' });
  };
  edit('Transform', 'rotation', 2);
  edit('Health', 'hp', 4);
  expect(
    store.get([
      ...rootPath,
      'overrides',
      '',
      'addedChildren',
      'id:nested',
      'overrides',
    ]),
  ).toEqual({
    leaf: {
      components: { Transform: { rotation: 2 } },
      addedComponents: [{ name: 'Health', config: { hp: 4 } }],
    },
  });
  store.undo({ scope: 'root' });
  store.undo({ scope: 'root' });
  expect(store.get(rootPath)).toEqual(root);
});

test('a missing binding and undo of a new binding property both preserve inheritance', () => {
  const bindings = [{ id: 'jump' }];
  const template: ActorConfig = {
    id: 'base',
    name: 'Base',
    components: [
      { name: 'KeyboardControl', config: { inputEventBindings: bindings } },
    ],
    children: [],
  };
  const actor: ActorConfig = {
    id: 'a',
    name: 'Actor',
    templateId: 'base',
    overrides: {},
  };
  const store = new CommanderStore({
    actors: [actor],
    templates: [template],
  } as unknown as Data);
  const path = ['actors', 'id:a'];
  const field = [
    'components',
    'name:KeyboardControl',
    'config',
    'inputEventBindings',
  ];
  const resolve = (): ResolvedActorConfig =>
    new TemplateResolver(store.get(['templates']) as ActorConfig[]).resolve(
      store.get(path) as ActorConfig,
    );

  const commands = translateInspectorCommand(
    deleteValue([...path, ...field, 'id:missing']),
    actor,
    path,
    path,
    resolve(),
  );
  expect(commands).toEqual([]);
  for (const command of commands) store.dispatch({ ...command, scope: 'root' });
  expect(store.get([...path, 'overrides'])).toEqual({});

  const saved = store.get(path) as ActorConfig;
  const setKey = setValue([...path, ...field, 'id:jump', 'key'], 'Space');
  for (const edit of translateInspectorCommand(
    setKey,
    saved,
    path,
    path,
    resolve(),
  )) {
    store.dispatch({ ...edit, scope: 'root' });
  }
  expect(getByPath(resolve(), field)).toEqual([{ id: 'jump', key: 'Space' }]);
  store.undo({ scope: 'root' });
  expect(store.get([...path, 'overrides'])).toStrictEqual({});

  const updated = [...bindings, { id: 'run' }];
  store.dispatch({
    ...setValue(['templates', 'id:base', ...field], updated),
    scope: 'root',
  });
  expect(getByPath(resolve(), field)).toEqual(updated);
});

test('undo and redo of an inherited field preserve animation edits from the modal scope', () => {
  const template: ActorConfig = {
    id: 'base',
    name: 'Base',
    children: [],
    components: [
      { name: 'Sprite', config: { opacity: 1 } },
      { name: 'Animatable', config: { states: [] } },
    ],
  };
  const actor: ActorConfig = {
    id: 'a',
    name: 'Actor',
    templateId: 'base',
    overrides: {},
  };
  const store = new CommanderStore({ actors: [actor] } as unknown as Data);
  const resolver = new TemplateResolver([template]);
  const path = ['actors', 'id:a'];
  const edit = (
    scope: string,
    component: string,
    field: string,
    value: unknown,
  ): void => {
    const saved = store.get(path) as ActorConfig;
    const cmd = setValue(
      [...path, 'components', 'name:' + component, 'config', field],
      value,
    );
    const commands = translateInspectorCommand(
      cmd,
      saved,
      path,
      path,
      resolver.resolve(saved),
    );
    for (const command of commands) store.dispatch({ ...command, scope });
  };

  edit('root', 'Sprite', 'opacity', 0.5);
  edit('modal', 'Animatable', 'states', [{ id: 'walk' }]);
  store.clear({ scope: 'modal' });
  const animation = { states: [{ id: 'walk' }] };
  store.undo({ scope: 'root' });
  expect(store.get([...path, 'overrides'])).toEqual({
    '': { components: { Animatable: animation } },
  });
  store.redo({ scope: 'root' });
  expect(store.get([...path, 'overrides'])).toEqual({
    '': { components: { Sprite: { opacity: 0.5 }, Animatable: animation } },
  });
});

test('one bulk edit restores an existing field override and removes a newly created one', () => {
  const component = 'Controls';
  const base: ActorConfig = {
    id: 'base',
    name: 'Base',
    children: [],
    components: [
      {
        name: component,
        config: { keys: ['a', 'b', 'c'], buttons: ['left', 'right'] },
      },
    ],
  };
  const root: ActorConfig = {
    id: 'actor',
    name: 'Actor',
    templateId: 'base',
    overrides: { '': { components: { Controls: { keys: ['x', 'y', 'z'] } } } },
  };
  const store = new CommanderStore({ actors: [root] } as unknown as Data);
  const path = ['actors', 'id:actor'];
  const config = [...path, 'components', 'name:Controls', 'config'];
  const translated = translateInspectorCommand(
    {
      command: DELETE_BY_PATHS,
      options: {
        paths: [
          config.concat('keys', '2'),
          config.concat('keys', '0'),
          config.concat('buttons', '0'),
        ],
      },
    },
    root,
    path,
    path,
    new TemplateResolver([base]).resolve(root),
  );
  for (const command of translated)
    store.dispatch({ ...command, scope: 'root' });
  const expected = {
    '': { components: { Controls: { keys: ['y'], buttons: ['right'] } } },
  };
  expect(store.get([...path, 'overrides'])).toEqual(expected);
  store.undo({ scope: 'root' });
  expect(store.get(path)).toEqual(root);
  store.redo({ scope: 'root' });
  expect(store.get([...path, 'overrides'])).toEqual(expected);
});

test('undo removes a Transform created by editing an implicit default on a plain actor', () => {
  const root: ActorConfig = {
    id: 'plain',
    name: 'Plain',
    components: [],
    children: [],
  };
  const path = ['actors', 'id:plain'];
  const store = new CommanderStore({ actors: [root] } as unknown as Data);
  const edit = setValue(
    [...path, 'components', 'name:Transform', 'config', 'rotation'],
    2,
  );
  const commands = translateInspectorCommand(
    edit,
    root,
    path,
    path,
    new TemplateResolver([]).resolve(root),
  );
  for (const command of commands) store.dispatch({ ...command, scope: 'root' });
  expect(store.get([...path, 'components'])).toEqual([
    { name: 'Transform', config: { rotation: 2 } },
  ]);
  store.undo({ scope: 'root' });
  expect(store.get(path)).toEqual(root);
});
