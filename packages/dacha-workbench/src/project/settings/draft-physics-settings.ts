import type { CollisionLayer, CollisionMatrix } from 'dacha/physics';
import type { Published } from '../types';
import type { DraftSettings } from './draft-settings';

export const DEFAULT_LAYER_ID = 'default';

/** Keeps the collision matrix symmetric and in sync with the current layers. */
export class DraftPhysicsSettings {
  constructor(private settings: DraftSettings) {}

  private get collisionMatrix(): Published<CollisionMatrix> {
    return this.settings.get('physics').options
      .collisionMatrix as Published<CollisionMatrix>;
  }

  setCollisionLayers(layers: readonly CollisionLayer[]): void {
    const current = this.collisionMatrix;
    const ids = [DEFAULT_LAYER_ID, ...layers.map((layer) => layer.id)];
    const matrix: CollisionMatrix = {};
    for (const row of ids) {
      const values: Record<string, boolean> = {};
      for (const column of ids) {
        values[column] = current[row]?.[column] ?? true;
      }
      matrix[row] = values;
    }
    this.settings.update('physics', {
      collisionLayers: layers,
      collisionMatrix: matrix,
    });
  }

  setCollision(row: string, column: string, enabled: boolean): void {
    const matrix = this.collisionMatrix;
    this.settings.update('physics', {
      collisionMatrix: {
        ...matrix,
        [row]: { ...matrix[row], [column]: enabled },
        [column]: { ...matrix[column], [row]: enabled },
      },
    });
  }
}
