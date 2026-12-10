import {
  TemplateResolver,
  type ActorConfig,
  type ResolvedActorConfig,
  type TemplateConfig,
} from 'dacha';

// The store replaces this array on any template edit, including edits to descendants.
const resolvers = new WeakMap<TemplateConfig[], TemplateResolver>();
const emptyTemplates: TemplateConfig[] = [];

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

/** Template descendants have IDs scoped to the template being edited. */
export const resolveAuthoringRoot = (
  templates: TemplateConfig[] | undefined,
  root: ActorConfig,
  path: string[],
): ResolvedActorConfig => {
  const resolver = getTemplateResolver(templates);
  return path[0] === 'templates'
    ? resolver.resolveTemplate(root.id)
    : resolver.resolve(root);
};
