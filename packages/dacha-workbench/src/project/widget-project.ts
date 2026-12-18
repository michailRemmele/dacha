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

interface Named {
  readonly id: string;
  readonly name: string;
}

/** Look up scenes, templates and assets by ID, and systems and settings by name. */
interface Entries<T> {
  readonly all: readonly Published<T>[];
  find(key: string): Published<T> | undefined;
  /** Throws if the key is missing. Use find for an optional lookup. */
  get(key: string): Published<T>;
}

/** Read-only queries for one render. Actors include inherited children and effective component values. */
export interface WidgetProject {
  readonly startSceneId: string | null;
  readonly scenes: Entries<Named>;
  readonly templates: Entries<Named>;
  readonly systems: Entries<SystemConfig>;
  readonly settings: Entries<GlobalOption>;
  readonly assets: Entries<AssetDefinition>;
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
