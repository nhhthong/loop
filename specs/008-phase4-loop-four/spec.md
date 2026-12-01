# Feature Specification: Phase 4 — loop 4 (the crying bathroom)

**Created**: 2026-12-01 · **Status**: Implemented (owner to verify on real hardware; open items below)

**Input**: Owner: "(1) open door 9 in phase 3. (2) Phase 4: the lights keep flickering/dead as they are; a baby cries in the bathroom
(Pixabay clip); when the player walks to the bathroom door it rattles and opens a crack, E opens it fully; inside is an old bathroom:
broken tiles, dirty tub, toilet, washbasin, old mirror and a lit flashlight lying on the floor. Find the assets with a Haiku agent, compressed."

## Owner decisions (2026-12-01)

| Topic | Decision |
|---|---|
| Door 9 in loop 3 | A moment (~2 s) after the three knocks, door 9 unlocks itself and creaks open a hand's width (~20°); E opens it fully → the normal pass leads to loop 4. |
| Reaching loop 4 | Same pass as before (door 9 → stairwell → portal → R1); loop 4 = phase 4. |
| Lights | Unchanged from the end of loop 3 (house lamps dead, dim flickering R1 sconce, door-9 and stair bulbs lit). |
| Crying | Continuous, small and distant (3D sound at the bathroom, `baby_cry`), until the player opens the bathroom door fully; then it stops. |
| Bathroom door | ~~Near the door it rattles, then opens ajar~~ → (2026-12-02) on reaching the first (dim R1) light the door is heard opening (handle + creak, no rattle): it unlocks itself and opens ~20°, far away down the hall. E opens it fully (normal door interaction). |
| Flashlight | Lies on the floor right behind the door leaf, lit (floor-level point light + additive beam cone). (2026-12-02) E on the fully opening door sweeps it out into the room on a slow fan-shaped arc (real Rapier body pushed by the leaf; frozen where it stops, ≈ 0.5 m from the start, west half of the room). E on it opens an **examine view** (Resident-Evil style, owner 2026-12-02): the game behind is dimmed and blurred, the flashlight is shown large and can be turned freely by dragging (mouse or finger; no zoom), title "Flashlight", hint "Drag to rotate · Close [X]", X button (also the X key / Esc). Closing puts it in the hand: the torch shows low at the player's right (no hand model — the hand/crouch idea was dropped) and a spot light follows the view (always in the scene, intensity 0 until then, also on mobile, no shadows); F switches the light off/on (desktop only). |
| Interior | Old derelict bathroom (RB): tub, toilet, washbasin, old mirror, broken tiles, flashlight. Hidden until loop 4 (loops 1–3 keep the dark, empty room). |
| Door 9 in loop 4 | Stays shut + locked behind the player on the stair: end of Phase 4 content (assumption — tell the owner to confirm). |
| Assets | Found, downloaded and compressed by a Haiku sub-agent (tub, toilet, basin, mirror, torch: Sketchfab CC BY; tiles: Poly Haven CC0); commercial-use licences only; listed in manifests/Credits. The owner-chosen Pixabay clip could not be fetched (pixabay.com is blocked in the cloud session): stand-in = Freesound CC0 "C1_baby_crying" (id 371303); alternatives: 154834, 668664. Owner may drop the Pixabay mp3 into `public/audio/baby_cry.mp3` (+ manifest entry). |

## Requirements
- **FR-001** `ToiletKnockSequence.onDone` fires 2 s after the last bang; loop 3 uses it to unlock door 9 and `Door.openTo(0.35)` (ajar; E opens it).
- **FR-002** Loop 4 event in `loops.ts`: `Bathroom.show()`, looping `baby_cry` on the bathroom anchor, a trigger at the dim R1 sconce → `BathAjarSequence` (door heard opening a crack, no rattle); bath door fully open → stop the crying.
- **FR-003** `Bathroom` (`src/world/Bathroom.ts`, data in `src/data/bathroom.ts`): interior props loaded in stage 2, invisible and collider-free until `show()`; the flashlight's light is a `Lamp` (`tag: 'torch'`, driver 0 until shown/taken) so lighting and the mobile pool handle it.
- **FR-004** The flashlight is a Rapier capsule: fixed until the bath door starts to open, swept out by the leaf on a slow arc, frozen once it has stopped (a lying capsule otherwise creeps).
- **FR-005** `HeldFlashlight`: E on it → `ExamineView` (dimmed/blurred backdrop, large flashlight on a second transparent canvas that exists only while open, drag to turn, no zoom, X button / X key / Esc to close); closing → held low at the player's right + a `SpotLight` that follows the view; F switches it off/on (desktop). Controls are frozen while examining; the pointer lock is released (not a pause) and re-taken on close; touch controls are hidden meanwhile.
- **FR-006** The `SpotLight` exists from the start (intensity 0 until held) so the light count never changes (no shader recompiles); no shadows; also on mobile.
- **FR-007** Mobile: pooled lamps ≤ 6 as before; models/textures ≤ 1 MB each, whole bathroom set ≤ 3 MB; stage 2 only (first load unchanged).
- **FR-008** e2e: loop 3 (door 9 comes back), loop 4 (crying, lights unchanged, door at the first light, flashlight swept out and at rest, examine open → drag → X → held, F toggle).

## Success Criteria
- **SC-001** e2e low/mobile/touch pass; bench within budget (stage 2 ≤ +3 MB, first load, draw calls, triangles unchanged) — met (low 54/54, mobile 55/55, touch 11/11; stage 2 +2.8 MB).
- **SC-002** Owner on real hardware: the bathroom reads as derelict, the flashlight pool is visible through the door gap, the examine view looks right, the held flashlight and spot light are usable (and mobile holds 30 FPS with the extra spot light).

## Open items (owner)
- The baby cry is a stand-in: Freesound CC0 "C1_baby_crying" (371303). Owner's Pixabay clip is unreachable from the cloud session (pixabay.com blocked): drop it into `public/audio/baby_cry.mp3` and update the manifest entry (alternatives: Freesound 154834, 668664).
- Door 9 in loop 4 stays shut and locked behind the player (end of Phase 4 content) — assumption, owner to confirm.
- No on/off control for the flashlight on touch devices (F is desktop only).
- Held flashlight is a dark silhouette with a lit lens; spot intensity (14) and the bathroom look are tuned from headless renders only.
