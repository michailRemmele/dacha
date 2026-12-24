import type { Templates } from '../template';
import { Actor } from '../actor';
import { Entity } from '../entity';
import type { EntityOptions } from '../entity';
import type {
  EventType,
  Event,
  ListenerFn,
  EventPayload,
} from '../event-target';
import type { SceneEventMap, ActorEventMap } from '../../types/events';

/** @inline */
type SceneObjectListenerFn<T extends EventType> = (
  event: T extends keyof SceneEventMap
    ? SceneEventMap[T]
    : T extends keyof ActorEventMap
      ? ActorEventMap[T]
      : Event,
) => void;

interface SceneOptions extends EntityOptions {
  templates: Templates;
}

/**
 * A level, a menu or another state of the game. A scene holds actors.
 *
 * The engine creates scenes from the configuration. To find actors in a scene,
 * use {@link ActorQuery}.
 *
 * @see [Scenes and world](https://dachajs.org/concepts/scenes-and-world/)
 *
 * @category Scenes & World
 */
export class Scene extends Entity {
  /** Collection of actors contained within this scene */
  declare readonly children: Actor[];

  /** Template collection used for creating actors from predefined templates */
  templates: Templates;

  /** Custom data storage for scene-related information */
  data: Record<string, unknown>;

  declare parent: null;

  /**
   * Creates a new scene instance.
   */
  constructor(options: SceneOptions) {
    super(options);

    this.templates = options.templates;
    this.data = {};
  }

  override addEventListener<T extends EventType>(
    type: T,
    callback: SceneObjectListenerFn<T>,
  ): void {
    super.addEventListener(type, callback as ListenerFn);
  }

  override removeEventListener<T extends EventType>(
    type: T,
    callback: SceneObjectListenerFn<T>,
  ): void {
    super.removeEventListener(type, callback as ListenerFn);
  }

  override dispatchEvent<T extends EventType>(
    type: T,
    ...payload: EventPayload<SceneEventMap, T>
  ): void {
    super.dispatchEvent(type, ...payload);
  }

  override dispatchEventImmediately<T extends EventType>(
    type: T,
    ...payload: EventPayload<SceneEventMap, T>
  ): void {
    super.dispatchEventImmediately(type, ...payload);
  }

  override appendChild(child: Actor): void {
    super.appendChild(child);
  }

  override removeChild(child: Actor): void {
    super.removeChild(child);
  }

  override findChild(
    predicate: (child: Actor) => boolean,
    recursive = true,
  ): Actor | undefined {
    return super.findChild(
      predicate as (child: Entity) => boolean,
      recursive,
    ) as Actor | undefined;
  }

  override findChildById(id: string, recursive = true): Actor | undefined {
    return super.findChildById(id, recursive) as Actor | undefined;
  }

  override findChildByName(name: string, recursive = true): Actor | undefined {
    return super.findChildByName(name, recursive) as Actor | undefined;
  }
}
