import type { PropSpec } from '../world/Props';
import type { LightSpec } from './lights';

/**
 * Loop 4: the derelict bathroom RB (x 1.24…3.16, z −3.26…−1.2, h 2.6; the door is in the north wall at x 1.5…2.25).
 * Layout: toilet on the west wall, washbasin + mirror on the south wall, bathtub along the east wall, flashlight on the
 * floor by the door pointing across it. Models are in `public/models/bathroom/` (see its manifest).
 */
export const BATH_ROOM = { x0: 1.24, x1: 3.16, z0: -3.26, z1: -1.2, h: 2.6 };

const B = '/models/bathroom/';
export const BATH_PROPS: PropSpec[] = [
  // toilet: cistern against the west wall, bowl facing east
  { name: 'bathToilet', url: B + 'toilet_dirty.glb', pos: [1.53, 0, -2.25], rot: 90, h: 0.7, collide: true, age: 0 },
  // trough basin on the south wall (back to the wall)
  { name: 'bathSink', url: B + 'sink_washbasin.glb', pos: [2.1, 0.55, -1.47], rot: 180, w: 0.7, floor: false, collide: true, age: 0 },
  // old mirror above it, panel normal along z
  { name: 'bathMirror', url: B + 'mirror_broken.glb', pos: [2.1, 1.55, -1.23], rot: 90, w: 0.55, floor: false, shadow: false, age: 0 },
  // tub along the east wall, tap end to the south
  { name: 'bathTub', url: B + 'bathtub_old.glb', pos: [2.82, 0, -2.18], rot: 180, w: 1.45, collide: true, age: 0 },
];

/** the lit flashlight on the floor: head (−x of the model) turned east, lighting the floor towards the tub */
export const FLASHLIGHT = { url: B + 'flashlight_vintage.glb', pos: [1.95, 0.03, -2.78] as [number, number, number], rot: 180, len: 0.2 };
/** where the baby's crying comes from (over the tub) */
export const BATH_CRY_AT: [number, number, number] = [2.7, 0.8, -2.0];
/** broken-tile PBR set (Poly Haven "Worn Tile Floor", CC0) */
export const BATH_TILES = { dir: B + 'tiles/worn_tile_floor_', wallH: 1.5 };

/** the flashlight's light: a low point light, dead until the bathroom is shown (loop 4) */
export const FLASH_LIGHT: LightSpec = {
  id: 'flashlight', color: 0xfff0d2, intensity: 4, dist: 4.5, shadow: false, flicker: 0.01, tag: 'torch',
  pos: [FLASHLIGHT.pos[0] + 0.14, 0.17, FLASHLIGHT.pos[2]], glow: { bulb: 0xfff6e0, r: 0.012 },
};
