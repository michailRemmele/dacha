import type { Published } from '../project/types';
import { TemplateResolver, type TemplateDefinition } from 'dacha';

// The store replaces this array on any template edit, including edits to descendants.
const resolvers = new WeakMap<
  Published<TemplateDefinition[]>,
  TemplateResolver
>();
const emptyTemplates: TemplateDefinition[] = [];

export const getTemplateResolver = (
  templates: Published<TemplateDefinition[]> = emptyTemplates,
): TemplateResolver => {
  let resolver = resolvers.get(templates);
  if (!resolver) {
    resolver = new TemplateResolver(templates as TemplateDefinition[]);
    resolvers.set(templates, resolver);
  }
  return resolver;
};
