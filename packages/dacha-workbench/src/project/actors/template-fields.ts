import {
  Transform,
  type InlineActorDefinition,
  type Overrides,
  type Point,
  type ReferenceWalker,
} from 'dacha';

import { visitDeclarations } from './declarations';
import { qualifyActorId, remapActorId, remapTemplateActorId } from './identity';
import { createPlacementOverrides } from './placement';

type Values = Record<string, unknown>;

/**
 * Move placement and scene-specific fields out of a private template copy.
 * The returned overrides belong to the original instance in the scene.
 */
export const extractSceneOverrides = (
  template: InlineActorDefinition,
  walker: ReferenceWalker,
  rootId: string,
  ids: ReadonlyMap<string, string>,
): Overrides => {
  const transform = template.components.find(
    ({ name }) => name === Transform.componentName,
  );
  const offset = transform?.config.offset as Point | undefined;
  if (transform) {
    transform.config.offset = { x: 0, y: 0 };
  }

  const overrides = createPlacementOverrides(offset ?? { x: 0, y: 0 });

  // Keep the original whole field for a mixed list. Scene links in that
  // copy are redirected together with incoming links after placement.
  const extractSceneFields = (name: string, config: Values): Values => {
    const original = structuredClone(config);
    const sceneFields: Values = Object.create(null);

    walker.visitComponent(name, config, ({ type, id }, field) => {
      if (type !== 'actor') {
        return;
      }

      const target = id === rootId ? rootId : remapActorId(id, ids);
      if (target) {
        return remapTemplateActorId(target, rootId, template.id);
      }

      sceneFields[field] = original[field];
      return null;
    });

    return sceneFields;
  };

  const extractComponentOverrides = (
    target: string,
    name: string,
    config: Values,
  ): void => {
    const sceneFields = extractSceneFields(name, config);
    if (!Object.keys(sceneFields).length) {
      return;
    }

    const patch = overrides[target] ?? {};
    patch.components = { ...patch.components, [name]: sceneFields };
    overrides[target] = patch;
  };

  visitDeclarations([template], [], {
    actor: (actor) => {
      if (actor.components) {
        const target = actor === template ? '' : actor.id;
        for (const { name, config } of actor.components) {
          extractComponentOverrides(target, name, config);
        }
        return;
      }

      for (const [path, patch] of Object.entries(actor.overrides)) {
        const target = qualifyActorId(actor.id, path);
        for (const [name, fields] of Object.entries(patch?.components ?? {})) {
          extractComponentOverrides(target, name, fields);
        }

        for (const { name, config } of patch?.addedComponents ?? []) {
          const sceneOverride = overrides[target];
          if (
            sceneOverride?.components &&
            Object.hasOwn(sceneOverride.components, name)
          ) {
            // A replacement masks an older field override. Keep both layers
            // so the hidden reference cannot leak into the replacement.
            sceneOverride.addedComponents ??= [];
            sceneOverride.addedComponents.push({
              name,
              config: structuredClone(config),
            });
            extractSceneFields(name, config);
          } else {
            extractComponentOverrides(target, name, config);
          }
        }
      }
    },
  });

  return overrides;
};
