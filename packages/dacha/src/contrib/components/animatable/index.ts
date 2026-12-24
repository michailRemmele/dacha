import { Component } from '../../../engine/component';
import { DefineComponent, DefineField } from '../../../engine/decorators';

/**
 * Options for {@link Animatable}.
 *
 * @category Animation
 */
export interface AnimatableConfig extends Record<string, unknown> {
  /** The ID of an {@link Animation} asset. */
  animation: string;
}

/**
 * Playback of an {@link Animation} on one actor.
 *
 * @see [Animation](https://dachajs.org/systems/animation/)
 *
 * @category Animation
 */
@DefineComponent({ name: 'Animatable', icon: 'Filmstrip' })
export class Animatable extends Component {
  private animationId: string;
  private stateId?: string;

  /** Elapsed time in plays of the current timeline. */
  duration = 0;

  constructor(config: AnimatableConfig) {
    super();
    this.animationId = config.animation ?? '';
  }

  /** The animation asset ID. Changing it resets playback. */
  @DefineField({ type: 'asset', kind: 'animation', initialValue: '' })
  get animation(): string {
    return this.animationId;
  }

  set animation(id: string) {
    if (this.animationId !== id) {
      this.animationId = id;
      this.stateId = undefined;
      this.duration = 0;
    }
  }

  /** The current state ID. Set it to `undefined` to return to the initial state. */
  get currentState(): string | undefined {
    return this.stateId;
  }

  set currentState(id: string | undefined) {
    if (this.stateId !== id) {
      this.stateId = id;
      this.duration = 0;
    }
  }
}
