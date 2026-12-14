import type { ActorDefinition, TemplateDefinition } from 'dacha';

const referencesTemplate = (
  actor: ActorDefinition,
  matches: (id: string) => boolean,
): boolean => {
  const visit = (child: ActorDefinition): boolean =>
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
  templates: TemplateDefinition[],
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
