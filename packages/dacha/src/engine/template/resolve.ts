import { DEFAULT_TRANSFORM } from '../../contrib/components/transform/defaults';
import { Transform } from '../../contrib/components/transform';
import type { ReferenceWalker, ReferenceVisitor } from '../reference';
import type {
  ActorDefinition,
  ActorOverride,
  Overrides,
  ComponentConfig,
  TemplateDefinition,
} from '../types';

/** @internal */
export interface ResolvedActorDefinition {
  id: string;
  name: string;
  components: ComponentConfig[];
  children: ResolvedActorDefinition[];
  templateId?: string;
}

const getOverride = (
  overrides: Overrides,
  path: string,
): ActorOverride | undefined =>
  Object.hasOwn(overrides, path) ? overrides[path] : undefined;

const checkSourceId = (id: string): void => {
  if (!id || id.includes('/')) {
    throw new Error(`Invalid source actor ID "${id}"`);
  }
};

const checkUniqueIds = (roots: ResolvedActorDefinition[]): void => {
  const seen = new Set<string>();
  const visit = (actor: ResolvedActorDefinition): void => {
    if (seen.has(actor.id)) {
      throw new Error(`Duplicate resolved actor ID "${actor.id}"`);
    }
    seen.add(actor.id);
    actor.children.forEach(visit);
  };
  roots.forEach(visit);
};

const resolveComponents = (
  source: ComponentConfig[],
  override?: ActorOverride,
): ComponentConfig[] => {
  const components = new Map(source.map(({ name, config }) => [name, config]));

  for (const name of override?.removedComponents ?? []) {
    if (name === Transform.componentName) {
      throw new Error(`Cannot remove ${Transform.componentName}`);
    }
    components.delete(name);
  }

  for (const [name, fields] of Object.entries(override?.components ?? {})) {
    const inherited = components.get(name);
    if (inherited) {
      components.set(name, { ...inherited, ...structuredClone(fields) });
    }
  }

  for (const { name, config } of override?.addedComponents ?? []) {
    components.delete(name);
    components.set(name, structuredClone(config));
  }

  const transform = components.get(Transform.componentName);
  components.set(Transform.componentName, {
    ...structuredClone(DEFAULT_TRANSFORM),
    ...transform,
  });

  return Array.from(components, ([name, config]) => ({
    name,
    config,
  }));
};

/**
 * Compiles each template with its base and nested overrides already applied.
 * Paths contain the instance boundaries and the target ID, so moving a node
 * between plain parents preserves its overrides and runtime ID.
 * @internal
 */
export class TemplateResolver {
  private readonly sources = new Map<string, TemplateDefinition>();
  private readonly compiled = new Map<string, ResolvedActorDefinition>();

  constructor(
    templates: readonly TemplateDefinition[],
    private readonly walker?: ReferenceWalker,
  ) {
    for (const source of structuredClone(templates)) {
      if (this.sources.has(source.id)) {
        throw new Error(`Duplicate template ID "${source.id}"`);
      }
      this.sources.set(source.id, source);
    }

    // Compile dependencies first so a placement can reuse the complete relative tree.
    const chain: string[] = [];
    const visit = (actor: ActorDefinition): void => {
      checkSourceId(actor.id);
      if (actor.templateId === undefined) {
        actor.children.forEach(visit);
        return;
      }
      const source = this.requireSource(actor.templateId, actor.id);
      compile(source);
      for (const override of Object.values(actor.overrides)) {
        override?.addedChildren?.forEach(visit);
      }
    };
    const compile = (source: TemplateDefinition): void => {
      if (this.compiled.has(source.id)) {
        return;
      }
      const start = chain.indexOf(source.id);
      if (start !== -1) {
        throw new Error(
          `Template cycle: ${[...chain.slice(start), source.id].join(' -> ')}`,
        );
      }
      chain.push(source.id);
      visit(source);
      const resolved = this.expand(source, source.id, source.id);
      checkUniqueIds([resolved]);
      this.compiled.set(source.id, resolved);
      chain.pop();
    };
    this.sources.forEach(compile);
  }

  private requireSource(id: string, actorId?: string): TemplateDefinition {
    const source = this.sources.get(id);
    if (!source) {
      throw new Error(
        actorId === undefined
          ? `Missing template "${id}"`
          : `Actor "${actorId}" references missing template "${id}"`,
      );
    }
    return source;
  }

  has(id: string): boolean {
    return this.sources.has(id);
  }

  get(id: string): TemplateDefinition {
    return structuredClone(this.requireSource(id));
  }

  getAll(): TemplateDefinition[] {
    return structuredClone([...this.sources.values()]);
  }

  resolveInstance(templateId: string, id: string): ResolvedActorDefinition {
    const { name } = this.requireSource(templateId);
    return this.resolve({ id, name, templateId, overrides: {} });
  }

  resolveTemplate(id: string): ResolvedActorDefinition {
    this.requireSource(id);
    return structuredClone(this.compiled.get(id)!);
  }

  resolveActors(actors: readonly ActorDefinition[]): ResolvedActorDefinition[] {
    const roots = actors.map((actor) => this.resolveActor(actor));
    checkUniqueIds(roots);
    return roots;
  }

  resolve(actor: ActorDefinition): ResolvedActorDefinition {
    return this.resolveActors([actor])[0];
  }

  private resolveActor(
    actor: ActorDefinition,
    scopeId?: string,
  ): ResolvedActorDefinition {
    checkSourceId(actor.id);
    const id = scopeId ? `${scopeId}/${actor.id}` : actor.id;
    return this.expand(actor, id, scopeId);
  }

  /**
   * A scene-added torch keeps its saved ID even under an inherited wall.
   * A torch added by a variant gets the defining instance's prefix (`scopeId`).
   */
  private expand(
    actor: ActorDefinition,
    instanceId: string,
    scopeId?: string,
  ): ResolvedActorDefinition {
    const { templateId } = actor;
    if (templateId === undefined) {
      return {
        id: instanceId,
        name: actor.name,
        components: resolveComponents(structuredClone(actor.components)),
        children: actor.children.map((child) =>
          this.resolveActor(child, scopeId),
        ),
      };
    }

    this.requireSource(templateId, actor.id);
    const base = this.compiled.get(templateId)!;

    const mapActorReference: ReferenceVisitor = ({ type, id }) => {
      if (type !== 'actor') {
        return;
      }

      if (id === templateId) {
        return instanceId;
      }

      if (id.startsWith(templateId + '/')) {
        return instanceId + id.slice(templateId.length);
      }
    };

    // Cached IDs start with the template root ID. The root itself has an empty key.
    const getOverridePath = (node: ResolvedActorDefinition): string =>
      node.id.slice(templateId.length + 1);

    const resolveInheritedActor = (
      node: ResolvedActorDefinition,
    ): ResolvedActorDefinition => {
      const path = getOverridePath(node);
      const override = getOverride(actor.overrides, path);

      // Local overrides already refer to actors in the enclosing template or scene.
      const inherited = structuredClone(node.components);
      this.walker?.visitComponents(inherited, mapActorReference);
      const components = resolveComponents(inherited, override);

      const children = node.children
        .filter(
          (child) =>
            !getOverride(actor.overrides, getOverridePath(child))?.removed,
        )
        .map(resolveInheritedActor);

      for (const added of override?.addedChildren ?? []) {
        children.push(this.resolveActor(added, scopeId));
      }

      return {
        ...node,
        id: path ? `${instanceId}/${path}` : instanceId,
        name: override?.name ?? node.name,
        components,
        children,
      };
    };

    return { ...resolveInheritedActor(base), name: actor.name, templateId };
  }
}
