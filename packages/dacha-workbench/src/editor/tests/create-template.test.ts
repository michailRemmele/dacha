import {
  DefineComponent,
  DefineBehavior,
  type ActorDefinition,
  type InlineActorDefinition,
} from 'dacha';

import type { Editor } from '..';
import type { ExplorerRef } from '../../project';
import { getTransformConfig } from '../../utils/get-transform-config';

import { createTestSchemas } from './create-test-schemas';
import { createTestEditor } from './create-test-editor';
import { expectHistoryRoundTrip } from './expect-history';
import {
  actor,
  from,
  instance,
  plain,
  template,
  to,
} from './hierarchy-fixture';

@DefineComponent({
  name: 'Link',
  fields: [
    { name: 'target', type: 'actor' },
    { name: 'targets', type: 'actor', multiple: true },
    { name: 'label', type: 'string' },
    { name: 'scripts', type: 'script', kind: 'behavior', multiple: true },
  ],
})
class Link {}

@DefineBehavior({
  name: 'Aim',
  fields: [
    { name: 'targets', type: 'actor', multiple: true },
    { name: 'speed', type: 'number' },
    { name: 'follow', type: 'script', kind: 'behavior' },
  ],
})
class Aim {}

const projectSchemas = createTestSchemas({ Link, Aim });
const enemy = actor(from, 'enemy');
const sword = actor(from, 'sword');
const offset = { x: 15, y: -3 };
const weapon = {
  id: 'sword',
  name: 'Sword',
  children: [],
  components: [
    getTransformConfig({
      offset: { x: 2, y: 1 },
      rotation: 0,
      scale: { x: 1, y: 1 },
    }),
  ],
};
const source: InlineActorDefinition = {
  id: 'enemy',
  name: 'Enemy',
  components: [
    getTransformConfig({ offset, rotation: 40, scale: { x: 2, y: 3 } }),
  ],
  children: [
    weapon,
    instance('torch', 'light', {
      flame: { name: 'Fire', addedChildren: [plain('spark')] },
    }),
  ],
};
const light = plain('light', [plain('flame')]);
const before = plain('before');
const after = instance('after', 'light');
const children = [before, source, after];

const setup = (actors: ActorDefinition[]): Editor =>
  createTestEditor(
    {
      templates: [light, { ...plain('existing'), name: 'Enemy' }],
      scenes: [
        { id: from.id, name: 'First', actors },
        { id: to.id, name: 'Second', actors: [weapon] },
      ],
    },
    projectSchemas,
  );

test('only one inline actor in a scene can become a template', () => {
  const editor = setup(children);
  const original = editor.getSnapshot();
  const definition = template('light');
  const invalid: ExplorerRef[][] = [
    [],
    [enemy, sword],
    [from],
    [definition],
    [actor(definition, 'light/flame')],
    [actor(from, 'torch')],
    [actor(from, 'torch/flame')],
    [actor(from, 'after')],
    [actor(from, 'missing')],
  ];

  for (const selection of invalid) {
    expect(original.canCreateTemplateFrom(selection)).toBe(false);
    expect(() =>
      editor.execute((draft) => draft.templates.createFromActor(selection)),
    ).toThrow();
  }

  expect(editor.getSnapshot()).toBe(original);
  expect(original.canCreateTemplateFrom([enemy])).toBe(true);
  expect(original.canCreateTemplateFrom([sword])).toBe(true);
});

test.each([
  { parent: 'group', root: plain('group', children) },
  {
    parent: 'host/flame',
    root: instance('host', 'light', {
      flame: { addedChildren: children },
    }),
  },
])(
  'keeps the branch in place under $parent and preserves nested instances',
  ({ root, parent }) => {
    const editor = setup([root]);
    const original = editor.getSnapshot();

    editor.execute((draft) => draft.templates.createFromActor([enemy]));

    const result = editor.getSnapshot();
    const tree = result.actors(from);
    const created = result.templates.all.at(-1)!;
    expect(created.name).toBe('Enemy 2');
    expect(created.children).toEqual(source.children);
    expect(created.components).toEqual([
      getTransformConfig({
        offset: { x: 0, y: 0 },
        rotation: 40,
        scale: { x: 2, y: 3 },
      }),
    ]);
    expect(tree.get(parent).actor.children.map(({ id }) => id)).toEqual([
      'before',
      'enemy',
      'after',
    ]);
    expect(tree.get('enemy').owner.declaration).toEqual({
      id: 'enemy',
      name: 'Enemy',
      templateId: created.id,
      overrides: { '': { components: { Transform: { offset } } } },
    });
    expect(tree.get('enemy').actor.components).toEqual(source.components);
    expect(tree.get('enemy/sword').actor.components).toEqual(weapon.components);
    expect(tree.get('enemy/torch/flame').actor.name).toBe('Fire');
    expect(tree.get('enemy/spark').parentId).toBe('enemy/torch/flame');
    expectHistoryRoundTrip(editor, [original, result]);
  },
);

test('only fields with external targets stay local, including mixed nested scripts', () => {
  const script = (targets: string[], nested: string[]): object => ({
    id: 'one',
    name: 'Aim',
    options: {
      targets,
      speed: 2,
      follow: { name: 'Aim', options: { targets: nested, speed: 5 } },
    },
  });

  const config = {
    target: 'sword',
    targets: ['observer'],
    label: 'sword',
    scripts: [script(['enemy', 'observer', 'sword', 'enemy'], ['sword'])],
  };
  const editor = setup([
    { ...source, components: [...source.components, { name: 'Link', config }] },
    plain('observer'),
  ]);

  editor.execute((draft) => draft.templates.createFromActor([enemy]));

  const project = editor.getSnapshot();
  const placement = project.scenes.get(from.id).actors[0];
  const local = placement.overrides?.['']?.components?.Link;
  expect(local).toEqual({
    targets: ['observer'],
    scripts: [
      script(['enemy', 'observer', 'enemy/sword', 'enemy'], ['enemy/sword']),
    ],
  });

  const other = project.resolveInstance(placement.templateId!, 'other');
  expect(other.children[0].id).toBe('other/sword');
  expect(other.components[1].config).toEqual({
    target: 'other/sword',
    targets: [],
    label: 'sword',
    scripts: [script(['other', 'other/sword', 'other'], ['other/sword'])],
  });
});

test('redirects references across nested overrides and additions only in the source scene', () => {
  const links = {
    target: 'torch/flame',
    targets: ['enemy', 'sword', 'spark', 'torch', 'observer'],
    label: 'sword',
  };
  const linked = { name: 'Link', config: links };
  const torch = instance('torch', 'light', {
    '': { addedComponents: [linked] },
    flame: {
      components: { Link: { target: 'sword' } },
      addedChildren: [
        {
          id: 'spark',
          name: 'Spark',
          components: [structuredClone(linked)],
          children: [],
        },
      ],
    },
  });
  const observer = instance('observer', 'light', {
    flame: { components: { Link: links } },
    missing: { addedComponents: [linked] },
  });
  const base = plain('light', [
    {
      id: 'flame',
      name: 'Flame',
      children: [],
      components: [{ name: 'Link', config: { target: '' } }],
    },
  ]);
  const editor = createTestEditor(
    {
      templates: [base],
      scenes: [
        {
          id: from.id,
          name: 'First',
          actors: [{ ...source, children: [weapon, torch] }, observer],
        },
        { id: to.id, name: 'Second', actors: [weapon, observer] },
      ],
    },
    projectSchemas,
  );
  const original = editor.getSnapshot();

  editor.execute((draft) => draft.templates.createFromActor([enemy]));

  const project = editor.getSnapshot();
  const tree = project.actors(from);
  const updated = {
    target: 'enemy/torch/flame',
    targets: ['enemy', 'enemy/sword', 'enemy/spark', 'enemy/torch', 'observer'],
    label: 'sword',
  };

  for (const id of ['enemy/torch', 'enemy/spark', 'observer/flame']) {
    expect(tree.get(id).actor.components).toContainEqual({
      name: 'Link',
      config: updated,
    });
  }

  expect(tree.get('enemy/torch/flame').actor.components[0].config.target).toBe(
    'enemy/sword',
  );
  const saved = project.scenes.get(from.id).actors[1];
  expect(saved.overrides?.missing?.addedComponents?.[0].config).toEqual(
    updated,
  );
  expect(project.scenes.get(to.id)).toBe(original.scenes.get(to.id));
  const id = project.templates.all.at(-1)!.id;
  expect(
    projectSchemas.walker.collect(
      {
        templates: structuredClone(project.templates.all) as ActorDefinition[],
      },
      'actor',
    ),
  ).toEqual(
    new Set([
      id,
      id + '/sword',
      id + '/spark',
      id + '/torch',
      id + '/torch/flame',
    ]),
  );
  expectHistoryRoundTrip(editor, [original, project]);
});

test('a replacement keeps its external target separate from the inherited component', () => {
  const replacement = { name: 'Link', config: { target: 'observer' } };
  const torch = instance('torch', 'light', {
    '': {
      components: { Link: { target: 'sword' } },
      removedComponents: ['Link'],
      addedComponents: [replacement],
    },
  });
  const editor = createTestEditor(
    {
      templates: [
        {
          id: 'light',
          name: 'Light',
          children: [],
          components: [{ name: 'Link', config: { target: '' } }],
        },
      ],
      scenes: [
        {
          id: from.id,
          name: 'First',
          actors: [{ ...source, children: [weapon, torch] }, plain('observer')],
        },
      ],
    },
    projectSchemas,
  );

  editor.execute((draft) => draft.templates.createFromActor([enemy]));

  const result = editor.getSnapshot();
  const definition = result.templates.all.at(-1)!;
  const nested = definition.children![1].overrides!['']!;
  expect(nested.components!.Link.target).toBe(definition.id + '/sword');
  expect(nested.addedComponents![0].config.target).toBe('');
  expect(
    result.actors(from).get('enemy/torch').actor.components,
  ).toContainEqual(replacement);
});

test('hiding or deleting a target keeps its link through restore and undo', () => {
  const component = { name: 'Link', config: { target: 'sword' } };
  const editor = setup([{ ...source, components: [component] }]);
  editor.execute((draft) => draft.templates.createFromActor([enemy]));
  const placed = editor.getSnapshot();
  const id = placed.templates.all.at(-1)!.id;
  const checkLink = (visible: boolean): void => {
    const tree = editor.getSnapshot().actors(from);
    expect(tree.get('enemy').actor.components[0].config.target).toBe(
      'enemy/sword',
    );
    expect(tree.find('enemy/sword') !== undefined).toBe(visible);
  };

  editor.execute((draft) => draft.remove([actor(from, 'enemy/sword')]));
  checkLink(false);
  editor.execute((draft) =>
    draft.actors(from).restore('enemy', ['enemy/sword']),
  );
  checkLink(true);
  editor.execute((draft) => draft.remove([actor(template(id), id + '/sword')]));
  checkLink(false);
  editor.undo();
  checkLink(true);
});
