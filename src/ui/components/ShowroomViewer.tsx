import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Hotspot, Scene } from '../../data/types';
import { useData } from '../../store/data';
import { useUI, useExplore } from '../../store/ui';
import { money, pick } from '../../lib/i18n';
import { prefersReducedMotion } from '../../lib/motion';
import { Img, srcSetFor } from './bits';

// ShowroomViewer — the persistent stage behind the homepage hero and the showroom route.
// Real room photographs with product hotspots. Everything moves like a camera: a slow drift while
// you look, a push towards the doorway when you walk, a zoom onto the piece you open and an exact
// return to where you were. No WebGL, so it opens fast on any phone.

export interface ViewerApi {
  goToScene: (id: string) => void;
  goToRoom: (room: string) => void;
  focus: (hotspotId: string) => void;
  focusProduct: (productId: string) => boolean;
  unfocus: () => void;
  playIntro: (done?: () => void) => void;
  skipIntro: () => void;
  current: () => Scene | null;
}

interface Props {
  active: boolean;                       // stage visible (home hero or showroom)
  explore: boolean;                      // hotspots + doorways on
  onApi: (api: ViewerApi | null) => void;
  onScene: (s: Scene) => void;
  onFocus: (h: Hotspot | null) => void;
  onWalk: (walking: boolean, room?: string) => void;
  onReady: () => void;
}

const AR_DEFAULT = 1417 / 850;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
const preload = (src: string) => new Promise<void>((res) => {
  if (!src || src.startsWith('idb:')) return res();
  const i = new Image(); const ss = srcSetFor(src); if (ss) { i.sizes = '100vw'; i.srcset = ss; } i.src = src;
  (i.decode ? i.decode() : Promise.resolve()).then(() => res(), () => res());
});

export function ShowroomViewer({ active, explore, onApi, onScene, onFocus, onWalk, onReady }: Props) {
  const { showroom, products } = useData();
  const lang = useUI(s => s.lang);
  const setSnap = useExplore(s => s.setSnap);
  const [sceneId, setSceneId] = useState<string>(() => (useExplore.getState().snap as { scene?: string } | null)?.scene || showroom?.startScene || '');
  const [prevId, setPrevId] = useState<string | null>(null);
  const [focus, setFocusState] = useState<Hotspot | null>(null);
  const [box, setBox] = useState({ w: typeof window !== 'undefined' ? innerWidth : 1, h: typeof window !== 'undefined' ? innerHeight : 1 });
  const [ar, setAr] = useState<Record<string, number>>({});
  const [pan, setPan] = useState<Record<string, number>>({});    // horizontal pan per scene (px offset)
  const root = useRef<HTMLDivElement>(null);
  const curLayer = useRef<HTMLDivElement>(null);
  const oldLayer = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const busy = useRef(false);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const cb = useRef({ onScene, onFocus, onWalk });
  cb.current = { onScene, onFocus, onWalk };

  const scenes = showroom?.scenes || [];
  const scene = scenes.find(s => s.id === sceneId) || scenes[0] || null;
  const prev = prevId ? scenes.find(s => s.id === prevId) || null : null;

  useEffect(() => { if (scene && scene.id !== sceneId) setSceneId(scene.id); }, [scene, sceneId]);
  useEffect(() => {
    const el = root.current!; const ro = new ResizeObserver(() => setBox({ w: el.clientWidth || 1, h: el.clientHeight || 1 })); ro.observe(el);
    onReady(); return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (scene) { cb.current.onScene(scene); setSnap({ scene: scene.id }); } }, [scene?.id]); // eslint-disable-line

  // cover-fit frame for a scene, with horizontal pan on narrow screens
  const frameOf = useCallback((s: Scene | null) => {
    const a = (s && ar[s.id]) || AR_DEFAULT; const { w, h } = box;
    let fw = w, fh = w / a; if (fh < h) { fh = h; fw = h * a; }
    const fx = (s?.focus?.x ?? 50) / 100, fy = (s?.focus?.y ?? 50) / 100;
    const left = clamp(w / 2 - fw * fx + (s ? pan[s.id] || 0 : 0), w - fw, 0);
    const top = clamp(h / 2 - fh * fy, h - fh, 0);
    return { left, top, width: fw, height: fh };
  }, [ar, box, pan]);

  const fr = frameOf(scene);

  // ---- camera moves -------------------------------------------------------------
  const goToScene = useCallback((id: string) => {
    if (!scene || id === scene.id || busy.current) return;
    const next = scenes.find(s => s.id === id); if (!next) return;
    busy.current = true;
    if (focus) { gsap.set(cam.current, { x: 0, y: 0, scale: 1 }); setFocusState(null); cb.current.onFocus(null); }
    cb.current.onWalk(true, next.room);
    const link = scene.links.find(l => l.to === id);
    const reduce = prefersReducedMotion();
    preload(next.image).then(() => {
      setPrevId(scene.id); setSceneId(id);
      requestAnimationFrame(() => {
        const d = reduce ? 0.01 : 1.25;
        if (oldLayer.current) {
          // push through the doorway: scale towards the link point while fading out
          const ox = link ? `${link.x}%` : '50%', oy = link ? `${link.y}%` : '50%';
          const inner = oldLayer.current.querySelector<HTMLElement>('.ps-frame');
          if (inner) inner.style.transformOrigin = `${ox} ${oy}`;
          gsap.fromTo(inner, { scale: 1 }, { scale: 1.35, duration: d, ease: 'power2.in' });
          gsap.fromTo(oldLayer.current, { opacity: 1 }, { opacity: 0, duration: d * 0.8, delay: d * 0.2, ease: 'power1.in' });
        }
        if (curLayer.current) gsap.fromTo(curLayer.current, { opacity: 0, scale: 1.08, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: d * 1.1, delay: d * 0.35, ease: 'power3.out', clearProps: 'filter,transform',
          onComplete: () => { setPrevId(null); busy.current = false; cb.current.onWalk(false); } });
        else { setPrevId(null); busy.current = false; cb.current.onWalk(false); }
      });
    });
  }, [scene, scenes, focus]);

  const focusOn = useCallback((h: Hotspot) => {
    if (!cam.current || busy.current) return;
    const { w, h: H } = box; const mobile = w <= 760;
    const panelW = Math.min(420, w * 0.4) + 16;
    const rtl = document.documentElement.dir === 'rtl';
    const tx0 = mobile ? w / 2 : rtl ? panelW + (w - panelW) / 2 : (w - panelW) / 2;
    const ty0 = mobile ? H * 0.24 : H * 0.52;
    const s = mobile ? 1.6 : 1.75;
    const px = fr.width * h.x / 100, py = fr.height * h.y / 100;
    let x = tx0 - fr.left - s * px, y = ty0 - fr.top - s * py;
    x = clamp(x, -fr.left, w - fr.left - s * fr.width); y = clamp(y, -fr.top, H - fr.top - s * fr.height);
    setFocusState(h); cb.current.onFocus(h);
    gsap.to(cam.current, { x, y, scale: s, duration: prefersReducedMotion() ? 0.01 : 1.15, ease: 'power3.inOut' });
  }, [box, fr]);

  const unfocus = useCallback(() => {
    if (!focus) return;
    setFocusState(null); cb.current.onFocus(null);
    gsap.to(cam.current, { x: 0, y: 0, scale: 1, duration: prefersReducedMotion() ? 0.01 : 1.0, ease: 'power3.inOut' });
  }, [focus]);

  // one stable api object; it always calls the latest closures
  const live = useRef({ goToScene, focusOn, unfocus, scene, scenes });
  live.current = { goToScene, focusOn, unfocus, scene, scenes };
  useEffect(() => {
    const L = () => live.current;
    const api: ViewerApi = {
      goToScene: (id) => L().goToScene(id),
      goToRoom: (room) => { const s = L().scenes.find(x => x.room === room); if (s) L().goToScene(s.id); },
      focus: (id) => { const h = L().scene?.hotspots.find(x => x.id === id); if (h) L().focusOn(h); },
      focusProduct: (pid) => { const h = L().scene?.hotspots.find(x => x.productId === pid); if (h) { L().focusOn(h); return true; } return false; },
      unfocus: () => L().unfocus(),
      current: () => L().scene,
      playIntro: (done) => {
        intro.current?.kill();
        if (!curLayer.current || prefersReducedMotion()) { done?.(); return; }
        intro.current = gsap.timeline({ onComplete: () => done?.() })
          .fromTo(curLayer.current, { opacity: 0, scale: 1.22 }, { opacity: 1, scale: 1, duration: 3.6, ease: 'power2.inOut', clearProps: 'transform' }, 0.5);
      },
      skipIntro: () => { intro.current?.progress(1); },
    };
    onApi(api);
  }, [onApi]);
  useEffect(() => () => onApi(null), [onApi]);

  // keep the zoom on the piece when the screen size changes
  useLayoutEffect(() => { if (focus) { const h = focus; gsap.set(cam.current, { x: 0, y: 0, scale: 1 }); requestAnimationFrame(() => focusOn(h)); } }, [box.w, box.h]); // eslint-disable-line

  // ---- drag to look around (narrow screens) ---------------------------------------
  const canPan = fr.width > box.w + 4;
  const onDown = (e: React.PointerEvent) => { if (!canPan || focus || !scene) return; drag.current = { x: e.clientX, start: pan[scene.id] || 0, moved: false }; };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || !scene) return;
    const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true;
    if (!d.moved) return;
    const base = box.w / 2 - fr.width * ((scene.focus?.x ?? 50) / 100);
    const want = clamp(base + d.start + dx, box.w - fr.width, 0) - base;
    setPan(p => ({ ...p, [scene.id]: want }));
  };
  const onUp = () => { const d = drag.current; drag.current = null; if (d?.moved) { const k = (e: Event) => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', k, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', k, { capture: true }), 50); } };

  const prodFor = (pid: string) => products.find(p => p.id === pid && p.visible && !p.archived);
  const roomName = (sid: string) => { const s = scenes.find(x => x.id === sid); return pick(showroom?.rooms.find(r => r.id === s?.room)?.name, lang); };
  const pfr = frameOf(prev);

  return (
    <div className={`stage ${active ? 'on' : ''} ${active ? '' : 'paused'}`} aria-hidden={!active}>
      <div className={`ps ${canPan ? 'pannable' : ''} ${focus ? 'focused' : ''}`} ref={root}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onClick={() => focus && unfocus()}>
        {prev && (
          <div className="ps-layer" ref={oldLayer}>
            <div className="ps-frame" style={pfr}><Img src={prev.image} alt="" loading="eager" sizes="100vw" /></div>
          </div>
        )}
        {scene && (
          <div className="ps-layer" ref={curLayer} key={scene.id}>
            <div className="ps-frame" style={fr}>
              <div className="ps-drift">
                <div className="ps-cam" ref={cam}>
                  <Img src={scene.image} alt={pick(showroom?.rooms.find(r => r.id === scene.room)?.name, lang)} loading="eager" sizes="100vw" onLoad={(img) => { const a = img.naturalWidth / img.naturalHeight; if (a && Math.abs(a - (ar[scene.id] || 0)) > 0.01) setAr(m => ({ ...m, [scene.id]: a })); }} />
                  {explore && !prev && (
                    <div className={`ps-marks ${focus ? 'hide' : ''}`}>
                      {scene.hotspots.map((h, i) => { const p = prodFor(h.productId); if (!p) return null; return (
                        <button key={h.id} type="button" className="hs-dot sk-dot" style={{ left: `${h.x}%`, top: `${h.y}%`, ['--d' as string]: `${0.15 + i * 0.09}s` }}
                          aria-label={`${p.name} · ${money(p.price, lang)}`} onClick={(e) => { e.stopPropagation(); focusOn(h); }}>
                          <i /><span className="tip">{p.name} · {money(p.price, lang)}</span>
                        </button>); })}
                      {scene.links.map(l => scenes.some(s => s.id === l.to) && (
                        <button key={l.id} type="button" className="hs-link" style={{ left: `${l.x}%`, top: `${l.y}%` }}
                          onClick={(e) => { e.stopPropagation(); goToScene(l.to); }} aria-label={roomName(l.to)}>
                          <span className="hs-arrow" aria-hidden="true" />{roomName(l.to)}
                        </button>))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {!scene && <div className="ps-missing" />}
      </div>
      <div className="stage-vignette" />
      <div className="stage-grain" />
    </div>
  );
}
