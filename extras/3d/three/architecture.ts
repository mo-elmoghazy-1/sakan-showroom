import * as THREE from 'three';
import type { RoomDef, WallDef } from '../data/types';
import { M, plankFloorTex, stoneTex, cityTex } from './materials';

export const CEIL = 3.2;
const T = 0.16; // wall thickness

const FLOOR: Record<RoomDef['floor'], () => THREE.MeshStandardMaterial> = {
  walnut: () => new THREE.MeshStandardMaterial({ color: '#6a4630', map: plankFloorTex(), roughness: 0.4 }),
  oak: () => new THREE.MeshStandardMaterial({ color: '#8a6a4b', map: plankFloorTex(), roughness: 0.5 }),
  stone: () => new THREE.MeshStandardMaterial({ color: '#a2967f', map: stoneTex(), roughness: 0.36 }),
  marble: () => M.marble('#d9d2c6') as THREE.MeshStandardMaterial,
};
const floorCache = new Map<string, THREE.MeshStandardMaterial>();
const floorMat = (k: RoomDef['floor']) => { if (!floorCache.has(k)) floorCache.set(k, FLOOR[k]()); return floorCache.get(k)!; };

const wallMats = {
  plaster: () => M.plaster('#5e574e'),
  stone: () => { const m = M.stone('#7d7263'); m.userData.uvUnit = 2.4; return m; },
  walnut: () => M.fluted('#3e2818'),
};
const wallCache = new Map<string, THREE.Material>();
const wallMat = (k: keyof typeof wallMats) => { if (!wallCache.has(k)) wallCache.set(k, wallMats[k]()); return wallCache.get(k)!; };

// World-scaled UVs so long walls keep real-size grain, flutes and stone slabs.
function worldUV(geo: THREE.BoxGeometry, w: number, h: number, d: number, unit: number) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const spans: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * spans[f][0] / unit, uv.getY(k) * spans[f][1] / unit);
  }
  uv.needsUpdate = true; return geo;
}
function addBox(g: THREE.Group, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) {
  const unit = (mat.userData.uvUnit as number) || 1;
  const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d), w, h, d, unit), mat);
  m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = shadow; g.add(m); return m;
}

// One wall segment with its openings: solid pieces, lintels, door leaves and window frames.
export function buildWall(w: WallDef): THREE.Group {
  const g = new THREE.Group(); g.userData.wall = w.id;
  const alongX = w.a[1] === w.b[1];
  const len = alongX ? Math.abs(w.b[0] - w.a[0]) : Math.abs(w.b[1] - w.a[1]);
  const start = alongX ? Math.min(w.a[0], w.b[0]) : Math.min(w.a[1], w.b[1]);
  const fixed = alongX ? w.a[1] : w.a[0];
  const mat = wallMat(w.finish || 'plaster');
  const place = (from: number, to: number, y0: number, y1: number, m = mat, depth = T) => {
    const mid = start + (from + to) / 2, size = to - from, h = y1 - y0;
    if (size <= 0.001 || h <= 0.001) return;
    if (alongX) addBox(g, size, h, depth, m, mid, y0 + h / 2, fixed);
    else addBox(g, depth, h, size, m, fixed, y0 + h / 2, mid);
  };
  const ops = (w.openings || []).slice().sort((a, b) => a.from - b.from);
  let cur = 0;
  for (const o of ops) {
    place(cur, o.from, 0, CEIL);
    if (o.kind === 'window') {
      place(o.from, o.to, 0, 0.04, M.matte('#141312'));               // sill line
      place(o.from, o.to, CEIL - 0.12, CEIL);                          // head
      // slim black frames
      const panes = Math.max(2, Math.round((o.to - o.from) / 1.45));
      for (let i = 0; i <= panes; i++) {
        const p = o.from + (o.to - o.from) * i / panes;
        place(p - 0.025, p + 0.025, 0.04, CEIL - 0.12, M.matte('#121212', 0.4), 0.08);
      }
      place(o.from, o.to, 2.45, 2.49, M.matte('#121212', 0.4), 0.08);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(o.to - o.from, CEIL - 0.16), M.glass());
      const mid = start + (o.from + o.to) / 2;
      if (alongX) glass.position.set(mid, (CEIL - 0.16) / 2 + 0.04, fixed); else { glass.position.set(fixed, (CEIL - 0.16) / 2 + 0.04, mid); glass.rotation.y = Math.PI / 2; }
      g.add(glass);
    } else {
      const top = o.kind === 'arch' ? 2.75 : 2.3;
      place(o.from, o.to, top, CEIL);
      // bronze reveal on arches, walnut frame on doors
      const frameM = o.kind === 'arch' ? M.bronze('#8c7350') : M.wood('#2b1c12');
      place(o.from - 0.03, o.from, 0, top, frameM, T + 0.02);
      place(o.to, o.to + 0.03, 0, top, frameM, T + 0.02);
      place(o.from - 0.03, o.to + 0.03, top - 0.03, top, frameM, T + 0.02);
      if (o.kind === 'door') {
        // open door leaf swung into the room (front door stays closed)
        const leafW = o.to - o.from - 0.02;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, top - 0.04, 0.045), M.wood('#2e1f14'));
        leaf.castShadow = true;
        const pivot = new THREE.Group();
        leaf.position.set(leafW / 2, (top - 0.04) / 2, 0);
        pivot.add(leaf);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.03), M.bronze());
        handle.position.set(leafW - 0.08, 1.0, 0.04); pivot.add(handle);
        const isFront = w.id === 'e2';
        const hinge = start + o.from + 0.01;
        if (alongX) { pivot.position.set(hinge, 0.02, fixed); pivot.rotation.y = isFront ? 0 : -Math.PI * 0.55; }
        else { pivot.position.set(fixed, 0.02, hinge); pivot.rotation.y = isFront ? -Math.PI / 2 : Math.PI * 0.05; }
        g.add(pivot);
      }
    }
    cur = o.to;
  }
  place(cur, len, 0, CEIL);
  // skirting shadow line
  const sk = M.matte('#151312', 0.6);
  if (alongX) addBox(g, len, 0.06, T + 0.02, sk, start + len / 2, 0.03, fixed, false);
  else addBox(g, T + 0.02, 0.06, len, sk, fixed, 0.03, start + len / 2, false);
  return g;
}

export function buildRoomShell(r: RoomDef, opts: { coveLights: boolean }): THREE.Group {
  const g = new THREE.Group(); g.userData.room = r.id;
  const [x0, x1] = r.bounds.x, [z0, z1] = r.bounds.z, w = x1 - x0, d = z1 - z0;
  const fm = floorMat(r.floor).clone();
  if (fm.map) { fm.map = fm.map.clone(); fm.map.repeat.set(w / 2.6, d / 2.6); fm.map.needsUpdate = true; }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm);
  floor.rotation.x = -Math.PI / 2; floor.position.set(x0 + w / 2, 0, z0 + d / 2); floor.receiveShadow = true;
  floor.userData.floor = r.id; g.add(floor);
  // ceiling with a recessed cove: dark ceiling, lit perimeter strip
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.matte('#24211e', 0.95));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(x0 + w / 2, CEIL, z0 + d / 2); g.add(ceil);
  const tint = r.accent || '#ffc48a';
  if (r.ceilingLight === 'cove' || r.ceilingLight === 'pendant') {
    const strip = M.glow(tint, 1.6);
    const inset = 0.35, y = CEIL - 0.02;
    for (const [sx, sz, lx, lz] of [[x0 + w / 2, z0 + inset, w - inset * 2, 0.05], [x0 + w / 2, z1 - inset, w - inset * 2, 0.05], [x0 + inset, z0 + d / 2, 0.05, d - inset * 2], [x1 - inset, z0 + d / 2, 0.05, d - inset * 2]] as const) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(lx, lz), strip); s.rotation.x = Math.PI / 2; s.position.set(sx, y, sz); g.add(s);
    }
    // dropped ceiling panel inside the cove
    addBox(g, w - inset * 2 - 0.2, 0.08, d - inset * 2 - 0.2, M.matte('#2b2825', 0.95), x0 + w / 2, CEIL - 0.1, z0 + d / 2, false);
  } else {
    // recessed spots: small glowing discs in a grid
    const glow = M.glow(tint, 3);
    const nx = Math.max(2, Math.round(w / 2.4)), nz = Math.max(1, Math.round(d / 2.4));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), glow); s.rotation.x = Math.PI / 2;
      s.position.set(x0 + w * (i + 0.5) / nx, CEIL - 0.005, z0 + d * (j + 0.5) / nz); g.add(s);
    }
  }
  if (opts.coveLights) {
    // one warm fill light per room keeps the light count small (mobile friendly)
    const fill = new THREE.PointLight(tint, r.id === 'hallway' ? 6 : 9, Math.max(w, d) * 1.1, 1.4);
    fill.position.set(x0 + w / 2, CEIL - 0.5, z0 + d / 2); g.add(fill);
  }
  return g;
}

// City view beyond the glass, plus the dusk light that falls through it.
export function buildExterior(scene: THREE.Scene, shadows: boolean) {
  const tex = cityTex();
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sky.position.set(0.5, 9, -24); scene.add(sky);
  const sky2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sky2.position.set(0.5, 9, 22); sky2.rotation.y = Math.PI; scene.add(sky2);
  // glass balustrade line outside the windows
  const rail = new THREE.Mesh(new THREE.BoxGeometry(17, 0.03, 0.03), M.matte('#121212', 0.4)); rail.position.set(0.5, 1.05, -10.6); scene.add(rail);
  const dusk = new THREE.DirectionalLight('#ffb37a', 1.4);
  dusk.position.set(-6, 9, -22); dusk.target.position.set(0, 0, -3);
  if (shadows) {
    dusk.castShadow = true; dusk.shadow.mapSize.set(2048, 2048);
    const c = dusk.shadow.camera as THREE.OrthographicCamera; c.left = -13; c.right = 13; c.top = 13; c.bottom = -13; c.near = 1; c.far = 50;
    dusk.shadow.bias = -0.0004; dusk.shadow.normalBias = 0.02; dusk.shadow.radius = 4;
  }
  scene.add(dusk, dusk.target);
  return { dusk };
}
