import { ActorCreator } from '../../../../engine/actor/actor-creator';
import { Scene } from '../../../../engine/scene';
import { Actor } from '../../../../engine/actor';
import { World } from '../../../../engine/world';
import { Templates } from '../../../../engine/template';
import { Assets } from '../../../../engine/asset';
import { ReferenceWalker } from '../../../../engine/reference';
import { Texture } from '../../../assets';
import { Time } from '../../../../engine/time';
import { Behaviors } from '../../../components';
import { BehaviorSystem } from '../system';
import { Behavior } from '../types';
import type { BehaviorOptions } from '../types';

let capturedOptions: BehaviorOptions | undefined;

class CaptureBehavior extends Behavior {
  constructor(options: BehaviorOptions) {
    super();
    capturedOptions = options;
  }
}
CaptureBehavior.behaviorName = 'capture';

describe('Contrib -> systems -> BehaviorSystem', () => {
  beforeEach(() => {
    capturedOptions = undefined;
  });

  it('passes the asset registry to behaviors', () => {
    const assets = new Assets({
      assetClasses: [Texture],
      configs: [
        {
          id: 'a1',
          name: 'Hero',
          kind: 'texture',
          data: { src: 'img/hero.png' },
        },
      ],
      templates: new Templates(new ActorCreator([])),
      walker: new ReferenceWalker([Texture]),
    });

    const templates = new Templates(new ActorCreator([]));
    const scene = new Scene({
      id: 'scene-1',
      name: 'scene-1',
      templates,
    });

    const actor = new Actor({ id: 'actor-1', name: 'actor-1' });
    actor.setComponent(
      new Behaviors({
        list: [{ id: 'b1', name: 'capture', options: {} }],
      }),
    );
    scene.appendChild(actor);

    const system = new BehaviorSystem(
      {
        scene,
        world: new World({ id: 'world', name: 'world' }),
        templates,
        assets,
        globalOptions: {},
        time: new Time(),
      },
      { behaviors: [CaptureBehavior] },
    );

    system.onSceneEnter();

    expect(capturedOptions?.assets).toBe(assets);
    expect(capturedOptions?.assets.get(Texture, 'a1')!.src).toBe(
      'img/hero.png',
    );
  });
});
