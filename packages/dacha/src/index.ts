export { Engine } from './engine';
export type { EngineOptions } from './engine/engine';
export { Component } from './engine/component';
export * from './engine/decorators';
export { VectorOps, MathOps, Vector } from './engine/math-lib';
export type { Point, Matrix } from './engine/math-lib';

export * from './engine/consts';
export * from './engine/types';
export { WorldSystem, SceneSystem } from './engine/system';
export type {
  System,
  WorldSystemOptions,
  SceneSystemOptions,
} from './engine/system';
export type { Time } from './engine/time';
export type {
  ActorCollectionFilter,
  ActorQueryFilter,
  ActorQueryOptions,
  ActorOptions,
} from './engine/actor';
export type { Entity, EntityOptions } from './engine/entity';
export type {
  EventTarget,
  Event,
  EventType,
  EventPayload,
  ListenerFn,
} from './engine/event-target';
export type { Scene } from './engine/scene';
export type { World, SystemAPIRegistry } from './engine/world';

/**
 * Configuration types of the animation state machine that {@link Animatable} reads.
 *
 * @category Animation
 */
export * as Animation from './contrib/components/animatable/types';

export {
  TemplateResolver,
  type ResolvedActorDefinition,
} from './engine/template/resolve';
export {
  Actor,
  ActorCollection,
  ActorCreator,
  ActorQuery,
} from './engine/actor';
export { Templates } from './engine/template';
export { Assets, Asset, MediaAsset } from './engine/asset';
export type {
  AssetOptions,
  AssetConstructor,
  AssetSources,
  AssetLoadProgress,
  AssetAcquireOptions,
} from './engine/asset';
export { ReferenceWalker } from './engine/reference';
export type {
  Reference,
  ReferenceSources,
  ReferenceVisitor,
} from './engine/reference';
export type {
  SystemConstructor,
  SystemDependencies,
  SystemBinding,
} from './engine/system';
export type { ComponentConstructor } from './engine/component';

export * from './types/events';
export * from './contrib/systems';
export * from './contrib/components';
export * from './contrib/assets';
