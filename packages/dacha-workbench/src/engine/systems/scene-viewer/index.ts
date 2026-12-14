import { ActorCreator, SceneSystem } from 'dacha';
import type {
  Actor,
  World,
  Scene,
  SceneSystemOptions,
  TemplateDefinition,
  TemplateResolver,
  SceneDefinition,
} from 'dacha';

import { getTemplateResolver } from '../../../utils/get-template-resolver';
import { EventType } from '../../../events';
import type { SelectSceneEvent } from '../../../events';
import type { CommanderStore } from '../../../store';
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id';

import { SceneViewerAPI } from './api';
import { ALLOWED_COMPONENTS } from './consts';
import { filterPreviewComponents, removeAllChildren } from './utils';
import { AssetsWatcher, ActorsWatcher } from './watchers';
import type { Watcher } from './watchers';

interface SceneViewerOptions extends SceneSystemOptions {
  mainActorId: string;
}

export class SceneViewer extends SceneSystem {
  world: World;
  editorScene: Scene;
  mainActorId: string;
  configStore: CommanderStore;
  actorCreator: ActorCreator;
  sceneId?: string;
  watchers: Watcher[];
  subscription?: () => void;

  constructor(options: SceneSystemOptions) {
    super();

    const { world, scene, mainActorId, assets } = options as SceneViewerOptions;

    this.world = world;
    this.editorScene = scene;
    this.mainActorId = mainActorId;

    this.configStore = world.data.configStore as CommanderStore;

    const mainActor = scene.findChildById(mainActorId);

    if (!mainActor) {
      throw new Error("Can't find the main actor");
    }

    this.world.data.mainActor = mainActor;

    this.actorCreator = new ActorCreator(ALLOWED_COMPONENTS);
    this.watchers = [
      new AssetsWatcher({ store: this.configStore, assets }),
      new ActorsWatcher({ rebuildActors: this.rebuildActors }),
    ];

    const selectedSceneId = getSavedSelectedSceneId(this.configStore);
    if (selectedSceneId) {
      this.showScene(selectedSceneId);
    }
    this.world.addEventListener(EventType.SelectScene, this.handleSelectScene);

    this.subscription = this.configStore.subscribe((path) => {
      this.watchers.forEach((watcher) => watcher.handle(path));
    });
    world.systemApi.register(new SceneViewerAPI(this.createTemplatePreview));
  }

  onSceneDestroy(): void {
    this.world.removeEventListener(
      EventType.SelectScene,
      this.handleSelectScene,
    );
    this.subscription?.();
    this.world.systemApi.unregister(SceneViewerAPI);
  }

  private handleSelectScene = (event: SelectSceneEvent): void => {
    if (this.sceneId !== event.sceneId) {
      this.showScene(event.sceneId);
    }
  };

  private showScene(sceneId: string | undefined): void {
    this.sceneId = sceneId;
    this.rebuildActors();
  }

  private get resolver(): TemplateResolver {
    return getTemplateResolver(
      this.configStore.get(['templates']) as TemplateDefinition[],
    );
  }

  private createTemplatePreview = (templateId: string): Actor => {
    const actor = this.resolver.resolveInstance(templateId, crypto.randomUUID());
    return this.actorCreator.create(filterPreviewComponents(actor));
  };

  private rebuildActors = (): void => {
    const scene = this.sceneId
      ? (this.configStore.get(['scenes', `id:${this.sceneId}`]) as
          SceneDefinition | undefined)
      : undefined;

    const actors = this.resolver.resolveActors(scene?.actors ?? []);
    removeAllChildren(this.editorScene, this.mainActorId);
    actors.forEach((actorConfig) => {
      this.editorScene.appendChild(
        this.actorCreator.create(filterPreviewComponents(actorConfig)),
      );
    });
  };
}

SceneViewer.systemName = 'SceneViewer';
