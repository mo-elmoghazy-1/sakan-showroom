import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import type { Placement, Product, ShowroomConfig, ViewNode, Vec3, L10n, Lang } from '../data/types';
import { buildRoomShell, buildWall, buildExterior } from './architecture';
import { buildModel } from './furniture/builders';
import { contactShadowTex, setTextureSize } from './materials';
import type { Tier } from './quality';
import { prefersReducedMotion } from './quality';

// ShowroomEngine — the interactive apartment.
// Owns the renderer, the scene, the camera controller, hotspot overlays and picking.
// React talks to it through a small API (goToNode, focusPlacement, returnFromFocus, recolor ...)
// and listens to events; nothing about the apartment is hard-coded here — it all comes from
// the ShowroomConfig and the product list.

export interface EngineEvents {
  onNode?: (node: ViewNode) => void;
  onHover?: (p: Placement | null) => void;
  onFocus?: (p: Placement) => void;
  onUnfocus?: () => void;
  onReady?: () => void;
  onWalk?: (walking: boolean, toRoom?: string) => void;
  onError?: (e: unknown) => void;
}

interface CamState { pos: THREE.Vector3; yaw: number; pitch: number; fov?: number }

const tmpV = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a: number, b: number, t: number) => a + wrap(b - a) * t;
const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const v3 = (a: Vec3) => new THREE.Vector3(a[0], a[1], a[2]);

function yawPitchTo(from: THREE.Vector3, to: THREE.Vector3) {
  const d = tmpV.copy(to).sub(from);
  return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
}

export class ShowroomEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private cfg: ShowroomConfig;
  private products = new Map<string, Product>();
  private tier: Tier;
  private ev: EngineEvents;
  private lang: Lang = 'ar';

  private builtRooms = new Set<string>();
  private roomGroups = new Map<string, THREE.Group>();
  private placementObjs = new Map<string, THREE.Group>();
  private pickables: THREE.Object3D[] = [];
  private floors: THREE.Object3D[] = [];
  private markers = new Map<string, THREE.Group>();

  private state: CamState = { pos: new THREE.Vector3(), yaw: 0, pitch: 0 };
  private current!: ViewNode;
  private saved: CamState | null = null;
  private focused: Placement | null = null;
  private tween: gsap.core.Tween | gsap.core.Timeline | null = null;
  private walking = false;
  private needsRender = true;
  private raf = 0;
  private running = false;
  private disposed = false;
  private hover: Placement | null = null;
  private hoverRing: THREE.Mesh;
  private overlay: HTMLElement;
  private dotEls = new Map<string, HTMLElement>();
  private labelEls = new Map<string, HTMLElement>();
  private drag = { on: false, moved: 0, x: 0, y: 0, yaw: 0, pitch: 0, id: -1 };
  private ro: ResizeObserver;
  private clock = new THREE.Clock();
  private mode: 'explore' | 'intro' | 'still' = 'explore';
  private markerTime = 0;

  constructor(private host: HTMLElement, cfg: ShowroomConfig, products: Product[], tier: Tier, ev: EngineEvents = {}) {
    this.cfg = cfg; this.tier = tier; this.ev = ev;
    products.forEach(p => this.products.set(p.id, p));
    setTextureSize(tier === 'high' ? 1024 : 512);

    this.renderer = new THREE.WebGLRenderer({ antialias: tier !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: false });
    const dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = tier === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'sk-canvas';
    host.appendChild(this.renderer.domElement);

    this.overlay = document.createElement('div');
    this.overlay.className = 'sk-overlay';
    host.appendChild(this.overlay);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.05, 120);
    this.scene.background = new THREE.Color('#0d0c0b');
    this.scene.fog = new THREE.Fog('#0d0c0b', 26, 60);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as any).environmentIntensity = 0.26;
    pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight('#ffe2c4', '#1a1410', 0.22));
    buildExterior(this.scene, tier === 'high');

    // walls are cheap: build them all now so no room ever looks open-sided
    for (const w of cfg.walls) this.scene.add(buildWall(w));

    this.hoverRing = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: '#c9a878', transparent: true, opacity: 0, depthWrite: false }));
    this.hoverRing.rotation.x = -Math.PI / 2; this.hoverRing.position.y = 0.012; this.scene.add(this.hoverRing);

    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
    this.resize();
    this.bindInput();

    const start = cfg.nodes.find(n => n.id === cfg.startNode) || cfg.nodes[0];
    this.current = start;
    this.ensureRoomsAround(start);
    this.setCam(v3(start.pos), yawPitchTo(v3(start.pos), v3(start.look)));
    this.rebuildMarkers();
    // build remaining rooms in the background, one per idle slot
    this.idleBuild();
    document.addEventListener('visibilitychange', this.onVis);
  }

  // ------------------------------------------------------------------ scene building
  private idleBuild() {
    const rest = this.cfg.rooms.map(r => r.id).filter(id => !this.builtRooms.has(id));
    const step = () => {
      if (this.disposed) return;
      const id = rest.shift(); if (!id) { this.ev.onReady?.(); return; }
      this.buildRoom(id); this.invalidate();
      const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: any) => void) | undefined;
      ric ? ric(step, { timeout: 600 }) : setTimeout(step, 60);
    };
    setTimeout(step, 250);
  }

  private ensureRoomsAround(n: ViewNode) {
    const rooms = new Set<string>([n.room]);
    for (const l of this.cfg.links) {
      if (l.from === n.id) rooms.add(this.node(l.to)?.room || '');
      if (l.to === n.id) rooms.add(this.node(l.from)?.room || '');
    }
    rooms.forEach(r => r && this.buildRoom(r));
  }

  private buildRoom(id: string) {
    if (this.builtRooms.has(id)) return;
    const r = this.cfg.rooms.find(x => x.id === id); if (!r) return;
    this.builtRooms.add(id);
    const g = buildRoomShell(r, { coveLights: this.tier !== 'low' });
    g.traverse(o => { if (o.userData.floor) this.floors.push(o); });
    this.scene.add(g); this.roomGroups.set(id, g);
    for (const p of this.cfg.placements.filter(p => p.room === id)) this.addPlacement(p);
  }

  private matsFor(p: Placement) {
    const prod = p.productId ? this.products.get(p.productId) : undefined;
    const col = prod?.colors.find(c => c.id === p.colorId) || prod?.colors[0];
    return { primary: col?.mat?.primary || col?.swatch, secondary: col?.mat?.secondary, accent: col?.mat?.accent, colorId: col?.id };
  }

  private addPlacement(p: Placement) {
    const g = buildModel(p.model, this.matsFor(p));
    g.position.set(p.pos[0], p.pos[1], p.pos[2]);
    g.rotation.y = THREE.MathUtils.degToRad(p.rotY);
    if (p.scale) g.scale.setScalar(p.scale);
    g.userData.placement = p.id;
    if (this.tier === 'low') g.traverse(o => { if ((o as THREE.Light).isLight) o.visible = false; });
    if (!this.renderer.shadowMap.enabled) g.traverse(o => { o.castShadow = false; });
    // soft contact shadow for floor-standing furniture
    if (p.pos[1] === 0 && !/rug|plant|slat/.test(p.model)) {
      const box = new THREE.Box3().setFromObject(g); const sz = box.getSize(new THREE.Vector3());
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false, opacity: 0.9 }));
      sh.rotation.x = -Math.PI / 2; sh.position.set(p.pos[0], 0.004, p.pos[2]);
      sh.scale.set(sz.x * 1.35, sz.z * 1.35, 1); sh.userData.shadowOf = p.id; this.scene.add(sh);
    }
    this.scene.add(g); this.placementObjs.set(p.id, g);
    if (p.productId) { g.traverse(o => { (o as any).userData.pick = p.id; }); this.pickables.push(g); this.addDot(p); }
  }

  /** Rebuild one placement (colour change, admin edit). */
  recolor(placementIds: string[], colorId: string) {
    for (const id of placementIds) {
      const p = this.cfg.placements.find(x => x.id === id); const old = this.placementObjs.get(id);
      if (!p || !old) continue;
      p.colorId = colorId;
      const g = buildModel(p.model, this.matsFor(p));
      g.position.copy(old.position); g.rotation.copy(old.rotation); g.scale.copy(old.scale); g.userData.placement = id;
      if (!this.renderer.shadowMap.enabled) g.traverse(o => { o.castShadow = false; });
      if (this.tier === 'low') g.traverse(o => { if ((o as THREE.Light).isLight) o.visible = false; });
      g.traverse(o => { (o as any).userData.pick = id; });
      this.scene.remove(old); this.scene.add(g);
      this.pickables = this.pickables.filter(x => x !== old); this.pickables.push(g);
      this.placementObjs.set(id, g);
      // short shimmer so the change is felt
      g.scale.multiplyScalar(0.985);
      gsap.to(g.scale, { x: old.scale.x, y: old.scale.y, z: old.scale.z, duration: 0.6, ease: 'power3.out', onUpdate: () => this.invalidate() });
    }
    this.invalidate();
  }

  /** Replace the whole configuration (admin "Preview"). */
  reload(cfg: ShowroomConfig, products?: Product[]) {
    if (products) { this.products.clear(); products.forEach(p => this.products.set(p.id, p)); }
    for (const g of this.roomGroups.values()) this.scene.remove(g);
    for (const g of this.placementObjs.values()) this.scene.remove(g);
    this.scene.children.filter(o => o.userData.shadowOf || o.userData.wall).forEach(o => this.scene.remove(o));
    this.roomGroups.clear(); this.placementObjs.clear(); this.builtRooms.clear(); this.pickables = []; this.floors = [];
    this.dotEls.forEach(e => e.remove()); this.dotEls.clear();
    this.cfg = cfg;
    for (const w of cfg.walls) this.scene.add(buildWall(w));
    cfg.rooms.forEach(r => this.buildRoom(r.id));
    const n = this.node(this.current?.id) || this.node(cfg.startNode) || cfg.nodes[0];
    this.current = n; this.rebuildMarkers(); this.invalidate();
  }

  // ------------------------------------------------------------------ camera
  private setCam(pos: THREE.Vector3, yp: { yaw: number; pitch: number }) {
    this.state.pos.copy(pos); this.state.yaw = yp.yaw; this.state.pitch = yp.pitch; this.applyCam();
  }
  private applyCam() {
    const s = this.state;
    // keep the eye inside the apartment and above the floor (safety net for edited configs)
    s.pos.x = THREE.MathUtils.clamp(s.pos.x, -7.75, 8.75);
    s.pos.z = THREE.MathUtils.clamp(s.pos.z, -9.75, 7.75);
    s.pos.y = THREE.MathUtils.clamp(s.pos.y, 0.6, 3.0);
    s.pitch = THREE.MathUtils.clamp(s.pitch, -1.2, 0.9);
    this.camera.position.copy(s.pos);
    this.camera.rotation.set(0, 0, 0, 'YXZ');
    this.camera.rotation.y = s.yaw; this.camera.rotation.x = s.pitch;
    this.invalidate();
  }

  node(id?: string) { return this.cfg.nodes.find(n => n.id === id); }
  get currentNode() { return this.current; }
  get isFocused() { return !!this.focused; }

  linked(id: string) {
    const out: { node: ViewNode; via?: Vec3[] }[] = [];
    for (const l of this.cfg.links) {
      if (l.from === id) { const n = this.node(l.to); if (n) out.push({ node: n, via: l.via }); }
      else if (l.to === id) { const n = this.node(l.from); if (n) out.push({ node: n, via: l.via ? l.via.slice().reverse() : undefined }); }
    }
    return out;
  }

  /** Shortest route between nodes (BFS) so room jumps from the menu still walk through doors. */
  private route(from: string, to: string): string[] {
    const prev = new Map<string, string>(); const q = [from]; const seen = new Set([from]);
    while (q.length) {
      const cur = q.shift()!; if (cur === to) break;
      for (const { node } of this.linked(cur)) if (!seen.has(node.id)) { seen.add(node.id); prev.set(node.id, cur); q.push(node.id); }
    }
    if (!seen.has(to)) return [to];
    const path = [to]; let c = to; while (prev.has(c)) { c = prev.get(c)!; if (c !== from) path.unshift(c); }
    return path;
  }

  /** Walk to a node (through doorways); multi-hop routes chain smoothly. */
  goToNode(id: string, opts: { instant?: boolean } = {}) {
    if (this.focused) this.returnFromFocus(true);
    const target = this.node(id); if (!target) return;
    if (opts.instant || prefersReducedMotion()) {
      this.ensureRoomsAround(target);
      this.current = target; this.setCam(v3(target.pos), yawPitchTo(v3(target.pos), v3(target.look)));
      this.rebuildMarkers(); this.ev.onNode?.(target); return;
    }
    const hops = this.route(this.current.id, id);
    const pts: THREE.Vector3[] = [this.state.pos.clone()];
    let prevId = this.current.id;
    for (const h of hops) {
      const link = this.linked(prevId).find(l => l.node.id === h);
      link?.via?.forEach(v => pts.push(v3(v)));
      const n = this.node(h)!; pts.push(v3(n.pos)); prevId = h;
      this.ensureRoomsAround(n);
    }
    this.walkPath(pts, target);
  }

  private walkPath(pts: THREE.Vector3[], target: ViewNode) {
    this.tween?.kill();
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);
    const len = curve.getLength();
    const dur = THREE.MathUtils.clamp(len * 0.55, 1.1, 4.2);
    const startYaw = this.state.yaw, startPitch = this.state.pitch;
    const end = yawPitchTo(v3(target.pos), v3(target.look));
    const prog = { t: 0 };
    this.walking = true; this.setMarkersVisible(false);
    this.ev.onWalk?.(true, target.room);
    this.tween = gsap.to(prog, {
      t: 1, duration: dur, ease: 'power2.inOut',
      onUpdate: () => {
        const t = prog.t;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(Math.min(0.999, t + 0.02));
        const walkYaw = Math.atan2(-tan.x, -tan.z);
        const w1 = smooth(t / 0.25), w2 = smooth((t - 0.55) / 0.45);
        this.state.yaw = lerpAngle(lerpAngle(startYaw, walkYaw, w1), end.yaw, w2);
        this.state.pitch = THREE.MathUtils.lerp(THREE.MathUtils.lerp(startPitch, -0.06, w1), end.pitch, w2);
        // a barely-there step rhythm makes it feel like walking, not flying
        const bob = Math.sin(t * len * 3.2) * 0.008 * Math.sin(Math.PI * t);
        this.state.pos.set(p.x, p.y + bob, p.z);
        this.applyCam();
      },
      onComplete: () => {
        this.walking = false; this.current = target; this.rebuildMarkers();
        this.ev.onWalk?.(false); this.ev.onNode?.(target);
      },
    });
  }

  approachFor(p: Placement): { pos: THREE.Vector3; look: THREE.Vector3 } {
    if (p.approach) return { pos: v3(p.approach.pos), look: v3(p.approach.look) };
    const g = this.placementObjs.get(p.id);
    const box = g ? new THREE.Box3().setFromObject(g) : new THREE.Box3(v3(p.pos), v3(p.pos));
    const c = box.getCenter(new THREE.Vector3()); const sz = box.getSize(new THREE.Vector3());
    const yaw = THREE.MathUtils.degToRad(p.rotY) + 0.42; // 3/4 view
    const dist = Math.max(sz.x, sz.z) * 0.85 + 1.05;
    const pos = new THREE.Vector3(c.x + Math.sin(yaw) * dist, Math.max(1.15, c.y + sz.y * 0.55 + 0.45), c.z + Math.cos(yaw) * dist);
    return { pos, look: new THREE.Vector3(c.x, c.y * 0.8, c.z) };
  }

  /** Move close to a product and report it (panel opens in the UI). */
  focusPlacement(id: string) {
    const p = this.cfg.placements.find(x => x.id === id); if (!p || this.walking) return;
    if (!this.focused) this.saved = { pos: this.state.pos.clone(), yaw: this.state.yaw, pitch: this.state.pitch, fov: this.camera.fov };
    this.focused = p; this.setHover(null); this.setMarkersVisible(false); this.setDotsVisible(false);
    const a = this.approachFor(p);
    const end = yawPitchTo(a.pos, a.look);
    const from = { x: this.state.pos.x, y: this.state.pos.y, z: this.state.pos.z, yaw: this.state.yaw, pitch: this.state.pitch };
    const to = { x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: from.yaw + wrap(end.yaw - from.yaw), pitch: end.pitch };
    this.tween?.kill();
    const d = prefersReducedMotion() ? 0.01 : 1.35;
    this.tween = gsap.to(from, { ...to, duration: d, ease: 'power3.inOut', onUpdate: () => { this.state.pos.set(from.x, from.y, from.z); this.state.yaw = from.yaw; this.state.pitch = from.pitch; this.applyCam(); } });
    this.ev.onFocus?.(p);
  }

  /** Back to exactly where the visitor stood before opening the product. */
  returnFromFocus(silent = false) {
    if (!this.focused || !this.saved) return;
    const s = this.saved; this.focused = null; this.saved = null;
    const from = { x: this.state.pos.x, y: this.state.pos.y, z: this.state.pos.z, yaw: this.state.yaw, pitch: this.state.pitch };
    const to = { x: s.pos.x, y: s.pos.y, z: s.pos.z, yaw: from.yaw + wrap(s.yaw - from.yaw), pitch: s.pitch };
    this.tween?.kill();
    const d = silent || prefersReducedMotion() ? 0.01 : 1.1;
    this.tween = gsap.to(from, {
      ...to, duration: d, ease: 'power3.inOut',
      onUpdate: () => { this.state.pos.set(from.x, from.y, from.z); this.state.yaw = from.yaw; this.state.pitch = from.pitch; this.applyCam(); },
      onComplete: () => { this.setMarkersVisible(true); this.setDotsVisible(true); },
    });
    if (!silent) this.ev.onUnfocus?.();
  }

  /** Snapshot for preserving the session across pages. */
  snapshot() { return { node: this.current.id, pos: this.state.pos.toArray() as Vec3, yaw: this.state.yaw, pitch: this.state.pitch }; }
  restore(s: { node: string; pos: Vec3; yaw: number; pitch: number }) {
    const n = this.node(s.node); if (!n) return;
    this.current = n; this.ensureRoomsAround(n);
    this.setCam(v3(s.pos), { yaw: s.yaw, pitch: s.pitch }); this.rebuildMarkers();
  }

  // ------------------------------------------------------------------ intro (homepage)
  playIntro(onDone?: () => void) {
    const start = this.node(this.cfg.startNode)!;
    this.mode = 'intro'; this.setMarkersVisible(false); this.setDotsVisible(false);
    // start in the dark hallway, framed by the arch, then walk into the living room
    const startPos = new THREE.Vector3(start.pos[0] - 0.15, 1.7, start.pos[2] + 3.4);
    const end = yawPitchTo(v3(start.pos), v3(start.look));
    const startYaw = yawPitchTo(startPos, new THREE.Vector3(start.pos[0] - 0.4, 1.3, start.pos[2] - 6)).yaw;
    this.setCam(startPos, { yaw: startYaw, pitch: -0.03 });
    this.renderer.toneMappingExposure = 0.05;
    const s = { e: 0.05, x: startPos.x, y: startPos.y, z: startPos.z, yaw: startYaw, pitch: -0.03 };
    this.tween?.kill();
    const reduce = prefersReducedMotion();
    const tl = gsap.timeline({
      onUpdate: () => { this.renderer.toneMappingExposure = s.e; this.state.pos.set(s.x, s.y, s.z); this.state.yaw = s.yaw; this.state.pitch = s.pitch; this.applyCam(); },
      onComplete: () => { this.mode = 'explore'; this.current = start; this.rebuildMarkers(); onDone?.(); },
    });
    tl.to(s, { e: 1.05, duration: reduce ? 0.01 : 2.2, ease: 'power2.inOut' }, reduce ? 0 : 0.9)
      .to(s, { x: start.pos[0], y: start.pos[1], z: start.pos[2], yaw: end.yaw, pitch: end.pitch, duration: reduce ? 0.01 : 4.6, ease: 'power2.inOut' }, reduce ? 0 : 1.1);
    this.tween = tl;
    return tl;
  }
  skipIntro() {
    if (this.mode !== 'intro') return;
    this.tween?.progress(1);
  }
  setExploreUI(on: boolean) { this.setMarkersVisible(on && !this.focused); this.setDotsVisible(on && !this.focused); this.overlay.style.display = on ? '' : 'none'; }

  // ------------------------------------------------------------------ markers & dots
  private rebuildMarkers() {
    this.markers.forEach(m => this.scene.remove(m)); this.markers.clear();
    this.labelEls.forEach(e => e.remove()); this.labelEls.clear();
    for (const { node } of this.linked(this.current.id)) {
      const g = new THREE.Group(); g.position.set(node.pos[0], 0.015, node.pos[2]); g.userData.marker = node.id;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), new THREE.MeshBasicMaterial({ color: '#f1ede5', transparent: true, opacity: 0.07, depthWrite: false }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.32, 64), new THREE.MeshBasicMaterial({ color: '#d4b48a', transparent: true, opacity: 0.75, depthWrite: false }));
      const pulse = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.345, 64), new THREE.MeshBasicMaterial({ color: '#d4b48a', transparent: true, opacity: 0.4, depthWrite: false }));
      [disc, ring, pulse].forEach(m => { m.rotation.x = -Math.PI / 2; m.userData.marker = node.id; g.add(m); });
      g.userData.pulse = pulse;
      this.scene.add(g); this.markers.set(node.id, g);
      // DOM label (room name) only for nodes leading to another room
      if (node.room !== this.current.room) {
        const el = document.createElement('button'); el.className = 'sk-door'; el.type = 'button';
        el.dataset.node = node.id;
        el.textContent = this.roomName(node.room);
        el.addEventListener('click', (e) => { e.stopPropagation(); this.goToNode(node.id); });
        this.overlay.appendChild(el); this.labelEls.set(node.id, el);
      }
    }
    this.invalidate();
  }
  private roomName(id: string) { const r = this.cfg.rooms.find(r => r.id === id); return r ? r.name[this.lang] : id; }
  setLang(l: Lang) {
    this.lang = l; this.labelEls.forEach((el, id) => { const n = this.node(id); if (n) el.textContent = this.roomName(n.room); });
    this.dotEls.forEach((el, id) => { const p = this.cfg.placements.find(x => x.id === id); const pr = p?.productId ? this.products.get(p.productId) : undefined; if (pr) el.setAttribute('aria-label', pr.name); });
  }
  private setMarkersVisible(v: boolean) { this.markers.forEach(m => (m.visible = v)); this.labelEls.forEach(e => e.classList.toggle('hide', !v)); this.invalidate(); }

  private addDot(p: Placement) {
    const pr = p.productId ? this.products.get(p.productId) : undefined; if (!pr) return;
    const el = document.createElement('button'); el.type = 'button'; el.className = 'sk-dot';
    el.setAttribute('aria-label', pr.name); el.dataset.placement = p.id;
    el.innerHTML = '<i></i><span class="tip"></span>';
    (el.querySelector('.tip') as HTMLElement).textContent = this.dotLabel ? this.dotLabel(pr) : pr.name;
    el.addEventListener('click', (e) => { e.stopPropagation(); this.focusPlacement(p.id); });
    el.addEventListener('pointerenter', () => this.setHover(p));
    el.addEventListener('pointerleave', () => this.setHover(null));
    this.overlay.appendChild(el); this.dotEls.set(p.id, el);
  }
  private dotLabel: ((p: Product) => string) | null = null;
  setDotLabel(fn: (p: Product) => string) {
    this.dotLabel = fn;
    this.dotEls.forEach((el, id) => { const pl = this.cfg.placements.find(x => x.id === id); const pr = pl?.productId ? this.products.get(pl.productId) : undefined; const t = el.querySelector('.tip'); if (pr && t) t.textContent = fn(pr); });
  }
  private setDotsVisible(v: boolean) { this.overlay.classList.toggle('dots-off', !v); }

  private updateOverlay() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const camDir = this.camera.getWorldDirection(new THREE.Vector3());
    const place = (el: HTMLElement, world: THREE.Vector3, maxDist: number) => {
      const toP = world.clone().sub(this.camera.position);
      const dist = toP.length();
      const inFront = toP.normalize().dot(camDir) > 0.2;
      const sp = world.clone().project(this.camera);
      const vis = inFront && dist < maxDist && Math.abs(sp.x) < 1.05 && Math.abs(sp.y) < 1.05;
      el.style.transform = `translate3d(${((sp.x + 1) / 2) * w}px, ${((1 - sp.y) / 2) * h}px, 0)`;
      el.classList.toggle('off', !vis);
      return vis;
    };
    this.dotEls.forEach((el, id) => {
      const g = this.placementObjs.get(id); const p = this.cfg.placements.find(x => x.id === id);
      if (!g || !p) { el.classList.add('off'); return; }
      const box = new THREE.Box3().setFromObject(g);
      const c = box.getCenter(new THREE.Vector3());
      const top = new THREE.Vector3(c.x, p.pos[1] > 0 ? c.y : Math.min(box.max.y + 0.08, 1.6), c.z);
      // only products in the current room (or seen through an open arch close by)
      const sameRoom = p.room === this.current.room;
      const vis = place(el, top, sameRoom ? 9 : 4.2);
      if (!sameRoom && vis) el.classList.add('far');
      else el.classList.remove('far');
    });
    this.labelEls.forEach((el, id) => { const n = this.node(id); if (n) place(el, new THREE.Vector3(n.pos[0], 1.05, n.pos[2]), 14); });
  }

  // ------------------------------------------------------------------ input
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private bindInput() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointerleave', () => { if (!this.drag.on) this.setHover(null); });
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('keydown', this.onKey); el.tabIndex = 0;
  }
  private onDown = (e: PointerEvent) => {
    if (this.mode !== 'explore' || e.button > 0) return;
    this.drag = { on: true, moved: 0, x: e.clientX, y: e.clientY, yaw: this.state.yaw, pitch: this.state.pitch, id: e.pointerId };
  };
  private onMove = (e: PointerEvent) => {
    if (this.disposed) return;
    if (this.drag.on && e.pointerId === this.drag.id) {
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      this.drag.moved = Math.max(this.drag.moved, Math.hypot(dx, dy));
      if (this.drag.moved > 4 && !this.walking && !this.focused) {
        const k = (this.camera.fov / 55) * 0.0042 * (e.pointerType === 'touch' ? 1.25 : 1);
        this.state.yaw = this.drag.yaw + dx * k;
        this.state.pitch = THREE.MathUtils.clamp(this.drag.pitch + dy * k, -0.75, 0.5);
        this.applyCam(); this.host.classList.add('grabbing');
      }
      return;
    }
    if (e.pointerType === 'mouse' && this.mode === 'explore' && !this.walking && !this.focused && e.target === this.renderer.domElement) this.pickHover(e);
  };
  private onUp = (e: PointerEvent) => {
    if (!this.drag.on || e.pointerId !== this.drag.id) return;
    this.drag.on = false; this.host.classList.remove('grabbing');
    if (this.drag.moved < 6 && e.target === this.renderer.domElement) this.click(e);
  };
  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'explore' || this.focused) return;
    e.preventDefault();
    this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + e.deltaY * 0.02, 38, 68);
    this.camera.updateProjectionMatrix(); this.invalidate();
  };
  private onKey = (e: KeyboardEvent) => {
    // optional comfort keys, never required
    if (e.key === 'ArrowLeft') { this.state.yaw += 0.12; this.applyCam(); }
    if (e.key === 'ArrowRight') { this.state.yaw -= 0.12; this.applyCam(); }
    if (e.key === 'Escape' && this.focused) this.returnFromFocus();
  };
  private setNdc(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
  }
  private pickHover(e: PointerEvent) {
    this.setNdc(e);
    const markerHit = this.ray.intersectObjects([...this.markers.values()], true)[0];
    if (markerHit) { this.setHover(null); this.host.style.cursor = 'pointer'; this.markers.forEach((m, id) => m.scale.setScalar(id === markerHit.object.userData.marker ? 1.18 : 1)); this.invalidate(); return; }
    this.markers.forEach(m => m.scale.setScalar(1));
    const hit = this.ray.intersectObjects(this.pickables, true)[0];
    const pid = hit?.object.userData.pick as string | undefined;
    const p = pid ? this.cfg.placements.find(x => x.id === pid) : undefined;
    if (p && hit && hit.distance < 9.5) { this.setHover(p); this.host.style.cursor = 'pointer'; }
    else {
      this.setHover(null);
      const fh = this.ray.intersectObjects(this.floors, false)[0];
      this.host.style.cursor = fh && this.nearestLinked(fh.point) ? 'pointer' : 'grab';
    }
  }
  private setHover(p: Placement | null) {
    if (this.hover?.id === p?.id) return;
    this.hover = p;
    const mat = this.hoverRing.material as THREE.MeshBasicMaterial;
    if (p) {
      const g = this.placementObjs.get(p.id)!; const b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3()); const s = b.getSize(new THREE.Vector3());
      this.hoverRing.position.set(c.x, p.pos[1] > 0.5 ? 0.012 : 0.012, c.z);
      this.hoverRing.scale.set(Math.max(0.35, s.x * 0.62), Math.max(0.35, s.z * 0.62), 1);
      gsap.to(mat, { opacity: 0.85, duration: 0.35, onUpdate: () => this.invalidate() });
      this.dotEls.forEach((el, id) => el.classList.toggle('hot', id === p.id));
    } else {
      gsap.to(mat, { opacity: 0, duration: 0.3, onUpdate: () => this.invalidate() });
      this.dotEls.forEach(el => el.classList.remove('hot'));
    }
    this.ev.onHover?.(p);
  }
  private nearestLinked(pt: THREE.Vector3) {
    let best: ViewNode | null = null, bd = 2.6;
    for (const { node } of this.linked(this.current.id)) { const d = Math.hypot(node.pos[0] - pt.x, node.pos[2] - pt.z); if (d < bd) { bd = d; best = node; } }
    return best;
  }
  private click(e: PointerEvent) {
    if (this.mode !== 'explore' || this.walking) return;
    if (this.focused) { this.returnFromFocus(); return; }
    this.setNdc(e);
    const markerHit = this.ray.intersectObjects([...this.markers.values()], true)[0];
    const prodHit = this.ray.intersectObjects(this.pickables, true)[0];
    if (markerHit && (!prodHit || markerHit.distance < prodHit.distance)) { this.goToNode(markerHit.object.userData.marker); return; }
    if (prodHit && prodHit.distance < 9.5) { this.focusPlacement(prodHit.object.userData.pick); return; }
    const fh = this.ray.intersectObjects(this.floors, false)[0];
    if (fh) { const n = this.nearestLinked(fh.point); if (n) this.goToNode(n.id); }
  }

  // ------------------------------------------------------------------ loop
  invalidate() { this.needsRender = true; }
  start() { if (this.running || this.disposed) return; this.running = true; this.clock.start(); this.loop(); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  private onVis = () => { if (document.hidden) this.stop(); else if (this.host.isConnected && this.host.offsetParent !== null) this.start(); };
  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.clock.getDelta();
    // marker pulse needs a gentle continuous redraw, but only a few frames a second
    this.markerTime += dt;
    if (this.markers.size && this.mode === 'explore' && !this.focused && !this.walking) {
      const k = (Math.sin(this.markerTime * 2.2) + 1) / 2;
      this.markers.forEach(m => { const pl = m.userData.pulse as THREE.Mesh; pl.scale.setScalar(1 + k * 0.35); (pl.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - k); });
      if (this.markerTime % 0.1 < dt) this.needsRender = true;
    }
    if (!this.needsRender) return;
    this.needsRender = false;
    try {
      this.renderer.render(this.scene, this.camera);
      this.updateOverlay();
    } catch (err) { this.ev.onError?.(err); this.stop(); }
  };
  renderOnce() { this.renderer.render(this.scene, this.camera); this.updateOverlay(); }

  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // portrait phones see more of the room with a wider vertical field
    this.camera.fov = w / h < 0.8 ? 68 : w / h < 1.2 ? 60 : 52;
    this.camera.updateProjectionMatrix(); this.invalidate();
  }

  // ------------------------------------------------------------------ utilities for tooling
  /** Project a world point to normalised screen coords (0..1) — used to export lite-mode hotspots. */
  projectNorm(p: THREE.Vector3) { const s = p.clone().project(this.camera); return { x: (s.x + 1) / 2, y: (1 - s.y) / 2, front: s.z < 1 }; }
  placementCenter(id: string) { const g = this.placementObjs.get(id); if (!g) return null; const b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3()); const p = this.cfg.placements.find(x => x.id === id)!; return new THREE.Vector3(c.x, p.pos[1] > 0 ? c.y : Math.min(b.max.y + 0.08, 1.6), c.z); }
  buildAll() { this.cfg.rooms.forEach(r => this.buildRoom(r.id)); }
  jump(pos: Vec3, look: Vec3) { this.setCam(v3(pos), yawPitchTo(v3(pos), v3(look))); }
  get config() { return this.cfg; }
  /** Current eye position and a look-at point 3 m ahead (admin editor capture). */
  cameraPose(): { pos: Vec3; look: Vec3 } {
    const d = this.camera.getWorldDirection(new THREE.Vector3());
    const r = (n: number) => Math.round(n * 100) / 100;
    const l = this.state.pos.clone().addScaledVector(d, 3);
    return { pos: [r(this.state.pos.x), r(this.state.pos.y), r(this.state.pos.z)], look: [r(l.x), r(l.y), r(l.z)] };
  }
  /** A floor point in front of the camera (admin: drop a new piece there). */
  floorAhead(dist = 2.2): Vec3 {
    const d = this.camera.getWorldDirection(new THREE.Vector3()); d.y = 0; d.normalize();
    const p = this.state.pos.clone().addScaledVector(d, dist);
    return [Math.round(p.x * 100) / 100, 0, Math.round(p.z * 100) / 100];
  }
  get usedTier() { return this.tier; }

  dispose() {
    this.disposed = true; this.stop(); this.tween?.kill(); this.ro.disconnect();
    window.removeEventListener('pointermove', this.onMove); window.removeEventListener('pointerup', this.onUp);
    document.removeEventListener('visibilitychange', this.onVis);
    this.renderer.dispose(); this.renderer.domElement.remove(); this.overlay.remove();
  }
}

export type { L10n };
