# PuneVerse architecture

The Next.js server route mounts the client shell. The client-only CityViewport renders the Three.js scene using React Three Fiber and Drei. The shell owns the bounded viewport layout, control hints, fictional profile lookup, and canonical modal state.

## Hotspot and focus

The scene checks proximity from the resolved player position, using the provisional 2 m radius. E, marker click or tap, and the native nearby-profile button use the scene bridge in `src/types/sceneBridge.ts`. The shell synchronously acknowledges profile activation with a boolean. It returns false for unknown IDs or duplicate requests, leaving gameplay input intact. Accepted requests are protected by the pending activation and modal lifecycle, without a timeout. The native dialog handles initial focus and containment. On dismissal the shell restores focus without scrolling to the available nearby button or the gameplay viewport, with the labelled scene region as a fallback.

## Input, collision and diagnostics

Antigravity owns viewport-scoped keyboard input, joystick pointer ownership and touch input. Both use the shared movement pipeline. `isProfileOpen` is the scene pause signal. The scene clears held input and requires fresh input after dismissal. Swept circle–AABB collision validates the starting position and attempts bounded recovery if needed. Recovery is separate from locomotion, and failure to find a valid position takes the scene error path.

The HUD and performance sampling are off by default. The client shell explicitly opts in with `/?perfHud=1` and passes `showPerfHud` through the scene bridge. The scene mounts performance sampling only when enabled.

The viewport presents a WebGL-unavailable fallback. The integrated build successfully recovered from asset-load failure and real WebGL context loss. Recovery after restoring previously unavailable WebGL support remains unverified.

Run the permanent engine regression suite with `npm run test:engine`. Antigravity owns the runner and its logic groups.

| Owner | Scope |
| --- | --- |
| Codex | Shell, profile dialog and accessibility, shared configuration and bridge types, coordination docs and integration checks |
| Antigravity | Assets, scene recovery, hotspot, renderer and performance sampling, character, movement, collision, joystick and engine tests |

Reviewed task changes enter `main` through pull requests from separate development clones.

## Phase 1 · Batch 1 world contract

Phase 0 is closed at canonical `main` SHA `4fcf7e89d1533e8ae3c301c07abc0aff0ef93d79`. The renderer-independent `WorldDefinition` and additive scene bridge are frozen at `75e23ef808bad7e8c605ff11476c3ccead713056`. Runtime migration and integrated acceptance are pending.

- One unit is one metre. +Y is up, movement is on XZ, and −Z is north. Yaw is in radians around +Y. The player model faces +Z at zero, +X at π/2 and north at π. Transform asset-local colliders by uniform scale, yaw and translation. The runtime enforces player-centre limits by insetting the authored world bounds by the player radius once.
- Spawn positions specify the player's feet before model-origin and scale compensation. The default precedes ordered fallback candidates. Walkable surface height and the horizontal render plane are independent.
- Codex owns structural validation, application profile validity, bridge wiring and the contract suite. Validate finite data, unique IDs, own-property registry references and local model URL syntax in shared code. Colors use three- or six-digit RGB hex. Check file existence and exact path casing only in the Node suite. The shell supplies a stable profile validator and retains synchronous activation acknowledgment.
- Antigravity owns prototype data, geometric validation and runtime compilation, including spawn and hotspot clearance and the current zero-or-one hotspot limit. Antigravity also owns the existing engine logic suite. `npm run test:engine` type-checks the independent contract tests with the existing TypeScript options and executes both suites.
- Integrated asset and prototype parity checks follow branch integration. Physics and asset lifecycle decisions are deferred.
