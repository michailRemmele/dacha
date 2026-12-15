import { SceneSystem, Transform } from 'dacha';
import type {
  World,
  Point,
  Scene,
  SceneSystemOptions,
  TemplateDefinition,
  Actor,
} from 'dacha';
import type { MouseControlEvent } from 'dacha/events';

import { EventType } from '../../../events';
import type {
  SelectSceneEvent,
  InspectEntityEvent,
  SelectToolEvent,
} from '../../../events';
import type { CommanderStore } from '../../../store';

import { includesArray } from '../../../utils/includes-array';
import { getTool } from '../../../utils/get-tool';
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id';
import { getSavedInspectedEntity } from '../../../utils/get-saved-inspected-entity';
import { getActorIdByPath } from '../../../utils/entity-paths/get-actor-id-by-path';

import type { Tool } from '../../components';
import { SceneViewerAPI } from '../scene-viewer/api';
import { TOOL_NAME } from './consts';
import { positionPreview } from './utils';
import { placeTemplate } from './place-template';

export class TemplateToolSystem extends SceneSystem {
  private world: World;
  private scene: Scene;
  private mainActor: Actor;
  private configStore: CommanderStore;

  private selectedSceneId?: string;
  private inspectedPath?: string[];

  private cursor?: Point;
  private preview?: Actor;

  private unsubscribeStore: () => void;

  constructor(options: SceneSystemOptions) {
    super();

    const { world, scene } = options;

    this.world = world;
    this.scene = scene;
    this.mainActor = this.world.data.mainActor as Actor;
    this.configStore = this.world.data.configStore as CommanderStore;

    this.selectedSceneId = getSavedSelectedSceneId(this.configStore.editor);
    this.inspectedPath = getSavedInspectedEntity(this.configStore);

    this.world.addEventListener(EventType.SelectScene, this.handleSelectScene);
    this.world.addEventListener(
      EventType.InspectedEntityChange,
      this.handleInspectEntity,
    );
    this.world.addEventListener(
      EventType.ToolCursorMove,
      this.handleToolCursorMove,
    );
    this.world.addEventListener(
      EventType.ToolCursorLeave,
      this.handleToolCursorLeave,
    );
    this.world.addEventListener(
      EventType.AddFromTemplate,
      this.handleAddFromTemplate,
    );
    this.world.addEventListener(EventType.SelectTool, this.handleSelectTool);
    let previous = this.configStore.get(['templates']);
    this.unsubscribeStore = this.configStore.subscribe(() => {
      const templates = this.configStore.get(['templates']);
      if (previous !== templates) {
        previous = templates;
        this.handleTemplatesUpdate();
      }
    });
  }

  onSceneDestroy(): void {
    this.world.removeEventListener(
      EventType.SelectScene,
      this.handleSelectScene,
    );
    this.world.removeEventListener(
      EventType.InspectedEntityChange,
      this.handleInspectEntity,
    );
    this.world.removeEventListener(
      EventType.ToolCursorMove,
      this.handleToolCursorMove,
    );
    this.world.removeEventListener(
      EventType.ToolCursorLeave,
      this.handleToolCursorLeave,
    );
    this.world.removeEventListener(
      EventType.AddFromTemplate,
      this.handleAddFromTemplate,
    );
    this.world.removeEventListener(EventType.SelectTool, this.handleSelectTool);
    this.unsubscribeStore();
    this.deletePreview();
  }

  private handleSelectScene = (event: SelectSceneEvent): void => {
    this.selectedSceneId = event.sceneId;
  };

  private handleInspectEntity = (event: InspectEntityEvent): void => {
    this.inspectedPath = event.path;
  };

  private handleToolCursorMove = (event: MouseControlEvent): void => {
    const { x, y } = event;
    this.cursor = { x, y };
  };

  private handleToolCursorLeave = (): void => {
    this.cursor = undefined;
  };

  private handleAddFromTemplate = (event: MouseControlEvent): void => {
    this.cursor = { x: event.x, y: event.y };
    const tool = getTool(this.world);
    this.updatePreview(tool);

    const sceneId = this.selectedSceneId;
    const templateId = this.preview?.templateId;
    if (!sceneId || !this.preview || !templateId) {
      return;
    }

    let offset: Point = this.preview.getComponent(Transform).world.position;
    const scenePath = ['scenes', 'id:' + sceneId];
    let destination = scenePath.concat('actors');

    const parentPath = this.inspectedPath;
    const parentId = getActorIdByPath(parentPath);
    const nestToSelected = tool.features.nestToSelected.value;
    if (
      nestToSelected &&
      parentPath &&
      parentId &&
      includesArray(parentPath, scenePath)
    ) {
      const parent = this.scene.findChildById(parentId);
      if (!parent) {
        return;
      }
      const transform = parent.getComponent(Transform);
      offset = transform.invertedWorldMatrix.apply(offset);
      destination = parentPath.concat('children');
    }

    placeTemplate(this.configStore, templateId, destination, offset);
  };

  private handleSelectTool = (event: SelectToolEvent): void => {
    const { name } = event;
    if (name !== TOOL_NAME) {
      return;
    }

    const templates = this.configStore.get([
      'templates',
    ]) as TemplateDefinition[];
    const tool = getTool(this.world);

    const selectedId = tool.features.templateId.value;
    if (
      templates.length > 0 &&
      !templates.some((template) => template.id === selectedId)
    ) {
      this.world.dispatchEvent(EventType.SetToolFeatureValue, {
        name: 'templateId',
        value: templates[0].id,
      });
    }
  };

  private handleTemplatesUpdate = (): void => {
    const tool = getTool(this.world);
    if (tool.name !== TOOL_NAME) {
      return;
    }

    const templates = this.configStore.get([
      'templates',
    ]) as TemplateDefinition[];
    const selection = tool.features.templateId;
    if (!templates.some((template) => template.id === selection.value)) {
      selection.value = templates[0]?.id;
    }

    // Editing a base or nested template can also change the current preview.
    this.deletePreview();
  };

  private deletePreview(): void {
    if (!this.preview) {
      return;
    }

    this.preview.remove();
    this.preview = undefined;
  }

  private updatePreview(tool: Tool): void {
    if (!this.selectedSceneId || !this.cursor || tool.name !== TOOL_NAME) {
      this.deletePreview();
      return;
    }

    const templateId = tool.features.templateId.value;
    if (typeof templateId !== 'string' || !templateId) {
      this.deletePreview();
      return;
    }

    if (this.preview?.templateId !== templateId) {
      this.deletePreview();
      // The selected template may have been deleted while another tool was active.
      if (!this.configStore.get(['templates', 'id:' + templateId])) {
        return;
      }
      const sceneViewer = this.world.systemApi.get(SceneViewerAPI);
      this.preview = sceneViewer.createTemplatePreview(templateId);
      this.mainActor.appendChild(this.preview);
    }
    positionPreview(
      this.preview,
      this.cursor,
      this.world,
      Boolean(tool.features.grid.value),
    );
  }

  update(): void {
    this.updatePreview(getTool(this.world));
  }
}

TemplateToolSystem.systemName = 'TemplateToolSystem';
