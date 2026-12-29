import { DefineComponent, DefineBehavior } from '../../decorators';
import { ReferenceWalker } from '../../reference';
import type { TemplateDefinition, Overrides } from '../../types';
import { TemplateResolver, type ResolvedActorDefinition } from '../resolve';
import { Behaviors } from '../../../contrib/components/behaviors';

@DefineComponent({
  name: 'Link',
  fields: [
    { name: 'target', type: 'actor' },
    { name: 'label', type: 'string' },
  ],
})
class Link {}

@DefineBehavior({
  name: 'Play',
  fields: [{ name: 'sounds', type: 'actor', multiple: true }],
})
class Play {}

const walker = new ReferenceWalker([Behaviors, Play, Link]);

const instance = (
  id: string,
  templateId: string,
  overrides: Overrides = {},
): TemplateDefinition => ({
  id,
  name: id,
  templateId,
  overrides,
});

const audio: TemplateDefinition = {
  id: 'audio',
  name: 'Audio',
  components: [
    { name: 'Link', config: { target: 'audio', label: 'audio/win' } },
    {
      name: 'Behaviors',
      config: {
        list: [
          {
            id: 'play',
            name: 'Play',
            options: { sounds: ['audio/win', 'audio', 'audio-extra'] },
          },
          {
            id: 'unknown',
            name: 'Unknown',
            options: { sounds: ['audio/win'] },
          },
        ],
      },
    },
  ],
  children: [{ id: 'win', name: 'Win', components: [], children: [] }],
};

const room: TemplateDefinition = {
  id: 'room',
  name: 'Room',
  components: [],
  children: [
    instance('left', 'audio', {
      '': { components: { Link: { target: 'room/right/win' } } },
    }),
    instance('right', 'audio'),
  ],
};

const variant = instance('variant', 'room', {
  'right/win': {
    addedComponents: [{ name: 'Link', config: { target: 'variant/left' } }],
  },
});

const link = (actor: ResolvedActorDefinition): unknown =>
  actor.components.find(({ name }) => name === 'Link')!.config.target;

const sounds = (actor: ResolvedActorDefinition): string[] => {
  const { list } = actor.components.find(
    ({ name }) => name === 'Behaviors',
  )!.config;
  return (list as { options: { sounds: string[] } }[])[0].options.sounds;
};

test('resolves each layer before its overrides, including references between nested instances', () => {
  const resolver = new TemplateResolver([variant, room, audio], walker);
  const [a, b] = resolver.resolveActors([
    instance('a', 'variant', {
      right: { components: { Link: { target: 'variant/left' } } },
      'left/win': { removed: true },
    }),
    instance('b', 'variant'),
    instance('variant', 'room'),
  ]);

  const [left, right] = a.children;
  expect(link(left)).toBe('a/right/win');
  expect(link(right)).toBe('variant/left');
  expect(link(right.children[0])).toBe('a/left');
  expect(left.children).toEqual([]);
  expect(sounds(left)).toEqual(['a/left/win', 'a/left', 'audio-extra']);
  expect(left.components[0].config.label).toBe('audio/win');
  expect(left.components[1].config.list).toContainEqual({
    id: 'unknown',
    name: 'Unknown',
    options: { sounds: ['audio/win'] },
  });

  sounds(left).push('edited');
  expect(link(b.children[1])).toBe('b/right');
  expect(sounds(b.children[0])).toEqual([
    'b/left/win',
    'b/left',
    'audio-extra',
  ]);
});
