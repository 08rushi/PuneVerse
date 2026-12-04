# Task board

Phase 0 remains open pending Batch 13 integrated validation.

| Milestone | Status | Reference |
| --- | --- | --- |
| Foundation, assets and 3D dependencies | Integrated | `a4ece16` |
| Static street, shell and licences | Integrated | `02ba429` |
| Animated player and profile reliability | Integrated | `96c8fd3` |
| Movement, collision, joystick and bounded layout | Integrated | `a82456d` |
| Batch 12 hotspot and accessible nearby-profile button | Integrated | `0db1ac418d6e53ed2565d812b1b5e0820f2b9d75` |
| Batch 13 shell cleanup and HUD opt-in (PV-P0-002-P) | Pending review | Base `1e82c1d2805304146f93487a787c752f3087b761` |
| Batch 13 engine regression and recovery (PV-P0-001-J) | PENDING integration | Antigravity |

Batch 12 desktop browser regression for the integrated hotspot and native button was reported as passed. Retest after Batch 13 integration.

## Batch 13 acceptance evidence

- **Codex checkout:** Lint, type-check, production build, diff check and HTTP smoke passed for the shell commit. The HUD query predicate passed in isolation. Browser and hydration evidence remain PENDING.
- **PENDING integrated engine tests:** Run `npm run test:engine` (Antigravity owns the runner and 19 logic groups). Record the command output against the integrated commit.
- **PENDING accessibility:** Verify keyboard focus order, visible focus, out-of-range feedback, native button accessible name and description, Enter and Space, and screen-reader behavior. Verify dialog focus, scrolling, Close and Escape, restored focus without scrolling, first-request protection, and unknown ID rejection.
- **PENDING gameplay and devices:** Verify E, marker click and tap, modal interruption, fresh input, collision recovery, physical mobile portrait and landscape rotation, hybrid hints, and no overflow.
- **PENDING recovery and diagnostics:** Verify WebGL-unavailable and asset-load failure messaging and retry behavior. In the integrated build, confirm the HUD and sampling are off by default and enabled at `/?perfHud=1`. Record actual measurements and device details if measured.
