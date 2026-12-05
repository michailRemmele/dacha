import type { ActorCreator } from '../actor/actor-creator';
import type { Actor } from '../actor/actor';
import type { ActorConfig, TemplateConfig } from '../types';
import { uuid } from '../utils/uuid';
import { TemplateResolver, type ResolvedActorConfig } from './resolve';

/**
 * The project's root templates. Systems and behaviors receive this registry in their options.
 * @category Actors & Components
 */
export class Templates {
  private resolver: TemplateResolver;

  /** @internal */
  constructor(
    private readonly creator: ActorCreator,
    templates: TemplateConfig[] = [],
  ) {
    this.resolver = new TemplateResolver(templates);
  }

  /** @internal Replaces the graph once all definitions have been validated. */
  replaceAll(templates: TemplateConfig[]): void {
    this.resolver = new TemplateResolver(templates);
  }

  /** Checks whether the project defines a root template with this ID. */
  has(id: string): boolean {
    return this.resolver.has(id);
  }

  /**
   * Returns a copy of the saved root template.
   * @throws Error if the ID is unknown.
   */
  get(id: string): TemplateConfig {
    return this.resolver.get(id);
  }

  /** Returns copies of all saved root templates. */
  getAll(): TemplateConfig[] {
    return this.resolver.getAll();
  }

  /** @internal */
  resolve(id: string): ResolvedActorConfig {
    return this.resolver.resolveTemplate(id);
  }

  /** @internal */
  resolveActors(actors: readonly ActorConfig[]): ResolvedActorConfig[] {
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
