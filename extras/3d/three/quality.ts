// Device quality tiers. The apartment adapts instead of failing:
// high  = shadows, full resolution, every lamp lit
// mid   = no shadow maps, capped resolution
// low   = pre-rendered "light mode" (no real-time 3D) — see LiteViewer
export type Tier = 'high' | 'mid' | 'low';

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export function detectTier(): Tier {
  const forced = (() => { try { return localStorage.getItem('sk-quality') as Tier | null; } catch { return null; } })();
  if (forced === 'high' || forced === 'mid' || forced === 'low') return forced;
  if (!webglAvailable()) return 'low';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  const touch = matchMedia('(pointer: coarse)').matches;
  let renderer = '';
  try {
    const c = document.createElement('canvas'); const gl = c.getContext('webgl') as WebGLRenderingContext | null;
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    if (gl && ext) renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)).toLowerCase();
  } catch { /* ignore */ }
  const weakGpu = /mali-4|mali-t[0-7]|adreno \(tm\) [1-5]\d\d|powervr sgx|swiftshader|llvmpipe/.test(renderer);
  if (weakGpu || mem <= 2 || cores <= 2) return 'low';
  if (touch || mem <= 4 || cores <= 4) return 'mid';
  return 'high';
}

export function setForcedTier(t: Tier | null) {
  try { if (t) localStorage.setItem('sk-quality', t); else localStorage.removeItem('sk-quality'); } catch { /* ignore */ }
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
