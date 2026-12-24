import { Transition } from './transition';
import type { StateConfig } from './types';

export class State {
  id: string;
  speed: number;
  transitions: Transition[];

  constructor(config: StateConfig) {
    const { id, speed, transitions = [] } = config;

    this.id = id;
    this.speed = speed;
    this.transitions = transitions.map(
      (transition) => new Transition(transition),
    );
  }
}
