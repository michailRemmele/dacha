import { WorldSystem } from '../../../engine/system';
import { DefineSystem } from '../../../engine/decorators';
import type { Scene } from '../../../engine/scene';
import type { WorldSystemOptions } from '../../../engine/system';
import { ActorQuery } from '../../../engine/actor';
import type { Actor } from '../../../engine/actor';
import { Camera } from '../../components/camera';
import { getWindowNode } from '../../utils/get-window-node';

import { CameraAPI } from './api';

interface CameraSystemOptions extends WorldSystemOptions {
  windowNodeId: string;
}

/**
 * Tracks the current camera and keeps its window size up to date.
 *
 * The system works with actors that have a {@link Camera} component. It registers
 * {@link CameraAPI} in `world.systemApi`. Use it to get or change the current camera.
 *
 * Options:
 *
 * - `windowNodeId`: the id of the element that displays the game. Use the same value as
 *   in {@link Renderer}.
 *
 * Put `CameraSystem` before {@link Renderer}.
 *
 * @see [Camera](https://dachajs.org/systems/camera/)
 *
 * @category Camera
 */
@DefineSystem({
  name: 'CameraSystem',
  icon: 'Video',
  fields: [
    {
      name: 'windowNodeId',
      type: 'string',
      description:
        'ID of the element the camera measures. Use the same ID as the renderer.',
      initialValue: 'root',
    },
  ],
})
export class CameraSystem extends WorldSystem {
  private actorQuery?: ActorQuery;
  private window: HTMLElement;
  private cameraApi: CameraAPI;
  private resizeObserver: ResizeObserver;

  constructor(options: WorldSystemOptions) {
    super();

    const { windowNodeId, world } = options as CameraSystemOptions;

    this.window = getWindowNode(windowNodeId);

    this.cameraApi = new CameraAPI({
      onCameraUpdate: this.handleCameraUpdate,
      findCurrentCamera: this.findCurrentCamera,
    });
    world.systemApi.register(this.cameraApi);

    this.resizeObserver = new ResizeObserver(this.handleWindowResize);
    this.resizeObserver.observe(this.window);
  }

  onSceneEnter(scene: Scene): void {
    this.actorQuery = new ActorQuery({
      scene,
      filter: [Camera],
    });

    this.handleWindowResize();
  }

  onSceneExit(): void {
    this.actorQuery?.destroy();
    this.actorQuery = undefined;
  }

  onWorldDestroy(): void {
    this.resizeObserver.disconnect();
  }

  private handleWindowResize = (): void => {
    const width = this.window.clientWidth;
    const height = this.window.clientHeight;

    const camera = this.findCurrentCamera();
    if (!camera) {
      return;
    }

    const cameraComponent = camera.getComponent(Camera);
    const { windowSizeX, windowSizeY } = cameraComponent;

    if (width !== windowSizeX || height !== windowSizeY) {
      cameraComponent.windowSizeX = width;
      cameraComponent.windowSizeY = height;
    }
  };

  private handleCameraUpdate = (actor: Actor): void => {
    this.actorQuery?.getActors().forEach((cameraActor) => {
      const camera = cameraActor.getComponent(Camera);
      camera.current = actor.id === cameraActor.id;
    });

    this.handleWindowResize();
  };

  private findCurrentCamera = (): Actor | undefined => {
    if (!this.actorQuery) {
      return;
    }

    for (const actor of this.actorQuery.getActors()) {
      const camera = actor.getComponent(Camera);
      if (camera.current) {
        return actor;
      }
    }
  };
}
