import {
  ReferenceWalker,
  type SchemaKind,
  type TemplateDefinition,
  type ComponentConstructor,
  type SystemConstructor,
  type AssetConstructor,
  type BehaviorConstructor,
} from 'dacha';
import type {
  ShaderConstructor,
  FilterEffectConstructor,
} from 'dacha/renderer';
import { HierarchyResolver } from '../project/actors/hierarchy';
import type { Published } from '../project/types';
import type { WidgetSchema } from '../types/widget-schema';

/** @inline */
export interface SchemaEntry<T = unknown> {
  /** Registered class name. */
  name: string;
  /** Form definition for the class. */
  schema: WidgetSchema;
  /** Translation namespace for this entry. */
  namespace: string;
  /** The decorated class. */
  class: T;
}

export interface CollectedSchemas {
  components: SchemaEntry<ComponentConstructor>[];
  systems: SchemaEntry<SystemConstructor>[];
  assets: SchemaEntry<AssetConstructor>[];
  behaviors: SchemaEntry<BehaviorConstructor>[];
  shaders: SchemaEntry<ShaderConstructor>[];
  filterEffects: SchemaEntry<FilterEffectConstructor>[];
}

/** The group of {@link CollectedSchemas} that holds each schema kind. */
export const SCHEMA_GROUPS: Record<SchemaKind, keyof CollectedSchemas> = {
  component: 'components',
  system: 'systems',
  asset: 'assets',
  behavior: 'behaviors',
  shader: 'shaders',
  filterEffect: 'filterEffects',
};

const emptyTemplates: TemplateDefinition[] = [];

export const createEmptySchemas = (): CollectedSchemas => ({
  components: [],
  systems: [],
  assets: [],
  behaviors: [],
  shaders: [],
  filterEffects: [],
});

/** One extension load owns its reference rules and the templates compiled with them. */
export class ProjectSchemas {
  readonly walker: ReferenceWalker;
  private readonly resolvers = new WeakMap<
    Published<TemplateDefinition[]>,
    HierarchyResolver
  >();

  constructor(readonly entries = createEmptySchemas()) {
    this.walker = new ReferenceWalker(
      Object.values(entries).flatMap((group: SchemaEntry[]) =>
        group.map((entry) => entry.class),
      ),
    );
  }

  find(kind: SchemaKind, name: string): WidgetSchema | undefined {
    return this.entries[SCHEMA_GROUPS[kind]].find(
      (entry) => entry.name === name,
    )?.schema;
  }

  getResolver(
    templates: Published<TemplateDefinition[]> = emptyTemplates,
  ): HierarchyResolver {
    let resolver = this.resolvers.get(templates);
    if (!resolver) {
      resolver = new HierarchyResolver(templates, this.walker);
      this.resolvers.set(templates, resolver);
    }

    return resolver;
  }
}
