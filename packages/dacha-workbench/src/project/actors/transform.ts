import type { Published } from '../types';
import { Transform, type ResolvedActorDefinition } from 'dacha';
import isEqual from 'lodash.isequal';
import type { Draft } from '../../store/store';
import type { ActorBinding } from './hierarchy';
import type { Offset, TransformValues } from './types';
import {
  prepareComponentFields,
  resolveComponentStorage,
} from './component-storage';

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
