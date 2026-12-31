# AGENTS.md — dacha monorepo

## What this is

One repository holding two npm packages:

- **[packages/dacha/](packages/dacha/)** — **dacha**, a JavaScript/TypeScript game engine
  for browser games, published as `dacha`. Rendering is built on **pixi.js 8**. The engine
  is data-driven: a game is described by a JSON-like `GameDefinition` (scenes, actors, templates,
  systems, global options) which the engine bootstraps into a running world.
- **[packages/dacha-workbench/](packages/dacha-workbench/)** — **dacha-workbench**, the
  GUI editor for that engine, published as `dacha-workbench`. An **Electron + React 19**
  desktop app with a `dacha-workbench` CLI bin. It depends on `dacha`.

The editor ships as an **Electron app** and an **ESM library**. Game projects
import engine decorators from `dacha` and custom widget helpers from `dacha-workbench`.

The two packages were separate repositories until 2026-08-16 and are now one, with both
histories preserved. Versions are **lockstep** — `scripts/release.js` gives both packages
and the editor's `dacha` devDependency the same version. They differ only until the first
release from the monorepo.

## Commands

All day-to-day commands run from the **repository root**:

```bash
npm run build        # tsc -b (both packages) + webpack app build for the editor
npm run clean        # remove all build output and incremental state
npm test             # tsc -b (via pretest), then Jest in both packages
npm run test:e2e     # build, pull screenshot baselines, run the Playwright suite
npm run test:installed # pack both packages and test the installed CLI in a new game
npm run lint         # eslint across the whole repo — there is no package-level lint
npm run docs:api     # typecheck, validate both packages and build the shared API reference
npm run docs:api:workbench # check just the Workbench API after typechecking
npm run dev          # tsc -b --watch + the editor's dev server, together
npm run pack:local   # build and produce installable .tgz archives in packs/
npm run release <v>  # preflight, lockstep version bump, publish, tag, push
```

**End-to-end tests** live in `packages/dacha-workbench/e2e/` (Playwright, `_electron`
launcher — it starts Electron on `index.js` against the production webpack build over a
throwaway copy of `fixture/`, so `npm run test:e2e` builds first). Specs
split by test title into functional and screenshot (`test('screenshot: …')`) groups,
selected in CI with `--grep`/`--grep-invert "screenshot:"`; screenshot baselines are not
committed but synced from S3-compatible storage by
`scripts/e2e-baselines.js` (pull/push). **Locally you must load the profile first —
`source .env.local`** (repo root, gitignored): it exports `AWS_PROFILE`, `S3_ENDPOINT`,
`S3_BUCKET` and the two `AWS_*_CHECKSUM_*` compatibility vars the baseline sync needs, plus
`S3_DOCS_PROFILE`/`S3_DOCS_BUCKET` and `VPS_HOST`/`VPS_USER` for the documentation
media (see below). CI
sets the baseline variables from repo secrets. When the storage is unreachable, the PR label
`s3-unavailable` makes CI skip the baseline pull and the screenshot group, leaving only the
functional suite as the gate. The functional group alone needs no S3 access:
`npx playwright test --config e2e/playwright.config.ts --grep-invert "screenshot:"` from
inside `packages/dacha-workbench/`. Set `DACHA_E2E_HIDDEN=1` to run without a visible window: the
editor then never shows its window, hides its dock icon and does not take focus. Both the
functional and the screenshot groups pass this way; use it whenever someone else is working
on the machine.

**Release notes live in the root [CHANGELOG.md](CHANGELOG.md)** — one file for all three
packages, since their versions are lockstep. Write what changed under `## Unreleased` as
you go: `npm run release` refuses to run while that section is empty, and on release it
renames the section to the version being published.

`pack:local` stamps every archive with a unique local version
(`x.y.z-local.<timestamp>`) by rewriting `package.json` **inside the tarball**,
never in the working tree — otherwise npm treats a reinstall of the same version as a
no-op and the test project keeps the old code. Pass `--to <project>` to install into a project directly.

**Installed packages.** Both modes of `npm run test:installed` create a game
outside the workspace with `create-dacha`, install the two archives together,
add a custom widget and build the game. They run the game's typecheck and check
public declarations again with `--strict --skipLibCheck false`.

- `npm run test:installed -- --no-editor` skips Electron packaging and launch.
  Use this mode for a faster local check.
- `npm run test:installed` also runs the full postinstall and opens the installed
  CLI. The hidden Playwright suite in `packages/dacha-workbench/e2e/installed/`
  checks the Inspector, save and reload with classic JSX followed by automatic JSX.
  It needs no S3 access. The CI `installed` job runs this on macOS for every
  pull request and manual workflow run.

By default, both modes run `npm run pack:local -- --to <game>` to replace
`packs/` and install the fresh archives. To reuse a saved pair, pass
`npm run test:installed -- [--no-editor] <engine.tgz> <workbench.tgz>`.
The runner prints the temporary game path and keeps the game on failure.

**API reference.** Run `npm run docs:api`, then `npm run api:copy -w dacha-docs`
and `npm run docs:build`. Check the result with `npm run check:api-links -w dacha-docs`.
Run `npm run test:api-links -w dacha-docs` for the checker tests.
The build validates each package separately because TypeDoc skips the
`notExported` check during a merge. It merges temporary JSON models into
`packages/dacha/docs/` and checks the engine pages and anchors against a
standalone build. The engine stays at the root of `/api/`. The Workbench
catalog is at `/api/modules/dacha-workbench.html`. Use a category from
`packages/dacha-workbench/typedoc.json` and a short description for each
Workbench export. Keep local prop types internal and document their fields
inline. Package plugins run only during extraction. The merged site uses the
shared presentation settings in `scripts/typedoc-site.json`.

**Documentation media.** The docs site's video is not in git — the clips are megabytes
each and are replaced wholesale. Pages link to it through `MEDIA_BASE_URL` in
`packages/dacha-docs/src/consts.ts`, which defaults to `/media` on the site itself: the
deploy symlinks `media` inside each release to `/srv/sites/dachajs/shared/media` on the
VPS. Setting the `MEDIA_BASE_URL` environment variable at build time (in CI, the
`MEDIA_BASE_URL` repository variable) points the same paths at another host, such as a
public S3 bucket, so neither the build nor CI needs credentials. `packages/dacha-docs/media/`
is the gitignored local working copy and the only source of the clips, so keep a backup of
it. `astro dev` serves it at `/media`. `npm run docs:media:vps` (`scripts/media-vps.mjs`,
an `rsync` wrapper; `-- --dry-run` lists changes) uploads it to the VPS and needs
`VPS_HOST`/`VPS_USER` from `.env.local`; a sync takes effect without a deploy.
`npm run docs:media:push` / `docs:media:pull` (`scripts/media.mjs`, an `aws s3 sync`
wrapper) sync it with the bucket and need `S3_DOCS_BUCKET`, `S3_ENDPOINT` and optionally
`S3_DOCS_PROFILE`. **Images are the opposite** — screenshots and posters belong in
`packages/dacha-docs/src/assets/`, committed, so they diff alongside the prose they
illustrate and go through the `astro:assets` optimizer. `npm run check:media -w dacha-docs`
runs in the docs workflow and fails the build on an unreachable media URL, which
starlight's link validator does not cover. Site-relative `/media/` links are checked by the
deploy on the VPS instead, which refuses to activate a release that links to a missing
file, so upload new video before pushing the page that uses it.

**Documentation prose has a style guide — [packages/dacha-docs/STYLE.md](packages/dacha-docs/STYLE.md).**
Read it before writing or editing anything under `packages/dacha-docs/src/content/docs/`. The
short version: the reader is a developer who may not be a fluent English speaker, so write
short sentences in active voice with concrete verbs, one idea per sentence. Do not chain
clauses with em dashes, and do not reach for the more elegant phrasing when a plainer one says
the same thing. The guide is the authority; this paragraph only points at it.

Run a single test file with `npx jest path/to/file.test.ts` from inside the relevant
package. Use `npm run dev` to see engine changes in the editor. Webpack compiles the
engine source and reads field JSDoc during that build. The extension webpack config
uses the same transformer for project code. The TypeScript watcher builds the published
libraries without that transformer.

**Typecheck with `tsc -b` from the root.** Jest (ts-jest, per-file transpile) and eslint
do **not** do a strict whole-project typecheck, so real type errors pass both. If output
looks stale or missing, run `npm run clean` or `tsc -b --force` — `tsc -b` honours
incremental state and will legitimately do nothing when it believes it is up to date.

## Repository layout

```
packages/dacha/              the engine
packages/dacha-workbench/    the editor
packages/dacha-docs/         the documentation site (astro + starlight)
CHANGELOG.md                 release notes for all three packages (lockstep versions)
LICENSE                      MIT, with a copy in each published package
scripts/                     pack-local.js, release.js (plain Node CommonJS, unlinted)
docs/                        local planning material — GITIGNORED, never committed
packs/                       output of pack:local — gitignored
```

Tooling lives once, at the root: `package.json` (npm workspaces), `tsconfig.json`
(solution file with project references), `eslint.config.mjs`, `.prettierrc`, `.husky/`,
`.vscode/`. Do not reintroduce per-package copies of any of these.

TypeScript project references link the two packages: the editor's
`tsconfig.esm.json` references the engine's, and `tsc -b` builds them in order.

### tsconfig settings that look removable and are not

These were each established empirically; removing any of them breaks the build in a way
tests do not catch:

- `packages/dacha/tsconfig.esm.json` → `"types": ["jest"]`. Not `node` (clashes with
  `lib.dom` over `TextEncoder`/`TextDecoder`), not empty (test helpers outside the
  `**/*.test.ts` mask compile into the published package and call bare `expect`).
- Both `tsconfig.esm.json` files → `"rootDir": "./src"`. Without it `composite` emits to
  `build/src/…` and every declared entry point in `package.json` breaks.
- `packages/dacha-workbench/tsconfig.esm.json` → explicit `include` with `src/**/*.json`,
  because `app.tsx` imports `view/locales/en.json` and the default include does not match
  `.json`.
- Both packages' `build:clean` → must delete `tsconfig.esm.tsbuildinfo`. It lives beside
  the package manifest, not in the output directory, so a clean that misses it leaves tsc
  believing the project is up to date; since `build` is also `prepublishOnly`, that would
  publish an empty tarball.

---

# The engine — packages/dacha

## Architecture

An **ECS-flavored** design:

- **Component** — plain data attached to an actor (position, sprite, collider, …). Every
  component class has a static `componentName`. Core in
  [packages/dacha/src/engine/component/](packages/dacha/src/engine/component/), built-ins
  in [packages/dacha/src/contrib/components/](packages/dacha/src/contrib/components/).
- **Actor** — the main entity
  ([src/engine/actor/actor.ts](packages/dacha/src/engine/actor/actor.ts)). Holds
  components, supports parent/child hierarchy, always created with a `Transform`. Actors
  can be instantiated from **templates**.
- **System** — the logic units
  ([src/engine/system/system.ts](packages/dacha/src/engine/system/system.ts)). Every
  system class has a static `systemName`. Two kinds:
  - `WorldSystem` — global, persists across scene changes (rendering, input, audio). Extra
    lifecycle: `onWorldLoad`, `onWorldReady`, `onWorldDestroy`.
  - `SceneSystem` — created and destroyed with a scene (game logic, AI).
  - Shared hooks: `onSceneLoad` (async, load resources), `onSceneEnter`, `onSceneExit`,
    `onSceneDestroy`, `update` (variable timestep), `fixedUpdate` (fixed timestep).
- **Scene** — a level/menu/state, a container of actors
  ([src/engine/scene/scene.ts](packages/dacha/src/engine/scene/scene.ts)).
- **World** — root container of all scenes, exposes the `systemApi` registry
  ([src/engine/world/](packages/dacha/src/engine/world/)).
- **Entity** — shared base ([src/engine/entity/](packages/dacha/src/engine/entity/))
  providing the hierarchy and event-target behaviour Actor/Scene/World build on.
- **Engine** — [src/engine/engine.ts](packages/dacha/src/engine/engine.ts). Constructed
  with `{ game, systems, components, assets, resources? }`. Lifecycle `play()` /
  `pause()` / `stop()`; `play()` requires `game.startSceneId` and validates that every
  component and system has its static name.

**Game loop** — [src/engine/game-loop.ts](packages/dacha/src/engine/game-loop.ts): a
fixed-timestep loop via `requestAnimationFrame`, with variable-rate `update()` and
fixed-rate `fixedUpdate()`. Defaults in
[src/engine/consts.ts](packages/dacha/src/engine/consts.ts): `fixedUpdateRate` 50 Hz,
`maxFPS` uncapped, `maxFrameDelta` 250 ms, `maxFixedUpdatesPerFrame` 5. Tunable per game
via `PerformanceSettings` in `globalOptions`.

**Querying actors** — systems find actors via `ActorQuery` / `ActorCollection`
([src/engine/actor/](packages/dacha/src/engine/actor/)), filtered by components, e.g.
`new ActorQuery({ scene, filter: [Transform, Velocity] })`.

**Events** — actors, scenes and the world are event targets. Events are queued and
dispatched through a shared `eventQueue`
([src/engine/event-target/](packages/dacha/src/engine/event-target/)); there is also
`dispatchEventImmediately` for synchronous delivery. Type maps (`WorldEventMap`,
`SceneEventMap`, `ActorEventMap`) live in
[src/types/events](packages/dacha/src/types/events).

## Layout

- **src/engine/** — the framework-agnostic core (actor, component, system, scene, world,
  entity, template, asset, game-loop, math-lib, data-lib, resource-loader, time).
- **src/contrib/** — batteries-included pieces built on the core:
  - `systems/`: `renderer` (pixi.js), `physics-system`, `animator`, `audio-system`,
    `behavior-system`, `camera-system`, `character-controller`, `interpolator`,
    `keyboard-input-system` / `keyboard-control-system`, `mouse-input-system` /
    `mouse-control-system`, `game-stats-meter`, `ui-bridge`.
  - `components/`: `transform`, `sprite`, `bitmap-text`, `mesh`, `pixi-view`, `camera`,
    `collider`, `rigid-body`, `character-body`, `shape`, `animatable`, `audio-source`,
    `behaviors`, `interpolation`, `keyboard-control`, `mouse-control`.
  - `assets/`: built-in asset kinds (`texture`, `audio`, `bitmapFont`).
- **src/events/**, **src/types/** — shared engine events and types.
- **src/index.ts** — the public API barrel. Subpath exports exist for `dacha/events`,
  `dacha/renderer`, `dacha/physics` and `dacha/animation` (see `exports` in its `package.json`).

## Conventions

- **TypeScript strict**, `module: ESNext`, `moduleResolution: Bundler`. ESM output only —
  the package has no `"type": "module"`, so it is consumed by bundlers, not by Node
  directly.
- Public classes and methods carry **TSDoc** with `@category` for typedoc grouping; match
  that style when adding public API.
- Tests are colocated in `tests/` folders beside the code they cover.
- A component or system is unusable without its static `componentName`/`systemName` — the
  engine throws at `play()`.
- `npm run docs -w dacha` runs the standalone engine check and replaces
  `packages/dacha/docs/` with the engine output. Run `npm run docs:api` again
  before copying the reference. The engine's `typedoc.json` uses `tsconfig.esm.json`. The
  base config carries `types: ["jest", "node"]` for the tests, and `@types/node` clashes
  with `lib.dom` (TS2430), so documenting the build config both fixes that and documents
  exactly the published surface.
- The API reference is strict. `src/index.docs.ts` only re-exports the five public import
  paths, and typedoc runs with `treatWarningsAsErrors`: a public class, interface, type,
  function, method or accessor without TSDoc, a `{@link}` that does not resolve, or a
  public signature that uses an unexported type fails `npm run docs -w dacha` and the docs
  workflow. Give every public symbol a `@category` from `categoryOrder` in `typedoc.json`
  (they mirror the guide's sidebar), hide engine-only members with `@internal`, and mark
  rarely needed ones `@advanced` (hidden by default in the reference). The local
  `typedoc-plugin.mjs` drops lifecycle hooks from built-in system pages, drops the inherited
  `componentName`, `assetName` and `behaviorName` from subclasses (the decorators set them;
  `systemName` stays because games read it), and copies member comments onto component
  `*Config` fields and onto the undocumented half of get/set pairs. The shared theme in
  `scripts/typedoc-theme.mjs` and `scripts/typedoc-theme.css` hides the code preview on
  interface pages and renders Workbench component props.
  An event is documented on its `*Event` interface (fields, where it is dispatched,
  and "Event name: `X` from `dacha/events`"); the event constant itself is `@hidden`.

---

# The editor — packages/dacha-workbench

## Two processes — keep them straight

This is an Electron app, so code crosses process boundaries. **When editing, know which
side you are on:**

- **Main process (Node)** — [index.js](packages/dacha-workbench/index.js) is the Electron
  entry: creates the `BrowserWindow`, runs an Express server for the renderer and project
  assets, wires IPC. Supporting modules live in
  **[electron/](packages/dacha-workbench/electron/)**: file system access, menus, native
  dialogs, project config load and watch, persistent storage, and
  **electron/script-templates/** — the scaffolding used to generate new
  components/systems/behaviors/shaders/filter-effects in the user's project. IPC message
  names are centralised in
  [electron/messages.js](packages/dacha-workbench/electron/messages.js).
- **Renderer process (React)** — everything under
  **[src/](packages/dacha-workbench/src/)**, entry
  [src/app.tsx](packages/dacha-workbench/src/app.tsx).
- **CLI** — [bin/index.js](packages/dacha-workbench/bin/index.js) (commander): the single
  default command launches the editor, taking `--config`. Without it the CLI looks for
  `dacha-workbench.config.cjs` in the working directory and falls back to
  `dacha-workbench.config.js`. In dev it spawns the `electron` CLI, in prod the packaged
  binary. Scaffolding a new project is `create-dacha`'s job, not this CLI's — the `init`
  subcommand was removed when the template landed. `postinstall` runs
  `bin/install.js`, which packages the Electron app — set `DACHA_SKIP_APP_BUILD=1` to skip
  that when only the library part matters.

`npm start -w dacha-workbench` runs the editor against the sample project in
[fixture/](packages/dacha-workbench/fixture/); prefer the root `npm run dev`, which also
watches the engine.

## Renderer architecture (src/)

- **app.tsx** — initializes React and i18next, loads the antd reset CSS and mounts
  `<App/>` inside the theme, editor, hotkey, engine, entity explorer,
  reload and schema providers.
- **Document session** — `src/editor/` owns one `Editor` per open game. Read its
  published `Project` with `getSnapshot()` or `useProject(selector)`. Use
  `editor.execute(draft => ...)` for a synchronous, undoable edit. The main editor
  can undo or redo any step in order. Saving preserves both stacks. Reloading
  the project or repairing its data during reconciliation clears them.
- **Widget editors** — `EditorWidget` opens one modal per project from Inspector.
  Use `useEditorWidget()` inside it. Views of the same fields share a history
  key. Closing the window revokes its actions.
- **Keyboard commands** — `HotkeysScopeProvider` selects project history,
  blocks it in ordinary dialogs or restricts it to a widget editor. Undo and
  Redo in a widget editor stop at the first step from Inspector or another
  target. Focus controls text editing. The field binding labels edits.
  Register `useEditorCommands` once per editor above repeated rows and drag
  previews. Use `useBlockUndoRedo` during gestures.
- **Project model** — `src/project/` resolves actor references, hierarchy, selection,
  collections and settings. Inspector widgets receive `props.fields`.
  Both Inspector and editor windows write through `ProjectDraft.editFields`.
  Group changes to one form in a synchronous `fields.edit` callback.
  `useFields` relies on `useProject` for updates and checks the owner and schemas
  before writing. A target that disappears and returns between renders can keep
  its binding. Avoid a second subscription to track intermediate revisions.
  Keep physical addresses out of React and engine tools.
- **Storage** — `src/store/` applies reversible changes, validates the result and
  publishes one snapshot per transaction. The project keeps the last 100 edits
  in one shared history.
- **View** — `src/view/`: `modules/` holds the major panels (`explorer`, `inspector`,
  `toolbar`, `bottom-bar`, `settings-modal`); `providers/` the React contexts; `hooks/`
  (`useExtension`, `useProject`, `useEditor`, `useSchemas`), plus
  `components/`, `themes/`, `locales/`, `common-styles/`. Styling via
  **CSS Modules** and **antd**, drag and drop via **@dnd-kit**.
- **Extension schemas** — `ProjectLoader` loads the extension bundle.
  `src/schema/collect-schemas.ts` calls `getSchema` from `dacha` on built-ins and
  project exports. A built-in view for the schema kind and name takes priority
  over a game widget registered by name through `defineWidget` in `src/hocs/`.
- **Engine integration** — `src/engine/`: builds the dacha `GameDefinition` the editor runs
  (`config.ts` → `createEditorGameDefinition`), plus editor-only components and systems layered on
  the real engine for the editing surface (pointer/hand/zoom/template tools, selection).
- **Public API** — `src/index.ts` exports `defineWidget`, `EditorWidget`, editor
  hooks, field controls, `Tree`, `SortableList`, engine and schema contexts
  and widget types. Public `useProject` exposes the read-only `WidgetProject`.
  Keep declarations usable with the starter project's dependencies. Workbench
  shares React, `react/jsx-runtime` and antd with extensions via `webpack/base.js`.

## Conventions

- **Renderer (`src/`)**: TypeScript strict, React function components, CSS Modules + antd,
  i18n via `react-i18next` — never hardcode user-facing strings, add them to
  `src/view/locales/`.
- **Styles** — keep static styles in colocated `*.module.css` files. Reserve inline
  styles for dynamic values. For Ant Design overrides, check the component's
  supported props, semantic `classNames` and theme tokens first. Avoid selectors
  that depend on internal markup or generated class names.
- **Hooks** — give each new hook in a `hooks/` directory its own kebab-case
  folder with an `index.ts` entry point, for example `hooks/use-clipboard-commands/index.ts`.
  Put its tests in that folder's `tests/` directory. Follow the neighboring hooks
  when adding exports to the local `hooks/index.ts`.
- **Main and CLI (`electron/`, `bin/`)**: plain Node CommonJS, no TypeScript. Excluded
  from linting, like `scripts/` at the root.
- **Tests** colocated in `tests/` folders; jsdom environment, Testing Library, and a
  `FixJSDOMEnvironment.js` shim. Integration tests are separate: Playwright specs in
  `e2e/` that launch the real Electron app (see **Commands** for `.env.local` setup).
  Choose the lowest level that exercises the behavior. Use Jest for model rules,
  data combinations and transactions. Use React Testing Library for individual
  hooks and components. Use Playwright for workflows that span panels or processes,
  keyboard and focus behavior in Electron, and saving and reopening projects.
  Repeat a scenario at another level only when it can catch a different failure.
- **webpack/app.js** builds the runnable editor. It derives engine aliases from the
  runtime exports in `dacha/package.json`. **tsc** (`tsconfig.esm.json`) builds the
  `esm/` library export. `webpack/extension.js` builds the project's own
  code as an extension bundle, and it externalises `dacha-workbench*` to
  `window.DachaWorkbench` so registries stay single instances.
- Keep the **main/renderer boundary** clean — the renderer reaches native capabilities
  only through IPC messages defined in `electron/messages.js`.

---

## Working agreements

- Separate functions, class methods, types and interfaces with a blank line.
  Keep related constants together. In longer functions, use blank lines
  so readers can see where validation, computation and writes begin. Keep closely
  related statements together. Follow the surrounding import groups and apply
  the same spacing to tests. Review the diff for readability after formatting.
- Prefer readable, sequential code. Use braces and multiline bodies for every
  control statement, including early returns. Name intermediate results when they
  clarify a decision. Avoid nested ternaries and expressions with several effects.
- Name ordinary functions and methods for the action they perform. Distinguish
  lookup, resolution, construction and mutation. Keep conventional predicate and
  hook names, and use nouns for types and values.
- Use arrow functions by default for React components, hooks, event handlers,
  helpers and test callbacks. Bind named functions with `const`. Keep ordinary
  class methods as methods. Use `function` when its semantics are needed, for
  example for generators, overload declarations or a callback that uses the
  caller's `this`. Apply this convention to new and edited functions.
- When writing JSDoc, start with a short explanation of what the function does
  and why a caller would use it. Mention ownership, lifetime, side effects or
  transaction boundaries when they matter to the caller. Avoid repeating the
  TypeScript signature. Explain implementation details next to the relevant code.
- When adding a feature, trace one real caller from reading data through editing it
  and observing the result. Check which existing module owns the rules that change.
- If callers repeat the same orchestration, pass the same context through several
  modules, or branch on storage details and special cases, consider extending the
  domain abstraction that owns those decisions. Introduce a new boundary when it
  removes decisions from callers and gives reads and edits a consistent meaning.
  Split code by independent responsibilities. Keep a sequential algorithm together
  when extracting helpers would only forward arguments. After a substantial change,
  revisit the existing boundaries and remove mechanisms the new model supersedes.
  Keep the review proportional to the change.
- Do **not** auto-commit. Implement and verify, then let the user review and commit —
  including merges, tags and pushes. This holds for every task, plan-driven or not.
- Do not publish. `npm run release` is the user's command to run.
- `docs/` is gitignored local planning material (specs, plans, execution ledgers). Read it
  for context, but nothing there is part of the repository.
