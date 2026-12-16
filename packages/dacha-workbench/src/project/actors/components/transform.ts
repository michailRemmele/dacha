import { Transform, type ResolvedActorDefinition } from 'dacha';
import isEqual from 'lodash.isequal';

import type { Published } from '../../types';
import type { Draft } from '../../../store/store';
import type { ActorBinding } from '../hierarchy';

import { prepareComponentFields, resolveComponentStorage } from './storage';

/** Local coordinates for position or per-axis factors for scale. */
export interface Offset {
  readonly x: number;
  readonly y: number;
}

/** Effective local transform after applying defaults and inherited values. */
export interface TransformValues {
  readonly offset: Offset;
  readonly rotation: number;
  readonly scale: Offset;
}

/**
 * Reads the current transform on each access. Editing an inherited value writes
 * only that field to the instance.
 */
export interface DraftTransform extends TransformValues {
  set<K extends keyof TransformValues>(
    name: K,
    value: TransformValues[K],
  ): void;
}

export function readTransform(
  actor: Published<ResolvedActorDefinition>,
): TransformValues {
  const transform = actor.components.find(
    (component) => component.name === Transform.componentName,
  );
  if (!transform) {
    throw new Error(`Missing Transform for ${actor.id}`);
  }

  return transform.config as unknown as TransformValues;
}

export function writeTransform(
  draft: Draft,
  { actor, owner }: ActorBinding,
  name: keyof TransformValues,
  value: number | Offset,
): void {
  if (isEqual(readTransform(actor)[name], value)) {
    return;
  }

  const storage = resolveComponentStorage(owner, Transform.componentName);
  prepareComponentFields(draft, storage, Transform.componentName);

  const saved = typeof value === 'number' ? value : { x: value.x, y: value.y };
  draft.set(storage.fields.concat(name), saved);
}
