import type { AudioSys } from '../engine/Audio';
import type { Door } from '../world/Door';
import type { System } from '../core/System';
import { DOOR_LOCKED, pick } from '../data/audio';
import { crossed } from '../core/timeline';

const RATTLES = [0.05, 0.6], OPEN_AT = 1.3, AJAR = 0.35; // s; rad (~20°)

/**
 * Loop 4: the player nears the bathroom door; it rattles (locked-door sound), then unlocks itself and creaks open a
 * hand's width. E opens it fully (the normal door interaction).
 */
export class BathAjarSequence implements System {
  private t = -1;

  constructor(private readonly door: Door, private readonly audio: AudioSys) {}

  start() { if (this.t < 0) this.t = 0; }

  update(dt: number) {
    if (this.t < 0) return;
    const t = (this.t += dt);
    for (const at of RATTLES) if (crossed(t, dt, at)) {
      this.door.rattle();
      this.audio.play3D(pick(DOOR_LOCKED), this.door.handle, 0.9, { ref: 1.2, rate: 0.9 + Math.random() * 0.15 });
    }
    if (crossed(t, dt, OPEN_AT)) {
      this.door.locked = false;
      this.door.openTo(AJAR);
      this.audio.play3D('door_creak', this.door.handle, 0.9, { ref: 1.2, rate: 0.7 });
    }
  }
}
