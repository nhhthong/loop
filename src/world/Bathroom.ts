import * as THREE from 'three';
import type { Assets } from '../engine/Assets';
import type { Physics } from '../engine/Physics';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Lamp } from './Furnish';
import type { Door } from './Door';
import type { System } from '../core/System';
import { placeProp } from './Props';
import { BATH_PROPS, BATH_ROOM, BATH_CRY_AT, BATH_TILES, FLASHLIGHT } from '../data/bathroom';

/**
 * The derelict bathroom behind the bath door (loop 4). Built in stage 2 but invisible, collider-free and unlit until
 * `show()`, so loops 1–3 keep the dark empty room. The flashlight's light is a normal `Lamp` (driver 0 until shown).
 */
export class Bathroom implements System {
  readonly group = new THREE.Group();
  /** sound anchor for the baby's crying */
  readonly anchor = new THREE.Object3D();
  shown = false;
  /** the flashlight has been picked up (the one on the floor is gone) */
  taken = false;
  /** the flashlight on the floor: driven by a Rapier body (pushed by the opening door), model + beam ride on it */
  private readonly torch = new THREE.Group();
  private body: RAPIER.RigidBody | null = null;
  private still = 0;
  private armed = false;
  private readonly lamp: Lamp | undefined;
  private readonly boxes: { c: THREE.Vector3; h: THREE.Vector3 }[] = [];

  constructor(parent: THREE.Object3D, private readonly physics: Physics, lamps: Lamp[], private readonly door: Door) {
    this.group.visible = false;
    this.anchor.position.set(...BATH_CRY_AT);
    this.group.add(this.anchor);
    parent.add(this.group);
    this.lamp = lamps.find((l) => l.id === 'flashlight');
    if (this.lamp) this.lamp.driver = () => (this.shown && !this.taken ? 1 : 0);
    this.torch.position.set(...FLASHLIGHT.pos);
    this.group.add(this.torch);
  }

  async load(assets: Assets) {
    // `collide: false` on purpose: colliders are added on show() (placeProp would add them now); boxes are measured here
    const placed = await Promise.all(BATH_PROPS.map(async (s) => {
      const o = await placeProp(assets, this.physics, this.group, { ...s, collide: false });
      return o && s.collide ? o : null;
    }));
    for (const o of placed) {
      if (!o) continue;
      const wb = new THREE.Box3().setFromObject(o, true);
      this.boxes.push({ c: wb.getCenter(new THREE.Vector3()), h: wb.getSize(new THREE.Vector3()).multiplyScalar(0.5) });
    }
    await placeProp(assets, this.physics, this.torch, { name: 'flashlight', url: FLASHLIGHT.url, pos: [0, 0, 0], rot: FLASHLIGHT.rot, w: FLASHLIGHT.len, floor: false, age: 0 });
    await this.lining(assets);
    this.torch.add(beam());
  }

  /** broken tiles: worn tile floor + wainscot, scattered shards */
  private async lining(assets: Assets) {
    const [diff, nor, rough] = await Promise.all([
      assets.texture(BATH_TILES.dir + 'diff_1k.webp', true), assets.texture(BATH_TILES.dir + 'nor_gl_1k.webp'), assets.texture(BATH_TILES.dir + 'rough_1k.webp'),
    ]);
    const mat = new THREE.MeshStandardMaterial({ map: diff, normalMap: nor, roughnessMap: rough, roughness: 1, color: 0x9a948a });
    const { x0, x1, z0, z1 } = BATH_ROOM, W = x1 - x0, L = z1 - z0, H = BATH_TILES.wallH, e = 0.006;
    const panel = (w: number, h: number, pos: [number, number, number], rotY: number, rotX = 0, uv = 1.2) => {
      const g = new THREE.PlaneGeometry(w, h);
      const uvs = g.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * w / uv, uvs.getY(i) * h / uv);
      const m = new THREE.Mesh(g, mat);
      m.position.set(...pos); m.rotation.set(rotX, rotY, 0, 'YXZ'); m.receiveShadow = true;
      this.group.add(m);
    };
    panel(W, L, [(x0 + x1) / 2, e, (z0 + z1) / 2], 0, -Math.PI / 2);                        // floor
    panel(L, H, [x0 + e, H / 2, (z0 + z1) / 2], Math.PI / 2);                              // west wall (faces +x)
    panel(L, H, [x1 - e, H / 2, (z0 + z1) / 2], -Math.PI / 2);                             // east wall (faces −x)
    panel(W, H, [(x0 + x1) / 2, H / 2, z1 - e], Math.PI);                                  // south wall (faces −z)
    panel(1.5 - x0, H, [(x0 + 1.5) / 2, H / 2, z0 + e], 0);                                // north wall left of the door
    panel(x1 - 2.25, H, [(2.25 + x1) / 2, H / 2, z0 + e], 0);                              // … and right of it
    // shards of broken tile on the floor (instanced, no colliders)
    const n = 26, shards = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 1), mat, n);
    let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      d.position.set(x0 + 0.1 + r() * (W - 0.2), 0.012 + r() * 0.01, z0 + 0.1 + r() * (L - 0.2));
      d.rotation.set((r() - 0.5) * 0.2, r() * Math.PI * 2, (r() - 0.5) * 0.2);
      d.scale.set(0.05 + r() * 0.1, 1, 0.05 + r() * 0.1);
      d.updateMatrix(); shards.setMatrixAt(i, d.matrix);
    }
    this.group.add(shards);
  }

  show() {
    if (this.shown) return;
    this.shown = true;
    this.group.visible = true;
    for (const b of this.boxes) this.physics.addBox(b.c, b.h);
    this.boxes.length = 0;
    // the flashlight lies behind the door leaf: opening the door sweeps it out into the room
    const R = this.physics.rapier, W = this.physics.world, [x, , z] = FLASHLIGHT.pos;
    this.body = W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, 0.0275, z).setLinearDamping(0.5).setAngularDamping(3));
    const along = Math.SQRT1_2; // capsule axis y → x (it lies along its length; a capsule rolls steadily, a cylinder creeps)
    W.createCollider(R.ColliderDesc.capsule(FLASHLIGHT.len / 2 - 0.027, 0.027).setRotation({ x: 0, y: 0, z: along, w: along }).setFriction(0.9).setRestitution(0.05).setDensity(700), this.body);
  }

  /** world position of the flashlight on the floor */
  torchPos(out = new THREE.Vector3()) { return this.torch.getWorldPosition(out); }

  /** pick it up: the one on the floor disappears (HeldFlashlight shows it in the hand) */
  take() {
    this.taken = true;
    this.torch.visible = false;
    if (this.body) this.physics.world.removeRigidBody(this.body);
    this.body = null;
  }

  update(dt: number) {
    if (!this.body) return;
    // it lies still (fixed) until the door starts to open, then becomes a free body for the leaf to sweep
    if (!this.armed && this.door.isOpen) { this.armed = true; this.body.setBodyType(this.physics.rapier.RigidBodyType.Dynamic, true); }
    // a lying capsule creeps on the floor forever: once the door has swept past and it has all but stopped, freeze it where it lies
    if (this.door.isOpen && Math.abs(this.door.pivot.rotation.y) > 1.55) {
      const v = this.body.linvel();
      this.still = Math.hypot(v.x, v.z) < 0.05 ? this.still + dt : 0;
      if (this.still > 0.4) this.body.setBodyType(this.physics.rapier.RigidBodyType.Fixed, false);
    }
    const t = this.body.translation(), r = this.body.rotation();
    this.torch.position.set(t.x, t.y, t.z);
    this.torch.quaternion.set(r.x, r.y, r.z, r.w);
    if (!this.lamp) return;
    // its light sits at the head (+x of the body), a little above the floor
    const head = new THREE.Vector3(FLASHLIGHT.len * 0.7, 0, 0).applyQuaternion(this.torch.quaternion).add(this.torch.position);
    head.y += 0.14;
    this.lamp.light.position.copy(head);
    this.lamp.glow?.position.copy(head);
  }
}

/** faint additive beam leaving the flashlight head across the floor (visual only; the light itself is the lamp) */
function beam() {
  const len = 1.6, r = 0.42;
  const geo = new THREE.ConeGeometry(r, len, 24, 1, true);
  geo.translate(0, -len / 2, 0); // apex at the origin, opening along −y
  const col = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < geo.attributes.position.count; i++) { const k = 1 + geo.attributes.position.getY(i) / len; col.set([k, k * 0.95, k * 0.82], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(FLASHLIGHT.len * 0.5, 0, 0); // at the head, in the flashlight's own frame
  m.rotation.z = Math.PI / 2; // opening along +x
  m.renderOrder = 2;
  return m;
}
