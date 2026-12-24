import type { Templates } from '../../../engine/template';
import type { Actor } from '../../../engine/actor';
import type { World } from '../../../engine/world';
import type { Scene } from '../../../engine/scene';
import type { Time } from '../../../engine/time';
import type { Assets } from '../../../engine/asset';
import type { Constructor } from '../../../types/utils';
import { setFieldSource } from '../../../engine/decorators/field-init';

/**
 * Options for the behavior
 *
 * @category Behaviors
 */
export interface BehaviorOptions {
  /** World instance */
  world: World;
  /** Current scene instance */
  scene: Scene;
  /** Actor that the behavior is applied to */
  actor: Actor;
  /** Project templates for looking up definitions and spawning actors */
  templates: Templates;
  /** Registry of project assets */
  assets: Assets;
  /** Global game options */
  globalOptions: Record<string, unknown>;
  /** Shared timing state */
  time: Time;
}

/**
 * Base class for all behaviors
 *
 * Behaviors are the core logic units that operate on actors
 * and can be used to add custom behavior to actors
 *
 * @category Behaviors
 */
export abstract class Behavior {
  /**
   * The name the configuration uses for the behavior.
   *
   * {@link DefineBehavior} sets it, so a game
   * usually does not assign it.
   */
  static behaviorName: string;

  /**
   * Creates the behavior.
   *
   * @param options - The behavior's options. Fields marked with {@link DefineField} take their values from
   * `options`, or its decorated fields keep their initial values.
   */
  constructor(options?: object) {
    setFieldSource(this, options);
  }
  /** Destroy the behavior */
  destroy?(): void;
  /** Update the behavior every frame with a variable timestep */
  update?(): void;
  /** Update the behavior with a fixed timestep, aligned with physics */
  fixedUpdate?(): void;
}

/**
 * Constructor for all behaviors
 *
 * @category Behaviors
 */
export type BehaviorConstructor = Constructor<Behavior> & {
  behaviorName: string;
};

/**
 * The dependencies of {@link BehaviorSystem}. Pass them with
 * `BehaviorSystem.with({ behaviors })`.
 *
 * @category Behaviors
 */
export interface BehaviorSystemDependencies {
  /** The behavior classes of the game. */
  behaviors: BehaviorConstructor[];
}
