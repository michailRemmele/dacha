import type { ActorConfig, TemplateConfig } from 'dacha';

const referencesTemplate = (
  actor: ActorConfig,
  matches: (id: string) => boolean,
): boolean => {
  const visit = (child: ActorConfig): boolean =>
    referencesTemplate(child, matches);
  return actor.templateId === undefined
    ? actor.children.some(visit)
    : matches(actor.templateId) ||
        Object.values(actor.overrides).some((entry) =>
          entry?.addedChildren?.some(visit),
        );
};

/** Adding source below destination creates a cycle if source already reaches destination. */
export const canNestTemplate = (
  templates: TemplateConfig[],
  source: string,
  destination: string,
): boolean => {
  const seen = new Set<string>();
  const reachesDestination = (id: string): boolean => {
    if (id === destination) {
      return true;
    }
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    const template = templates.find((item) => item.id === id);
    return !!template && referencesTemplate(template, reachesDestination);
  };
  return !reachesDestination(source);
};

export const canDeleteTemplates = (
  templates: TemplateConfig[],
  paths: string[][],
): boolean => {
  const roots = new Set(
    paths.filter((path) => path.length === 2).map((path) => path[1].slice(3)),
  );
  if (!roots.size) {
    return true;
  }
  return templates.every(
    (template) =>
      roots.has(template.id) ||
      !referencesTemplate(template, (id) => roots.has(id)),
  );
};
