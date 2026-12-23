import { useRef, useState } from 'react';
import type { ShowroomConfig, Scene } from '../../../data/types';
import type { ViewerApi } from '../../components/ShowroomViewer';
import { ds, useData } from '../../../store/data';
import { useUI } from '../../../store/ui';
import { pick } from '../../../lib/i18n';
import { Img } from '../../components/bits';
import { useA } from './adminText';

// Showroom editor: every room is a real photo, every piece and doorway a point on it (in % of the
// photo, so it holds at any screen size). Drag points into place, click to add, publish when ready.
type Sel = { kind: 'hotspot' | 'link'; id: string } | null;
const r1 = (n: number) => Math.round(n * 10) / 10;

export default function AdminShowroom(_: { viewerApi: ViewerApi | null }) {
  const a = useA(); const lang = useUI(s => s.lang);
  const { showroom, products } = useData();
  const [draft, setDraft] = useState<ShowroomConfig>(() => structuredClone(showroom!));
  const [tab, setTab] = useState<'scenes' | 'rooms'>('scenes');
  const [sceneId, setSceneId] = useState(draft.startScene || draft.scenes[0]?.id);
  const [sel, setSel] = useState<Sel>(null);
  const [adding, setAdding] = useState<'hotspot' | 'link' | null>(null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef<Sel>(null);

  const change = (fn: (d: ShowroomConfig) => void) => { setDraft(d => { const n = structuredClone(d); fn(n); return n; }); setDirty(true); setMsg(''); };
  const sc = (d: ShowroomConfig) => d.scenes.find(s => s.id === sceneId)!;
  const scene = draft.scenes.find(s => s.id === sceneId) || null;
  const publish = async () => { await ds.admin.saveShowroom(draft); await useData.getState().load(); setDirty(false); setMsg(a('published')); };
  const roomName = (id?: string) => pick(draft.rooms.find(r => r.id === id)?.name, lang);
  const sceneName = (s?: Scene) => (s ? roomName(s.room) : '');

  const pct = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: r1(Math.min(99, Math.max(1, ((e.clientX - r.left) / r.width) * 100))), y: r1(Math.min(99, Math.max(1, ((e.clientY - r.top) / r.height) * 100))) };
  };
  const onPhotoClick = (e: React.MouseEvent) => {
    if (!adding || !scene) return;
    const p = pct(e); const id = `${adding === 'hotspot' ? 'h' : 'l'}-${Date.now().toString(36)}`;
    if (adding === 'hotspot') {
      const used = new Set(scene.hotspots.map(h => h.productId));
      const pid = (products.find(x => !used.has(x.id) && !x.archived) || products[0])?.id; if (!pid) return;
      change(d => { sc(d).hotspots.push({ id, productId: pid, ...p }); });
    } else {
      const to = draft.scenes.find(s => s.id !== scene.id)?.id; if (!to) return;
      change(d => { sc(d).links.push({ id, to, ...p }); });
    }
    setSel({ kind: adding, id }); setAdding(null);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = dragging.current; if (!d) return; const p = pct(e);
    change(n => { const s = sc(n); const it = d.kind === 'hotspot' ? s.hotspots.find(h => h.id === d.id) : s.links.find(l => l.id === d.id); if (it) { it.x = p.x; it.y = p.y; } });
  };
  const upload = async (files: FileList | null, apply: (src: string) => void) => {
    const f = files?.[0]; if (!f) return;
    try { apply(await ds.admin.uploadImage(f)); } catch (err) { setMsg(String((err as Error).message || err)); }
  };

  const hs = sel?.kind === 'hotspot' ? scene?.hotspots.find(h => h.id === sel.id) : undefined;
  const lk = sel?.kind === 'link' ? scene?.links.find(l => l.id === sel.id) : undefined;

  return (
    <div className="adm-page editor">
      <header className="adm-head"><h1>{a('showroomEditor')}</h1>
        <div className="adm-actions">{msg && <span className="fine ok">{msg}</span>}<button className="btn primary" onClick={publish} disabled={!dirty}>{a('publish')}</button></div></header>
      <p className="adm-hint">{a('editorHelp')}</p>
      <div className="ed-layout">
        <div className="ed-preview ed-photo-wrap">
          {scene ? (
            <div ref={box} className={`ed-photo ${adding ? 'placing' : ''}`} onClick={onPhotoClick} onPointerMove={onMove} onPointerUp={() => { dragging.current = null; }} onPointerLeave={() => { dragging.current = null; }}>
              <Img src={scene.image} alt={sceneName(scene)} loading="eager" sizes="70vw" />
              {scene.hotspots.map(h => { const p = products.find(x => x.id === h.productId); return (
                <button key={h.id} type="button" className={`ed-pt hs ${sel?.id === h.id ? 'on' : ''}`} style={{ left: `${h.x}%`, top: `${h.y}%` }} title={p?.name}
                  onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); dragging.current = { kind: 'hotspot', id: h.id }; setSel({ kind: 'hotspot', id: h.id }); }}
                  onClick={(e) => e.stopPropagation()}><i /><span>{p?.name || '?'}</span></button>); })}
              {scene.links.map(l => (
                <button key={l.id} type="button" className={`ed-pt door ${sel?.id === l.id ? 'on' : ''}`} style={{ left: `${l.x}%`, top: `${l.y}%` }}
                  onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); dragging.current = { kind: 'link', id: l.id }; setSel({ kind: 'link', id: l.id }); }}
                  onClick={(e) => e.stopPropagation()}><span>→ {sceneName(draft.scenes.find(s => s.id === l.to))}</span></button>))}
              {adding && <div className="ed-placing-note">{a('clickToPlace')}</div>}
            </div>
          ) : <div className="ed-empty">{a('addScene')}</div>}
        </div>

        <div className="ed-side">
          <div className="seg">{(['scenes', 'rooms'] as const).map(k => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{a(k)}</button>)}</div>

          {tab === 'scenes' && <>
            <div className="ed-scenes">{draft.scenes.map(s => (
              <button key={s.id} type="button" className={`ed-scene ${s.id === sceneId ? 'on' : ''}`} onClick={() => { setSceneId(s.id); setSel(null); setAdding(null); }}>
                <Img src={s.image} alt="" sizes="120px" /><span>{sceneName(s)}</span></button>))}
              <label className="ed-scene add"><input type="file" accept="image/*" onChange={e => upload(e.target.files, src => { const id = `s-${Date.now().toString(36)}`; change(d => { d.scenes.push({ id, room: d.rooms[0]?.id || '', image: src, hotspots: [], links: [] }); }); setSceneId(id); })} /><span>+ {a('addScene')}</span></label>
            </div>
            <label className="field"><span>{a('startScene')}</span><select value={draft.startScene} onChange={e => change(d => { d.startScene = e.target.value; })}>{draft.scenes.map(s => <option key={s.id} value={s.id}>{sceneName(s)}</option>)}</select></label>

            {scene && <div className="ed-form">
              <label className="field"><span>{a('room')}</span><select value={scene.room} onChange={e => change(d => { sc(d).room = e.target.value; })}>{draft.rooms.map(r => <option key={r.id} value={r.id}>{pick(r.name, lang)}</option>)}</select></label>
              <label className="btn ghost wide ed-file">{a('replacePhoto')}<input type="file" accept="image/*" onChange={e => upload(e.target.files, src => change(d => { sc(d).image = src; sc(d).credit = undefined; }))} /></label>
              <fieldset className="field"><legend>{a('focusPoint')}</legend><div className="row3">
                <input type="number" min={0} max={100} value={scene.focus?.x ?? 50} onChange={e => change(d => { const s = sc(d); s.focus = { x: +e.target.value, y: s.focus?.y ?? 50 }; })} />
                <input type="number" min={0} max={100} value={scene.focus?.y ?? 50} onChange={e => change(d => { const s = sc(d); s.focus = { y: +e.target.value, x: s.focus?.x ?? 50 }; })} />
              </div></fieldset>
              <label className="field"><span>{a('credit')}</span><input dir="ltr" value={scene.credit || ''} onChange={e => change(d => { sc(d).credit = e.target.value || undefined; })} /></label>
              <div className="ed-btns">
                <button className={`btn ${adding === 'hotspot' ? 'primary' : 'ghost'}`} onClick={() => setAdding(adding === 'hotspot' ? null : 'hotspot')}>+ {a('addPiece')}</button>
                <button className={`btn ${adding === 'link' ? 'primary' : 'ghost'}`} disabled={draft.scenes.length < 2} onClick={() => setAdding(adding === 'link' ? null : 'link')}>+ {a('addDoor')}</button>
              </div>
              <h3 className="label">{a('pieces')}</h3>
              <ul className="ed-items">{scene.hotspots.map(h => <li key={h.id}><button className={sel?.id === h.id ? 'on' : ''} onClick={() => setSel({ kind: 'hotspot', id: h.id })}><span>{products.find(p => p.id === h.productId)?.name || '?'}</span><small dir="ltr">{h.x} · {h.y}</small></button></li>)}</ul>
              <h3 className="label">{a('doors')}</h3>
              <ul className="ed-items">{scene.links.map(l => <li key={l.id}><button className={sel?.id === l.id ? 'on' : ''} onClick={() => setSel({ kind: 'link', id: l.id })}><span>→ {sceneName(draft.scenes.find(s => s.id === l.to))}</span><small dir="ltr">{l.x} · {l.y}</small></button></li>)}</ul>
              {draft.scenes.length > 1 && <button className="link" onClick={() => { change(d => { d.scenes = d.scenes.filter(s => s.id !== scene.id); d.scenes.forEach(s => { s.links = s.links.filter(l => l.to !== scene.id); }); if (d.startScene === scene.id) d.startScene = d.scenes[0].id; }); setSceneId(draft.scenes.find(s => s.id !== scene.id)!.id); setSel(null); }}>{a('remove')} · {a('scene')}</button>}
            </div>}

            {hs && <div className="ed-form">
              <label className="field"><span>{a('product')}</span><select value={hs.productId} onChange={e => change(d => { sc(d).hotspots.find(h => h.id === hs.id)!.productId = e.target.value; })}>{products.filter(p => !p.archived).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <fieldset className="field"><legend>{a('position')} (x · y %)</legend><div className="row3">
                <input type="number" step={0.5} value={hs.x} onChange={e => change(d => { sc(d).hotspots.find(h => h.id === hs.id)!.x = +e.target.value; })} />
                <input type="number" step={0.5} value={hs.y} onChange={e => change(d => { sc(d).hotspots.find(h => h.id === hs.id)!.y = +e.target.value; })} />
              </div></fieldset>
              <button className="link" onClick={() => { change(d => { sc(d).hotspots = sc(d).hotspots.filter(h => h.id !== hs.id); }); setSel(null); }}>{a('remove')}</button>
            </div>}
            {lk && <div className="ed-form">
              <label className="field"><span>{a('target')}</span><select value={lk.to} onChange={e => change(d => { sc(d).links.find(l => l.id === lk.id)!.to = e.target.value; })}>{draft.scenes.filter(s => s.id !== sceneId).map(s => <option key={s.id} value={s.id}>{sceneName(s)}</option>)}</select></label>
              <button className="link" onClick={() => { change(d => { sc(d).links = sc(d).links.filter(l => l.id !== lk.id); }); setSel(null); }}>{a('remove')}</button>
            </div>}
          </>}

          {tab === 'rooms' && <>
            <ul className="ed-rooms">{draft.rooms.slice().sort((x, y) => x.order - y.order).map(r => (
              <li key={r.id} className="adm-card">
                <label className="field"><span>{a('roomName')} (ع)</span><input value={r.name.ar} dir="rtl" onChange={e => change(d => { d.rooms.find(x => x.id === r.id)!.name.ar = e.target.value; })} /></label>
                <label className="field"><span>{a('roomName')} (EN)</span><input value={r.name.en} dir="ltr" onChange={e => change(d => { d.rooms.find(x => x.id === r.id)!.name.en = e.target.value; })} /></label>
                <label className="field"><span>{a('mood')} (ع)</span><input value={r.mood.ar} dir="rtl" onChange={e => change(d => { d.rooms.find(x => x.id === r.id)!.mood.ar = e.target.value; })} /></label>
                <label className="field"><span>{a('mood')} (EN)</span><input value={r.mood.en} dir="ltr" onChange={e => change(d => { d.rooms.find(x => x.id === r.id)!.mood.en = e.target.value; })} /></label>
                <div className="ed-btns">
                  <label className="field"><span>#</span><input type="number" value={r.order} onChange={e => change(d => { d.rooms.find(x => x.id === r.id)!.order = +e.target.value; })} /></label>
                  {!draft.scenes.some(s => s.room === r.id) && <button className="link" onClick={() => change(d => { d.rooms = d.rooms.filter(x => x.id !== r.id); })}>{a('remove')}</button>}
                </div>
              </li>))}</ul>
            <button className="btn ghost wide" onClick={() => change(d => { d.rooms.push({ id: `r-${Date.now().toString(36)}`, order: d.rooms.length + 1, name: { ar: 'أوضة جديدة', en: 'New room' }, mood: { ar: '', en: '' } }); })}>+ {a('addRoom')}</button>
          </>}
        </div>
      </div>
    </div>
  );
}
