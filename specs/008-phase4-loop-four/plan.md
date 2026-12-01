# Plan: Phase 4

**Spec**: [spec.md](spec.md) · **Date**: 2026-12-01

1. Assets (Haiku sub-agent, own worktree): `public/models/bathroom/*.glb` + `manifest.json`, `public/audio/baby_cry.mp3` + manifest entry.
2. Lead: `Door.openTo`, `ToiletKnockSequence.onDone`, `BathAjarSequence`, loops 3/4 in `loops.ts`, `Bathroom` builder + `data/bathroom.ts`,
   flashlight `LightSpec` (tag `torch`), `baby_cry` in `data/audio.ts`, Credits group.
3. e2e: loop 3 door-9 return; loop 4 scenario; rendered shots (`--shots`) of the bathroom through the door gap.
4. Docs: `docs/architecture.md` (loop 4, Bathroom), `CLAUDE.md` decisions line; budget check (bench low/mobile).

## Constitution Check
Ask-first ✓ (decisions above). Simplicity ✓ (one data file, one builder, one 25-line sequence). Assets ✓ (licences + manifests).
Mobile checklist ✓ (flashlight light in the pool; no shadows; budgets rechecked).
