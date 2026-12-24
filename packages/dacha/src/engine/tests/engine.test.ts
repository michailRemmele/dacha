import type {
  GameDefinition,
  Scene,
  ComponentConfig,
  BehaviorConfig,
} from '../../index';
import fixture from '../../../../../tests/fixtures/template-overrides.json';
import {
  Transform,
  Sprite,
  AudioSource,
  Behaviors,
} from '../../contrib/components';
import { Engine } from '../engine';
import { Asset, MediaAsset } from '../asset';
import type { Assets } from '../asset';
import { WorldSystem } from '../system';
import type { WorldSystemOptions } from '../system';
import { DefineAsset, DefineBehavior, DefineField } from '../decorators';
import { Texture } from '../../contrib/assets';
import {
  Behavior,
  BehaviorSystem,
} from '../../contrib/systems/behavior-system';

class Broken extends Asset {}

let capturedAssets: Assets | undefined;

class AssetsCapturingSystem extends WorldSystem {
  constructor(options: WorldSystemOptions) {
    super();
    capturedAssets = options.assets;
  }
}
AssetsCapturingSystem.systemName = 'assets-capturing-system';

@DefineAsset({ name: 'sound' })
class Sound extends MediaAsset<string> {
  protected fetchResource(): Promise<string> {
    return Promise.resolve(`buffer-${this.id}`);
  }
}

@DefineBehavior({ name: 'Shoot' })
class Shoot extends Behavior {
  @DefineField({ type: 'asset', kind: 'sound' }) sound!: string;
  @DefineField({ type: 'template' }) projectile!: string;
}

describe('Engine', () => {
  let originalRequestAnimationFrame: typeof requestAnimationFrame;
  let originalCancelAnimationFrame: typeof cancelAnimationFrame;

  beforeEach(() => {
    capturedAssets = undefined;

    originalRequestAnimationFrame = global.requestAnimationFrame;
    originalCancelAnimationFrame = global.cancelAnimationFrame;

    global.requestAnimationFrame = jest.fn(() => 1);
    global.cancelAnimationFrame = jest.fn();
  });

  afterEach(() => {
    global.requestAnimationFrame = originalRequestAnimationFrame;
    global.cancelAnimationFrame = originalCancelAnimationFrame;
  });

  it('builds and reopens a scene and spawns independent variants from its template registry', async () => {
    let entered: Scene;
    class Probe extends WorldSystem {
      static systemName = 'Probe';
      onSceneEnter(scene: Scene): void {
        entered = scene;
      }
    }
    const game: GameDefinition = {
      ...fixture,
      systems: [{ name: 'Probe', options: {} }],
    };
    const engine = new Engine({
      game,
      systems: [Probe],
      components: [Sprite, AudioSource],
      assets: [],
    });
    await engine.play();
    try {
      const first = entered!.findChildById('house-1/n-torch/n-fire')!;
      expect(first.getComponent(Sprite).color).toBe('#00ff00');
      expect(
        entered!.findChildById('house-2/n-torch/n-fire')!.getComponent(Sprite)
          .color,
      ).toBe('#ff0000');
      expect(
        entered!.findChildById('house-1')!.getComponent(Transform).local
          .position,
      ).toMatchObject({ x: 12, y: 34 });
      const { templates } = entered!;
      expect(templates.has('n-fire')).toBe(false);
      const a = templates.spawn('lit-house');
      const b = templates.spawn('lit-house');
      expect(a.id).not.toBe(b.id);
      expect(a.parent).toBeNull();
      expect(a.findChildById(`${a.id}/n-torch/n-fire`)).toBeDefined();
      expect(b.findChildById(`${b.id}/n-torch/n-fire`)).toBeDefined();
      engine.stop();
      await engine.play();
      const reopened = entered!.findChildById(first.id);
      expect(reopened).toBeDefined();
      expect(reopened).not.toBe(first);
    } finally {
      engine.stop();
    }
  });

  it('rejects a game without a start scene', async () => {
    const engine = new Engine({
      game: { ...fixture, startSceneId: null },
      systems: [],
      components: [],
      assets: [],
    });

    await expect(engine.play()).rejects.toThrow(
      "Can't start the engine without starting scene. Please specify start scene id.",
    );
  });

  it('throws if an asset class is missing assetName', async () => {
    const engine = new Engine({
      game: {
        scenes: [],
        templates: [],
        systems: [],
        assets: [],
        startSceneId: 'scene-1',
        globalOptions: [],
      },
      systems: [],
      components: [],
      assets: [Broken],
    });

    await expect(engine.play()).rejects.toThrow(
      'Missing assetName field for Broken asset.',
    );
  });

  it('registers game asset records into the registry handed to systems', async () => {
    const engine = new Engine({
      game: {
        scenes: [{ id: 'scene-1', name: 'Scene 1', actors: [] }],
        templates: [],
        systems: [{ name: 'assets-capturing-system', options: {} }],
        assets: [
          {
            id: 'a1',
            name: 'Hero',
            kind: 'texture',
            data: { src: 'img/hero.png' },
          },
        ],
        startSceneId: 'scene-1',
        globalOptions: [],
      },
      systems: [AssetsCapturingSystem],
      components: [],
      assets: [Texture],
    });

    await engine.play();

    expect(capturedAssets?.get(Texture, 'a1')!.src).toBe('img/hero.png');

    engine.stop();
  });

  it('passes dependencies from with() to the world system constructor', async () => {
    let capturedDependencies: unknown;

    class DepsCapturingSystem extends WorldSystem {
      constructor(
        options: WorldSystemOptions,
        dependencies?: { value: number },
      ) {
        super();
        void options;
        capturedDependencies = dependencies;
      }
    }
    DepsCapturingSystem.systemName = 'dependencies-capturing-system';

    const dependencies = { value: 1 };
    const engine = new Engine({
      game: {
        scenes: [{ id: 'scene-1', name: 'Scene 1', actors: [] }],
        templates: [],
        systems: [{ name: 'dependencies-capturing-system', options: {} }],
        assets: [],
        startSceneId: 'scene-1',
        globalOptions: [],
      },
      systems: [DepsCapturingSystem, DepsCapturingSystem.with(dependencies)],
      components: [],
      assets: [],
    });

    await engine.play();

    expect(capturedDependencies).toBe(dependencies);

    engine.stop();
  });

  it('loads only effective sounds, including a template referenced by an overridden behavior', async () => {
    const list = (sound: string, projectile = ''): BehaviorConfig[] => [
      { id: 'shot', name: 'Shoot', options: { sound, projectile } },
    ];
    const sounds = (sound: string): ComponentConfig[] => [
      { name: 'Behaviors', config: { list: list(sound) } },
    ];
    const engine = new Engine({
      game: {
        scenes: [
          {
            id: 'level',
            name: 'Level',
            actors: [
              {
                id: 'placed',
                name: 'Turret',
                templateId: 'turret',
                overrides: {
                  '': {
                    components: {
                      Behaviors: { list: list('replacement', 'bullet') },
                    },
                  },
                  silenced: { removed: true },
                },
              },
            ],
          },
        ],
        templates: [
          {
            id: 'turret',
            name: 'Turret',
            components: sounds('original'),
            children: [
              {
                id: 'silenced',
                name: 'Silenced',
                components: sounds('removed'),
                children: [],
              },
            ],
          },
          {
            id: 'bullet',
            name: 'Bullet',
            components: sounds('impact'),
            children: [],
          },
        ],
        systems: [{ name: AssetsCapturingSystem.systemName, options: {} }],
        assets: ['original', 'replacement', 'impact', 'removed'].map((id) => ({
          id,
          name: id,
          kind: 'sound',
          data: {},
        })),
        startSceneId: 'level',
        globalOptions: [],
      },
      systems: [
        AssetsCapturingSystem,
        BehaviorSystem.with({ behaviors: [Shoot] }),
      ],
      components: [Behaviors],
      assets: [Sound],
    });
    await engine.play();
    try {
      expect(capturedAssets!.get(Sound, 'replacement')!.resource).toBe(
        'buffer-replacement',
      );
      expect(capturedAssets!.get(Sound, 'impact')!.resource).toBe(
        'buffer-impact',
      );
      expect(capturedAssets!.get(Sound, 'original')!.resource).toBeUndefined();
      expect(capturedAssets!.get(Sound, 'removed')!.resource).toBeUndefined();
    } finally {
      engine.stop();
    }
  });

  it('loads assets referenced by scripts passed to a system with with()', async () => {
    const engine = new Engine({
      game: {
        scenes: [
          {
            id: 'scene-1',
            name: 'Scene 1',
            actors: [
              {
                id: 'player',
                name: 'Player',
                children: [],
                components: [
                  {
                    name: 'Behaviors',
                    config: {
                      list: [
                        { id: '1', name: 'Shoot', options: { sound: 's1' } },
                      ],
                    },
                  },
                ],
              },
            ],
          },
        ],
        templates: [],
        systems: [{ name: 'assets-capturing-system', options: {} }],
        assets: [{ id: 's1', name: 'Shot', kind: 'sound', data: {} }],
        startSceneId: 'scene-1',
        globalOptions: [],
      },
      systems: [
        AssetsCapturingSystem,
        BehaviorSystem.with({ behaviors: [Shoot] }),
      ],
      components: [Behaviors],
      assets: [Sound],
    });

    await engine.play();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(capturedAssets?.get(Sound, 's1')?.resource).toBe('buffer-s1');

    engine.stop();
  });
});
