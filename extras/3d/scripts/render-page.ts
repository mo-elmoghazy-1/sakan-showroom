// Build-time renderer (dev server only): studio product shots, in-room shots and light-mode stills.
import * as THREE from 'three';
import { ShowroomEngine } from '../src/three/engine';
import { buildModel } from '../src/three/furniture/builders';
import { M, stoneTex } from '../src/three/materials';
import { SHOWROOM } from '../src/data/seed/showroom';
import { PRODUCTS } from '../src/data/seed/catalog';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const host = document.getElementById('h')!;
const eng = new ShowroomEngine(host, structuredClone(SHOWROOM), PRODUCTS, 'high');
eng.buildAll();

// ---- studio
const S = 1200;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(S, S); r.setPixelRatio(1);
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1b1917');
const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.45;
// seamless sweep: floor curving up into a wall
const sweep = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#2a2724', roughness: 0.95 }));
sweep.rotation.x = -Math.PI / 2; sweep.receiveShadow = true; scene.add(sweep);
const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: '#211f1d', roughness: 1 }));
back.position.set(0, 10, -6); scene.add(back);
const key = new THREE.DirectionalLight('#ffe3c4', 2.6); key.position.set(-4, 7, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; key.shadow.radius = 8; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
const rim = new THREE.DirectionalLight('#c9a878', 1.4); rim.position.set(5, 4, -5);
const fill = new THREE.HemisphereLight('#fff1e0', '#1a1612', 0.5);
scene.add(key, rim, fill);
const glow = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), new THREE.MeshBasicMaterial({ color: '#3a3128', transparent: true, opacity: 0.55, depthWrite: false }));
glow.rotation.x = -Math.PI / 2; glow.position.y = 0.002; scene.add(glow);
const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
let current: THREE.Group | null = null;
void M; void stoneTex;

function studio(slug: string, colorId: string, view: string) {
  const p = PRODUCTS.find(x => x.slug === slug)!;
  const col = p.colors.find(c => c.id === colorId) || p.colors[0];
  if (current) scene.remove(current);
  current = buildModel(p.model!, { primary: col.mat?.primary || col.swatch, secondary: col.mat?.secondary, accent: col.mat?.accent, colorId: col.id });
  current.traverse(o => { if ((o as THREE.Light).isLight) (o as THREE.Light).intensity *= 0.35; });
  scene.add(current);
  const box = new THREE.Box3().setFromObject(current); const c = box.getCenter(new THREE.Vector3()); const sz = box.getSize(new THREE.Vector3());
  if (p.model === 'pendant' || p.model === 'mirror') { current.position.y = 1.0 - (p.model === 'mirror' ? 0 : box.min.y) ; }
  const b2 = new THREE.Box3().setFromObject(current); b2.getCenter(c); b2.getSize(sz);
  const rad = Math.max(sz.x * 0.5, sz.y * 0.62, sz.z * 0.45) + 0.04;
  const dist = rad / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.98;
  const dir = view === 'front' ? new THREE.Vector3(0, 0.18, 1) : view === 'side' ? new THREE.Vector3(1, 0.22, 0.25) : view === 'detail' ? new THREE.Vector3(0.55, 0.55, 0.8) : new THREE.Vector3(0.62, 0.34, 0.9);
  dir.normalize();
  let d = dist, target = c.clone();
  if (view === 'detail') { d = dist * 0.32; target = new THREE.Vector3(c.x + sz.x * 0.18, b2.max.y - sz.y * 0.3, c.z + sz.z * 0.15); }
  if (p.model === 'rug') { dir.set(0.3, 1.1, 0.9).normalize(); }
  cam.position.copy(target).addScaledVector(dir, d); cam.lookAt(target);
  r.render(scene, cam);
  return r.domElement.toDataURL('image/webp', 0.84);
}

function roomShot(productId: string) {
  const pl = SHOWROOM.placements.find(x => x.productId === productId); if (!pl) return null;
  const a = eng.approachFor(pl);
  eng.jump(a.pos.toArray() as any, a.look.toArray() as any);
  eng.renderOnce();
  return eng.renderer.domElement.toDataURL('image/webp', 0.84);
}

function nodeShot(id: string, portrait = false) {
  host.style.width = portrait ? '900px' : '1600px'; host.style.height = portrait ? '1600px' : '1000px'; eng.resize();
  const n = SHOWROOM.nodes.find(x => x.id === id)!;
  eng.jump(n.pos, n.look); eng.renderOnce();
  const img = eng.renderer.domElement.toDataURL('image/webp', 0.8);
  const inView = (q: { x: number; y: number; front: boolean }) => q.front && q.x > 0.02 && q.x < 0.98 && q.y > 0.04 && q.y < 0.96;
  const dots = SHOWROOM.placements.filter(p => p.productId && p.room === n.room).map(p => ({ p: p.id, q: eng.projectNorm(eng.placementCenter(p.id)!) })).filter(d => inView(d.q)).map(d => ({ p: d.p, x: +d.q.x.toFixed(4), y: +d.q.y.toFixed(4) }));
  const links = SHOWROOM.links.filter(l => l.from === id || l.to === id).map(l => (l.from === id ? l.to : l.from)).map(o => { const on = SHOWROOM.nodes.find(x => x.id === o)!; const door = on.room !== n.room; const q = eng.projectNorm(new THREE.Vector3(on.pos[0], door ? 1.05 : 0.02, on.pos[2])); return { n: o, q }; }).filter(l => inView(l.q)).map(l => ({ n: l.n, x: +l.q.x.toFixed(4), y: +l.q.y.toFixed(4) }));
  return { img, dots, links };
}

(window as any).R = { studio, roomShot, nodeShot, products: PRODUCTS.map(p => ({ id: p.id, slug: p.slug, colors: p.colors.map(c => c.id) })), nodes: SHOWROOM.nodes.map(n => n.id), ready: true };
