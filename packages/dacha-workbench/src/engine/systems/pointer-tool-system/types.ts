import type { Actor } from 'dacha';

import type { ExplorerRef } from '../../../project';

export interface SelectedActors {
  entities: ExplorerRef[];
  frames: Actor[];
  sceneId?: string;
}

export interface SelectionArea {
  area: Actor;
  sceneSize: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}
