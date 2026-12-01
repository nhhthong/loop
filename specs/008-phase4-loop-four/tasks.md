---
description: "Tasks: phase 4"
---

# Tasks: Phase 4 (loop 4)

- [x] T001 Spec + plan (owner decisions)
- [x] T002 Assets via Haiku sub-agent (bathroom models, tiles, flashlight, baby cry), compressed, manifests
- [x] T003 Loop 3: door 9 returns ajar after the knocks (`onDone`, `Door.openTo`)
- [x] T004 `Bathroom` builder + data, flashlight lamp, interior hidden until loop 4
- [x] T005 Loop 4 events: crying, bath door rattles + opens ajar, E opens, crying stops (`BathAjarSequence`)
- [x] T006 e2e (loop 3 + loop 4), shots, bench low/mobile
- [x] T007 Docs; commit, PR, CI, merge, Pages

## Post-release changes (2026-12-02, owner)
- [x] F001 Bath door opens (sound + ~20° crack) on reaching the first dim R1 light instead of rattling near its own door
- [x] F002 Flashlight starts behind the leaf; E on the door sweeps it out (Rapier capsule, damping, frozen at rest)
- [x] F003 Pickup: E → message, torch at the player's side + spot light that follows the view (hand + crouch version dropped by the owner)
- [x] F004 Note: any new Object3D shifts the seeded `Math.random` (three UUIDs) → flicker phases → bench image diffs vs an old baseline are meaningless; re-save the baseline instead
- [x] F005 (owner) Pick-up = examine view (dim/blur backdrop, large turnable flashlight, X to close), then held + view spot light; F toggles the light. Pointer lock is released while open (not a pause) and re-taken on close
