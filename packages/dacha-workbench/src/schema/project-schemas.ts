import {
  ReferenceWalker,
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

export interface SchemaEntry<T = unknown> {
  name: string;
  schema: WidgetSchema;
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
