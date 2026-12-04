# Phase 0 architecture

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
