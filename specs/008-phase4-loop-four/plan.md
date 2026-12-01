# Plan: Phase 4

**Spec**: [spec.md](spec.md) · **Date**: 2026-12-01

1. Assets (Haiku sub-agent, own worktree): `public/models/bathroom/*.glb` + `manifest.json`, `public/audio/baby_cry.mp3` + manifest entry.
2. Lead: `Door.openTo`, `ToiletKnockSequence.onDone`, `BathAjarSequence`, loops 3/4 in `loops.ts`, `Bathroom` builder + `data/bathroom.ts`,
   flashlight `LightSpec` (tag `torch`), `baby_cry` in `data/audio.ts`, Credits group.
3. e2e: loop 3 door-9 return; loop 4 scenario; rendered shots (`--shots`) of the bathroom through the door gap.
4. Post-release (owner 2026-12-02): first-light trigger for the bath door (`BathAjarSequence` without rattles); flashlight as a Rapier capsule swept out by the door
   (`Bathroom.update`: fixed → dynamic when the door opens → frozen at rest); `HeldFlashlight` (pick-up, held model, view `SpotLight`, F toggle) + `ExamineView`
   (dim/blur DOM backdrop, second transparent canvas, drag to turn, X closes; pointer lock released while open — `Game.onExamine` → `main.ts`).
5. Docs: `docs/architecture.md` (loop 4, Bathroom), `CLAUDE.md` decisions line; budget check (bench low/mobile).

## Constitution Check
Ask-first ✓ (decisions above). Simplicity ✓ (one data file, one builder, one 25-line sequence, one examine view reusable for later items). Assets ✓ (licences + manifests).
Mobile checklist ✓ (flashlight light in the pool; no shadows; budgets rechecked).
