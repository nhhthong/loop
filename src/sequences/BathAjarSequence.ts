import type { AudioSys } from '../engine/Audio';
import type { Door } from '../world/Door';
import type { System } from '../core/System';
import { crossed } from '../core/timeline';

const OPEN_AT = 0.3, AJAR = 0.35; // s; rad (~20°)

/**
 * Loop 4: the player reaches the first (dim) light; far down the hall the bathroom door is heard opening: it unlocks itself
 * and creaks open a hand's width. E then opens it fully (the normal door interaction), which sweeps the flashlight out.
 */
export class BathAjarSequence implements System {
  private t = -1;

  constructor(private readonly door: Door, private readonly audio: AudioSys) {}

  start() { if (this.t < 0) this.t = 0; }

  update(dt: number) {
    if (this.t < 0) return;
    const t = (this.t += dt);
    if (crossed(t, dt, 0.02)) this.audio.play3D('door_handle', this.door.handle, 1, { ref: 3, rate: 0.9 });
    if (crossed(t, dt, OPEN_AT)) {
      this.door.locked = false;
      this.door.openTo(AJAR);
      this.audio.play3D('door_creak', this.door.handle, 1, { ref: 3, rate: 0.75 });
    }
  }
}
