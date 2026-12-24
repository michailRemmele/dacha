import { Timeline } from './timeline';
import type { SubstateConfig } from './types';

export class Substate {
  timeline: Timeline;
  x: number;
  y: number;

  constructor(config: SubstateConfig) {
    this.timeline = new Timeline(config.timeline);
    this.x = config.x;
    this.y = config.y ?? 0;
  }
}
