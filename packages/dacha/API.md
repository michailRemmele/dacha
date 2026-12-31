<p align="center">
  <img src="../dacha-docs/src/assets/logo.png" alt="dacha" width="80" height="80" />
</p>

<h1 align="center">dacha API reference</h1>

<p align="center">
  A data-driven TypeScript game engine for the browser.
</p>

<p align="center">
  <a href="https://dachajs.org/">Documentation</a> ·
  <a href="https://dachajs.org/getting-started/installation/">Get started</a> ·
  <a href="https://github.com/michailRemmele/dacha">GitHub</a>
</p>

<nav class="dacha-packages" aria-label="API reference">
  <div>
    <a href="/api/modules.html">Engine API</a>
    Create actors, work with scenes and write systems.
  </div>
  <div>
    <a href="/api/modules/dacha-workbench.html">Workbench API</a>
    Build Inspector widgets, edit fields and open custom editors.
  </div>
</nav>

## Import paths

The engine has five import paths. Import editor tools from `dacha-workbench`.

| Import path       | What it contains                                         |
| ----------------- | -------------------------------------------------------- |
| `dacha`           | The engine, actors, systems, components, assets and math |
| `dacha/events`    | Event names and event types                              |
| `dacha/renderer`  | Types for shaders, filter effects and sorting            |
| `dacha/physics`   | Types for physics options, layers and queries            |
| `dacha/animation` | Types for animation states, timelines and frames         |
| `dacha-workbench` | Widgets, controls, hooks and types for the editor        |

Use `import type` for types from `dacha/renderer`, `dacha/physics` and `dacha/animation`.

## Sections

Follow these links to learn how to use each part of the API.

| Section              | Documentation                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Engine               | [Configuration](https://dachajs.org/concepts/configuration/), [Game loop](https://dachajs.org/concepts/game-loop/) |
| Actors & Components  | [ECS](https://dachajs.org/concepts/ecs/), [Actors](https://dachajs.org/concepts/actors/)                           |
| Scenes & World       | [Scenes and world](https://dachajs.org/concepts/scenes-and-world/)                                                 |
| Events               | [Events](https://dachajs.org/concepts/events/)                                                                     |
| Systems              | [Systems](https://dachajs.org/concepts/systems/)                                                                   |
| Math                 | —                                                                                                                  |
| Assets               | [Configuration](https://dachajs.org/concepts/configuration/)                                                       |
| Behaviors            | [Behaviors](https://dachajs.org/systems/behaviors/)                                                                |
| Rendering            | [Rendering](https://dachajs.org/systems/rendering/)                                                                |
| Physics              | [Physics](https://dachajs.org/systems/physics/)                                                                    |
| Character Controller | [Character controller](https://dachajs.org/systems/character-controller/)                                          |
| Interpolation        | [Interpolation](https://dachajs.org/systems/interpolation/)                                                        |
| Animation            | [Animation](https://dachajs.org/systems/animation/)                                                                |
| Audio                | [Audio](https://dachajs.org/systems/audio/)                                                                        |
| Input                | [Input](https://dachajs.org/systems/input/)                                                                        |
| Camera               | [Camera](https://dachajs.org/systems/camera/)                                                                      |
| Game UI              | [Game UI](https://dachajs.org/systems/game-ui/)                                                                    |
| Game Stats           | [Performance](https://dachajs.org/production/performance/)                                                         |
| Workbench            | [Custom widgets](https://dachajs.org/game-code/custom-widgets/)                                                    |

A section for a built-in system holds everything that belongs to it. That is the system, its
API, its components, their config types and the events it sends.
