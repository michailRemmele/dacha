import { SceneSystem } from '../../../engine/system';
import { DefineSystem } from '../../../engine/decorators';
import type { SceneSystemOptions } from '../../../engine/system';
import type { Time } from '../../../engine/time';
import { Actor, ActorQuery } from '../../../engine/actor';
import { Animatable } from '../../components/animatable';
import type { Frame } from '../../assets/animation/timeline';
import type { IndividualState } from '../../assets/animation/individual-state';
import type { GroupState } from '../../assets/animation/group-state';
import { Animation } from '../../assets/animation';
import type { Assets } from '../../../engine/asset';
import { RemoveActor } from '../../../engine/events';
import type { RemoveActorEvent } from '../../../engine/events';

import type { ConditionController } from './condition-controllers/condition-controller';
import { conditionControllers } from './condition-controllers';
import { substatePickers } from './substate-pickers';
import { setValue } from './utils';

type ActiveState = IndividualState | GroupState;

interface Playback {
  component: Animatable;
  animation: Animation;
  state: ActiveState;
  controllers: ConditionController[][];
}

// Seconds per animation frame at speed 1.
const FRAME_RATE = 0.1;

/**
 * Plays the animations of actors that have an {@link Animatable} component.
 *
 * Every frame the system moves the timeline of the current state forward, writes the
 * values of the current frame to the actor, and checks the transitions to other states.
 *
 * Put `Animator` after the systems that change the values its conditions read, and
 * before {@link Renderer}.
 *
 * @see [Animation](https://dachajs.org/systems/animation/)
 *
 * @category Animation
 */
@DefineSystem({ name: 'Animator', icon: 'CirclePlay' })
export class Animator extends SceneSystem {
  private actorQuery: ActorQuery;
  private time: Time;
  private assets: Assets;
  private active = new Map<Actor, Playback>();

  constructor(options: SceneSystemOptions) {
    super();

    this.assets = options.assets;
    this.time = options.time;
    this.actorQuery = new ActorQuery({
      scene: options.scene,
      filter: [Animatable],
    });
    this.actorQuery.addEventListener(RemoveActor, this.handleActorRemove);
  }

  onSceneDestroy(): void {
    this.actorQuery.removeEventListener(RemoveActor, this.handleActorRemove);

    this.actorQuery.destroy();
    for (const actor of this.active.keys()) {
      this.release(actor);
    }
  }

  private handleActorRemove = (event: RemoveActorEvent): void => {
    this.release(event.actor);
  };

  private release(actor: Actor): void {
    const playback = this.active.get(actor);
    if (!playback) {
      return;
    }

    for (const conditions of playback.controllers) {
      for (const controller of conditions) {
        controller.destroy?.();
      }
    }
    this.active.delete(actor);
  }

  private resolvePlayback(
    actor: Actor,
    component: Animatable,
  ): Playback | undefined {
    const animation = this.assets.get(Animation, component.animation);
    const state = animation?.getState(
      component.currentState ?? animation.initialState,
    );
    const previous = this.active.get(actor);

    if (
      previous &&
      previous.component === component &&
      previous.animation === animation &&
      previous.state === state &&
      component.currentState === state.id
    ) {
      return previous;
    }

    this.release(actor);
    if (!animation || !state) {
      return;
    }

    component.currentState = state.id;
    const controllers = state.transitions.map((transition) =>
      transition.conditions.map((condition) => {
        const Controller = conditionControllers[condition.type];
        return new Controller(condition.props, actor);
      }),
    );
    const playback = { component, animation, state, controllers };
    this.active.set(actor, playback);
    return playback;
  }

  private updateFrame(actor: Actor, frame: Frame): void {
    Object.keys(frame).forEach((fieldName) =>
      setValue(actor, frame[fieldName].path, frame[fieldName].value),
    );
  }

  private advance(actor: Actor, { component, state }: Playback): void {
    let timeline;
    if ('timeline' in state) {
      timeline = state.timeline;
    } else {
      const picker = substatePickers[state.pickMode];
      timeline = picker.getSubstate(
        actor,
        state.substates,
        state.pickProps,
      )?.timeline;
    }

    if (
      !timeline?.frames.length ||
      !Number.isFinite(state.speed) ||
      state.speed <= 0
    ) {
      return;
    }

    const count = timeline.frames.length;
    const duration = count * (FRAME_RATE / state.speed);
    component.duration += this.time.deltaTime / duration;
    const index =
      component.duration < 1 || timeline.looped
        ? Math.trunc((component.duration % 1) * count)
        : count - 1;
    this.updateFrame(actor, timeline.frames[index]);
  }

  update(): void {
    for (const actor of this.actorQuery.getActors()) {
      const component = actor.getComponent(Animatable);
      const playback = this.resolvePlayback(actor, component);
      if (!playback) {
        continue;
      }

      this.advance(actor, playback);

      const next = playback.state.transitions.find((transition, index) => {
        if (transition.time && component.duration < transition.time) {
          return false;
        }
        return playback.controllers[index].every((controller) =>
          controller.check(),
        );
      });

      if (next) {
        // A self-transition also restarts time and event subscriptions.
        this.release(actor);
        component.currentState = next.state;
        component.duration = 0;
        this.resolvePlayback(actor, component);
      }
    }
  }
}
