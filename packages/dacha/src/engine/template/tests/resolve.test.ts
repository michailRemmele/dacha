import { ActorCreator } from '../../actor/actor-creator';
import type { TemplatedActorDefinition, TemplateDefinition } from '../../types';
import { Templates } from '../templates';
import { TemplateResolver, type ResolvedActorDefinition } from '../resolve';

import fixture from '../../../../../../tests/fixtures/template-overrides.json';

const templates: TemplateDefinition[] = fixture.templates;
const [first, second]: TemplatedActorDefinition[] = fixture.scenes[0].actors;

const findActor = (
  root: ResolvedActorDefinition,
  id: string,
): ResolvedActorDefinition | undefined => {
  if (root.id === id) {
    return root;
  }
  for (const child of root.children) {
    const found = findActor(child, id);
    if (found) {
      return found;
    }
  }
};

const getActor = (
  root: ResolvedActorDefinition,
  id: string,
): ResolvedActorDefinition => {
  const found = findActor(root, id);
  if (!found) {
    throw new Error(`Could not find actor "${id}"`);
  }
  return found;
};

const makeInstance = (
  templateId: string,
  overrides: TemplatedActorDefinition['overrides'] = {},
): TemplatedActorDefinition => ({
  id: 'instance',
  name: 'Instance',
  templateId,
  overrides,
});

describe('TemplateResolver', () => {
  it('applies nested, variant and scene changes in order', () => {
    const resolver = new TemplateResolver(templates);
    const base = resolver.resolve(makeInstance('house'));
    const instance = resolver.resolve(first);
    const other = resolver.resolve(second);

    expect(getActor(base, 'instance/n-torch/n-fire').components).toMatchObject([
      { name: 'Sprite', config: { color: '#0000ff' } },
      { name: 'AudioSource' },
      { name: 'Transform' },
    ]);
    expect(findActor(base, 'instance/n-torch/n-smoke')).toBeDefined();
    expect(instance).toMatchObject({
      name: 'First house',
      templateId: 'lit-house',
    });
    expect(getActor(instance, 'house-1/n-torch')).toMatchObject({
      templateId: 'torch',
    });
    const fire = getActor(instance, 'house-1/n-torch/n-fire');
    expect(fire).toMatchObject({
      name: 'Variant flame',
      components: [
        { name: 'Sprite', config: { color: '#00ff00' } },
        { name: 'Transform' },
      ],
    });
    expect(fire.templateId).toBeUndefined();
    expect(findActor(instance, 'house-1/n-torch/n-smoke')).toBeUndefined();
    expect(getActor(other, 'house-2/n-torch/n-fire').components).toMatchObject([
      { name: 'Sprite', config: { color: '#ff0000' } },
      { name: 'Transform' },
    ]);
    expect(
      getActor(instance, 'house-1/n-side-torch/n-fire').components[0].config,
    ).toHaveProperty('opacity', 0.5);
    expect(
      getActor(other, 'house-2/n-side-torch/n-fire').components[0].config,
    ).not.toHaveProperty('opacity');
    expect(fire.children.map(({ id }) => id)).toEqual([
      'house-1/n-side-torch',
      'scene-torch',
    ]);
    expect(getActor(instance, 'scene-torch/n-fire').name).toBe('Flame');
    expect(resolver.resolve(first)).toEqual(instance);
  });

  it('keeps the ID and override target when a child moves between plain parents', () => {
    const movedTemplates = structuredClone(templates);
    const torch = movedTemplates.find(({ id }) => id === 'torch')!;
    const [burner] = torch.children!;
    const fire = burner.children!.pop()!;
    torch.children!.push(fire);

    const instance = new TemplateResolver(movedTemplates).resolve(first);
    const nested = getActor(instance, 'house-1/n-torch');
    expect(nested.children).toContainEqual(
      expect.objectContaining({
        id: 'house-1/n-torch/n-fire',
        name: 'Variant flame',
      }),
    );
    expect(
      nested.children.some(({ id }) => id === 'house-1/n-torch/n-smoke'),
    ).toBe(false);
  });

  it('replaces whole field values, removes components and appends replacements', () => {
    const resolver = new TemplateResolver(templates);
    const instance = resolver.resolve(
      makeInstance('torch', {
        '': { name: 'Ignored root name' },
        'n-fire': {
          components: { Sprite: { sortOffset: { x: 1 }, 'literal.field': 2 } },
          removedComponents: ['AudioSource'],
        },
      }),
    );

    expect(instance.name).toBe('Instance');
    expect(getActor(instance, 'instance/n-fire').components).toEqual([
      { name: 'Sprite', config: { sortOffset: { x: 1 }, 'literal.field': 2 } },
      expect.objectContaining({ name: 'Transform' }),
    ]);

    const replaced = resolver.resolve(
      makeInstance('torch', {
        'n-fire': {
          components: { Sprite: { color: '#ff0000' } },
          addedComponents: [
            { name: 'Sprite', config: { texture: 'new-texture' } },
            { name: 'Transform', config: {} },
          ],
        },
      }),
    );

    expect(getActor(replaced, 'instance/n-fire').components).toEqual([
      { name: 'AudioSource', config: {} },
      { name: 'Sprite', config: { texture: 'new-texture' } },
      expect.objectContaining({ name: 'Transform' }),
    ]);
  });

  it('ignores stale paths and components and keeps the original data intact', () => {
    const actor = makeInstance('lit-house', {
      'n-torch/n-smoke': { name: 'Still removed' },
      'n-torch/n-fire': { components: { AudioSource: { volume: 0.5 } } },
    });
    const original = structuredClone(actor);
    const resolver = new TemplateResolver(templates);
    const resolved = resolver.resolve(actor);

    expect(resolved).toEqual(resolver.resolve(makeInstance('lit-house')));
    const fire = getActor(resolved, 'instance/n-torch/n-fire');
    const sortOffset = fire.components[0].config.sortOffset as { x: number };
    sortOffset.x = 5;
    expect(resolver.resolve(actor)).toEqual(
      resolver.resolve(makeInstance('lit-house')),
    );
    expect(
      getActor(resolver.resolve(actor), fire.id).components[0].config
        .sortOffset,
    ).toEqual({ x: 0, y: 0 });
    expect(actor).toEqual(original);
  });

  it('isolates component data between sibling instances in one tree', () => {
    const [root] = new TemplateResolver(templates).resolveActors([
      {
        id: 'room',
        name: 'Room',
        components: [],
        children: [
          { ...makeInstance('torch'), id: 'left' },
          { ...makeInstance('torch'), id: 'right' },
        ],
      },
    ]);
    const offset = (id: string): { x: number } =>
      getActor(root, id).components[0].config.sortOffset as { x: number };
    offset('left/n-fire').x = 9;
    expect(offset('right/n-fire').x).toBe(0);
  });

  it('rejects a collision between a variant addition and an inherited child', () => {
    const variant = {
      ...makeInstance('torch', {
        '': {
          addedChildren: [
            {
              id: 'n-fire',
              name: 'Another flame',
              components: [],
              children: [],
            },
          ],
        },
      }),
      id: 'variant',
    };
    expect(() => new TemplateResolver([...templates, variant])).toThrow(
      'Duplicate resolved actor ID "variant/n-fire"',
    );
  });

  it('rejects duplicate scene actor IDs and reserved source IDs', () => {
    const resolver = new TemplateResolver(templates);
    expect(() => resolver.resolveActors([first, first])).toThrow(
      'Duplicate resolved actor ID "house-1"',
    );
    for (const id of ['', 'a/b']) {
      expect(() => resolver.resolveActors([{ ...first, id }])).toThrow(
        'Invalid source actor ID',
      );
    }
    expect(() =>
      resolver.resolve(
        makeInstance('torch', { '': { removedComponents: ['Transform'] } }),
      ),
    ).toThrow('Cannot remove Transform');
  });

  it('reports cycles through variants and added nested instances, even when unused', () => {
    const a = { ...makeInstance('b'), id: 'a' };
    const b = {
      ...makeInstance('torch', { '': { addedChildren: [makeInstance('a')] } }),
      id: 'b',
    };
    expect(() => new TemplateResolver([...templates, a, b])).toThrow(
      'Template cycle: a -> b -> a',
    );
  });

  it('replaces the full graph atomically and invalidates the resolved templates', () => {
    const registry = new Templates(new ActorCreator([]), templates);
    const before = registry.resolve('lit-house');
    expect(() => registry.replaceAll([makeInstance('missing')])).toThrow(
      'missing template',
    );
    expect(registry.resolve('lit-house')).toEqual(before);
    registry.replaceAll([
      { id: 'lit-house', name: 'Empty house', children: [], components: [] },
    ]);
    expect(registry.resolve('lit-house').children).toEqual([]);
    expect(registry.has('house')).toBe(false);
  });

  it('reports a missing template and the actor that refers to it', () => {
    const resolver = new TemplateResolver(templates);
    expect(() => resolver.resolve(makeInstance('missing'))).toThrow(
      'Actor "instance" references missing template "missing"',
    );
    expect(() => new TemplateResolver([makeInstance('missing')])).toThrow(
      'Actor "instance" references missing template "missing"',
    );
  });
});
