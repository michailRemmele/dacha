# Changelog

All notable changes to `dacha`, `dacha-workbench` and `create-dacha`. The three packages
share one version number, so they share this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
project follows [semantic versioning](https://semver.org/spec/v2.0.0.html). While the
version stays below 1.0.0, a minor bump may carry breaking changes.

Releases made before this file existed are recorded in the
[git tags](https://github.com/michailRemmele/dacha/tags).

## Unreleased

### Fixed

- Workbench preserves spaces in names when it increments a numeric suffix
  on a copy. For example, copying `New pose 2` creates `New pose 3`.
- Escape cancels a row drag in a custom editor and leaves the editor open.
- Closing a custom editor accepts a valid draft in a Workbench field once.
  If the target disappears, Workbench discards the draft.
- Workbench ignores late widget edits when the field owner is missing or
  the project has reloaded its schemas since the widget opened.
- Nested fields in Workbench script widgets inherit the nearest `Field`
  context. A custom context now applies only to that branch of the form.
- Workbench keeps Undo and Redo in the active window. After pressing Enter
  in an inspector field or choosing an option, you can undo the edit without
  clicking elsewhere. Each change to a list of tags or selected options is a
  separate undo step. Text keeps its own history while you type.
- Stepping a number with the arrow keys or buttons creates an undo step.
  Leaving a multiline field commits the whole text as one edit.
- Undo and Redo leave previous project edits untouched while the color picker is open.
- The Animation Editor uses one clipboard for states, transitions and frames.
- Escape cancels an unconfirmed edit in a single-line inspector field.
  Press Escape again to close the Animation Editor.
- Long Overrides menus scroll within the window.
- The Workbench color picker shows the current color after Revert, Undo and
  Redo. Closing the picker immediately after a change keeps the last color.
- You can edit one axis of a vector after Revert when the template has no
  value for that vector. Workbench uses the field default for the other axis.
- Workbench clears the unsaved changes indicator after saving when the window loses focus.
- The animation editor clears the initial state when you delete it. Frames
  and transitions stay individually selectable when moved into a copied state.
- The starter project's TypeScript configuration supports TSX widgets.
- TypeScript 6 can check widget types in the starter game without extra UI
  dependencies. Both packages use PixiJS 8.21.0 to avoid duplicate WebGPU
  declarations.
- Extensions can import `react/jsx-runtime` from the same React build as Workbench.
- `useExtension()` now returns the loaded project modules alongside events
  and translations.
- Workbench keeps actor selection when you move a branch. Copy and move
  check the entire selection, including actors added under inherited parents.
  Template deletion skips dependencies inside branches it already removes.
- Workbench clears the start scene when you delete it. Undo restores both the
  scene and its start setting.
- Workbench fills missing schema defaults in components and children added
  to template instances, including saved overrides whose targets are gone.
- Workbench fills new script options with their defaults in overridden
  behavior lists and other script fields. Other fields keep their inheritance.

### Added

- The [API reference](https://dachajs.org/api/) covers the engine and Workbench.
  Search results show which package exports each symbol.
- `npm run docs:api` validates both packages separately and builds the shared
  reference. Use `npm run docs:api:workbench` to check just Workbench.
- Workbench widget types include JSX examples for opening an editor,
  drawing fields, reordering rows and selecting tree nodes.
- The Workbench API reference groups widgets, inputs, hooks and types by task.
  Expand Workbench in the sidebar to see the groups directly. Expand long
  types on demand for project collections, actor trees and icon names.
  New examples cover script options, conditional fields, scene actors and
  clearing a selection. TypeDoc checks each entry's description and category.
- Build custom editors with `Tree`, `TreeNode` and `SortableList` from
  `dacha-workbench`. Use `FieldRow`, `ReferenceSelect`, `RangeInput`,
  `LabelledRangeInput` and `Icon` for custom fields.
- Use `useEditorCommands` with `EditorCommands` to handle Copy, Cut, Paste
  and Delete in a custom editor. Widgets can call `useBlockUndoRedo` to
  pause project history during a gesture.
- Open a custom editor from Inspector with `EditorWidget`. Use
  `useEditorWidget()` to edit the same fields from different views and
  close the window. Only one custom editor can open at a time per project.
  Workbench shares Undo and Redo across views of the same target.
- Custom widgets can pass `{ kind, context }` as the third argument to
  `WidgetField.script()` to specify the script kind and set a context
  for its nested fields.
- Create a template from a scene actor and its children. The original actor
  becomes a linked instance and keeps external actor references as overrides.
- Choose actors inside templates in Inspector. Each instance references
  its own actors, including in behavior options.
- In Explorer, search by name to add a template instance to a scene,
  under an actor or inside another template.
- Explorer context menus now show icons in Scenes, Templates and Assets.
- Hover over a field label to read help in Inspector. Workbench uses the
  first paragraph of the field's JSDoc. Set `description` to supply plain
  text, including for fields in arrays and precompiled libraries. An empty
  string hides the help. Project settings also have help text. In a custom
  widget, pass `description` to `Section` to show help on its heading.
- In Scenes and Templates, green cubes mark local actors. Blue cubes mark
  linked actors. Orange cubes mark local changes on a linked actor. Placing
  an instance anywhere in a scene keeps its cube blue if only its offset changes.
- Inspector highlights local field overrides, including the position of a
  placed instance. Revert a field or an inherited child's name beside its
  label. The component menu lists hidden fields too. Revert all resets only
  that component's fields in one undo step.
- Inspector marks added components with a plus. Restore a removed component
  to recover its overrides, or add a replacement with fresh defaults.
  Follow Base template to open a variant's immediate base.
- Right-click a parent in Explorer and choose Restore child. Restore all
  brings back its hidden direct children in one undo step. Local edits return
  with each child. Descendants removed separately stay hidden.
- Explorer selects new children and expands the destination after paste or
  drop. Editing an actor in Inspector keeps manually collapsed branches closed.
- Set `icon` in `@DefineAsset` to show a Gravity UI icon in the Assets tree and the Add New Asset menu.
- Workbench now records a canvas drag as one transaction, even for multiple
  actors. The Inspector and canvas share undo and redo. The preview rebuilds
  the active scene once per edit.

### Changed

- The [Custom widgets guide](https://dachajs.org/game-code/custom-widgets/#open-a-custom-editor)
  now links to the [Workbench API](https://dachajs.org/api/modules/dacha-workbench.html)
  for the list of controls and examples.
- The built-in Animation Editor now uses the public Workbench widget API.
- Copying actors between scenes clears references to actors outside the copy.
- **Breaking:** Remove `title` from class decorators, `@DefineField`, schemas
  and `Field` props. Workbench uses the registered class name and field key
  for display. Set `formatWidgetNames` to `false` to show them as written.
  Use `label` on `Field` for a custom widget label. Keep `title` on select
  options. Leave saved names and keys unchanged, including `Mesh.material`,
  which now appears as **Material**.

- **Breaking:** Animation state machines now live in shared `Animation` data assets.
  Open the Animation Editor from Assets. Each actor keeps its own playback.
  The starter project and Workbench fixture use the new format.

  **Before opening an existing project in the new Workbench**, back up its game file.
  There is no automatic migration.

  1. In the previous version, resolve the effective `states` and `initialState` for
     every layer that overrides either field. Check scenes, templates, variants,
     nested actors, `addedChildren` and `addedComponents`.
  2. For each independent machine, add an entry to `assets` with a unique `id`,
     a `name`, `kind: "animation"` and both fields in `data`. Keep all internal IDs,
     frames and transitions. Use a separate asset for each partial override.
     That layer now replaces the whole reference and stops inheriting either field.
  3. Replace each `Animatable` config with `{ "animation": "asset-id" }`.
     Replace overrides of the old fields with the same reference in
     `components.Animatable`. Use `""` to clear the reference.
  4. Import `Animation` from `dacha` and add it to the engine's `assets` classes.
     Replace `Animation.StateConfig` and similar names with type imports such as
     `import type { StateConfig } from 'dacha/animation'`.
  5. Read the definition with `assets.get(Animation, component.animation)`.
     Replace `component.setCurrentState(id)` with `component.currentState = id`.
     The property holds an ID or `undefined`. An unknown ID pauses playback
     without throwing. See the [animation guide](https://dachajs.org/systems/animation/).

- **Breaking:** Workbench widgets now receive `fields`. Use `fields.get(name)`
  for one value and `fields.edit` for one undoable group. Use `useProject` for
  read-only queries. Workbench no longer exports `useConfig`, `useStore`,
  `useCommander`, `commands` or `Data`.
  Pass `fields` to `Field` and a single `field` to `InputField`, `MultiField`
  and `DependencyField`. For `DependencyField`, replace `dependencyPath`
  with `current` and keep `dependencyValue`. Dynamic select options receive
  `{ values, globalOptions }`.
- Workbench keeps the last 100 edits in one project history. The main editor
  can undo and redo all edits in order. In a custom editor, including the
  Animation Editor, Undo and Redo stop at the first edit outside the open
  target. Saving the project and reopening the editor preserve both stacks.
- Workbench applies field dependencies in the triggering edit. Set
  `deleteOnHide: false` to keep a local value when the field becomes hidden.

- **Breaking:** Import `GameDefinition` in place of `Config`. The scene, actor
  (including inline, templated and resolved actors), template and asset types now
  end in `Definition`. Keep `ComponentConfig` and `SystemConfig`.
  Pass the game object as `new Engine({ game, systems, components, assets })`.
  In `dacha-workbench.config.cjs`, rename `projectConfig` to `gameFile` and keep
  the same path. These renames do not change the game file.

- **Breaking:** Before opening an old game, back up the file and migrate each
  template instance. Keep its ID, name and template ID. Move local changes
  from `components` and `children` into `overrides`. Use `{}` for an unchanged
  instance. Check references to inherited actors against their new IDs.
  Templates can nest other templates and derive variants. Inherited actors have stable
  instance-qualified IDs. Only instance roots carry `Actor.templateId`.
- Trees in Explorer and the Animation Editor indent each level by 10 px.
- The Workbench Explorer offers copy, cut, paste and delete in the context menus of scenes,
  actors, templates and assets where applicable. Paste on empty space targets the collection
  root or the open scene for actors. Template menus also create children and variants.
  New children take inherited sibling names into account. Moving actors between scenes
  keeps the cut selection available when actor IDs collide.
- Before deleting templates, Workbench shows how many variants and actors
  it will also delete. The dialog lists actors in scenes and other templates
  separately. One undo restores all the deleted items.
- Copying a scene or actor in Workbench remaps references to inherited descendants
  and locally added actors within the copy.
- The preview, Explorer and Inspector show inherited children. Actor reference
  fields can select them by runtime ID. Removing a selected child clears its
  selection and canvas frame.
- Drag a root template onto another template to nest an instance. Changes
  from the canvas and Inspector apply to the same instance. Custom widgets
  and dynamic field options read the effective values. Clearing a single script
  field saves an explicit `null` so it stays empty after reopening.
- Each actor keeps its original `Transform`. Removing or replacing it throws.
  Change position, rotation and scale on the existing component.
- Systems and behaviors spawn detached actors with `options.templates.spawn(id)`.
  `Templates` replaces `TemplateCollection` and `ActorSpawner`. Only project template
  roots are addressable. Scene asset preloading uses effective component values.

## v0.20.0 — 2026-11-16

### Added

- The engine loads assets. Before a scene starts, it loads every media asset that an `asset`
  field refers to: in the components of the scene's actors and of the templates the scene
  reaches, in system options, in the options of behaviors, shaders and filter effects, and
  inside other assets. A scene reaches the templates of its actors and the templates named in
  `template` fields, recursively. A template that only code spawns by id is not loaded in
  advance. When it destroys a scene, it unloads what nothing else holds. The assets in the
  options of a scene system belong to the scene, the assets in the options of a world system
  stay loaded until the game ends. Bitmap fonts stay loaded.
- `assets.acquire(owner, { assets, templates })` holds assets and the assets of templates for an
  owner, and resolves when their media is loaded. `assets.release(owner)` lets them go. A
  second `acquire` by the same owner replaces what it holds. The owner is an object or a
  string; the same string is the same owner in the whole game.
- `MediaAsset`, the base class of asset kinds backed by a file. `resource` gives the loaded
  file. A kind implements `fetchResource` and, if needed, `disposeResource`. `Texture`, `Audio`
  and `BitmapFont` extend it.
- An asset that no field announced loads when an actor first needs it, and unloads with the
  scene of that actor. To have it ready in time, hold it with `assets.acquire`.
- The `SceneLoadProgress` event, for a loading bar. The world dispatches it when a scene starts
  to load and after every step, with `total`, `completed` and `failed`. A step is one file of
  the scene, or the `onSceneLoad` of one system. It is dispatched immediately, so the interface
  gets it while the first scene loads. `assets.acquire` takes `onProgress` for its own files.
- `assets.ensure(owner, id)` makes sure the owner holds one asset and starts loading it, without
  waiting. A system of your own calls it with the scene, as the built-in systems do.
- `assets.acquire` takes `add: true` to add to what the owner holds. Without it, the call
  replaces what the owner holds.
- The engine tries a file that failed to load one more time before it gives up. An `audio`
  asset reports a missing file by its HTTP status.
- `Shader.textures(textures, options)` writes extra textures for the shader by uniform name.
- A `texture` asset has a `filter`: `nearest` (the default, sharp pixels) or `linear` (smooth).
  Before, every texture used `nearest`.
- A `texture` asset has a `wrap`: `clamp` (the default) or `repeat`. Use `repeat` for a texture
  that a shader scrolls.
- Shaders and filter effects read the project assets as `this.assets`.
- A [page about assets](https://dachajs.org/concepts/assets/) in the documentation.
- The inspector shows a preview under the fields of texture, audio and bitmap font assets:
  the image with its size, drawn as its `filter` samples it; a small player; and a sample
  string drawn with the font, without the characters the font has no glyphs for, as in the game.
- The asset field in the inspector has a search: type to filter the assets by name.
- Reference fields `template`, `scene` and `actor`, next to `asset`. Each stores the id of an
  entity and draws a picker in the inspector: `template` lists the root templates, `scene` all
  scenes, and `actor` the actors of the scene being edited (outside a scene it offers nothing).
- `multiple`, `unique` and `sortable` on all four reference fields. With `multiple` the value is
  a list of ids, drawn as rows with an add select below; `sortable` reorders the rows by
  dragging. The engine loads every asset of an `asset` list.
- A reference field whose entity is gone shows **Missing** and keeps the id. The start scene in
  the project settings works the same way.
- Copying scenes, actors, templates or assets in the editor points references between the
  copies at the copies. References to anything outside the copy stay as they are.
- `UIBridge` can have settings. Write a system that extends `UIBridge` and declares fields with
  `@DefineField`, and use it in place of `UIBridge`. You edit the fields in the Systems tab, the
  interface reads them from `context.options`, and the engine loads the assets the fields point
  at before the game starts.
- The interface gets a `UIContext`: `world`, `assets`, `options`, the active `scene`, `watch` to
  follow a value of the game (its selector gets the active `scene`, and `find` and `findAll` to look up
  actors of the active scene by components), and `on` to listen for world events. A value of `watch` has
  `get` and `subscribe`, which works with any UI framework. The bridge removes the listeners
  the interface leaves when it is destroyed.

### Changed

- A sprite or mesh whose texture is not loaded yet, or whose id has no asset, draws nothing
  instead of a white rectangle. A sprite or mesh with no texture chosen still draws white.
- **Breaking:** `EngineOptions.resources` is removed. A system gets its dependencies from game
  code through `with` in the `systems` list, and receives them as the second argument of its
  constructor:
  `resources: { [Renderer.systemName]: { shaders } }` becomes `Renderer.with({ shaders })`.
  `BehaviorSystem` takes `BehaviorSystem.with({ behaviors })` instead of an array, and
  `UIBridge` takes `UIBridge.with({ loadUI })`. A `with` entry replaces a plain entry of the
  same system, and two `with` entries of one system throw. The type of the second constructor
  argument is the type `with` accepts, so any system can declare its dependencies.
  `RendererResources` is now `RendererDependencies`.
- **Breaking:** `onInit` of the interface module receives a `UIContext` instead of `UIOptions`,
  which is removed. The interface no longer receives `templateCollection`, `actorSpawner` or
  `globalOptions`. `onDestroy` of the module is now optional.
- **Breaking:** `Sprite.src` and `Mesh.src` are now `texture`, and `AudioSource.src` is now
  `audio`. These fields and `BitmapText.font` hold the id of an asset instead of a file path.
- **Breaking:** `Assets.get(id, Class)` is now `Assets.get(Class, id)`, to match
  `getAll(Class)`. `get` no longer throws: it returns `undefined` for an empty or unknown id
  and for an asset of another kind. The engine warns about ids without an asset when a scene
  loads.
- World systems are created in `loadWorld`, after the assets their options refer to have
  loaded.
- `Assets` no longer takes `components` and `systems` options. The engine finds references
  with one `ReferenceWalker` (internal), which replaces the internal `AssetCollector`.
- The asset field in the inspector updates its list when assets change. The editor's scene view
  follows changes to the project's assets.
- Adding a component, a system or a script in the inspector takes one step: picking it in the
  list adds it. The **+** button next to the list is gone.
- `Select` from `dacha-workbench` takes `size` and `labelRender`. Without `allowEmpty`, it shows
  its `placeholder` while the value is empty.

### Fixed

- The editor's scene view now follows a deletion of several items at once: assets, or actors
  from different scenes. Before, it kept showing the deleted items.
- Moving a template in the editor (cut and paste) keeps its id and the ids of its child
  templates, so references to them stay valid. Before, the moved templates got new ids, and
  every instance of them disappeared from the scenes. Now only the instances inside instances
  of the old parent are removed, and instances of the new parent get the moved template.
- The editor finds an item whose id contains `:`. A path to a missing array item no longer
  changes or removes another item.

## v0.19.0 — 2026-10-05

### Added

- A documentation site at [dachajs.org](https://dachajs.org/).
- `dacha`, `dacha/events` and `dacha/renderer` export the types that appear in their public
  signatures, such as `EngineOptions`, `ActorQueryEventMap`, `CollisionEvent` and
  `ShaderUniform`.
- `@DefineField` picks the widget from `initialValue` when there is no `type`: a number, a
  string, a boolean or an `{ x, y }` point. TypeScript checks the decorator against the field,
  so a bare `@DefineField()` on a non-string field, or an `initialValue` of the wrong type,
  fails to compile.
- A field with `@DefineField` fills itself. The engine takes the configuration value, then
  the field's initializer, then a copy of `initialValue`, so a component, behavior, system
  or asset no longer needs a constructor that copies its configuration. `Component`,
  `Behavior` and `System` accept the configuration in their constructors; a subclass with
  its own constructor passes it to `super`. Getters, setters and fields listed on the class
  decorator are not filled.
- `Component` takes the configuration type as a type parameter, `Component<Config>`. It
  types the configuration when code creates a component with `new`.

### Changed

- **Breaking:** the decorators (`DefineComponent`, `DefineSystem`, `DefineAsset`,
  `DefineBehavior`, `DefineShader`, `DefineFilterEffect`, `DefineField`) and `getSchema` moved
  from `dacha-workbench/decorators` to `dacha`, and that subpath is gone. They are standard
  (TC39) decorators: remove `experimentalDecorators` and `emitDecoratorMetadata` from
  `tsconfig.json`. `reflect-metadata` is no longer needed.
- **Breaking:** the field types moved to `dacha`, and `dacha-workbench` no longer exports
  them. Some have new names: `WidgetField` is `Field`, `Option` is `FieldOption`,
  `Dependency` is `FieldDependency`, `DependencyValue` is `FieldDependencyValue`,
  `GetOptionsFn` is `GetFieldOptionsFn`, `SectionSettings` is `SchemaSection` and
  `WidgetOptions` is `SchemaOptions`.
- **Breaking:** shaders and filter effects are separate from behaviors. `Shader.behaviorName`
  is now `Shader.shaderName`, and `FilterEffect.behaviorName` is now
  `FilterEffect.filterEffectName`. The editor configuration has separate `shaders` and
  `filterEffects` settings, and `behaviors` matches only `*.behavior.ts` by default.
  `useBehaviors` is replaced by `useSchemas(kind)`, and `BehaviorWidget` is removed: the
  inspector draws the options of behaviors, shaders and filter effects itself.
- **Breaking:** `dacha-workbench` has a peer dependency on `dacha` of the same version. The
  editor runs project code with its own engine, so npm now refuses to install the two
  packages at different versions.
- **Breaking:** the `subtract` blending mode was misspelled `substract`. A configuration that
  still says `"blending": "substract"` needs the new spelling.
- **Breaking:** `Section` from `dacha-workbench` no longer takes an `id`.
- `Sprite`, `Mesh`, `BitmapText`, `AudioSource`, `Camera`, `Interpolation`, `Shape` and
  `Behaviors` fill their fields with `@DefineField`. A key missing from the configuration
  now gets the field's initial value: `AudioSource` and `Camera` used to leave it
  `undefined`, and `Behaviors` used to throw on a missing `list`.
- When the editor opens a project, it fills in the missing fields of shader options in `Mesh`
  and of filter effect options in `Renderer`, as it already did for behavior options.
- The editor finds decorated classes among the exports of your script files, so a decorated
  class must be exported. Widgets no longer need to load before the classes they draw.
- Project code shares the editor's `dacha` and `pixi.js` instead of bundling second copies.
- The inspector opens what you add (a component, a system, a behavior, a list entry) and
  keeps existing entries closed. Custom widgets get this by wrapping their lists in the new
  `NewItemTracker`. It also remembers which components and systems you keep open, per type
  and across restarts, and hides a section while all of its fields are hidden.

### Fixed

- On Windows, the editor found no project scripts when `contextRoot`, `locales` or `events`
  in the editor configuration was an absolute path. The backslashes in the path were read as
  escape characters.
- `AddActorEvent` and `RemoveActorEvent` type `target` as the `ActorQuery` that dispatches
  them. They typed it as a `Scene` before, which never matched the object a listener got.
- An inspector section no longer closes when its title changes. Deleting an animation
  condition or a multi-field entry renumbered the ones below it and closed them.
- A field in a closed inspector section gets its initial value when its dependency shows
  it, and loses its value when the dependency hides it. Before, this only worked once the
  section had been opened.
