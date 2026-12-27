import {
  Transform,
  type Field,
  type InlineActorDefinition,
  type Overrides,
  type Point,
  type ReferenceWalker,
  type ScriptFieldKind,
} from 'dacha';

import { visitDeclarations } from './declarations';
import { qualifyActorId } from './identity';
import { createPlacementOverrides } from './placement';

type Values = Record<string, unknown>;

export interface TemplateReferences {
  walker: ReferenceWalker;
  lookup: LookupFields;
}

type LookupFields = (
  kind: 'component' | ScriptFieldKind,
  name: string,
) => readonly Field[] | undefined;

// Script options can themselves hold scripts. Clear only actor selections,
// preserving entry IDs, order and all other options in the template.
const clearActorReferences = (
  field: Field,
  values: Values,
  lookup: LookupFields,
): boolean => {
  const value = values[field.name];
  if (field.type === 'actor') {
    if (Array.isArray(value) ? !value.length : !value) {
      return false;
    }

    values[field.name] = Array.isArray(value) ? [] : '';
    return true;
  }

  if (field.type !== 'script' || !value) {
    return false;
  }

  let changed = false;
  for (const entry of Array.isArray(value) ? value : [value]) {
    if (!entry?.options) {
      continue;
    }

    for (const option of lookup(field.kind, entry.name) ?? []) {
      if (clearActorReferences(option, entry.options, lookup)) {
        changed = true;
      }
    }
  }

  return changed;
};

/** Overrides replace a whole component field, even for one option in a script list. */
const splitTemplateFields = (
  name: string,
  config: Values,
  lookup: LookupFields,
): Values => {
  const local: Values = Object.create(null);
  for (const field of lookup('component', name) ?? []) {
    if (field.type !== 'actor' && field.type !== 'script') {
      continue;
    }

    const original = structuredClone(config[field.name]);
    if (clearActorReferences(field, config, lookup)) {
      local[field.name] = original;
    }
  }

  return local;
};

/**
 * Move placement and scene-specific fields out of a private template copy.
 * The returned overrides belong to the original instance in the scene.
 */
export const extractSceneOverrides = (
  template: InlineActorDefinition,
  lookup: LookupFields,
): Overrides => {
  const transform = template.components.find(
    ({ name }) => name === Transform.componentName,
  );
  const offset = transform?.config.offset as Point | undefined;
  if (transform) {
    transform.config.offset = { x: 0, y: 0 };
  }

  const overrides = createPlacementOverrides(offset ?? { x: 0, y: 0 });

  const splitFields = (target: string, name: string, config: Values): void => {
    const local = splitTemplateFields(name, config, lookup);
    if (!Object.keys(local).length) {
      return;
    }

    const patch = overrides[target] ?? {};
    patch.components = { ...patch.components, [name]: local };
    overrides[target] = patch;
  };

  visitDeclarations([template], [], {
    actor: (actor) => {
      if (actor.components) {
        const target = actor === template ? '' : actor.id;
        for (const { name, config } of actor.components) {
          splitFields(target, name, config);
        }
        return;
      }

      for (const [path, patch] of Object.entries(actor.overrides)) {
        const target = qualifyActorId(actor.id, path);
        for (const [name, fields] of Object.entries(patch?.components ?? {})) {
          splitFields(target, name, fields);
        }
        for (const { name, config } of patch?.addedComponents ?? []) {
          const local = overrides[target];
          if (local?.components && Object.hasOwn(local.components, name)) {
            // A replacement masks an older field override. Keep both layers
            // so the hidden reference cannot leak into the replacement.
            local.addedComponents ??= [];
            local.addedComponents.push({
              name,
              config: structuredClone(config),
            });
            splitTemplateFields(name, config, lookup);
          } else {
            splitFields(target, name, config);
          }
        }
      }
    },
  });

  return overrides;
};
