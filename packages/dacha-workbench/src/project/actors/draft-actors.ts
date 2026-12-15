import type { GameDefinition } from 'dacha';
import type { Draft } from '../../store/store';
import { requireSceneActors, type ActorHierarchy } from './hierarchy';
import {
  readTransform,
  writeTransform,
  type DraftTransform,
} from './transform';
import type { Movement, Offset, TransformValues } from './types';

export class DraftActors {
  constructor(
    private draft: Draft,
    private sceneId: string,
  ) {}

  private hierarchy(): ActorHierarchy {
    const game = this.draft.get([]) as GameDefinition;
    return requireSceneActors(game, this.sceneId);
  }

  transform(id: string): DraftTransform {
    const read = (): TransformValues =>
      this.draft.guard(() => readTransform(this.hierarchy().get(id).actor));
    read();
    return {
      get offset(): Offset {
        return read().offset;
      },
      get rotation(): number {
        return read().rotation;
      },
      get scale(): Offset {
        return read().scale;
      },
      set: (name, value) =>
        this.draft.guard(() =>
          writeTransform(this.draft, this.hierarchy().get(id), name, value),
        ),
    };
  }

  setOffsets(moved: readonly Movement[]): void {
    this.draft.guard(() => {
      // Transform writes cannot change ownership. Bind the entire selection before writing.
      const hierarchy = this.hierarchy();
      const targets = moved.map(({ id, offset }) => ({
        binding: hierarchy.get(id),
        offset,
      }));
      for (const { binding, offset } of targets) {
        writeTransform(this.draft, binding, 'offset', offset);
      }
    });
  }
}
