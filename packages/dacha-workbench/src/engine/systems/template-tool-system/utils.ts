import {
  RendererAPI,
  Transform,
  type Point,
  type Actor,
  type World,
} from 'dacha';
import { getGridValue, getGridStep } from '../../../utils/grid';

export function positionPreview(
  preview: Actor,
  cursor: Point,
  world: World,
  snapToGrid: boolean,
): void {
  const transform = preview.getComponent(Transform);
  if (!snapToGrid) {
    transform.world.position.x = Math.round(cursor.x);
    transform.world.position.y = Math.round(cursor.y);
    return;
  }

  const gridStep = getGridStep(world);
  const rendererApi = world.systemApi.get(RendererAPI);
  const bounds = rendererApi.getBounds(preview);

  transform.world.position.x = getGridValue(
    cursor.x,
    bounds?.width ?? 0,
    gridStep,
  );
  transform.world.position.y = getGridValue(
    cursor.y,
    bounds?.height ?? 0,
    gridStep,
  );
}
