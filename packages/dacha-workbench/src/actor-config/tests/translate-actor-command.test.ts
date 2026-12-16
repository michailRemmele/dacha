import {
  TemplateResolver,
  type ActorDefinition,
  type ResolvedActorDefinition,
} from 'dacha';
import { createActorConfigView } from '..';

import { CREATE_IF_MISSING, DELETE_BY_PATHS } from '../../command-types';
import { createTestStore } from '../../store/tests/create-test-store';
import type { Data } from '../../store';
import { getByPath } from '../../utils/get-by-path';
import { deleteValue } from '../../view/commands/base/delete';
import { setValue } from '../../view/commands/base/set';
import { translateActorCommand } from '../translate-command';
import { ActorHierarchy } from '../../project/actors/hierarchy';

test('fields on a locally nested instance and its added component go to their saved owner', () => {
  const base: ActorDefinition = {
    id: 'base',
    name: 'Base',
    components: [],
    children: [{ id: 'leaf', name: 'Leaf', components: [], children: [] }],
  };
  const nested: ActorDefinition = {
    id: 'nested',
    name: 'Nested',
    templateId: 'base',
    overrides: {
      leaf: { addedComponents: [{ name: 'Health', config: { hp: 3 } }] },
    },
  };
  const root: ActorDefinition = {
    id: 'outer',
    name: 'Outer',
    templateId: 'base',
    overrides: { '': { addedChildren: [nested] } },
  };
  const rootPath = ['actors', 'id:outer'];
  const children = ['children', 'id:nested', 'children', 'id:nested/leaf'];
  const path = rootPath.concat(children);
  const store = createTestStore({ actors: [root] } as unknown as Data);
  const resolver = new TemplateResolver([base]);
  const edit = (component: string, field: string, value: number): void => {
    const saved = store.get(rootPath) as ActorDefinition;
    const selected = getByPath(
      resolver.resolve(saved),
      children,
    ) as ResolvedActorDefinition;
    const cmd = setValue(
      path.concat('components', 'name:' + component, 'config', field),
      value,
    );
    const commands = translateActorCommand(
      cmd,
      new ActorHierarchy(
        { kind: 'scene', id: 's' },
        [resolver.resolve(saved)],
        [saved],
        ['actors'],
      ).get('nested/leaf').owner,
      path,
      selected,
    );
    store.dispatch({ scope: 'root', commands });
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
  const template: ActorDefinition = {
    id: 'base',
    name: 'Base',
    components: [
      { name: 'KeyboardControl', config: { inputEventBindings: bindings } },
    ],
    children: [],
  };
  const actor: ActorDefinition = {
    id: 'a',
    name: 'Actor',
    templateId: 'base',
    overrides: {},
  };
  const store = createTestStore({
    actors: [actor],
    scenes: [],
    templates: [template],
  } as unknown as Data);
  const path = ['actors', 'id:a'];
  const field = [
    'components',
    'name:KeyboardControl',
    'config',
    'inputEventBindings',
  ];
  const resolve = (): ResolvedActorDefinition =>
    new TemplateResolver(store.get(['templates']) as ActorDefinition[]).resolve(
      store.get(path) as ActorDefinition,
    );

  const commands = translateActorCommand(
    deleteValue([...path, ...field, 'id:missing']),
    { declaration: actor, savedPath: path, target: '' },
    path,
    resolve(),
  );
  expect(commands).toEqual([]);
  store.dispatch({ scope: 'root', commands });
  expect(store.get([...path, 'overrides'])).toEqual({});

  const saved = store.get(path) as ActorDefinition;
  const setKey = setValue([...path, ...field, 'id:jump', 'key'], 'Space');
  const bindingEdit = translateActorCommand(
    setKey,
    { declaration: saved, savedPath: path, target: '' },
    path,
    resolve(),
  );
  store.dispatch({ scope: 'root', commands: bindingEdit });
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
  const template: ActorDefinition = {
    id: 'base',
    name: 'Base',
    children: [],
    components: [
      { name: 'Sprite', config: { opacity: 1 } },
      { name: 'Animatable', config: { states: [] } },
    ],
  };
  const actor: ActorDefinition = {
    id: 'a',
    name: 'Actor',
    templateId: 'base',
    overrides: {},
  };
  const store = createTestStore({ actors: [actor] } as unknown as Data);
  const resolver = new TemplateResolver([template]);
  const path = ['actors', 'id:a'];
  const edit = (
    scope: string,
    component: string,
    field: string,
    value: unknown,
  ): void => {
    const saved = store.get(path) as ActorDefinition;
    const cmd = setValue(
      [...path, 'components', 'name:' + component, 'config', field],
      value,
    );
    const commands = translateActorCommand(
      cmd,
      { declaration: saved, savedPath: path, target: '' },
      path,
      resolver.resolve(saved),
    );
    store.dispatch({ scope, commands });
  };

  edit('root', 'Sprite', 'opacity', 0.5);
  const close = store.openScope('modal');
  edit('modal', 'Animatable', 'states', [{ id: 'walk' }]);
  close();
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
  const base: ActorDefinition = {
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
  const root: ActorDefinition = {
    id: 'actor',
    name: 'Actor',
    templateId: 'base',
    overrides: { '': { components: { Controls: { keys: ['x', 'y', 'z'] } } } },
  };
  const store = createTestStore({ actors: [root] } as unknown as Data);
  const path = ['actors', 'id:actor'];
  const config = [...path, 'components', 'name:Controls', 'config'];
  const translated = translateActorCommand(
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
    { declaration: root, savedPath: path, target: '' },
    path,
    new TemplateResolver([base]).resolve(root),
  );
  store.dispatch({ scope: 'root', commands: translated });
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
  const root: ActorDefinition = {
    id: 'plain',
    name: 'Plain',
    components: [],
    children: [],
  };
  const path = ['actors', 'id:plain'];
  const store = createTestStore({ actors: [root] } as unknown as Data);
  const edit = setValue(
    [...path, 'components', 'name:Transform', 'config', 'rotation'],
    2,
  );
  const commands = translateActorCommand(
    edit,
    { declaration: root, savedPath: path, target: '' },
    path,
    new TemplateResolver([]).resolve(root),
  );
  store.dispatch({ scope: 'root', commands });
  expect(store.get([...path, 'components'])).toEqual([
    { name: 'Transform', config: { rotation: 2 } },
  ]);
  store.undo({ scope: 'root' });
  expect(store.get(path)).toEqual(root);
});

test('rename and undo an inherited child whose id is constructor', () => {
  const instance = {
    id: 'a',
    name: 'Instance',
    templateId: 'base',
    overrides: {},
  };
  const store = createTestStore({
    templates: [
      {
        id: 'base',
        name: 'Base',
        components: [],
        children: [
          { id: 'constructor', name: 'Leaf', components: [], children: [] },
        ],
      },
    ],
    scenes: [{ id: 's', actors: [instance] }],
  } as unknown as Data);
  const root = ['scenes', 'id:s', 'actors', 'id:a'];
  const child = [...root, 'children', 'id:a/constructor'];
  const view = createActorConfigView(
    (key) => store.get(key),
    { context: { kind: 'scene', id: 's' }, id: 'a/constructor' },
    child,
  )!;
  const name = child.concat('name');
  store.editor.execute((draft) =>
    draft.actors({ kind: 'scene', id: 's' }).rename('a/constructor', 'Renamed'),
  );
  expect(store.get(root.concat('overrides'))).toEqual({
    constructor: { name: 'Renamed' },
  });
  expect(view.get(name)).toBe('Renamed');
  store.undo({ scope: 'root' });
  expect(store.get(root)).toEqual(instance);
  expect(view.get(name)).toBe('Leaf');
});

test('mixed bulk deletion prepares each override once and restores project and actor data together', () => {
  const base: ActorDefinition = {
    id: 'base',
    name: 'Base',
    children: [],
    components: [
      {
        name: 'Controls',
        config: { keys: ['a', 'b'], buttons: ['left', 'right'] },
      },
      { name: 'Health', config: { hp: 3 } },
    ],
  };
  const root: ActorDefinition = {
    id: 'a',
    name: 'A',
    templateId: 'base',
    overrides: {},
  };
  const path = ['actors', 'id:a'];
  const selected = new TemplateResolver([base]).resolve(root);
  const fields = path.concat('components', 'name:Controls', 'config');
  const data = { actors: [root], projectValue: 1 };
  const store = createTestStore(data as unknown as Data);
  const commands = translateActorCommand(
    {
      command: DELETE_BY_PATHS,
      options: {
        paths: [
          fields.concat('keys', '0'),
          fields.concat('buttons', '0'),
          path.concat('components', 'name:Health'),
          ['projectValue'],
        ],
      },
    },
    { declaration: root, savedPath: path, target: '' },
    path,
    selected,
  );
  const preparations = commands
    .filter((cmd) => cmd.command === CREATE_IF_MISSING)
    .map((cmd) => JSON.stringify((cmd.options as { path: string[] }).path));
  expect(new Set(preparations).size).toBe(preparations.length);
  (
    selected.components.find((component) => component.name === 'Controls')!
      .config.keys as string[]
  ).push('later');
  store.dispatch({ scope: 'root', commands });
  const expected = {
    '': {
      removedComponents: ['Health'],
      components: { Controls: { keys: ['b'], buttons: ['right'] } },
    },
  };
  expect(store.get(path.concat('overrides'))).toEqual(expected);
  expect(store.get(['projectValue'])).toBeUndefined();
  store.undo({ scope: 'root' });
  expect(store.get([])).toEqual({ actors: [root], projectValue: 1 });
  store.redo({ scope: 'root' });
  expect(store.get(path.concat('overrides'))).toEqual(expected);
});

test('an unchanged local field and an unchanged inherited field both preserve history', () => {
  const base: ActorDefinition = {
    id: 'base',
    name: 'Base',
    components: [{ name: 'Health', config: { hp: 3 } }],
    children: [],
  };
  const instance: ActorDefinition = {
    id: 'a',
    name: 'A',
    templateId: 'base',
    overrides: {},
  };
  const resolver = new TemplateResolver([base]);
  for (const root of [base, instance]) {
    const path = ['actors', 'id:' + root.id];
    const command = setValue(
      path.concat('components', 'name:Health', 'config', 'hp'),
      3,
    );
    expect(
      translateActorCommand(
        command,
        { declaration: root, savedPath: path, target: '' },
        path,
        resolver.resolve(root),
      ),
    ).toEqual([]);
  }
});
