import { Transform, type GameDefinition, type Point } from 'dacha';
import isEqual from 'lodash.isequal';

import type { Draft } from '../../store/store';
import type { DraftTemplates } from '../collections/draft-templates';

import { DraftComponents } from './components/edit';
import {
  getRelativeTarget,
  qualifyLocalActorId,
  type ActorContext,
} from './identity';
import {
  requireHierarchy,
  type ActorBinding,
  type ActorHierarchy,
} from './hierarchy';
import { resolveComponentFields } from '../fields/owner';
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
  offset: Readonly<Point>;
}

/**
 * Edits one scene or template by resolved actor ID. Each lookup sees earlier
 * edits in this transaction. Bindings returned by find and get keep the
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

  place(templateId: string, offset: Readonly<Point>, parentId?: string): void {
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
    const binding = this.get(id);
    if (!binding.isNameOverridden) {
      return;
    }

    const { savedPath, target } = binding.owner;
    this.draft.remove(savedPath.concat('overrides', target, 'name'));
  }

  /** Restore direct children together so conflicts in any branch abort the edit. */
  restore(parentId: string, ids: readonly string[]): void {
    this.draft.guard(() => {
      const parent = this.get(parentId);
      const available = new Set(
        parent.removedChildren.map((child) => child.id),
      );
      for (const id of ids) {
        if (!available.delete(id)) {
          throw new Error('Cannot restore ' + id + ' under ' + parentId);
        }
      }

      for (const id of ids) {
        const target = getRelativeTarget(parent.ownerId, id);
        this.draft.remove(
          parent.owner.savedPath.concat('overrides', target, 'removed'),
        );
      }

      // Resolve once after all writes, including previously hidden additions.
      const restored = this.getHierarchy();
      for (const id of ids) {
        if (restored.get(id).parentId !== parentId) {
          throw new Error('Invalid restored parent for ' + id);
        }
      }
    });
  }

  setOffsets(moved: readonly Movement[]): void {
    this.draft.guard(() => {
      // Transform writes cannot change ownership. Bind the entire selection before writing.
      const hierarchy = this.getHierarchy();
      const targets = moved.map(({ id, offset }) => {
        const fields = resolveComponentFields(
          hierarchy.get(id),
          Transform.componentName,
        );
        if (!fields) {
          throw new Error('Missing Transform for ' + id);
        }
        return { fields, offset: { x: offset.x, y: offset.y } };
      });

      for (const { fields, offset } of targets) {
        if (!isEqual(fields.values.offset, offset)) {
          fields.write(this.draft, 'offset', offset);
        }
      }
    });
  }
}
