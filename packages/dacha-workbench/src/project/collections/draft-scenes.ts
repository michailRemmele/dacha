import type { SceneDefinition } from 'dacha';
import type { Project } from '../project';
import type { Draft } from '../../store/store';
import { getUniqueName } from '../../utils/get-unique-name';
import { uuid } from '../../utils/uuid';
import { allocateCopies, renewActorIds, remapActorReferences } from '../copy';
import { DraftEntities } from './draft-entities';

/**
 * Deleting the start scene clears its ID. Each copied scene gets its own
 * mapping from original actor IDs to copies.
 */
export class DraftScenes extends DraftEntities<SceneDefinition> {
  constructor(
    changes: Draft,
    private readProject: () => Project,
  ) {
    super(changes, 'scenes');
  }

  create(name: string): string {
    return this.append({
      id: uuid(),
      name: getUniqueName(name, this.all),
      actors: [],
    });
  }

  remove(id: string): void {
    if (this.changes.find(['startSceneId']) === id) {
      this.changes.set(['startSceneId'], null);
    }
    super.remove(id);
  }

  copy(ids: readonly string[]): string[] {
    return this.changes.guard(() => {
      const { walker } = this.readProject().schemas;
      const { copies, ids: sceneIds } = allocateCopies<SceneDefinition>(
        ids.map((id) => this.get(id)),
        this.all,
      );

      return copies.map((scene) => {
        const actorIds = renewActorIds(scene.actors);
        remapActorReferences(walker, scene.actors, actorIds, {
          scenes: sceneIds,
        });
        return this.append(scene);
      });
    });
  }
}
