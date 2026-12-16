import { ActorCreator, type Actor, type Scene } from 'dacha';

import type { Project } from '../../../../project';
import type { ActorHierarchy } from '../../../../project/actors/hierarchy';
import { getTemplateResolver } from '../../../../utils/get-template-resolver';
import { ALLOWED_COMPONENTS } from '../consts';
import { filterPreviewComponents, removeAllChildren } from '../utils';

export class ActorsWatcher {
  private readonly actorCreator = new ActorCreator(ALLOWED_COMPONENTS);
  private hierarchy?: ActorHierarchy;

  constructor(
    private scene: Scene,
    private mainActorId: string,
  ) {}

  sync(project: Project, sceneId?: string): void {
    const hierarchy = sceneId
      ? project.findActors({ kind: 'scene', id: sceneId })
      : undefined;
    if (hierarchy === this.hierarchy) {
      return;
    }
    this.rebuildActors(hierarchy);
    this.hierarchy = hierarchy;
  }

  createTemplatePreview(project: Project, templateId: string): Actor {
    const resolver = getTemplateResolver(project.game.templates);
    const actor = resolver.resolveInstance(templateId, crypto.randomUUID());
    return this.actorCreator.create(filterPreviewComponents(actor));
  }

  private rebuildActors(hierarchy?: ActorHierarchy): void {
    removeAllChildren(this.scene, this.mainActorId);
    for (const actor of hierarchy?.roots ?? []) {
      this.scene.appendChild(
        this.actorCreator.create(filterPreviewComponents(actor)),
      );
    }
  }
}
