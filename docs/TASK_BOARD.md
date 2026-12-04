# Task board

Phase 0 is closed. The verified canonical `main` baseline for Phase 1 is `4fcf7e89d1533e8ae3c301c07abc0aff0ef93d79`.

| Milestone | Status | Reference |
| --- | --- | --- |
| Foundation, assets and 3D dependencies | Integrated | `a4ece16` |
| Static street, shell and licences | Integrated | `02ba429` |
| Animated player and profile reliability | Integrated | `96c8fd3` |
| Movement, collision, joystick and bounded layout | Integrated | `a82456d` |
| Batch 12 hotspot and accessible nearby-profile button | Integrated | `0db1ac418d6e53ed2565d812b1b5e0820f2b9d75` |
| Batch 13 shell cleanup, engine regression and recovery | Integrated and accepted | `5998c01a6548b43eea9dffc589c20cb0fa6ef26b` |
| PV-P0-002-R · Acceptance documentation | Integrated | Phase 0 canonical baseline |

## Final acceptance evidence

- **Automated validation:** `npm run test:engine` passed all 25 groups (19 original and 6 additional). Lint, type-check, production build, and diff check passed. Regression checks passed in an isolated source checkout using existing dependencies.
- **Asset integrity:** 24 asset blobs unchanged, totaling 2,770,378 bytes.
- **Desktop automated benchmark:** Intel UHD Graphics 620, GPU-accelerated headless Chrome, 1280 × 720, DPR 1. Idle and walking both averaged 59.9 FPS. Mean frame interval was 16.69 ms. The p95 frame interval was 18 ms idle and 17.9 ms walking.
- **Physical Android Chrome:** The Product Owner accepted gameplay and responsive behavior on OnePlus 15R and reported TalkBack working. User-observed FPS ranges were 65–67 idle and 89–90 walking, above the 30 FPS mobile target.
- **Recovery:** The WebGL-unavailable fallback was verified. Asset failure recovery and real WebGL context-loss recovery passed.

## Remaining coverage limitations

- Physical iOS Safari testing was not performed.
- Mobile performance was measured on one physical device.
- Detailed screen-reader evidence was not captured.
- Recovery after restoring previously unavailable WebGL support was not verified.
- The cause of lower FPS in the embedded WebView remains unproven.

These limitations were accepted without another Phase 0 development batch.

## Phase 1 · Batch 1

| Owner | Scope | Status |
| --- | --- | --- |
| Codex | Shared world contracts, structural validation, shell wiring and contract regression suite | Checkpoint `75e23ef808bad7e8c605ff11476c3ccead713056` frozen. Continuation pending review. |
| Antigravity | Runtime compiler, prototype world data, scene composition and runtime logic tests | Migration pending integration. |
| Joint | Integrated asset and prototype parity checks, engine regression and browser acceptance | Pending both branches. |

Physics and asset lifecycle changes are deferred.
