# Application architecture

The static Vite application uses JavaScript ES modules. It has no backend, account system or remote code execution.

| Module | Responsibility |
|---|---|
| src/data | Mission, trace, chapter and book index JSON |
| src/lib/state.js | Progress schema, drafts, scoring helpers and local storage |
| src/lib/trace.js | Derive ordered components and edges from the current event |
| src/lib/runner.js | Disposable browser worker for JavaScript |
| src/components/workspace.js | Course navigation, learning steps, workspace rendering |
| src/components/simulation.js | Accessible text snapshot and 3D view lifecycle |
| src/components/fault-table.js | Lazy Three.js geometry, connections and event animation |
| src/components/experiments.js | Deterministic model controls and labelled comparisons |
| src/components/book.js | Book mapping, recall cards, proposal-first design labs |
| scripts/check.mjs | Local CLI runner for JavaScript, PHP, Python and Go |

Animation stops at rest. The scene reuses one renderer, disconnects resize observers, cancels animation frames, and disposes obsolete geometry/materials. WebGL is optional. Event descriptions and state values remain readable when it is disabled.

Records preserve v3 progress IDs and the existing storage schema. They are local to the browser origin; JSON backups are portable.

Constraints: browser test results are instructional, not anti-cheat attestations. Scenario candidates evaluate explicit model assumptions; they do not judge free-text designs. No live AI mentor is built in. Tests, fixture answers and opt-in sample solutions are client data. The sample viewer does not change learner drafts, test results or progress.
