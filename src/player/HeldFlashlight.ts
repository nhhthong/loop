import * as THREE from 'three';
import type { Assets } from '../engine/Assets';
import type { Physics } from '../engine/Physics';
import type { Input } from '../engine/Input';
import type { Player } from './Player';
import type { Door } from '../world/Door';
import type { Bathroom } from '../world/Bathroom';
import type { Interactable } from '../gameplay/Interactable';
import type { ExamineView } from '../ui/ExamineView';
import { FLASHLIGHT } from '../data/bathroom';
import { placeProp } from '../world/Props';
import { bulb } from '../world/fixtures';

/** Held flashlight, camera space: low at the right edge, pointing forward. */
const HELD_AT = new THREE.Vector3(0.18, -0.15, -0.38), HELD_DIR = new THREE.Vector3(-0.7, 0.4, -0.8).normalize();
const SPOT = { intensity: 14, dist: 14, angle: 0.5, penumbra: 0.6 };
const FADE = 0.4; // s

/**
 * Loop 4: E on the flashlight lying on the floor opens the examine view (the flashlight large on a dimmed, blurred
 * background, turned by dragging; X closes it). Closing puts it in the player's hand (shown low at the right) and a spot
 * light follows the view; F switches it off/on. The spot exists from the start (intensity 0) so the light count never
 * changes (no shader recompiles).
 */
export class HeldFlashlight implements Interactable {
  readonly prompt = '[E]  Pick up flashlight';
  readonly spot = new THREE.SpotLight(0xfff1d6, 0, SPOT.dist, SPOT.angle, SPOT.penumbra, 2);
  /** true once it is in the player's hand (the examine view closed) */
  held = false;
  /** the light is switched on (F toggles once held) */
  on = true;
  /** the examine view is open */
  examining = false;
  private readonly model = new THREE.Group();
  /** the lit lens: the one clearly visible part of the flashlight in the dark */
  private readonly lens: THREE.Mesh;
  private source: THREE.Object3D | null = null;
  private level = 0;
  private readonly p = new THREE.Vector3();

  constructor(
    private readonly player: Player,
    private readonly bathroom: Bathroom,
    private readonly door: Door,
    private readonly input: Input,
    readonly view: ExamineView,
    private readonly onExamine: (open: boolean) => void,
  ) {
    // the light starts at the flashlight's head
    this.spot.position.copy(HELD_AT).addScaledVector(HELD_DIR, 0.12);
    this.spot.target.position.set(0, 0, -3);
    this.lens = bulb(player.camera, this.spot.position, 0xfff6e0, 0.014);
    this.lens.visible = false;
    player.camera.add(this.spot, this.spot.target, this.model);
    this.model.position.copy(HELD_AT);
    this.model.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), HELD_DIR); // the model's head is its −x axis
    this.model.visible = false;
  }

  async load(assets: Assets, physics: Physics) {
    const o = await placeProp(assets, physics, this.model, { name: 'heldFlashlight', url: FLASHLIGHT.url, pos: [0, 0, 0], rot: 0, w: FLASHLIGHT.len * 1.15, floor: false, age: 0, shadow: false });
    o?.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.renderOrder = 11;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.emissive && !mat.emissiveMap) mat.emissive.setRGB(0.12, 0.11, 0.1); // readable in the dark (the spot starts at its head)
    });
    this.source = (await assets.model(FLASHLIGHT.url))?.scene ?? null;
  }

  /** E target: the flashlight on the floor, once the door is wide open (aim point raised: reach is measured from the eyes) */
  focusPoint() { return this.door.isOpen && this.bathroom.shown && !this.bathroom.taken ? this.bathroom.torchPos(this.p).setY(0.65) : null; }

  use() {
    if (this.held || this.examining || !this.source) return;
    const P = this.player;
    this.bathroom.take();
    this.examining = true;
    P.control = 0;
    P.lookEnabled = false;
    this.onExamine(true);
    this.view.open('Flashlight', this.source, new THREE.Vector3(-1, 0, 0), true, () => this.finish());
  }

  /** the examine view closed: the flashlight is in the hand, the light comes on */
  private finish() {
    const P = this.player;
    this.examining = false;
    this.held = true;
    this.model.visible = true;
    P.control = 1;
    P.lookEnabled = true;
    this.onExamine(false);
  }

  update(dt: number) {
    if (!this.held) return;
    if (this.input.hit('KeyF')) this.on = !this.on;
    const target = this.on ? 1 : 0;
    this.level += Math.sign(target - this.level) * Math.min(Math.abs(target - this.level), dt / FADE);
    this.spot.intensity = SPOT.intensity * this.level;
    this.lens.visible = this.level > 0.05;
  }
}
