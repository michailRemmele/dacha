import { ActorCreator } from '../../../../engine/actor/actor-creator';
import { Actor } from '../../../../engine/actor';
import { Scene } from '../../../../engine/scene';
import { Templates } from '../../../../engine/template';
import { World } from '../../../../engine/world';
import { Assets } from '../../../../engine/asset';
import { ReferenceWalker } from '../../../../engine/reference';
import { Time } from '../../../../engine/time';
import { Interpolation } from '../../../components/interpolation';
import type { InterpolationConfig } from '../../../components/interpolation';
import { Transform } from '../../../components/transform';
import { Interpolator } from '../system';

export const createScene = (): Scene => {
  const templates = new Templates(new ActorCreator([]));

  return new Scene({
    id: 'scene',
    name: 'scene',
    templates,
  });
};

export const createInterpolator = (
  scene: Scene,
): { system: Interpolator; world: World; time: Time } => {
  const world = new World({ id: 'world', name: 'world' });
  const templates = new Templates(new ActorCreator([]));
  const time = new Time();
  time.fixedDeltaTime = 0.1;

  world.appendChild(scene);

  const system = new Interpolator({
    scene,
    world,
    globalOptions: {},
    templates,
    assets: new Assets({
      templates: new Templates(new ActorCreator([])),
      walker: new ReferenceWalker([]),
    }),
    time,
  });

  system.onSceneEnter?.();

  return { system, world, time };
};

export const createInterpolatedActor = (
  id: string,
  x: number,
  y: number,
  config: InterpolationConfig = {},
): Actor => {
  const actor = new Actor({ id, name: id });
  const transform = actor.getComponent(Transform);

  transform.local.position.x = x;
  transform.local.position.y = y;

  actor.setComponent(new Interpolation(config));

  return actor;
};
