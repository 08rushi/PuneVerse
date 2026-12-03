# Task board

| Task | Owner | Status | Commit |
| --- | --- | --- | --- |
| PV-P0-002-D · Next.js foundation | Codex | Integrated | `dd24fa5db279fab5f101bbfafcc3f81170ecf59b` |
| Batch 05 · 3D dependencies, scene contract and asset integration | Codex / Antigravity | Integrated | `a4ece16c574eae37585e44a77d834d7a1899a6c4` |
| PV-P0-001-E · Static 3D street | Antigravity | Integrated | `ab7d547` |
| PV-P0-002-G · Application shell and demo profile | Codex | Integrated | `4163784` |
| PV-P0-INT-002 · Batch 07 viewport wiring and licence links | Antigravity | Integrated | `b9ef6b880d84c8d4907e6b7724a0a1d489dde1ac` |
| PV-P0-002-H · Batch 08 profile reliability and regression preparation | Codex | In review | Batch 07 merge baseline `02ba429` |
| Batch 08 · Animated player | Antigravity | In development | Batch 07 merge baseline `02ba429` |

## Regression checklist

- **Verified in Batch 08:** Lint, type-check, production build, and production startup with HTTP smoke checks. These checks cover the build and server response.
- **Pending local browser verification:** WebGL initialization, visible assets, desktop and physical mobile layout and touch, and console errors. Test WebGL-unavailable and asset-load failure fallbacks and confirm recovery after reload.
- **Pending local dialog verification:** Open the demo by mouse, keyboard and touch. Check immediate expanded-state updates, Close and Escape, initial focus, Tab containment, and focus restoration without scrolling. Test rapid repeated opens and closes. Verify invalid IDs leave the active state alone if the preview exposes that path.
- **Blocked on animated-player integration:** Verify animation pauses while the modal is open and resumes after dismissal.
- **Blocked on gameplay:** Verify keyboard movement and camera input pause and resume, held input clears on open, and the scene hotspot works via E, click and touch. Check unknown IDs, repeated requests, and viewport focus after scene-triggered dismissal.
