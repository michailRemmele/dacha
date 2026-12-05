/**
 * A game-wide setting in {@link Config}, such as `sorting` or `physics`.
 * Systems read it from `options.globalOptions[name]`.
 *
 * @category Engine
 */
export interface GlobalOption {
  /** The name systems use to read the setting. */
  name: string;
  /** The value of the setting. */
  options: Record<string, unknown>;
}

/**
 * A component in the configuration of an actor or a template.
 *
 * @category Engine
 */
export interface ComponentConfig {
  /** The `componentName` of the component class. */
  name: string;
  /** The values the engine passes to the component constructor. */
  config: Record<string, unknown>;
}

/**
 * An actor defined directly in a scene or template.
 *
 * @category Engine
 */
export interface InlineActorConfig {
  /** The saved actor ID. Use a nonempty string without slashes. */
  id: string;
  /** The actor's name. */
  name: string;
  /** The actor's own components. */
  components: ComponentConfig[];
  /** The actor's own children. */
  children: ActorConfig[];
  /** @internal */
  templateId?: never;
  /** @internal */
  overrides?: never;
}

/**
 * An actor created from a reusable template.
 *
 * @category Engine
 */
export interface TemplatedActorConfig {
  /** The saved actor ID. Use a nonempty string without slashes. */
  id: string;
  /** The actor's name. */
  name: string;
  /** The ID of the source template. */
  templateId: string;
  /** Local changes to the root and its inherited descendants. */
  overrides: Overrides;
  /** @internal */
  components?: never;
  /** @internal */
  children?: never;
}

/**
 * A saved actor with its own components and children or a reference to a template.
 *
 * @category Engine
 */
export type ActorConfig = InlineActorConfig | TemplatedActorConfig;

/**
 * A reusable actor definition registered at the root of the template collection.
 *
 * @category Engine
 */
export type TemplateConfig = ActorConfig;

/**
 * Changes keyed by relative actor ID. The empty string targets the root.
 * Join nested instance IDs and the target ID with slashes, e.g. `torch/flame`.
 *
 * @category Engine
 */
export type Overrides = Partial<Record<string, ActorOverride>>;

/**
 * Changes to a single inherited actor.
 *
 * @category Engine
 */
export interface ActorOverride {
  /** Replaces the name of an inherited descendant. */
  name?: string;
  /** Overrides whole fields by component name and literal field name. */
  components?: Record<string, Record<string, unknown>>;
  /** Full configurations of added components. A matching name replaces the component. */
  addedComponents?: ComponentConfig[];
  /** Names of inherited components to remove. Removing `Transform` throws. */
  removedComponents?: string[];
  /** Children to append after the inherited children. */
  addedChildren?: ActorConfig[];
  /** Removes an inherited descendant and its subtree. */
  removed?: boolean;
}

/**
 * A system that runs in the game, with its options.
 *
 * The order of `systems` in {@link Config} is the order in which the systems
 * run every frame.
 *
 * @category Engine
 */
export interface SystemConfig {
  /** The `systemName` of the system class. */
  name: string;
  /** The options the engine passes to the system constructor. */
  options: Record<string, unknown>;
}

/**
 * A scene and the actors in it.
 *
 * @category Engine
 */
export interface SceneConfig {
  /** A unique id. Use it to load the scene. */
  id: string;
  /** The name of the scene. */
  name: string;
  /** The top-level actors of the scene. */
  actors: ActorConfig[];
}

/**
 * A project asset, such as a texture or a sound.
 *
 * @category Engine
 */
export interface AssetConfig {
  /** A unique id. Use it with {@link Assets.get}. */
  id: string;
  /** The name of the asset. */
  name: string;
  /** The `assetName` of the asset class, such as `texture`. */
  kind: string;
  /** The data the engine passes to the asset class. */
  data: Record<string, unknown>;
}

/**
 * The whole game configuration. The editor writes it, and {@link Engine} runs it.
 *
 * @see [Configuration](https://dachajs.org/concepts/configuration/)
 *
 * @category Engine
 */
export interface Config {
  /** The scenes of the game. */
  scenes: SceneConfig[];
  /** The actor templates. */
  templates: TemplateConfig[];
  /** The systems that run, in the order they run. */
  systems: SystemConfig[];
  /** The project assets. */
  assets: AssetConfig[];
  /** The id of the scene the engine loads first. {@link Engine.play} throws without it. */
  startSceneId: string | null;
  /** Game-wide settings. */
  globalOptions: GlobalOption[];
}
