import type { ReferenceWalker } from '../reference';
import type { ActorCreator } from '../actor/actor-creator';
import type { Actor } from '../actor/actor';
import type { ActorDefinition, TemplateDefinition } from '../types';
import { uuid } from '../utils/uuid';
import { TemplateResolver, type ResolvedActorDefinition } from './resolve';

/**
 * The project's root templates. Systems and behaviors receive this registry in their options.
 * @category Actors & Components
 */
export class Templates {
  private resolver: TemplateResolver;

  /** @internal */
  constructor(
    private readonly creator: ActorCreator,
    templates: TemplateDefinition[] = [],
    private readonly walker?: ReferenceWalker,
  ) {
    this.resolver = new TemplateResolver(templates, this.walker);
  }

  /** @internal Replaces the graph once all definitions have been validated. */
  replaceAll(templates: TemplateDefinition[]): void {
    this.resolver = new TemplateResolver(templates, this.walker);
  }

  /** Checks whether the project defines a root template with this ID. */
  has(id: string): boolean {
    return this.resolver.has(id);
  }

  /**
   * Returns a copy of the saved root template.
   * @throws Error if the ID is unknown.
   */
  get(id: string): TemplateDefinition {
    return this.resolver.get(id);
  }

  /** Returns copies of all saved root templates. */
  getAll(): TemplateDefinition[] {
    return this.resolver.getAll();
  }

  /** @internal */
  resolve(id: string): ResolvedActorDefinition {
    return this.resolver.resolveTemplate(id);
  }

  /** @internal */
  resolveActors(actors: readonly ActorDefinition[]): ResolvedActorDefinition[] {
    return this.resolver.resolveActors(actors);
  }

  /**
   * Creates a detached actor with a fresh ID. Append it to a scene or another actor.
   * @throws Error if the template ID is unknown.
   */
  spawn(id: string): Actor {
    return this.creator.create(this.resolver.resolveInstance(id, uuid()));
  }
}
