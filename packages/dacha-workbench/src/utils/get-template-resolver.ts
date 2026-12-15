import {
  TemplateResolver,
  type TemplateDefinition,
} from 'dacha';

// The store replaces this array on any template edit, including edits to descendants.
const resolvers = new WeakMap<TemplateDefinition[], TemplateResolver>();
const emptyTemplates: TemplateDefinition[] = [];

export const getTemplateResolver = (
  templates = emptyTemplates,
): TemplateResolver => {
  let resolver = resolvers.get(templates);
  if (!resolver) {
    resolver = new TemplateResolver(templates);
    resolvers.set(templates, resolver);
  }
  return resolver;
};
