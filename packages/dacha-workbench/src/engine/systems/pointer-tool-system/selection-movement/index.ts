import { RendererAPI, Transform } from 'dacha';
import type { Actor, ActorCollection, Point, World } from 'dacha';

import type { Editor } from '../../../../editor';
import type { ExplorerRef } from '../../../../project';
import { getTool } from '../../../../utils/get-tool';
import { getGridValue, getGridStep } from '../../../../utils/grid';
import { selectedActorId } from '../utils';

const isFloatEqual = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

interface Drag {
  sceneId: string;
  pointerStart: Point;
  actors: { actor: Actor; start: Point }[];
  unblockUndoRedo?: () => void;
}

interface SelectionMovementOptions {
  world: World;
  editor: Editor;
  actorCollection: ActorCollection;
  blockUndoRedo?: () => () => void;
}

/** Preview a drag in the running scene and save the final local offsets as one project edit. */
export class SelectionMovement {
  private drag?: Drag;

  constructor(private readonly options: SelectionMovementOptions) {}

  start(sceneId: string, selection: ExplorerRef[], pointerStart: Point): void {
    const actors: Drag['actors'] = [];
    for (const entity of selection) {
      const id = selectedActorId(entity, sceneId);
      if (!id) {
        continue;
      }

      const actor = this.options.actorCollection.getById(id);
      if (!actor) {
        return;
      }

      const { x, y } = actor.getComponent(Transform).world.position;
      actors.push({ actor, start: { x, y } });
    }

    if (!actors.length) {
      return;
    }

    this.drag = {
      sceneId,
      pointerStart,
      actors,
      unblockUndoRedo: this.options.blockUndoRedo?.(),
    };
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.cancel);
  }

  move(pointer: Point): void {
    if (!this.drag) {
      return;
    }

    const { world } = this.options;
    const { actors, pointerStart } = this.drag;
    const dx = pointer.x - pointerStart.x;
    const dy = pointer.y - pointerStart.y;
    const gridStep = getTool(world).features.grid.value
      ? getGridStep(world)
      : undefined;

    for (const { actor, start } of actors) {
      const transform = this.getTransform(actor);
      if (!transform) {
        this.cancel();
        return;
      }

      const position = transform.world.position;
      if (gridStep === undefined) {
        position.x = Math.round(start.x + dx);
        position.y = Math.round(start.y + dy);
        continue;
      }

      const bounds = world.systemApi.get(RendererAPI).getBounds(actor);
      if (bounds) {
        position.x = getGridValue(start.x + dx, bounds.width, gridStep);
        position.y = getGridValue(start.y + dy, bounds.height, gridStep);
      }
    }
  }

  commit(): void {
    if (!this.drag) {
      return;
    }

    const { editor } = this.options;
    const scene = { kind: 'scene', id: this.drag.sceneId } as const;
    const hierarchy = editor.getSnapshot().findActors(scene);
    const moved: { id: string; offset: Point }[] = [];

    for (const { actor, start } of this.drag.actors) {
      const transform = this.getTransform(actor);
      if (!transform || !hierarchy?.find(actor.id)) {
        this.cancel();
        return;
      }

      const position = transform.world.position;
      if (
        isFloatEqual(position.x, start.x) &&
        isFloatEqual(position.y, start.y)
      ) {
        continue;
      }

      const { x, y } = transform.local.position;
      moved.push({ id: actor.id, offset: { x, y } });
    }

    this.clearDrag();
    if (moved.length) {
      editor.execute((project) => project.actors(scene).setOffsets(moved));
    }
  }

  cancel = (): void => {
    if (!this.drag) {
      return;
    }

    for (const { actor, start } of this.drag.actors) {
      const transform = this.getTransform(actor);
      if (transform) {
        transform.world.position.x = start.x;
        transform.world.position.y = start.y;
      }
    }

    this.clearDrag();
  };

  private getTransform(actor: Actor): Transform | undefined {
    if (this.options.actorCollection.getById(actor.id) === actor) {
      return actor.getComponent(Transform);
    }
  }

  private clearDrag(): void {
    this.drag?.unblockUndoRedo?.();
    this.drag = undefined;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.cancel);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      this.cancel();
    }
  };
}
