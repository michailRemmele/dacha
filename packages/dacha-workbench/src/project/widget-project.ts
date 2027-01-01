import type {
  AssetDefinition,
  GlobalOption,
  ResolvedActorDefinition,
  SystemConfig,
} from 'dacha';
import { Collection } from './collections/collection';
import type { ActorContext } from './actors/identity';
import type { Project } from './project';
import type { Published } from './types';

/** @inline */
interface Named {
  readonly id: string;
  readonly name: string;
}

/** @inline */
interface Entries<T> {
  /** All entries in project order. */
  readonly all: readonly Published<T>[];
  /** Look up an entry. Returns undefined for a missing key. */
  find(key: string): Published<T> | undefined;
  /** Throws if the key is missing. Use find for an optional lookup. */
  get(key: string): Published<T>;
}

/**
 * Read the project snapshot supplied by {@link useProject}.
 * Use {@link Fields} to edit the current form.
 *
 * Each collection supports the same three operations.
 *
 * | Expression | Result |
 * | --- | --- |
 * | `collection.all` | All entries in project order. |
 * | `collection.find(key)` | The entry or `undefined` if the key is missing. |
 * | `collection.get(key)` | The entry. Throws if the key is missing. |
 *
 * @category Fields & Project
 */
export interface WidgetProject {
  /** ID of the scene to open at startup, or null if none is set. */
  readonly startSceneId: string | null;
  /** Scene names and IDs, keyed by scene ID. */
  readonly scenes: Entries<Named>;
  /** Template names and IDs, keyed by template ID. */
  readonly templates: Entries<Named>;
  /** World systems keyed by name. */
  readonly systems: Entries<SystemConfig>;
  /** Global options keyed by name. */
  readonly settings: Entries<GlobalOption>;
  /** Asset definitions keyed by asset ID. */
  readonly assets: Entries<AssetDefinition>;
  /**
   * Get the root actors of a scene or template. Each actor includes its
   * inherited children. Pass `{ kind: "scene", id }` or `{ kind: "template", id }`.
   * The call throws if the scene or template is missing.
   *
   * @example
   * Count the root actors in a scene that the user might delete.
   * ```ts
   * import { useProject } from 'dacha-workbench';
   *
   * const useRootCount = (id: string) => useProject((project) => {
   *   if (!project.scenes.find(id)) {
   *     return undefined;
   *   }
   *
   *   return project.actors({ kind: 'scene', id }).length;
   * });
   * ```
   */
  actors(context: ActorContext): Published<ResolvedActorDefinition[]>;
}

const headers = new WeakMap<readonly Named[], Entries<Named>>();

function names(items: readonly Named[]): Entries<Named> {
  let entries = headers.get(items);
  if (!entries) {
    const all = Object.freeze(
      items.map(({ id, name }) => Object.freeze({ id, name })),
    );
    entries = new Collection(
      () => all,
      (item) => item.id,
    );
    headers.set(items, entries);
  }
  return entries;
}

const views = new WeakMap<Project, WidgetProject>();

/** Keep the declaration tree and the resolver's owner bindings private. */
export function widgetProject(project: Project): WidgetProject {
  let view = views.get(project);
  if (!view) {
    view = Object.freeze({
      startSceneId: project.startSceneId,
      scenes: names(project.scenes.all),
      templates: names(project.templates.all),
      assets: project.assets,
      systems: project.systems,
      settings: project.settings,
      actors: (context: ActorContext) => project.actors(context).roots,
    });
    views.set(project, view);
  }
  return view;
}
