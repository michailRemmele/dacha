import {
  DefineComponent,
  DefineBehavior,
  getSchema,
  ReferenceWalker,
  type ActorDefinition,
  type InlineActorDefinition,
  type Field,
} from 'dacha';

import type { Editor } from '..';
import type { ExplorerRef } from '../../project';
import { getTransformConfig } from '../../utils/get-transform-config';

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

const classes = [Link, Aim];
const schemas = classes.map((value) => getSchema(value)!);
const walker = new ReferenceWalker(classes);

const lookup = (kind: string, name: string): Field[] | undefined =>
  schemas.find((schema) => schema.kind === kind && schema.name === name)
    ?.fields;

const references = { walker, lookup };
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
  createTestEditor({
    templates: [light, { ...plain('existing'), name: 'Enemy' }],
    scenes: [
      { id: from.id, name: 'First', actors },
      { id: to.id, name: 'Second', actors: [weapon] },
    ],
  });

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
      editor.execute((draft) =>
        draft.templates.createFromActor(selection, references),
      ),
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

    editor.execute((draft) =>
      draft.templates.createFromActor([enemy], references),
    );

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

test('a fresh instance keeps script settings and starts without scene targets', () => {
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
    scripts: [script(['enemy', 'observer'], ['sword'])],
  };
  const editor = setup([
    { ...source, components: [...source.components, { name: 'Link', config }] },
    plain('observer'),
  ]);

  editor.execute((draft) =>
    draft.templates.createFromActor([enemy], references),
  );

  const project = editor.getSnapshot();
  const placement = project.scenes.get(from.id).actors[0];
  const local = placement.overrides?.['']?.components?.Link;
  expect(local).toEqual({
    target: 'enemy/sword',
    targets: ['observer'],
    scripts: [script(['enemy', 'observer'], ['enemy/sword'])],
  });

  const other = project.resolveInstance(placement.templateId!, 'other');
  expect(other.children[0].id).toBe('other/sword');
  expect(other.components[1].config).toEqual({
    target: '',
    targets: [],
    label: 'sword',
    scripts: [script([], [])],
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
  const editor = createTestEditor({
    templates: [base],
    scenes: [
      {
        id: from.id,
        name: 'First',
        actors: [{ ...source, children: [weapon, torch] }, observer],
      },
      { id: to.id, name: 'Second', actors: [weapon, observer] },
    ],
  });
  const original = editor.getSnapshot();

  editor.execute((draft) =>
    draft.templates.createFromActor([enemy], references),
  );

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
  expect(
    walker.collect(
      {
        templates: structuredClone(project.templates.all) as ActorDefinition[],
      },
      'actor',
    ),
  ).toEqual(new Set());
  expectHistoryRoundTrip(editor, [original, project]);
});

test('a hidden addition and a replaced component cannot steal a live target', () => {
  const hidden = plain('observer');
  const replacement = { name: 'Link', config: { target: 'observer' } };
  const torch = instance('torch', 'light', {
    '': {
      components: { Link: { target: 'sword' } },
      addedComponents: [replacement],
    },
    flame: { removed: true, addedChildren: [hidden] },
  });
  const editor = setup([
    { ...source, children: [weapon, torch] },
    {
      id: 'observer',
      name: 'Observer',
      children: [],
      components: [replacement],
    },
  ]);

  editor.execute((draft) =>
    draft.templates.createFromActor([enemy], references),
  );
  const result = editor.getSnapshot();
  const local = result.scenes.get(from.id).actors[0].overrides?.torch;
  expect(local?.components?.Link.target).toBe('enemy/sword');
  expect(local?.addedComponents).toEqual([replacement]);
  const tree = result.actors(from);
  expect(tree.get('enemy/torch').actor.components).toContainEqual(replacement);
  expect(tree.get('observer').actor.components).toContainEqual(replacement);
});
