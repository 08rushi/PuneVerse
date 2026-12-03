# Phase 0 architecture

PuneVerse uses Next.js App Router, React 19, TypeScript, and CSS Modules. The server route mounts the client shell. The integrated `CityViewport` supplies the client-only Three.js scene, with React Three Fiber and Drei. Antigravity owns its loading and rendering fallbacks.

The client shell owns the active fictional profile. `src/types/sceneBridge.ts` defines `ProfileTriggerRequest` (profile ID and input method) and `CityViewportProps` (open callback, modal pause signal, and optional performance HUD). Callbacks stay inside the client tree. The shell rejects unknown IDs and ignores requests while a profile is active.

Close and Escape clear shell state. The native dialog follows that state, then the shell restores focus to the demo trigger or viewport without scrolling. The scene consumes `isProfileOpen` as its pause signal. Antigravity owns pausing and resuming character animation and, as gameplay lands, gating movement and camera input and clearing held inputs before resuming.

| Owner | Scope |
| --- | --- |
| Codex | Application shell, profile state and dialog, accessibility, root configuration, shared dependencies and types, coordination documentation and integration checks |
| Antigravity | Assets, scene and renderer, character loading and animation, performance measurement, engine and game input |

Reviewed task changes enter `main` through pull requests from separate development clones.
