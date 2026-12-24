import type { AssetDefinition } from '../../../../engine/types';
import { ReferenceWalker } from '../../../../engine/reference';
import type { TimelineConfig } from '../../../assets/animation/types';
import { Engine } from '../../../../engine/engine';
import type { SceneSystemOptions } from '../../../../engine/system';
import { Animation, type AnimationData } from '../../../assets/animation';
import { Texture } from '../../../assets/texture';
import { Animatable } from '../../../components/animatable';
import { Sprite } from '../../../components/sprite';
import { Animator } from '..';

function timeline(...values: number[]): TimelineConfig {
  return {
    looped: true,
    frames: values.map((value) => ({
      id: String(value),
      fields: [
        {
          id: 'field',
          name: 'components.Sprite.currentFrame',
          type: 'number',
          value,
        },
      ],
    })),
  };
}

function machine(
  id: string,
  start = 1,
): AssetDefinition & { data: AnimationData } {
  return {
    kind: 'animation',
    id,
    name: id,
    data: {
      initialState: 'idle',
      states: [
        {
          id: 'idle',
          name: 'Idle',
          type: 'individual',
          speed: 1,
          timeline: timeline(start, start + 1),
          transitions: ['run', 'idle'].map((state) => ({
            id: state,
            state,
            time: 0,
            conditions: [
              { id: 'event', type: 'event', props: { eventType: state } },
            ],
          })),
        },
        {
          id: 'run',
          name: 'Run',
          type: 'group',
          speed: 2,
          pickMode: '1D',
          pickProps: { x: 'components.Sprite.opacity' },
          substates: [0, 1].map((x) => ({
            id: String(x),
            name: String(x),
            x,
            timeline: timeline(10 + x),
          })),
          transitions: [{ id: 'stop', state: 'idle', time: 1, conditions: [] }],
        },
      ],
    },
  };
}

let animator: Animator;
let options: SceneSystemOptions;
let engine: Engine;

class TestAnimator extends Animator {
  constructor(input: SceneSystemOptions) {
    super(input);
    options = input;
    animator = this;
  }
}

const { requestAnimationFrame, cancelAnimationFrame } = global;

beforeEach(async () => {
  global.requestAnimationFrame = jest.fn(() => 1);
  global.cancelAnimationFrame = jest.fn();
  engine = new Engine({
    components: [Animatable, Sprite],
    systems: [TestAnimator],
    assets: [Animation, Texture],
    game: {
      startSceneId: 'scene',
      globalOptions: [],
      systems: [{ name: 'Animator', options: {} }],
      assets: [machine('shared'), machine('other', 8)],
      scenes: [
        {
          id: 'scene',
          name: 'Scene',
          actors: [
            { id: 'a', name: 'A', templateId: 'player', overrides: {} },
            { id: 'b', name: 'B', templateId: 'player', overrides: {} },
            {
              id: 'c',
              name: 'C',
              templateId: 'player',
              overrides: {
                '': { components: { Animatable: { animation: 'other' } } },
              },
            },
          ],
        },
      ],
      templates: [
        {
          id: 'player',
          name: 'Player',
          children: [],
          components: [
            { name: 'Sprite', config: {} },
            { name: 'Animatable', config: { animation: 'shared' } },
          ],
        },
      ],
    },
  });
  await engine.play();
  options.time._tick(0.025, 0);
});

afterEach(() => {
  engine?.stop();
  global.requestAnimationFrame = requestAnimationFrame;
  global.cancelAnimationFrame = cancelAnimationFrame;
  jest.restoreAllMocks();
});

test('spawn, event transitions and group picks keep playback local to each actor', () => {
  const { scene, assets, templates } = options;
  const shared = assets.get(Animation, 'shared')!;
  const before = structuredClone(shared.states);
  const a = scene.findChildById('a')!;
  const b = scene.findChildById('b')!;
  const spawned = templates.spawn('player');
  const component = spawned.getComponent(Animatable);
  expect(component.currentState).toBeUndefined();
  component.currentState = 'run';
  expect(component.currentState).toBe('run');
  spawned.getComponent(Sprite).opacity = 0;
  scene.appendChild(spawned);

  animator.update();
  expect(spawned.getComponent(Sprite).currentFrame).toBe(10);
  expect(a.getComponent(Sprite).currentFrame).toBe(1);
  expect(scene.findChildById('c')!.getComponent(Sprite).currentFrame).toBe(8);
  expect(component.duration).toBe(0.5);
  component.animation = 'shared';
  component.currentState = 'run';
  expect(component.duration).toBe(0.5);
  spawned.getComponent(Sprite).opacity = 1;
  a.dispatchEventImmediately('run');
  animator.update();

  expect(component.currentState).toBe('idle');
  expect(spawned.getComponent(Sprite).currentFrame).toBe(11);
  expect(a.getComponent(Animatable).currentState).toBe('run');
  expect(b.getComponent(Animatable).currentState).toBe('idle');
  expect(b.getComponent(Animatable).duration).toBe(0.25);
  expect(shared.states).toEqual(before);
});

test('self-transition restarts listeners and time, explicit IDs survive asset changes', () => {
  const actor = options.scene.findChildById('a')!;
  const component = actor.getComponent(Animatable);
  animator.update();
  actor.dispatchEventImmediately('idle');
  animator.update();
  expect(component.duration).toBe(0);
  animator.update();
  expect(component.duration).toBe(0.125);

  component.animation = 'other';
  expect(component.currentState).toBeUndefined();
  expect(component.duration).toBe(0);
  component.currentState = 'run';
  animator.update();
  expect(actor.getComponent(Sprite).currentFrame).toBe(11);
  component.currentState = 'missing';
  expect(component.duration).toBe(0);
  animator.update();
  expect(component.currentState).toBe('missing');
  expect(actor.getComponent(Sprite).currentFrame).toBe(11);
  component.currentState = undefined;
  animator.update();
  expect(actor.getComponent(Sprite).currentFrame).toBe(8);
});

test('unavailable definitions and empty timelines leave the actor alone until registration', () => {
  const actor = options.scene.findChildById('a')!;
  const component = actor.getComponent(Animatable);
  const sprite = actor.getComponent(Sprite);
  const { assets } = options;
  animator.update();
  sprite.currentFrame = 42;
  component.animation = '';
  animator.update();
  component.animation = 'missing';
  animator.update();
  assets.register({ kind: 'texture', id: 'missing', name: 'Wrong', data: {} });
  animator.update();
  const definition = machine('missing');
  for (const data of [
    { initialState: '', states: [] },
    { ...definition.data, initialState: 'unknown' },
    {
      initialState: 'idle',
      states: [{ ...definition.data.states[0], timeline: timeline() }],
    },
    {
      initialState: 'run',
      states: [{ ...definition.data.states[1], substates: [] }],
    },
  ]) {
    component.currentState = undefined;
    assets.register({ ...definition, data });
    animator.update();
    expect(component.duration).toBe(0);
    expect(sprite.currentFrame).toBe(42);
  }

  component.currentState = 'idle';
  assets.register(definition);
  animator.update();
  expect(sprite.currentFrame).toBe(1);
  actor.dispatchEventImmediately('run');
  assets.register(machine('missing', 6));
  animator.update();
  expect(component.currentState).toBe('idle');
  expect(sprite.currentFrame).toBe(6);
  assets.unregister('missing');
  animator.update();
  expect(sprite.currentFrame).toBe(6);
});

test('leaving a state, component, query or scene releases unfired event listeners', () => {
  const actor = options.scene.findChildById('a')!;
  const remove = jest.spyOn(actor, 'removeEventListener');
  const count = (): number =>
    remove.mock.calls.filter(([name]) => name === 'run').length;
  animator.update();
  actor.getComponent(Animatable).currentState = 'unknown';
  animator.update();
  expect(count()).toBe(1);

  actor.getComponent(Animatable).currentState = undefined;
  animator.update();
  actor.setComponent(new Animatable({ animation: 'shared' }));
  expect(count()).toBe(2);
  animator.update();
  options.scene.removeChild(actor);
  expect(count()).toBe(3);
  options.scene.appendChild(actor);
  animator.update();
  actor.getComponent(Animatable).animation = '';
  animator.update();
  expect(count()).toBe(4);
  actor.getComponent(Animatable).animation = 'shared';
  animator.update();
  animator.onSceneDestroy();
  expect(count()).toBe(5);
});

test('looped playback wraps and a non-looped timeline holds the last frame', () => {
  const actor = options.scene.findChildById('a')!;
  const sprite = actor.getComponent(Sprite);
  options.time._tick(0.1, 0);
  animator.update();
  expect(sprite.currentFrame).toBe(2);
  animator.update();
  expect(sprite.currentFrame).toBe(1);

  const definition = machine('once');
  const idle = definition.data.states[0];
  if (idle.type !== 'individual') {
    throw new Error('Expected the idle timeline');
  }
  idle.timeline.looped = false;
  options.assets.register(definition);
  actor.getComponent(Animatable).animation = 'once';
  animator.update();
  animator.update();
  expect(sprite.currentFrame).toBe(2);
});

test('references include the effective asset ID and ignore frame values', () => {
  const walker = new ReferenceWalker([Animatable, Animation]);
  const definition = machine('shared');
  const idle = definition.data.states[0];
  if (idle.type !== 'individual') {
    throw new Error('Expected the idle timeline');
  }
  idle.timeline.frames[0].fields = [
    {
      id: 'target',
      name: 'components.Sprite.texture',
      type: 'string',
      value: 'image',
    },
  ];
  const actor = options.templates.resolve('player');
  expect(
    walker.find({ actors: [actor], assets: [definition] }, ['asset']),
  ).toEqual([{ type: 'asset', id: 'shared' }]);
});
