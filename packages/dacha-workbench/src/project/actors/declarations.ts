import type { ActorDefinition, ComponentConfig } from 'dacha';

// Saved additions survive a missing template target. Partial overrides are
// field patches and never belong to a list of complete components.
export function visitDeclarations(
  actors: ActorDefinition[],
  path: string[],
  visit: {
    actor?: (actor: ActorDefinition, path: string[]) => void;
    components?: (components: ComponentConfig[], path: string[]) => void;
  },
): void {
  for (const actor of actors) {
    const current = path.concat('id:' + actor.id);
    visit.actor?.(actor, current);
    if (actor.components) {
      visit.components?.(actor.components, current.concat('components'));
    }
    if (actor.children) {
      visitDeclarations(actor.children, current.concat('children'), visit);
    }
    for (const [key, patch] of Object.entries(actor.overrides ?? {})) {
      const target = current.concat('overrides', key);
      if (patch?.addedComponents) {
        visit.components?.(
          patch.addedComponents,
          target.concat('addedComponents'),
        );
      }
      if (patch?.addedChildren) {
        visitDeclarations(
          patch.addedChildren,
          target.concat('addedChildren'),
          visit,
        );
      }
    }
  }
}
