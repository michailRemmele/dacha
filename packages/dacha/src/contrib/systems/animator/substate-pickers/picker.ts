import type { Actor } from '../../../../engine/actor';
import type { Substate } from '../../../assets/animation/substate';
import type { OneDimensionalProps } from '../../../assets/animation/one-dimensional-props';
import type { TwoDimensionalProps } from '../../../assets/animation/two-dimensional-props';

export interface Picker {
  getSubstate(
    actor: Actor,
    substates: Substate[],
    props: OneDimensionalProps | TwoDimensionalProps,
  ): Substate | undefined;
}
