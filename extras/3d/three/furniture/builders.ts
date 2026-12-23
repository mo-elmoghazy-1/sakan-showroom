import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M } from '../materials';

// Furniture model builders. Each returns a Group standing on y=0, centred on x/z,
// with its front facing +z. Sizes are metres and match the catalogue dimensions.
// The same builders draw the apartment, the product renders and the admin preview.

export interface BuildOpts { primary?: string; secondary?: string; accent?: string; colorId?: string; seg?: number }
type Builder = (o: BuildOpts) => THREE.Group;

const geoCache = new Map<string, THREE.BufferGeometry>();
function rbg(w: number, h: number, d: number, r: number, seg = 3) {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r}|${seg}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)));
  return geoCache.get(k)!;
}
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, g?: THREE.Group) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (g) g.add(m); return m;
}
// Rounded box placed by its bottom-centre (y = bottom).
function rb(g: THREE.Group, w: number, h: number, d: number, r: number, mat: THREE.Material, x: number, y: number, z: number, seg = 3) {
  return mesh(rbg(w, h, d, r, seg), mat, x, y + h / 2, z, g);
}
function box(g: THREE.Group, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, g);
}
function cyl(g: THREE.Group, rt: number, rb_: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 40) {
  return mesh(new THREE.CylinderGeometry(rt, rb_, h, seg), mat, x, y + h / 2, z, g);
}
const isVelvet = (id?: string) => !!id && /moss|rust|cognac|velvet/.test(id);
const uph = (hex: string, id?: string, fallback: 'boucle' | 'linen' = 'linen') =>
  isVelvet(id) ? M.velvet(hex) : (id && /ivory|stone/.test(id) ? M.fabric(hex, 'boucle') : M.fabric(hex, fallback));

// Plump cushion: rounded box with extra segments and a slight crown.
function cushion(g: THREE.Group, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, tiltX = 0) {
  const geo = rbg(w, h, d, Math.min(h * 0.45, 0.07), 5).clone();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const crown = (1 - Math.pow(px / (w / 2), 2)) * (1 - Math.pow(pz / (d / 2), 2));
    if (py > 0) pos.setY(i, py + crown * h * 0.18);
  }
  geo.computeVertexNormals();
  const m = mesh(geo, mat, x, y + h / 2, z, g); m.rotation.x = tiltX; return m;
}

const B: Record<string, Builder> = {
  'sofa-modular': (o) => {
    const g = new THREE.Group(); const f = uph(o.primary || '#d9d1c3', o.colorId, 'boucle');
    const W = 3.2, D = 1.0, chaiseD = 1.75, chaiseW = 0.95;
    // plinth (recessed, dark) makes it float
    box(g, W - 0.12, 0.06, D - 0.12, M.wood('#2b1c12'), 0, 0, 0);
    box(g, chaiseW - 0.12, 0.06, chaiseD - D, M.wood('#2b1c12'), W / 2 - chaiseW / 2, 0, D / 2 + (chaiseD - D) / 2 - 0.06);
    rb(g, W, 0.3, D, 0.06, f, 0, 0.06, 0);                                       // base
    rb(g, chaiseW, 0.3, chaiseD - D + 0.02, 0.06, f, W / 2 - chaiseW / 2, 0.06, D / 2 + (chaiseD - D) / 2);
    rb(g, W, 0.42, 0.24, 0.08, f, 0, 0.36, -D / 2 + 0.12);                      // back
    rb(g, 0.22, 0.28, D, 0.08, f, -W / 2 + 0.11, 0.36, 0);                      // arm
    const seatW = (W - 0.22 - chaiseW) / 2;
    for (let i = 0; i < 2; i++) cushion(g, seatW - 0.02, 0.17, D - 0.28, f, -W / 2 + 0.22 + seatW * (i + 0.5), 0.36, 0.1);
    cushion(g, chaiseW - 0.02, 0.17, chaiseD - 0.28, f, W / 2 - chaiseW / 2, 0.36, (chaiseD - D) / 2 + 0.1);
    for (let i = 0; i < 3; i++) cushion(g, W / 3 - 0.06, 0.4, 0.2, f, -W / 2 + W / 3 * (i + 0.5) + 0.04, 0.5, -D / 2 + 0.33, -0.22);
    // accent throw pillows
    cushion(g, 0.45, 0.42, 0.13, M.fabric('#88837c', 'linen'), -W / 2 + 0.5, 0.52, -0.12, -0.3);
    cushion(g, 0.42, 0.4, 0.12, M.velvet('#a88b63'), 0.55, 0.52, -0.14, -0.25);
    return g;
  },
  sofa: (o) => {
    const g = new THREE.Group(); const f = uph(o.primary || '#4b5038', o.colorId || 'moss');
    const W = 2.3, D = 0.98;
    for (const x of [-W / 2 + 0.16, W / 2 - 0.16]) for (const z of [-D / 2 + 0.14, D / 2 - 0.14]) cyl(g, 0.025, 0.018, 0.1, M.wood('#2b1c12'), x, 0, z, 16);
    rb(g, W, 0.3, D, 0.1, f, 0, 0.1, 0);
    rb(g, W, 0.42, 0.22, 0.1, f, 0, 0.36, -D / 2 + 0.11);
    for (const s of [-1, 1]) {
      const arm = rb(g, 0.24, 0.36, D, 0.11, f, s * (W / 2 - 0.12), 0.32, 0);
      arm.scale.y = 1;
    }
    for (let i = 0; i < 3; i++) cushion(g, (W - 0.48) / 3 - 0.02, 0.16, D - 0.3, f, -W / 2 + 0.24 + (W - 0.48) / 3 * (i + 0.5), 0.4, 0.1);
    for (let i = 0; i < 3; i++) cushion(g, (W - 0.48) / 3 - 0.04, 0.38, 0.18, f, -W / 2 + 0.24 + (W - 0.48) / 3 * (i + 0.5), 0.52, -D / 2 + 0.3, -0.2);
    return g;
  },
  'lounge-chair': (o) => {
    const g = new THREE.Group(); const l = M.leather(o.primary || '#8a5232'); const w = M.wood(o.secondary || '#3b2416');
    // curved bentwood runners
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, 0.42), new THREE.Vector3(0, 0.05, 0.05), new THREE.Vector3(0, 0.12, -0.3), new THREE.Vector3(0, 0.5, -0.42), new THREE.Vector3(0, 0.72, -0.36)]);
      mesh(new THREE.TubeGeometry(curve, 40, 0.028, 10, false), w, s * 0.36, 0, 0, g);
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, 0.42), new THREE.Vector3(0, 0.32, 0.36), new THREE.Vector3(0, 0.42, 0.2)]), 20, 0.026, 10, false), w, s * 0.36, 0, 0, g);
    }
    const seat = cushion(g, 0.7, 0.12, 0.62, l, 0, 0.26, 0.05); seat.rotation.x = -0.12;
    const back = cushion(g, 0.68, 0.11, 0.62, l, 0, 0.5, -0.27); back.rotation.x = -1.18;
    const head = cushion(g, 0.5, 0.09, 0.2, l, 0, 0.78, -0.39); head.rotation.x = -1.3;
    return g;
  },
  'coffee-table': (o) => {
    const g = new THREE.Group();
    cyl(g, 0.3, 0.36, 0.28, M.wood(o.secondary || '#4a2f1f'), 0, 0, 0, 8);
    const top = cyl(g, 0.55, 0.55, 0.05, M.marble(o.primary || '#e9e4dc'), 0, 0.28, 0, 64);
    top.geometry = new THREE.CylinderGeometry(0.55, 0.53, 0.05, 64);
    // styling: books + bowl
    box(g, 0.28, 0.04, 0.2, M.matte('#2b2a28'), -0.12, 0.33, 0.08).rotation.y = 0.3;
    box(g, 0.24, 0.035, 0.18, M.matte('#b5a48a'), -0.1, 0.37, 0.08).rotation.y = 0.15;
    const bowl = mesh(new THREE.SphereGeometry(0.11, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic('#3a3632'), 0.2, 0.44, -0.1, g); bowl.rotation.x = Math.PI;
    return g;
  },
  'floor-lamp': (o) => {
    const g = new THREE.Group(); const br = M.bronze(o.primary || '#a88b63');
    const base = box(g, 0.34, 0.12, 0.24, M.marble('#232221'), 0, 0, 0);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 1.3, 0.05), new THREE.Vector3(0.1, 1.95, 0.4), new THREE.Vector3(0.12, 2.05, 1.05), new THREE.Vector3(0.1, 1.9, 1.55)]);
    mesh(new THREE.TubeGeometry(curve, 64, 0.014, 8, false), br, 0, 0, 0, g);
    const shade = mesh(new THREE.SphereGeometry(0.2, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), br, 0.1, 1.86, 1.58, g);
    (shade.material as THREE.Material).side = THREE.DoubleSide;
    mesh(new THREE.CircleGeometry(0.17, 32), M.glow('#ffcf96', 3), 0.1, 1.84, 1.58, g).rotation.x = Math.PI / 2;
    const light = new THREE.PointLight('#ffc68a', 2.2, 4.5, 1.6); light.position.set(0.1, 1.7, 1.58); light.userData.dynamic = true; g.add(light);
    void base; return g;
  },
  rug: (o) => {
    const g = new THREE.Group();
    const r = rb(g, 3.0, 0.012, 2.0, 0.006, M.fabric(o.primary || '#b7ab98', 'boucle'), 0, 0.001, 0, 2);
    r.castShadow = false; return g;
  },
  'rug-decor': () => { const g = new THREE.Group(); const r = rb(g, 2.6, 0.012, 3.2, 0.006, M.fabric('#a29683', 'boucle'), 0, 0.001, 0, 2); r.castShadow = false; return g; },
  'media-console': (o) => {
    const g = new THREE.Group(); const W = 2.2, D = 0.45, H = 0.55;
    box(g, W - 0.2, 0.08, D - 0.1, M.wood('#22170f'), 0, 0, 0);
    rb(g, W, H - 0.11, D, 0.01, M.wood(o.primary || '#5a3a26'), 0, 0.08, 0);
    for (let i = 0; i < 4; i++) box(g, W / 4 - 0.012, H - 0.15, 0.01, M.fluted(o.primary || '#5a3a26'), -W / 2 + W / 4 * (i + 0.5), 0.1, D / 2 + 0.002);
    rb(g, W + 0.02, 0.035, D + 0.02, 0.006, M.travertine(), 0, H - 0.035, 0);
    // styling
    cyl(g, 0.09, 0.12, 0.34, M.ceramic('#d8d0c2'), -0.7, H, 0);
    box(g, 0.32, 0.05, 0.24, M.matte('#2d2b29'), 0.55, H, 0.02);
    mesh(new THREE.SphereGeometry(0.07, 24, 16), M.bronze(), 0.55, H + 0.12, 0.02, g);
    return g;
  },
  'dining-table': (o) => {
    const g = new THREE.Group(); const w = M.wood(o.primary || '#4e321f'); const W = 2.4, D = 1.0;
    rb(g, W, 0.045, D, 0.018, w, 0, 0.705, 0);
    for (const s of [-1, 1]) {
      const leg = rb(g, 0.14, 0.7, D - 0.3, 0.05, w, s * (W / 2 - 0.42), 0, 0);
      leg.scale.set(1, 1, 1);
      rb(g, 0.36, 0.05, D - 0.24, 0.02, w, s * (W / 2 - 0.42), 0, 0);
    }
    // centrepiece
    cyl(g, 0.16, 0.12, 0.08, M.ceramic('#2e2b28'), 0.2, 0.75, 0);
    for (let i = 0; i < 3; i++) cyl(g, 0.03, 0.03, 0.22 + i * 0.06, M.ceramic('#d6ccbc'), -0.35 + i * 0.12, 0.75, 0.05);
    return g;
  },
  'dining-chair': (o) => {
    const g = new THREE.Group(); const w = M.wood(o.secondary || '#4e321f'); const f = M.fabric(o.primary || '#cfc5b4', 'linen');
    for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) { const l = cyl(g, 0.018, 0.014, 0.45, w, x, 0, z, 12); l.rotation.z = x * 0.08; }
    rb(g, 0.48, 0.035, 0.46, 0.015, w, 0, 0.43, 0);
    cushion(g, 0.46, 0.06, 0.44, f, 0, 0.455, 0.01);
    // curved back
    const shape = new THREE.Shape(); shape.absarc(0, 0, 0.3, Math.PI * 0.18, Math.PI * 0.82, false); shape.absarc(0, 0, 0.27, Math.PI * 0.82, Math.PI * 0.18, true);
    const back = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 24 }), w, 0, 0.68, -0.05, g);
    back.rotation.x = Math.PI / 2; back.position.set(0, 0.79, 0.06);
    for (const x of [-0.19, 0.19]) cyl(g, 0.012, 0.012, 0.34, w, x, 0.45, -0.19, 10);
    return g;
  },
  sideboard: (o) => {
    const g = new THREE.Group(); const W = 2.0, D = 0.48, H = 0.78; const w = M.wood(o.primary || '#4e321f');
    for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) box(g, 0.035, 0.14, 0.035, M.wood('#22170f'), x, 0, z);
    rb(g, W, H - 0.17, D, 0.01, w, 0, 0.14, 0);
    for (let i = 0; i < 4; i++) {
      box(g, W / 4 - 0.01, H - 0.2, 0.012, w, -W / 2 + W / 4 * (i + 0.5), 0.155, D / 2);
      box(g, 0.1, 0.012, 0.014, M.wood('#22170f'), -W / 2 + W / 4 * (i + 0.5), H - 0.11, D / 2 + 0.004);
    }
    rb(g, W + 0.02, 0.03, D + 0.02, 0.006, M.marble(o.secondary || '#e9e4dc'), 0, H - 0.03, 0);
    cyl(g, 0.12, 0.08, 0.36, M.ceramic('#3a3632'), -0.6, H, 0);
    cyl(g, 0.06, 0.06, 0.5, M.ceramic('#c9bfb0'), -0.4, H, 0.05);
    mesh(new THREE.TorusGeometry(0.12, 0.03, 12, 32), M.bronze(), 0.5, H + 0.15, 0, g);
    return g;
  },
  pendant: (o) => {
    const g = new THREE.Group(); const br = M.bronze(o.primary || '#a88b63');
    const ring = mesh(new THREE.TorusGeometry(0.45, 0.028, 16, 96), br, 0, 0, 0, g); ring.rotation.x = Math.PI / 2;
    const inner = mesh(new THREE.TorusGeometry(0.45, 0.012, 8, 96), M.glow('#ffd6a8', 3.2), 0, -0.022, 0, g); inner.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; cyl(g, 0.002, 0.002, 1.1, M.metal('#1a1a1a'), Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, 4); }
    const l = new THREE.PointLight('#ffc994', 3.5, 5, 1.5); l.position.set(0, -0.25, 0); l.userData.dynamic = true; g.add(l);
    return g;
  },
  bed: (o) => {
    const g = new THREE.Group(); const f = M.fabric(o.primary || '#3d3a37', 'linen'); const sheet = M.fabric(o.secondary || '#e8e2d8', 'linen');
    const W = 2.0, L = 2.25;
    box(g, W - 0.2, 0.08, L - 0.3, M.wood('#1c130d'), 0, 0, 0.05);
    rb(g, W, 0.3, L - 0.1, 0.06, f, 0, 0.08, 0.05);
    rb(g, W + 0.08, 1.2, 0.14, 0.06, f, 0, 0, -L / 2 + 0.07);
    for (let i = 0; i < 4; i++) rb(g, (W - 0.1) / 4, 0.64, 0.06, 0.03, f, -W / 2 + 0.05 + (W - 0.1) / 4 * (i + 0.5), 0.5, -L / 2 + 0.16, 4);
    cushion(g, W - 0.12, 0.24, L - 0.38, sheet, 0, 0.38, 0.08);                 // mattress + duvet
    cushion(g, W - 0.06, 0.06, 0.9, f, 0, 0.62, 0.52);                           // throw
    for (const x of [-0.45, 0.45]) { const p = cushion(g, 0.72, 0.16, 0.4, sheet, x, 0.62, -0.78, -0.5); p.position.y += 0.06; }
    for (const x of [-0.42, 0.42]) { const p = cushion(g, 0.55, 0.13, 0.34, M.fabric('#a88b63', 'linen'), x, 0.6, -0.62, -0.35); p.position.y += 0.04; }
    return g;
  },
  nightstand: (o) => {
    const g = new THREE.Group(); const w = M.wood(o.primary || '#4e321f');
    rb(g, 0.55, 0.47, 0.42, 0.01, w, 0, 0.0, 0);
    box(g, 0.5, 0.15, 0.36, M.wood('#22170f'), 0, 0.06, 0.04);
    box(g, 0.52, 0.17, 0.012, w, 0, 0.27, 0.21);
    rb(g, 0.57, 0.03, 0.44, 0.006, M.travertine(), 0, 0.47, 0);
    // lamp + book
    cyl(g, 0.07, 0.09, 0.26, M.ceramic('#d6ccbc'), -0.12, 0.5, -0.04);
    const shade = cyl(g, 0.13, 0.16, 0.18, M.fabric('#efe6d6', 'linen'), -0.12, 0.76, -0.04);
    (shade.material as THREE.MeshStandardMaterial).emissive = new THREE.Color('#ffcf9a');
    (shade.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.55;
    const pl = new THREE.PointLight('#ffc68a', 0.9, 2.5, 1.8); pl.position.set(-0.12, 0.8, -0.04); pl.userData.dynamic = true; g.add(pl);
    box(g, 0.2, 0.03, 0.15, M.matte('#6b4a3a'), 0.13, 0.5, 0.05);
    return g;
  },
  wardrobe: (o) => {
    const g = new THREE.Group(); const W = 2.4, D = 0.62, H = 2.6;
    box(g, W - 0.04, 0.06, D - 0.06, M.matte('#151413'), 0, 0, -0.02);
    box(g, W, H - 0.06, D - 0.02, M.wood('#2b1c12'), 0, 0.06, -0.01);
    for (let i = 0; i < 4; i++) box(g, W / 4 - 0.008, H - 0.08, 0.02, M.fluted(o.primary || '#4e321f'), -W / 2 + W / 4 * (i + 0.5), 0.07, D / 2 - 0.01);
    for (let i = 0; i < 4; i++) box(g, 0.012, 0.42, 0.02, M.bronze(), -W / 2 + W / 4 * (i + 0.5) + (i % 2 ? -1 : 1) * (W / 8 - 0.04), 1.05, D / 2 + 0.01);
    return g;
  },
  bench: (o) => {
    const g = new THREE.Group(); const f = uph(o.primary || '#d9d1c3', o.colorId || 'ivory', 'boucle'); const w = M.wood(o.secondary || '#4e321f');
    for (const x of [-0.6, 0.6]) for (const z of [-0.15, 0.15]) cyl(g, 0.02, 0.015, 0.33, w, x, 0, z, 12);
    rb(g, 1.4, 0.04, 0.42, 0.01, w, 0, 0.31, 0);
    cushion(g, 1.38, 0.1, 0.4, f, 0, 0.35, 0);
    return g;
  },
  desk: (o) => {
    const g = new THREE.Group(); const w = M.wood(o.primary || '#4e321f'); const W = 1.8, D = 0.85;
    rb(g, W, 0.045, D, 0.012, w, 0, 0.705, 0);
    box(g, 0.9, 0.006, 0.5, M.leather(o.secondary || '#2a2624'), 0, 0.75, 0.08);
    for (const s of [-1, 1]) rb(g, 0.05, 0.705, D - 0.08, 0.01, w, s * (W / 2 - 0.05), 0, 0);
    box(g, W - 0.14, 0.12, 0.42, w, 0, 0.58, -0.12);
    box(g, W - 0.14, 0.52, 0.02, w, 0, 0.18, -D / 2 + 0.06);
    // desk styling: lamp, laptop, notebook
    const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.3, -0.04), new THREE.Vector3(0.2, 0.42, 0.06)]);
    cyl(g, 0.07, 0.08, 0.02, M.bronze(), -0.68, 0.75, -0.25);
    mesh(new THREE.TubeGeometry(arm, 20, 0.008, 8, false), M.bronze(), -0.68, 0.77, -0.25, g);
    const shade = mesh(new THREE.ConeGeometry(0.06, 0.1, 24, 1, true), M.bronze(), -0.48, 1.18, -0.19, g); shade.rotation.z = 0.6;
    const lt = new THREE.PointLight('#ffc68a', 0.8, 2, 2); lt.position.set(-0.45, 1.1, -0.15); lt.userData.dynamic = true; g.add(lt);
    box(g, 0.34, 0.012, 0.23, M.metal('#5b5752'), 0.3, 0.75, 0.0).rotation.y = -0.15;
    const scr = box(g, 0.34, 0.22, 0.008, M.matte('#1c1c1c', 0.3), 0.32, 0.755, -0.11); scr.rotation.x = -0.25; scr.rotation.y = -0.15;
    box(g, 0.21, 0.016, 0.28, M.matte('#e8e1d4'), -0.25, 0.75, 0.1).rotation.y = 0.2;
    return g;
  },
  'task-chair': (o) => {
    const g = new THREE.Group(); const l = M.leather(o.primary || '#2a2624'); const m = M.metal(o.secondary || '#8f8a82');
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2; const arm = box(g, 0.32, 0.03, 0.04, m, Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15); arm.rotation.y = -a;
      mesh(new THREE.SphereGeometry(0.028, 12, 8), M.matte('#111'), Math.cos(a) * 0.3, 0.028, Math.sin(a) * 0.3, g);
    }
    cyl(g, 0.025, 0.03, 0.4, m, 0, 0.06, 0, 16);
    cushion(g, 0.52, 0.09, 0.5, l, 0, 0.45, 0);
    const back = cushion(g, 0.48, 0.07, 0.56, l, 0, 0.76, -0.24); back.rotation.x = -1.45;
    for (const s of [-1, 1]) { box(g, 0.04, 0.2, 0.04, m, s * 0.27, 0.5, 0.02); rb(g, 0.06, 0.03, 0.3, 0.012, l, s * 0.27, 0.7, 0.02); }
    return g;
  },
  bookcase: (o) => {
    const g = new THREE.Group(); const w = M.wood(o.primary || '#4e321f'); const W = 2.0, D = 0.38, H = 2.1;
    for (let i = 0; i <= 5; i++) box(g, 0.025, H, D, w, -W / 2 + W / 5 * i, 0, 0);
    for (let j = 0; j <= 3; j++) box(g, W, 0.025, D, w, 0, j * (H - 0.025) / 3, 0);
    box(g, W, H, 0.01, M.wood('#2b1c12'), 0, 0, -D / 2 + 0.005);
    // objects: book rows, vases
    const pal = ['#6b4a3a', '#2d2b29', '#b5a48a', '#7a3b25', '#4b5038', '#d6ccbc'];
    let s = 3; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
      const cx = -W / 2 + W / 5 * (i + 0.5), y = j * (H - 0.025) / 3 + 0.025;
      if ((i + j) % 3 === 0) { cyl(g, 0.07, 0.05, 0.28, M.ceramic(pal[(i + j) % 6]), cx + 0.05, y, 0); continue; }
      let x = cx - 0.17; const n = 5 + Math.floor(rnd() * 5);
      for (let k = 0; k < n && x < cx + 0.17; k++) { const bw = 0.025 + rnd() * 0.03, bh = 0.22 + rnd() * 0.1; box(g, bw, bh, 0.22, M.matte(pal[Math.floor(rnd() * 6)], 0.7), x + bw / 2, y, 0.03); x += bw + 0.004; }
    }
    return g;
  },
  console: (o) => {
    const g = new THREE.Group(); const w = M.wood(o.primary || '#4e321f');
    for (const s of [-1, 1]) rb(g, 0.04, 0.78, 0.33, 0.01, w, s * 0.66, 0, 0);
    rb(g, 1.32, 0.025, 0.3, 0.006, w, 0, 0.18, 0);
    rb(g, 1.4, 0.03, 0.35, 0.006, M.marble(o.secondary || '#e9e4dc'), 0, 0.78, 0);
    box(g, 0.28, 0.12, 0.2, M.matte('#2d2b29'), 0.35, 0.205, 0);
    cyl(g, 0.05, 0.07, 0.3, M.ceramic('#3a3632'), -0.4, 0.81, 0);
    mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 32), M.bronze(), 0.3, 0.83, 0, g).rotation.x = Math.PI / 2;
    return g;
  },
  mirror: (o) => {
    const g = new THREE.Group();
    const fr = mesh(new THREE.TorusGeometry(0.45, 0.012, 10, 96), M.bronze(o.primary || '#a88b63'), 0, 0, 0.012, g); void fr;
    mesh(new THREE.CircleGeometry(0.445, 64), M.mirror(), 0, 0, 0.006, g);
    return g;
  },
  'art-large': () => art(1.4, 1.0, ['#2b2622', '#a88b63', '#5b4a3a']),
  'art-wide': () => art(1.6, 0.7, ['#d9d1c3', '#3a3632', '#7a5a40']),
  'art-tall': () => art(0.6, 0.85, ['#3d3a37', '#b5a48a', '#88837c']),
  plant: () => {
    const g = new THREE.Group();
    cyl(g, 0.2, 0.15, 0.42, M.ceramic('#3a3632'), 0, 0, 0, 32);
    let s = 9; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 9; i++) {
      const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.4, 0), new THREE.Vector3((rnd() - 0.5) * 0.3, 0.9 + rnd() * 0.3, (rnd() - 0.5) * 0.3), new THREE.Vector3((rnd() - 0.5) * 0.8, 1.3 + rnd() * 0.5, (rnd() - 0.5) * 0.8)]);
      mesh(new THREE.TubeGeometry(stem, 12, 0.008, 5, false), M.matte('#4a3a28'), 0, 0, 0, g);
      for (let k = 0; k < 4; k++) {
        const p = stem.getPoint(0.55 + k * 0.15);
        const leaf = mesh(new THREE.CircleGeometry(0.12, 10), M.leaf(), p.x, p.y, p.z, g);
        leaf.scale.set(0.55, 1, 1); leaf.rotation.set(rnd() * 2, rnd() * 6, rnd() * 2);
      }
    }
    return g;
  },
  'slat-screen': () => {
    const g = new THREE.Group();
    for (let i = 0; i < 22; i++) box(g, 0.045, 3.2, 0.09, M.wood('#4e321f'), -1.45 + i * 0.138, 0, 0);
    return g;
  },
};

function art(w: number, h: number, pal: string[]) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext('2d')!;
  x.fillStyle = pal[0]; x.fillRect(0, 0, c.width, c.height);
  // calm abstract composition: an arch, a horizon and a sun disc
  x.fillStyle = pal[1]; x.beginPath(); x.arc(c.width * 0.62, c.height * 0.55, c.height * 0.28, Math.PI, 0); x.lineTo(c.width * 0.62 + c.height * 0.28, c.height); x.lineTo(c.width * 0.62 - c.height * 0.28, c.height); x.fill();
  x.fillStyle = pal[2]; x.fillRect(0, c.height * 0.72, c.width, c.height * 0.28);
  x.globalAlpha = 0.9; x.fillStyle = '#e9e1d3'; x.beginPath(); x.arc(c.width * 0.3, c.height * 0.33, c.height * 0.09, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  box(g, w + 0.06, h + 0.06, 0.035, M.wood('#1c130d'), 0, -h / 2 - 0.03, 0);
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0, 0.019, g);
  return g;
}

export const MODEL_KEYS = Object.keys(B);

export function buildModel(key: string, opts: BuildOpts = {}): THREE.Group {
  const b = B[key];
  const g = b ? b(opts) : new THREE.Group();
  g.userData.model = key;
  return g;
}

// Footprint helper (for contact shadows and camera safety checks)
export function footprint(g: THREE.Object3D) {
  const box3 = new THREE.Box3().setFromObject(g);
  return box3;
}
