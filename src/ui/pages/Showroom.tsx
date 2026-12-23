import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Hotspot, Scene } from '../../data/types';
import type { ViewerApi } from '../components/ShowroomViewer';
import { useData } from '../../store/data';
import { useT, pick } from '../../lib/i18n';
import { ProductDetailsPanel } from '../components/ProductDetailsPanel';
import { go } from '../../lib/router';

// Showroom HUD: room title, room navigator, hint, photo credit and the product panel.
// The photo stage itself lives in App (persistent); this page only draws on top of it.
export function ShowroomHUD({ api, scene, focused, walking, roomParam }: { api: ViewerApi | null; scene: Scene | null; focused: Hotspot | null; walking: { on: boolean; room?: string }; roomParam?: string }) {
  const t = useT();
  const { showroom, products } = useData();
  const [hint, setHint] = useState(true);
  const [colors, setColors] = useState<Record<string, string>>({});
  const title = useRef<HTMLDivElement>(null);
  const room = showroom?.rooms.find(r => r.id === (walking.on && walking.room ? walking.room : scene?.room));

  // deep link: #showroom-<room> walks there
  useEffect(() => {
    if (!api || !roomParam || !showroom) return;
    if (api.current()?.room !== roomParam) api.goToRoom(roomParam);
  }, [api, roomParam, showroom]);

  // "See it in the room" from a product page: walk to its room, then open it
  useEffect(() => {
    let pid: string | null = null; try { pid = sessionStorage.getItem('sk-focus'); } catch { /* */ }
    if (!pid || !api || walking.on || !scene) return;
    const target = showroom?.scenes.find(s => s.hotspots.some(h => h.productId === pid)); if (!target) return;
    if (scene.id === target.id) { try { sessionStorage.removeItem('sk-focus'); } catch { /* */ } setTimeout(() => api.focusProduct(pid!), 350); }
    else api.goToScene(target.id);
  }, [api, scene, walking.on, showroom]);

  useEffect(() => { const k = setTimeout(() => setHint(false), 7000); const off = () => setHint(false); window.addEventListener('pointerdown', off, { once: true }); return () => { clearTimeout(k); window.removeEventListener('pointerdown', off); }; }, []);

  // room title: a short masked reveal each time a new room opens
  const lastRoom = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!room || room.id === lastRoom.current || !title.current) return;
    lastRoom.current = room.id;
    const lines = title.current.querySelectorAll('.mask > span');
    gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' });
    const want = `#showroom-${room.id}`;
    if (location.hash.startsWith('#showroom') && location.hash !== want) history.replaceState(null, '', want);
  }, [room?.id]);

  const product = focused ? products.find(p => p.id === focused.productId) : undefined;
  const colorId = product ? colors[product.id] : undefined;
  const rooms = (showroom?.rooms || []).slice().sort((a, b) => a.order - b.order).filter(r => showroom?.scenes.some(s => s.room === r.id));

  return (
    <div className={`hud ${focused ? 'focused' : ''}`}>
      <div className="hud-room" ref={title} aria-live="polite">
        {room && <>
          <div className="mask"><span className="hud-room-name">{pick(room.name, t.lang)}</span></div>
          <div className="mask"><span className="hud-room-mood">{pick(room.mood, t.lang)}</span></div>
        </>}
      </div>

      <nav className="room-nav" aria-label={t('rooms')}>
        {rooms.map(r => (
          <button key={r.id} type="button" className={r.id === room?.id ? 'on' : ''} onClick={() => api?.goToRoom(r.id)}>
            {pick(r.name, t.lang)}
          </button>
        ))}
      </nav>

      <div className={`hud-hint ${hint && !focused ? '' : 'gone'}`}><span className="hint-hand" aria-hidden="true" />{t('walkHint')}</div>

      <div className="hud-tools">
        <button type="button" className="chip glass" onClick={() => go('collections')}>{t('exploreCollection')}</button>
      </div>
      {scene?.credit && <p className="hud-credit">{t('samplePhoto')} · <span dir="ltr">{scene.credit}</span></p>}

      {product && focused && (
        <ProductDetailsPanel
          product={product}
          colorId={colorId}
          onColor={(c) => setColors(s => ({ ...s, [product.id]: c }))}
          onClose={() => api?.unfocus()}
        />
      )}
    </div>
  );
}
