---
name: architecture-design
description: Design or review significant changes to the dacha game engine and Workbench, including new subsystems, public APIs, saved project formats, ownership and lifecycle changes, and architecture shared by the runtime and editor. Use for requests to обсудить архитектуру, спроектировать подсистему, or review an architectural proposal. Routine fixes and local refactors with unchanged contracts use the normal coding workflow.
---

# Architecture design for dacha

Aim for a small, coherent browser game engine with a predictable TypeScript API, editable project data, and a Workbench that agrees with runtime behavior. Start from a real game or editor workflow. A sketch of how a game author declares, uses, edits, and removes the feature is often enough to expose where the architecture needs work.

## Establish the current contract

Read the applicable `AGENTS.md` and the relevant section of [the dacha reference](references/dacha.md). Trace the nearest working feature through its actual callers, public exports, documentation, and tests. Read focused Git diffs and any relevant local specs or follow-up notes. Check actual behavior before relying on an earlier design or an architectural summary. Cite specific code, commits, or notes for historical claims. Identify proposed behavior and inferred rationale as such.

Research other engines when their experience could change an open design decision. For example, compare how editors persist overrides when choosing the semantics of nested templates. Use primary sources and cite the behavior that affects the choice. When a dacha invariant already determines the answer, show it in the code or tests.

## Design from the game and editor workflows

- Show the smallest realistic TypeScript and saved-config examples when either contract changes. For editor-facing work, describe the authoring action and the saved result. Check whether a game author can understand the behavior from the API and guide without knowing the implementation.
- Compare credible approaches against the same workflows. Include keeping, simplifying, or removing an existing mechanism when it can solve the problem. Recommend a direction and explain what would make another choice preferable. Challenge the proposed architecture when evidence supports a simpler fit. Use established game-development terms where they fit. Explain any deliberate departure from an established convention.
- Separate current requirements, future needs with evidence, and speculative extensions. Make each new abstraction earn its place by resolving a concrete responsibility or invariant. Match the scale of dacha and the browser. Identify the workload and measurement that would justify added hot-path complexity.
- Name the source of truth and each owner for the data, derived views, and runtime resources. Trace initialization, normal use, replacement, and teardown. When relevant, check systems and scene ordering, overlaps during transitions, partial failure and retry, stale references, and cleanup. Make invalid or missing input behavior explicit.
- Follow changed data through the engine, Workbench, and docs wherever they consume it. For a changed saved format, use a before-and-after example. Decide how existing projects load or migrate, which identifiers survive, and what happens to their references. Check edits through commands, undo/redo, save/reopen, and runtime or preview parity where they matter. Treat compatibility as an explicit decision based on known consumers and migration cost.

## Reach and record the decision

Resolve reversible implementation choices independently. Bring the author a concrete choice when it changes the intended game workflow, product scope, a durable public or saved contract, or a costly migration and their preference is still unknown. Ask the smallest question that would change the recommendation. Continue independent investigation while the decision is open.

For a significant design, capture the recommended contract, an end-to-end example, material alternatives and trade-offs, remaining decisions, and how to verify the risky behavior. Use chat for focused decisions. When a separate spec or plan is useful and in scope, follow the relevant format in local `docs/` and link the evidence. Keep implementation plans to meaningful increments and observable acceptance checks. Let implementers decide internal details that the design does not constrain. Proceed with implementation according to the user’s requested scope.

Before settling a high-impact design, try to break it with the hardest realistic scenario, such as a scene switching during resource loading, a template edit invalidating a reference, or a save/reopen/undo round trip. Consider an independent reviewer when a second reading of the architecture could uncover a costly mistake and delegation is available and authorized. Give the reviewer the required behavior, design, and primary evidence. Keep the same focused review in the current session when working alone. Use parallel research only for independent questions whose findings can be combined cheaply.
