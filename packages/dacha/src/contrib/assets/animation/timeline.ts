import type { TimelineConfig } from './types';

const SEPARATOR = '.';

export interface FrameField {
  path: string[];
  value: string | number | boolean;
}

export type Frame = Record<string, FrameField>;

export class Timeline {
  frames: Frame[];
  looped: boolean;

  constructor(config: TimelineConfig) {
    this.frames = config.frames.map(({ fields }) => {
      const frame: Frame = {};
      for (const field of fields) {
        frame[field.name] = {
          path: field.name.split(SEPARATOR),
          value: field.value,
        };
      }
      return frame;
    });
    this.looped = config.looped;
  }
}
