import { Asset, type AssetOptions } from '../../../engine/asset';
import { DefineAsset, DefineField } from '../../../engine/decorators';
import { IndividualState } from './individual-state';
import { GroupState } from './group-state';
import type { GroupStateConfig, IndividualStateConfig } from './types';

/**
 * The data of an {@link Animation} asset.
 *
 * @category Assets
 */
export interface AnimationData extends Record<string, unknown> {
  /** States in editor order. IDs are local to the asset. */
  states: (IndividualStateConfig | GroupStateConfig)[];
  /** ID of the state where playback starts. */
  initialState: string;
}

/**
 * A state machine shared by actors with an {@link Animatable} component.
 *
 * @category Assets
 */
@DefineAsset({ name: 'animation', icon: 'Filmstrip' })
export class Animation extends Asset {
  /** State definitions in editor order. */
  @DefineField({ type: 'data', initialValue: [] })
  readonly states!: readonly (IndividualStateConfig | GroupStateConfig)[];

  /** ID of the initial state, or an empty string if none is selected. */
  @DefineField({ type: 'data', initialValue: '' })
  readonly initialState!: string;

  private readonly prepared = new Map<string, IndividualState | GroupState>();

  constructor(options: AssetOptions<AnimationData>) {
    super(options);

    for (const state of this.states) {
      if (state.type === 'individual') {
        this.prepared.set(state.id, new IndividualState(state));
      } else if (state.type === 'group') {
        this.prepared.set(state.id, new GroupState(state));
      }
    }
  }

  /** @internal */
  getState(id: string): IndividualState | GroupState | undefined {
    if (id) {
      return this.prepared.get(id);
    }
  }
}
