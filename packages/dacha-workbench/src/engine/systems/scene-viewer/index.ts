import { SceneSystem } from 'dacha';
import type { World, SceneSystemOptions } from 'dacha';

import { EventType } from '../../../events';
import type { SelectSceneEvent } from '../../../events';
import type { Editor } from '../../../editor';
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id';

import { SceneViewerAPI } from './api';
import { ActorsWatcher, AssetsWatcher } from './watchers';

interface SceneViewerOptions extends SceneSystemOptions {
  mainActorId: string;
}

export class SceneViewer extends SceneSystem {
  private world: World;
  private actors: ActorsWatcher;
  private editor: Editor;
  private sceneId?: string;
  private unsubscribe: () => void;
  private assetsWatcher: AssetsWatcher;

  constructor(options: SceneSystemOptions) {
    super();

    const { world, scene, mainActorId, assets } = options as SceneViewerOptions;

    this.world = world;

    this.editor = world.data.editor as Editor;

    const mainActor = scene.findChildById(mainActorId);

    if (!mainActor) {
      throw new Error("Can't find the main actor");
    }

    this.world.data.mainActor = mainActor;

    this.actors = new ActorsWatcher(scene, mainActorId);
    this.assetsWatcher = new AssetsWatcher(assets);
    const sync = (): void => {
      const project = this.editor.getSnapshot();
      this.assetsWatcher.sync(project.assets.all);
      this.actors.sync(project, this.sceneId);
    };
    this.sceneId = getSavedSelectedSceneId(this.editor);
    sync();
    this.unsubscribe = this.editor.subscribe(sync);
    this.world.addEventListener(EventType.SelectScene, this.handleSelectScene);

    world.systemApi.register(
      new SceneViewerAPI((templateId) =>
        this.actors.createTemplatePreview(
          this.editor.getSnapshot(),
          templateId,
        ),
      ),
    );
  }

  onSceneDestroy(): void {
    this.world.removeEventListener(
      EventType.SelectScene,
      this.handleSelectScene,
    );
    this.unsubscribe();
    this.assetsWatcher.destroy();
    this.world.systemApi.unregister(SceneViewerAPI);
  }

  private handleSelectScene = (event: SelectSceneEvent): void => {
    this.sceneId = event.sceneId;
    this.actors.sync(this.editor.getSnapshot(), this.sceneId);
  };
}

SceneViewer.systemName = 'SceneViewer';
