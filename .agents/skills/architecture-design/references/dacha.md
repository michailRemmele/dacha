# dacha architecture reference

Use the relevant rows to locate the current contract. Paths start at the repository root. The historical examples record observed changes and offer questions for similar design work. Confirm current behavior in the checkout used for the task.

## Where to look

| Decision | Trace in the repository |
| --- | --- |
| Runtime API and saved config | `packages/dacha/package.json`, `packages/dacha/src/index.ts`, `src/index.docs.ts` and `src/engine/types/config.ts` in the engine package. Compare the guide under `packages/dacha-docs/src/content/docs/{concepts,game-code,systems}/` and a real consumer in `packages/create-dacha/templates/` or the Workbench fixture. The Workbench public widget API has its own barrel and manifest. |
| Systems, scheduling and cross-system access | Engine `src/engine/{engine.ts,game-loop.ts,scene/scene-manager.ts,system/system.ts,system/normalize-systems.ts}` and `src/engine/world/`. Trace WorldSystem versus SceneSystem lifetimes, system construction and update order, active versus loading scenes, and registry availability. `System.with(...)` supplies typed dependencies from game code. Inspect event queue behavior for deferred versus immediate delivery, especially before the game loop starts. |
| Actors, templates and asset references | Engine `src/engine/{actor/actor-creator.ts,template/,reference/reference-walker.ts,asset/assets.ts,asset/media-asset.ts}` and Workbench `src/engine/systems/scene-viewer/watchers/`. Check which inputs are walked and whether saved, resolved, and runtime data agree. Check identifier scope, copy and remap behavior, dangling references, shared owners and release during scene replacement. |
| Schema and authoring | Engine `src/engine/decorators/` for field metadata and instance initialization. Workbench `src/schema/` and `src/engine/systems/project-loader/` for extension schema discovery and project reconciliation. Check missing and explicit values, field defaults, script class registration, reference pickers and custom widgets. Open the config the editor wrote in a fresh runtime when testing parity. |
| Workbench state and persistence | Workbench `src/store/commander-store.ts`, `src/view/commands/`, `src/engine/config.ts`, `src/engine/systems/scene-viewer/`, `electron/messages.js` and `electron/project-config.js`. Follow UI edits through commands and effects to persisted data and back through preview/watchers. For changes involving files or Electron, trace the main/renderer IPC boundary. For canonical project edits, retain scoped history, undo/redo effects, and notifications. |

## Design decisions in Git history

- `cc481cfa` moved dependencies supplied by game code from `EngineOptions.resources` to `System.with(...)`. When designing a dependency, identify who supplies it and whether its lifetime belongs to the world or a scene.
- `fabbf11b` added schema-aware reference walking and editor operations for reference fields. For a new reference kind, follow one saved value through selection, copying and deletion.
- `9153ca4f` limited scene preloading to reachable templates. When changing how assets are discovered, check which owner still needs each resource during a scene transition.
