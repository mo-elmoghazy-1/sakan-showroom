import * as THREE from 'three';

// Procedural material library. Textures are painted once on canvases (no downloads),
// cached, and shared between every mesh that uses them.

let TEX_SIZE = 1024;
export function setTextureSize(n: number) { TEX_SIZE = n; }

// ---------- tiny value noise ----------
function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const perm = Array.from({ length: 256 }, (_, i) => i).sort(() => rnd() - 0.5);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const grad = (h: number, x: number, y: number) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y);
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const a = p[X] + Y, b = p[X + 1] + Y;
    const l1 = grad(p[a], x, y) + u * (grad(p[b], x - 1, y) - grad(p[a], x, y));
    const l2 = grad(p[a + 1], x, y - 1) + u * (grad(p[b + 1], x - 1, y - 1) - grad(p[a + 1], x, y - 1));
    return l1 + v * (l2 - l1); // ~[-1,1]
  };
}
const fbm = (n: (x: number, y: number) => number, x: number, y: number, oct = 4) => {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += a * n(x * f, y * f); f *= 2; a *= 0.5; }
  return v;
};

function canvas(w = TEX_SIZE, h = TEX_SIZE) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c, g: c.getContext('2d')! };
}
function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toTex(c: HTMLCanvasElement, repeat: [number, number] = [1, 1], color = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Pixel painter: fn returns [r,g,b] 0..255 for each pixel (u,v in 0..1)
function paint(w: number, h: number, fn: (u: number, v: number) => [number, number, number]) {
  const { c, g } = canvas(w, h);
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, gg, b] = fn(x / w, y / h); const i = (y * w + x) * 4;
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}

const cache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

// ---------- textures ----------
// All detail maps are GREYSCALE and shared; colour comes from material.color (map x color).
// That keeps start-up cheap on phones: about eight small canvases for the whole apartment.
const G = (k: number): [number, number, number] => { const v = Math.max(0, Math.min(255, k * 255)); return [v, v, v]; };

export function woodTex() {
  return cached('wood', () => {
    const n = makeNoise(7), S = 512;
    const c = paint(S, S, (u, v) => {
      const warp = fbm(n, u * 3, v * 0.6, 3) * 2.2;
      const ring = Math.sin((u * 26 + warp) * Math.PI) * 0.5 + 0.5;
      const fine = n(u * 90, v * 4) * 0.5 + 0.5;
      return G(0.8 + ring * 0.13 + fine * 0.1);
    });
    return toTex(c);
  });
}
export function plankFloorTex() {
  return cached('planks', () => {
    const n = makeNoise(11), S = TEX_SIZE, rows = 8;
    const c = paint(S, S, (u, v) => {
      const row = Math.floor(v * rows), rv = (v * rows) % 1;
      const off = (row * 0.37) % 1, cu = (u + off) % 1;
      const plank = Math.floor(cu * 2), pu = (cu * 2) % 1;
      const tone = 0.86 + ((row * 13 + plank * 7) % 9) / 9 * 0.18;
      const stripes = Math.sin((rv * 18 + n(pu * 4, rv * 2 + row) * 3) * Math.PI) * 0.5 + 0.5;
      let k = tone * (0.86 + stripes * 0.1 + n(pu * 40 + row, rv * 3) * 0.04);
      if (rv < 0.012 || rv > 0.988 || pu < 0.004 || pu > 0.996) k *= 0.5;
      return G(k);
    });
    return toTex(c);
  });
}
export function marbleTex(dark = false) {
  return cached(`marble-${dark}`, () => {
    const n = makeNoise(3), n2 = makeNoise(41), S = 512;
    const c = paint(S, S, (u, v) => {
      // warped ridged noise gives long, thin, branching veins (not contour rings)
      const wx = fbm(n2, u * 2.2, v * 2.2, 3) * 0.9, wy = fbm(n2, u * 2.2 + 7, v * 2.2, 3) * 0.9;
      const ridge = 1 - Math.abs(fbm(n, u * 1.6 + wx + v * 0.8, v * 1.1 + wy, 4));
      const vein = Math.pow(ridge, 26) + Math.pow(1 - Math.abs(n(u * 5 + wx * 2, v * 5 + wy * 2)), 60) * 0.5;
      const cloud = fbm(n2, u * 6, v * 6, 3) * 0.05;
      return dark ? G(0.15 + cloud + vein * 0.7) : G(1 + cloud - vein * 0.5);
    });
    return toTex(c);
  });
}
export function stoneTex() {
  return cached('stone', () => {
    const n = makeNoise(5), S = 512;
    const c = paint(S, S, (u, v) => {
      const pores = Math.max(0, n(u * 140, v * 60)) * 0.09;
      const band = fbm(n, u * 1.2, v * 7, 3) * 0.06;
      const ju = (u * 2) % 1, jv = (v * 2) % 1;
      const joint = (ju < 0.004 || jv < 0.004) ? 0.8 : 1;
      return G((0.95 + band - pores) * joint);
    });
    return toTex(c);
  });
}
export function fabricTex(kind: 'boucle' | 'linen' | 'velvet' = 'linen') {
  return cached(`fab-${kind}`, () => {
    const n = makeNoise(kind === 'boucle' ? 21 : 13), S = 256;
    const c = paint(S, S, (u, v) => {
      if (kind === 'boucle') return G(0.9 + Math.max(0, n(u * 64, v * 64)) * 0.22 - Math.max(0, n(u * 31 + 3, v * 31)) * 0.12);
      if (kind === 'velvet') return G(0.92 + fbm(n, u * 6, v * 6, 3) * 0.14);
      return G(0.93 + Math.sin(u * S * 1.6) * 0.03 + Math.sin(v * S * 1.6) * 0.03 + n(u * 40, v * 40) * 0.05);
    });
    return toTex(c, [3, 3]);
  });
}
export function plasterTex() {
  return cached('plaster', () => {
    const n = makeNoise(17), S = 256;
    const c = paint(S, S, (u, v) => G(0.95 + fbm(n, u * 5, v * 5, 3) * 0.07));
    return toTex(c, [2, 1]);
  });
}
export function flutedNormal() {
  return cached('fluted-n', () => {
    const S = 256;
    const c = paint(S, 8, (u) => { const x = Math.sin(u * Math.PI * 2 * 16); return [128 + x * 110, 128, 255]; });
    return toTex(c, [1, 1], false);
  });
}
export function cityTex() {
  return cached('city', () => {
    const W = 2048, H = 1024; const { c, g } = canvas(W, H);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a0d14'); sky.addColorStop(0.4, '#171c27'); sky.addColorStop(0.66, '#4a3d3c'); sky.addColorStop(0.8, '#a06f4b'); sky.addColorStop(0.9, '#c98a58'); sky.addColorStop(1, '#3a281e');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const layer = (y0: number, minH: number, maxH: number, col: string, lit: number, seed: number, ww: [number, number]) => {
      let x = 0; let s = seed;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      while (x < W) {
        const w = ww[0] + rnd() * ww[1], h = minH + rnd() * (maxH - minH);
        g.fillStyle = col; g.fillRect(x, y0 - h, w, h + 400);
        for (let wy = y0 - h + 6; wy < y0; wy += 7) for (let wx = x + 4; wx < x + w - 4; wx += 6)
          if (rnd() < lit) { g.fillStyle = rnd() < 0.85 ? 'rgba(255,190,120,0.9)' : 'rgba(205,220,255,0.75)'; g.fillRect(wx, wy, 2, 3); }
        x += w + rnd() * 6;
      }
    };
    layer(H * 0.86, 20, 90, '#2a2326', 0.05, 3, [18, 50]);
    layer(H * 0.9, 40, 170, '#1a1619', 0.1, 9, [22, 70]);
    layer(H * 0.97, 25, 110, '#0f0d0f', 0.16, 17, [30, 90]);
    // soft focus: distant city is out of focus behind the glass
    const { c: c2, g: g2 } = canvas(W, H);
    g2.filter = 'blur(2.2px)'; g2.drawImage(c, 0, 0);
    const t = new THREE.CanvasTexture(c2); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}

// Soft contact shadow (radial falloff), used under furniture on every device.
export function contactShadowTex() {
  return cached('contact', () => {
    const { c, g } = canvas(256, 256);
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); return t;
  });
}

// ---------- materials ----------
const mcache = new Map<string, THREE.Material>();
function mat(key: string, make: () => THREE.Material) {
  if (!mcache.has(key)) mcache.set(key, make());
  return mcache.get(key)!;
}

export const M = {
  wood: (hex = '#4e321f') => mat(`wood-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: woodTex(), roughness: 0.48 })),
  fabric: (hex: string, kind: 'boucle' | 'linen' | 'velvet' = 'linen') => mat(`fab-${kind}-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: fabricTex(kind), roughness: 0.95 })),
  velvet: (hex: string) => mat(`velvet-${hex}`, () => new THREE.MeshPhysicalMaterial({ color: hex, map: fabricTex('velvet'), roughness: 0.8, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.35) })),
  leather: (hex: string) => mat(`leather-${hex}`, () => new THREE.MeshPhysicalMaterial({ color: hex, map: fabricTex('velvet'), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 })),
  marble: (hex = '#e9e4dc') => mat(`marble-${hex}`, () => {
    const dark = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l < 0.3;
    return new THREE.MeshPhysicalMaterial({ color: dark ? '#ffffff' : hex, map: marbleTex(dark), roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.12 });
  }),
  travertine: () => mat('trav', () => new THREE.MeshStandardMaterial({ color: '#cdbfa8', map: stoneTex(), roughness: 0.6 })),
  stone: (hex: string) => mat(`stone-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: stoneTex(), roughness: 0.55 })),
  plaster: (hex: string) => mat(`plaster-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: plasterTex(), roughness: 0.92 })),
  planks: (hex: string) => mat(`planks-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: plankFloorTex(), roughness: 0.42 })),
  bronze: (hex = '#a88b63') => mat(`bronze-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, metalness: 0.92, roughness: 0.34, side: THREE.DoubleSide })),
  metal: (hex = '#8f8a82') => mat(`metal-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, metalness: 0.9, roughness: 0.4 })),
  matte: (hex: string, rough = 0.85) => mat(`matte-${hex}-${rough}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: rough })),
  glow: (hex = '#ffd3a1', intensity = 2.4) => mat(`glow-${hex}-${intensity}`, () => new THREE.MeshStandardMaterial({ color: '#000', emissive: hex, emissiveIntensity: intensity })),
  mirror: () => mat('mirror', () => new THREE.MeshStandardMaterial({ color: '#9aa0a3', metalness: 1, roughness: 0.04 })),
  glass: () => mat('glass', () => new THREE.MeshBasicMaterial({ color: '#1d2226', transparent: true, opacity: 0.12, depthWrite: false })),
  fluted: (hex = '#4e321f') => mat(`fluted-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, map: woodTex(), normalMap: flutedNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.5 })),
  leaf: () => mat('leaf', () => new THREE.MeshStandardMaterial({ color: '#3d4a2c', roughness: 0.7, side: THREE.DoubleSide })),
  ceramic: (hex = '#c9bfb0') => mat(`cer-${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 })),
};

// Pick the right upholstery material for a colour name / hex.
export function upholstery(hex: string, hint?: string) {
  const h = (hint || '').toLowerCase();
  if (h.includes('velvet') || h === 'moss' || h === 'rust') return M.velvet(hex);
  if (h.includes('leather') || h === 'cognac' || h === 'noir' || h === 'sand-leather') return M.leather(hex);
  if (h.includes('bouc') || h === 'ivory') return M.fabric(hex, 'boucle');
  return M.fabric(hex, 'linen');
}

export function disposeMaterialCache() {
  mcache.forEach(m => m.dispose()); mcache.clear();
  cache.forEach(t => t.dispose()); cache.clear();
}
