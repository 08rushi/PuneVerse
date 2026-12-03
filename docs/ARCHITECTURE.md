# Phase 0 architecture

PuneVerse is a single Next.js App Router application using React 19, strict TypeScript, npm, ESLint, and plain CSS. Routes and the application shell live under `src/app`. The approved 3D prototype will render on the client. Three.js, React Three Fiber, and Drei require a separate compatibility review and task approval.

| Owner | Scope |
| --- | --- |
| Codex | Application shell, root configuration, shared dependencies, scene bridge types, profile card UI, coordination documents, and integration checks |
| Antigravity | 3D assets, scene components, engine modules, and mobile game controls |

The Windows and cloud developers use separate clones of the canonical repository. Reviewed task changes enter `main` through pull requests after the initial baseline is published with Lead approval.
