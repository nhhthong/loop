import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * "Examine" view for a picked-up item (Resident-Evil style): the game behind is dimmed and blurred (CSS backdrop), the item
 * is drawn large on a transparent second canvas and can be turned freely by dragging (mouse or finger). Close with the X
 * button, the X key or Esc. The second WebGL context only lives while the view is open.
 */
export class ExamineView {
  private readonly el = document.getElementById('examine')!;
  private readonly canvas = document.getElementById('examine-canvas') as HTMLCanvasElement;
  private readonly title = document.getElementById('examine-title')!;
  private renderer: THREE.WebGLRenderer | null = null;
  private raf = 0;
  private onClose: () => void = () => {};
  /** the item, normalised to length 1 (turned by dragging) */
  private item: THREE.Object3D | null = null;
  private readonly spin = new THREE.Vector2(); // angular velocity from the last drag (rad/s: x = about screen-y, y = about screen-x)
  private dragging = false;
  private last = 0;
  /** orientation about the vertical axis, for tests */
  yaw = 0;

  constructor() {
    document.getElementById('examine-close')!.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    window.addEventListener('keydown', (e) => { if (this.isOpen && (e.code === 'KeyX' || e.code === 'Escape')) { e.preventDefault(); e.stopPropagation(); this.close(); } }, true);
    this.el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).id === 'examine-close') return; this.dragging = true; this.el.setPointerCapture(e.pointerId); });
    this.el.addEventListener('pointerup', () => { this.dragging = false; });
    this.el.addEventListener('pointercancel', () => { this.dragging = false; });
    this.el.addEventListener('pointermove', (e) => { if (this.dragging) this.turn(e.movementX, e.movementY); });
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }

  /** `model`: the item's GLB scene (cloned here), `headDir`: its lit end in model space (the light/lens sits there) */
  open(name: string, model: THREE.Object3D, headDir: THREE.Vector3, lit: boolean, onClose: () => void) {
    this.onClose = onClose;
    this.title.textContent = name;
    this.el.classList.remove('hidden');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.setSize(innerWidth, innerHeight, false);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
    const scene = new THREE.Scene();
    const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env; scene.environmentIntensity = 1.0;
    const key = new THREE.DirectionalLight(0xffe2c0, 3.4); key.position.set(-2, 2.5, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb4d8, 2.2); rim.position.set(2.5, 0.5, -2.5); scene.add(rim);

    // the item: clone with its own materials, centred, normalised to length 1
    const holder = new THREE.Group();
    const m = model.clone(true);
    m.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map((x) => x.clone()) : mesh.material.clone(); });
    const box = new THREE.Box3().setFromObject(m, true), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    m.position.sub(c);
    holder.add(m);
    holder.scale.setScalar(1 / Math.max(size.x, size.y, size.z));
    this.item = holder;
    scene.add(holder);
    // lit lens: a warm glow at the head, so the flashlight reads as switched on
    if (lit) {
      const head = headDir.clone().normalize().multiplyScalar(0.5);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff0d0, depthWrite: false, transparent: true }));
      glow.scale.setScalar(0.45);
      const lamp = new THREE.PointLight(0xffe6c0, 4, 3, 2);
      glow.position.copy(head); lamp.position.copy(head);
      holder.add(glow, lamp);
    }
    // start pose: long axis across the screen, lit end to the right, slightly turned towards the viewer
    holder.quaternion.setFromEuler(new THREE.Euler(0.35, Math.PI + 0.5, 0.15));
    this.yaw = 0;

    const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 20);
    const fit = () => { cam.aspect = innerWidth / innerHeight; cam.position.set(0, 0, 0.78 / (Math.tan(THREE.MathUtils.degToRad(15)) * 2 * Math.min(0.5, 0.5 * cam.aspect))); cam.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight, false); };
    fit();
    addEventListener('resize', fit);
    this.last = performance.now();
    this.spin.set(0.4, 0);
    const q = new THREE.Quaternion(), ax = new THREE.Vector3();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      if (!this.dragging) this.spin.multiplyScalar(Math.exp(-dt * 1.6)); // coasts to a stop after a drag
      if (this.spin.lengthSq() > 1e-6) {
        holder.quaternion.premultiply(q.setFromAxisAngle(ax.set(0, 1, 0), this.spin.x * dt));
        holder.quaternion.premultiply(q.setFromAxisAngle(ax.set(1, 0, 0), this.spin.y * dt));
        this.yaw += this.spin.x * dt;
      }
      r.render(scene, cam);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
    this.cleanup = () => { removeEventListener('resize', fit); env.dispose(); };
  }

  private cleanup: () => void = () => {};

  private turn(dx: number, dy: number) {
    this.spin.set(THREE.MathUtils.clamp(dx * 0.35, -9, 9), THREE.MathUtils.clamp(dy * 0.35, -9, 9));
    if (this.item) {
      const q = new THREE.Quaternion();
      this.item.quaternion.premultiply(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * 0.011));
      this.item.quaternion.premultiply(q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * 0.011));
      this.yaw += dx * 0.011;
    }
  }

  close() {
    if (!this.isOpen) return;
    cancelAnimationFrame(this.raf);
    this.cleanup();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
    this.item = null;
    this.dragging = false;
    this.el.classList.add('hidden');
    this.onClose();
  }
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,240,210,.55)'); grad.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
