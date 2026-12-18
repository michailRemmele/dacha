import type { GameDefinition } from 'dacha';

import { DraftComponents } from './components/edit';

import type { Draft } from '../../store/store';
import type { DraftTemplates } from '../collections/draft-templates';

import { qualifyLocalActorId, type ActorContext } from './identity';
import { getRemovedChildren } from './removed-children';
import {
  requireHierarchy,
  type ActorBinding,
  type ActorHierarchy,
} from './hierarchy';
import {
  readTransform,
  writeTransform,
  type DraftTransform,
  type Offset,
  type TransformValues,
} from './components/transform';
import {
  resolveDestination,
  createActorDefinition,
  appendActors,
  createTemplateInstance,
} from './placement';

/**
 * A canvas drag saves each position relative to the actor's parent.
 */
interface Movement {
  readonly id: string;
  offset: Offset;
}

/**
 * Edits one scene or template by resolved actor ID. Each lookup sees earlier
 * edits in this transaction. Bindings returned by all, find and get keep the
 * values they had at lookup time.
 */
export class DraftActors {
  constructor(
    private draft: Draft,
    private context: ActorContext,
    private templates: DraftTemplates,
  ) {}

  components(id: string): DraftComponents {
    return new DraftComponents(this.draft, () => this.get(id));
  }

  private getHierarchy(): ActorHierarchy {
    const game = this.draft.get([]) as GameDefinition;
    return requireHierarchy(game, this.context);
  }

  get all(): readonly ActorBinding[] {
    return this.draft.guard(() => this.getHierarchy().all);
  }

  find(id: string): ActorBinding | undefined {
    return this.draft.guard(() => this.getHierarchy().find(id));
  }

  get(id: string): ActorBinding {
    return this.draft.guard(() => this.getHierarchy().get(id));
  }

  /** Returns the new actor's resolved ID in this scene or template. */
  create(name: string, parentId?: string): string {
    return this.draft.guard(() => {
      const actor = createActorDefinition(name);
      const target = resolveDestination(this.getHierarchy(), parentId);

      appendActors(this.draft, target, [actor]);

      return qualifyLocalActorId(this.context, actor.id);
    });
  }

  place(templateId: string, offset: Offset, parentId?: string): void {
    this.draft.guard(() => {
      const template = this.templates.get(templateId);
      const target = resolveDestination(this.getHierarchy(), parentId);
      const instance = createTemplateInstance(template, offset);

      appendActors(this.draft, target, [instance]);
    });
  }

  rename(id: string, name: string): void {
    const { actor, owner } = this.get(id);
    if (actor.name === name) {
      return;
    }

    let path = owner.savedPath;
    if (owner.target) {
      path = path.concat('overrides', owner.target);
      this.draft.ensure(path, {});
    }

    this.draft.set(path.concat('name'), name);
  }

  /** Clears an inherited child's local name so the current base name applies. */
  revertName(id: string): void {
    const { owner } = this.get(id);
    if (!owner.target) {
      return;
    }

    const path = owner.savedPath.concat('overrides', owner.target, 'name');
    if (this.draft.find(path) !== undefined) {
      this.draft.remove(path);
    }
  }

  /** Restoring a hidden branch can expose conflicting IDs and abort the edit. */
  restore(parentId: string, id: string): void {
    this.draft.guard(() => {
      const parent = this.get(parentId);
      const game = this.draft.get([]) as GameDefinition;
      const child = getRemovedChildren(game, parent).find(
        (item) => item.id === id,
      );
      if (!child) {
        throw new Error('Cannot restore ' + id + ' under ' + parentId);
      }

      this.draft.remove(
        parent.owner.savedPath.concat('overrides', child.target, 'removed'),
      );

      // Resolution also detects collisions in previously hidden additions.
      const restored = this.get(id);
      if (restored.parentId !== parentId) {
        throw new Error('Invalid restored parent for ' + id);
      }
    });
  }

  transform(id: string): DraftTransform {
    const read = (): TransformValues =>
      this.draft.guard(() => readTransform(this.getHierarchy().get(id).actor));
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
          writeTransform(this.draft, this.getHierarchy().get(id), name, value),
        ),
    };
  }

  setOffsets(moved: readonly Movement[]): void {
    this.draft.guard(() => {
      // Transform writes cannot change ownership. Bind the entire selection before writing.
      const hierarchy = this.getHierarchy();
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
