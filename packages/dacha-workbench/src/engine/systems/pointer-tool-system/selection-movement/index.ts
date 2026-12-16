import { RendererAPI, Transform } from 'dacha';
import type { World, ActorCollection } from 'dacha';
import type { MouseControlEvent } from 'dacha/events';

import { Frame } from '../../../components';
import { EventType } from '../../../../events';
import type { Editor } from '../../../../editor';
import { getTool } from '../../../../utils/get-tool';
import { getGridValue, getGridStep } from '../../../../utils/grid';
import type { SelectedActors } from '../types';

const isFloatEqual = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

export interface Position {
  x: number;
  y: number;
}

interface SelectionMovementSubsystemOptions {
  world: World;
  selectedActors: SelectedActors;
  actorCollection: ActorCollection;
}

export class SelectionMovementSubsystem {
  private world: World;
  private actorCollection: ActorCollection;
  private editor: Editor;
  private sceneId?: string;

  private isMoving: boolean;
  private selectionStart = new Map<string, Position>();
  private pointerStart: Position;

  private selectedActors: SelectedActors;

  constructor({
    world,
    selectedActors,
    actorCollection,
  }: SelectionMovementSubsystemOptions) {
    this.world = world;
    this.actorCollection = actorCollection;
    this.editor = world.data.editor as Editor;
    this.selectedActors = selectedActors;

    this.isMoving = false;
    this.pointerStart = { x: 0, y: 0 };

    this.world.addEventListener(
      EventType.SelectionMoveStart,
      this.handleSelectionMoveStart,
    );
    this.world.addEventListener(
      EventType.SelectionMoveEnd,
      this.handleSelectionMoveEnd,
    );
    this.world.addEventListener(
      EventType.SelectionMove,
      this.handleSelectionMove,
    );
  }

  destroy(): void {
    this.world.removeEventListener(
      EventType.SelectionMoveStart,
      this.handleSelectionMoveStart,
    );
    this.world.removeEventListener(
      EventType.SelectionMoveEnd,
      this.handleSelectionMoveEnd,
    );
    this.world.removeEventListener(
      EventType.SelectionMove,
      this.handleSelectionMove,
    );
  }

  private handleSelectionMoveStart = (event: MouseControlEvent): void => {
    const { x, y, nativeEvent } = event;
    const shiftPick = nativeEvent.shiftKey;

    if (!this.selectedActors.frames.length || shiftPick) {
      return;
    }

    const starts = new Map<string, Position>();
    for (const frame of this.selectedActors.frames) {
      const { selectedActorId } = frame.getComponent(Frame);
      if (!selectedActorId) {
        return;
      }
      const actor = this.actorCollection.getById(selectedActorId);
      const transform = actor?.getComponent(Transform);
      if (!transform) {
        return;
      }
      const { x, y } = transform.world.position;
      starts.set(selectedActorId, { x, y });
    }
    this.sceneId = this.selectedActors.sceneId;
    this.selectionStart = starts;
    this.isMoving = true;
    this.pointerStart = { x, y };
  };

  private handleSelectionMoveEnd = (): void => {
    const sceneId = this.sceneId;
    const starts = this.selectionStart;
    this.selectionStart = new Map();
    this.isMoving = false;
    this.sceneId = undefined;
    if (!sceneId || sceneId !== this.selectedActors.sceneId) {
      return;
    }

    const moved: { id: string; offset: Position }[] = [];
    const hierarchy = this.editor
      .getSnapshot()
      .findActors({ kind: 'scene', id: sceneId });
    for (const [id, start] of starts) {
      const actor = this.actorCollection.getById(id);
      const transform = actor?.getComponent(Transform);
      if (!transform || !hierarchy?.find(id)) {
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
      moved.push({ id, offset: { x, y } });
    }
    if (moved.length) {
      this.editor.execute((project) =>
        project.actors({ kind: 'scene', id: sceneId }).setOffsets(moved),
      );
    }
  };

  private handleSelectionMove = (event: MouseControlEvent): void => {
    if (!this.isMoving || this.selectedActors.frames.length === 0) {
      return;
    }

    const { x, y } = event;

    const tool = getTool(this.world);
    const snapToGrid = tool.features.grid.value as boolean;

    const rendererApi = this.world.systemApi.get(RendererAPI);

    this.selectedActors.frames.forEach((frame) => {
      const { selectedActorId } = frame.getComponent(Frame);
      const actor = selectedActorId
        ? this.actorCollection.getById(selectedActorId)
        : undefined;
      const selectionStart = actor
        ? this.selectionStart.get(actor.id)
        : undefined;

      if (actor === undefined || selectionStart === undefined) {
        return;
      }

      const transform = actor.getComponent(Transform);
      if (transform === undefined) {
        return;
      }

      const offsetX = selectionStart.x - this.pointerStart.x + x;
      const offsetY = selectionStart.y - this.pointerStart.y + y;

      if (snapToGrid) {
        const gridStep = getGridStep(this.world);

        const bounds = rendererApi.getBounds(actor);
        if (!bounds) {
          return;
        }

        transform.world.position.x = getGridValue(
          offsetX,
          bounds.width,
          gridStep,
        );
        transform.world.position.y = getGridValue(
          offsetY,
          bounds.height,
          gridStep,
        );
      } else {
        transform.world.position.x = Math.round(offsetX);
        transform.world.position.y = Math.round(offsetY);
      }
    });
  };
}
