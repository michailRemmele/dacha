import { SceneSystem, RendererAPI, ActorCollection, Transform } from 'dacha';
import type { World, SceneSystemOptions, Actor, Templates } from 'dacha';
import type { MouseControlEvent } from 'dacha/events';

import type { ExplorerRef } from '../../../project';
import { EventType } from '../../../events';
import type { SelectEntitiesEvent, SelectSceneEvent } from '../../../events';
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id';
import { getSavedEntitySelection } from '../../../utils/get-saved-entity-selection';
import { getCurrentZoom } from '../../../utils/get-current-zoom';
import type { Editor } from '../../../editor';
import { Frame } from '../../components';

import { SelectionMovement } from './selection-movement';
import {
  updateFrameSize,
  updateAreaSize,
  selectedActorId,
  getSelectableActors,
  findDebugBounds,
} from './utils';
import type { SelectedActors, SelectionArea } from './types';

export class PointerToolSystem extends SceneSystem {
  private world: World;
  private templates: Templates;
  private actorCollection: ActorCollection;
  private editor: Editor;

  private mainActor: Actor;

  private selectedActors: SelectedActors;

  private movement: SelectionMovement;

  private selectionArea?: SelectionArea;

  constructor(
    options: SceneSystemOptions,
    dependencies?: { blockUndoRedo(): () => void },
  ) {
    super();

    const { world, scene, templates } = options;

    this.world = world;
    this.templates = templates;
    this.actorCollection = new ActorCollection(scene, {
      components: [Transform],
    });
    this.editor = world.data.editor as Editor;
    this.mainActor = world.data.mainActor as Actor;

    this.selectedActors = {
      entities: getSavedEntitySelection(this.editor),
      frames: [],
      sceneId: getSavedSelectedSceneId(this.editor),
    };

    this.selectionArea = undefined;

    this.world.addEventListener(EventType.SelectScene, this.handleSelectScene);
    this.world.addEventListener(
      EventType.SelectEntitiesChange,
      this.handleSelectEntities,
    );
    this.world.addEventListener(
      EventType.SelectionMoveStart,
      this.handleSelectionMoveStart,
    );
    this.world.addEventListener(
      EventType.SelectionMove,
      this.handleSelectionMove,
    );
    this.world.addEventListener(
      EventType.SelectionMoveEnd,
      this.handleSelectionMoveEnd,
    );

    this.movement = new SelectionMovement({
      world,
      editor: this.editor,
      blockUndoRedo: dependencies?.blockUndoRedo,
      actorCollection: this.actorCollection,
    });
  }

  onSceneEnter(): void {
    this.updateFrames();
  }

  onSceneDestroy(): void {
    this.world.removeEventListener(
      EventType.SelectScene,
      this.handleSelectScene,
    );
    this.world.removeEventListener(
      EventType.SelectEntitiesChange,
      this.handleSelectEntities,
    );
    this.world.removeEventListener(
      EventType.SelectionMoveStart,
      this.handleSelectionMoveStart,
    );
    this.world.removeEventListener(
      EventType.SelectionMove,
      this.handleSelectionMove,
    );
    this.world.removeEventListener(
      EventType.SelectionMoveEnd,
      this.handleSelectionMoveEnd,
    );

    this.movement.cancel();
  }

  private handleSelectScene = (event: SelectSceneEvent): void => {
    if (event.sceneId !== this.selectedActors.sceneId) {
      this.movement.cancel();
    }

    this.selectedActors.sceneId = event.sceneId;
    this.updateFrames();
  };

  private handleSelectEntities = (event: SelectEntitiesEvent): void => {
    this.selectedActors.entities = event.entities;
    this.updateFrames();
  };

  private handleSelectionMoveStart = (event: MouseControlEvent): void => {
    this.movement.cancel();

    const { entities, sceneId } = this.selectedActors;

    if (sceneId === undefined) {
      return;
    }

    const { x, y, nativeEvent } = event;
    const selectedActor = this.selectActor(x, y);

    const shiftPick = nativeEvent.shiftKey;
    const isWithinSelection =
      selectedActor &&
      entities.some(
        (entity) => selectedActorId(entity, sceneId) === selectedActor.id,
      );

    if (isWithinSelection && shiftPick) {
      const newSelection = entities.filter(
        (entity) => selectedActorId(entity, sceneId) !== selectedActor.id,
      );
      this.sendSelectionEvents(newSelection, newSelection.at(-1));
      return;
    }

    if (selectedActor) {
      if (!isWithinSelection) {
        const hierarchy = this.editor
          .getSnapshot()
          .actors({ kind: 'scene', id: sceneId });
        const entity: ExplorerRef = {
          kind: 'actor',
          ref: hierarchy.get(selectedActor.id).ref,
        };
        this.sendSelectionEvents(
          shiftPick ? [...entities, entity] : [entity],
          entity,
        );
      }

      if (!shiftPick) {
        this.movement.start(sceneId, this.selectedActors.entities, { x, y });
      }
      return;
    }

    if (!shiftPick) {
      this.sendSelectionEvents([], undefined);
    }

    const areaActor = this.templates.spawn('selectionArea');
    this.mainActor.appendChild(areaActor);
    this.selectionArea = {
      sceneSize: { x0: x, y0: y, x1: x, y1: y },
      area: areaActor,
    };
  };

  private handleSelectionMove = (event: MouseControlEvent): void => {
    if (!this.selectionArea) {
      this.movement.move(event);
      return;
    }

    this.selectionArea.sceneSize.x1 = event.x;
    this.selectionArea.sceneSize.y1 = event.y;

    updateAreaSize(this.selectionArea, getCurrentZoom(this.world));
  };

  private handleSelectionMoveEnd = (event: MouseControlEvent): void => {
    const { sceneId, entities } = this.selectedActors;
    const { x, y } = event;

    if (!this.selectionArea) {
      this.movement.commit();
      return;
    }

    if (!sceneId) {
      return;
    }

    const { sceneSize, area } = this.selectionArea;

    sceneSize.x1 = x;
    sceneSize.y1 = y;

    const minX = Math.min(sceneSize.x0, sceneSize.x1);
    const maxX = Math.max(sceneSize.x0, sceneSize.x1);
    const minY = Math.min(sceneSize.y0, sceneSize.y1);
    const maxY = Math.max(sceneSize.y0, sceneSize.y1);

    const rendererApi = this.world.systemApi.get(RendererAPI);
    const actors = getSelectableActors(
      rendererApi.intersectsWithRectangle(minX, minY, maxX, maxY),
    );

    const hierarchy = this.editor
      .getSnapshot()
      .actors({ kind: 'scene', id: sceneId });
    const selectedActorIds = new Set(
      entities.map((entity) => selectedActorId(entity, sceneId)),
    );
    const newSelection = actors.reduce(
      (acc, actor) => {
        if (!selectedActorIds.has(actor.id)) {
          acc.push({ kind: 'actor', ref: hierarchy.get(actor.id).ref });
        }
        return acc;
      },
      [...entities],
    );

    this.sendSelectionEvents(newSelection, newSelection.at(-1));
    area.remove();
    this.selectionArea = undefined;
  };

  private sendSelectionEvents(
    selection: ExplorerRef[],
    inspectedEntity: ExplorerRef | undefined,
  ): void {
    this.world.dispatchEvent(EventType.SelectEntities, {
      entities: selection,
    });
    this.world.dispatchEvent(EventType.InspectEntity, {
      entity: inspectedEntity,
    });

    this.selectedActors.entities = selection;
    this.updateFrames();
  }

  private selectActor(x: number, y: number): Actor | undefined {
    const rendererApi = this.world.systemApi.get(RendererAPI);
    return getSelectableActors(rendererApi.intersectsWithPoint(x, y))[0];
  }

  private updateFrames(): void {
    this.selectedActors.frames.forEach((frame) => frame.remove());

    this.selectedActors.frames = this.selectedActors.entities.reduce(
      (acc: Actor[], entity) => {
        const id = selectedActorId(entity, this.selectedActors.sceneId);
        if (!id) {
          return acc;
        }

        const frame = this.templates.spawn('frame');

        const frameComponent = frame.getComponent(Frame);
        frameComponent.selectedActorId = id;

        this.mainActor.appendChild(frame);

        acc.push(frame);
        return acc;
      },
      [],
    );
  }

  private updateFramesSize(): void {
    const rendererApi = this.world.systemApi.get(RendererAPI);

    this.selectedActors.frames.forEach((frame) => {
      const { selectedActorId } = frame.getComponent(Frame);
      if (!selectedActorId) {
        return;
      }

      const actor = this.actorCollection.getById(selectedActorId);
      if (!actor) {
        return;
      }

      const bounds =
        rendererApi.getBounds(actor) ?? findDebugBounds(actor, this.world);
      if (!bounds) {
        return;
      }

      updateFrameSize(frame, bounds, getCurrentZoom(this.world));
    });
  }

  update(): void {
    this.updateFramesSize();
  }
}

PointerToolSystem.systemName = 'PointerToolSystem';
