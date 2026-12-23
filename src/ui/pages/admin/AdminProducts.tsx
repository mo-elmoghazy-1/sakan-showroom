import { useEffect, useMemo, useState } from 'react';
import type { Product, ColorOption, SizeOption } from '../../../data/types';
import { ds, useData } from '../../../store/data';
import { useUI } from '../../../store/ui';
import { money, num, pick } from '../../../lib/i18n';
import { Img, Icon } from '../../components/bits';
import { useA, ConfirmButton } from './adminText';
import { parseShopifyCsv } from '../../../lib/shopifyCsv';

// Product management: list with inline stock, editor (all fields, variants, images),
// archive, and Shopify CSV import.
export default function AdminProducts() {
  const a = useA(); const lang = useUI(s => s.lang); const cats = useData(d => d.categories);
  const [list, setList] = useState<Product[]>([]);
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const [edit, setEdit] = useState<Product | null>(null);
  const [csv, setCsv] = useState(false);
  const reload = async () => { setList(await ds.listProducts({ includeHidden: true })); await useData.getState().load(); };
  useEffect(() => { ds.listProducts({ includeHidden: true }).then(setList); }, []);
  const shown = useMemo(() => list.filter(p => (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase()) || p.slug.includes(q.toLowerCase()))), [list, q, cat]);
  const setStock = async (p: Product, v: number) => { await ds.admin.saveProduct({ ...p, stock: v }); reload(); };
  const blank = (): Product => ({ id: `p${Date.now().toString(36)}`, slug: '', name: '', category: cats[0]?.slug || 'sofas', price: 0, currency: 'EGP', description: { ar: '', en: '' }, short: { ar: '', en: '' }, materials: [], dimensions: { w: 0, d: 0, h: 0, unit: 'cm' }, colors: [{ id: 'default', name: { ar: 'أساسي', en: 'Default' }, swatch: '#88837c' }], stock: 0, images: [], sample: false, visible: false, createdAt: new Date().toISOString() });

  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('products')} <small>{num(list.length, lang)}</small></h1>
        <div className="adm-actions"><button className="btn ghost" onClick={() => setCsv(true)}>{a('importCsv')}</button><button className="btn primary" onClick={() => setEdit(blank())}>{Icon.plus} {a('newProduct')}</button></div></header>
      <div className="adm-bar"><input type="search" placeholder={a('search')} value={q} onChange={e => setQ(e.target.value)} />
        <select value={cat} onChange={e => setCat(e.target.value)}><option value="">{a('all')}</option>{cats.map(c => <option key={c.slug} value={c.slug}>{pick(c.name, lang)}</option>)}</select></div>
      <div className="scroll"><table className="adm-table">
        <thead><tr><th /><th>{a('name')}</th><th>{a('category')}</th><th>{a('price')}</th><th>{a('stock')}</th><th>{a('status')}</th><th /></tr></thead>
        <tbody>{shown.map(p => (
          <tr key={p.id}>
            <td><Img src={p.images[0]} alt="" className="thumb" /></td>
            <td><strong>{p.name || '—'}</strong><span className="fine" dir="ltr">{p.slug}</span></td>
            <td>{pick(cats.find(c => c.slug === p.category)?.name, lang)}</td>
            <td>{money(p.price, lang)}</td>
            <td><input className="stock-in" type="number" min={0} defaultValue={p.stock} onBlur={e => +e.target.value !== p.stock && setStock(p, +e.target.value)} aria-label={a('stock')} /></td>
            <td>{p.visible ? <span className="pill s-delivered">{a('visible')}</span> : <span className="pill">{a('hidden')}</span>} {p.sample && <span className="pill">{a('sample')}</span>}</td>
            <td><button className="link" onClick={() => setEdit(structuredClone(p))}>{a('edit')}</button></td>
          </tr>))}</tbody>
      </table></div>
      {edit && <Editor p={edit} onClose={() => setEdit(null)} onSaved={async () => { setEdit(null); await reload(); }} />}
      {csv && <CsvImport onClose={() => setCsv(false)} onDone={async () => { setCsv(false); await reload(); }} existing={list} />}
    </div>
  );
}

function Editor({ p: initial, onClose, onSaved }: { p: Product; onClose: () => void; onSaved: () => void }) {
  const a = useA(); const lang = useUI(s => s.lang); const cats = useData(d => d.categories);
  const [p, setP] = useState<Product>(initial);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP(s => ({ ...s, [k]: v }));
  const matsText = p.materials.map(m => `${m.ar} | ${m.en}`).join('\n');
  const upload = async (files: FileList | null) => {
    if (!files) return; setErr('');
    try { const urls: string[] = []; for (const f of Array.from(files)) urls.push(await ds.admin.uploadImage(f)); set('images', [...p.images, ...urls]); }
    catch { setErr(lang === 'ar' ? 'الصورة لازم تكون JPG أو PNG أو WebP وأقل من ١٢ ميجا' : 'Images must be JPG, PNG or WebP under 12 MB'); }
  };
  const save = async () => {
    if (!p.name.trim() || p.price < 0) { setErr(a('name')); return; }
    setBusy(true);
    const slug = (p.slug || p.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await ds.admin.saveProduct({ ...p, slug });
    setBusy(false); onSaved();
  };
  const setColor = (i: number, patch: Partial<ColorOption>) => set('colors', p.colors.map((c, k) => k === i ? { ...c, ...patch } : c));
  const setSize = (i: number, patch: Partial<SizeOption>) => set('sizes', (p.sizes || []).map((s, k) => k === i ? { ...s, ...patch } : s));
  return (
    <div className="modal" role="dialog" aria-label={a('edit')}>
      <div className="modal-scrim" onClick={onClose} />
      <div className="modal-box wide adm-editor">
        <div className="drawer-head"><h2>{p.name || a('newProduct')}</h2><button className="icon-btn" onClick={onClose} aria-label={a('close')}>{Icon.close}</button></div>
        <div className="ed-grid">
          <label className="field"><span>{a('name')}</span><input value={p.name} onChange={e => set('name', e.target.value)} dir="ltr" /></label>
          <label className="field"><span>{a('slug')}</span><input value={p.slug} onChange={e => set('slug', e.target.value)} dir="ltr" /></label>
          <label className="field"><span>{a('category')}</span><select value={p.category} onChange={e => set('category', e.target.value)}>{cats.map(c => <option key={c.slug} value={c.slug}>{pick(c.name, lang)}</option>)}</select></label>
          <label className="field"><span>{a('price')} (EGP)</span><input type="number" min={0} value={p.price} onChange={e => set('price', +e.target.value)} /></label>
          <label className="field"><span>{a('compareAt')}</span><input type="number" min={0} value={p.compareAt || ''} onChange={e => set('compareAt', e.target.value ? +e.target.value : null)} /></label>
          <label className="field"><span>{a('stock')}</span><input type="number" min={0} value={p.stock} onChange={e => set('stock', +e.target.value)} /></label>
          <label className="field"><span>{a('leadTime')}</span><input type="number" min={0} value={p.leadTimeDays || 0} onChange={e => set('leadTimeDays', +e.target.value)} /></label>
          <label className="field full"><span>{a('shortAr')}</span><input value={p.short.ar} onChange={e => set('short', { ...p.short, ar: e.target.value })} dir="rtl" /></label>
          <label className="field full"><span>{a('shortEn')}</span><input value={p.short.en} onChange={e => set('short', { ...p.short, en: e.target.value })} dir="ltr" /></label>
          <label className="field full"><span>{a('descAr')}</span><textarea rows={3} value={p.description.ar} onChange={e => set('description', { ...p.description, ar: e.target.value })} dir="rtl" /></label>
          <label className="field full"><span>{a('descEn')}</span><textarea rows={3} value={p.description.en} onChange={e => set('description', { ...p.description, en: e.target.value })} dir="ltr" /></label>
          <label className="field full"><span>{a('materials')}</span><textarea rows={3} defaultValue={matsText} onBlur={e => set('materials', e.target.value.split('\n').filter(Boolean).map(l => { const [ar, en] = l.split('|').map(x => x.trim()); return { ar: ar || en || '', en: en || ar || '' }; }))} /></label>
          <fieldset className="field full"><legend>{a('dims')}</legend><div className="row3">{(['w', 'd', 'h'] as const).map(k => <input key={k} type="number" min={0} value={p.dimensions[k]} onChange={e => set('dimensions', { ...p.dimensions, [k]: +e.target.value })} aria-label={k} placeholder={k.toUpperCase()} />)}</div></fieldset>
        </div>
        <h3 className="label">{a('colors')}</h3>
        <div className="ed-list">{p.colors.map((c, i) => (
          <div key={i} className="ed-row">
            <input type="color" value={c.swatch} onChange={e => setColor(i, { swatch: e.target.value })} aria-label={a('color')} />
            <input value={c.id} onChange={e => setColor(i, { id: e.target.value.replace(/\s+/g, '-').toLowerCase() })} dir="ltr" placeholder="id" />
            <input value={c.name.ar} onChange={e => setColor(i, { name: { ...c.name, ar: e.target.value } })} dir="rtl" placeholder="عربي" />
            <input value={c.name.en} onChange={e => setColor(i, { name: { ...c.name, en: e.target.value } })} dir="ltr" placeholder="English" />
            <button className="link" onClick={() => set('colors', p.colors.filter((_, k) => k !== i))} disabled={p.colors.length < 2}>{a('remove')}</button>
          </div>))}
          <button className="link" onClick={() => set('colors', [...p.colors, { id: `c${p.colors.length + 1}`, name: { ar: '', en: '' }, swatch: '#a88b63' }])}>+ {a('add')}</button></div>
        <h3 className="label">{a('sizes')}</h3>
        <div className="ed-list">{(p.sizes || []).map((s, i) => (
          <div key={i} className="ed-row">
            <input value={s.id} onChange={e => setSize(i, { id: e.target.value })} dir="ltr" placeholder="id" />
            <input value={s.name.ar} onChange={e => setSize(i, { name: { ...s.name, ar: e.target.value } })} dir="rtl" placeholder="عربي" />
            <input value={s.name.en} onChange={e => setSize(i, { name: { ...s.name, en: e.target.value } })} dir="ltr" placeholder="English" />
            <input type="number" value={s.priceDelta || 0} onChange={e => setSize(i, { priceDelta: +e.target.value })} aria-label="± EGP" />
            <button className="link" onClick={() => set('sizes', (p.sizes || []).filter((_, k) => k !== i))}>{a('remove')}</button>
          </div>))}
          <button className="link" onClick={() => set('sizes', [...(p.sizes || []), { id: `s${(p.sizes?.length || 0) + 1}`, name: { ar: '', en: '' } }])}>+ {a('add')}</button></div>
        <h3 className="label">{a('images')}</h3>
        <div className="ed-images">
          {p.images.map((src, i) => <figure key={src + i}><Img src={src} alt="" /><button className="icon-btn" onClick={() => set('images', p.images.filter((_, k) => k !== i))} aria-label={a('remove')}>{Icon.close}</button>{i > 0 && <button className="mv" onClick={() => { const im = [...p.images]; [im[i - 1], im[i]] = [im[i], im[i - 1]]; set('images', im); }} aria-label="↑">↑</button>}</figure>)}
          <label className="ed-upload">{Icon.plus}<span>{a('upload')}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => upload(e.target.files)} /></label>
        </div>
        <div className="ed-flags">
          <label><input type="checkbox" checked={p.visible} onChange={e => set('visible', e.target.checked)} /> {a('visible')}</label>
          <label><input type="checkbox" checked={!p.sample} onChange={e => set('sample', !e.target.checked)} /> {a('realItem')}</label>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="modal-foot gap">
          {initial.name && <ConfirmButton label={a('archive')} confirm={a('resetConfirm').split('؟')[0] + '؟'} onConfirm={async () => { await ds.admin.deleteProduct(p.id); onSaved(); }} />}
          <span className="grow" />
          <button className="btn ghost" onClick={onClose}>{a('cancel')}</button>
          <button className="btn primary" onClick={save} disabled={busy}>{a('save')}</button>
        </div>
      </div>
    </div>
  );
}

function CsvImport({ onClose, onDone, existing }: { onClose: () => void; onDone: () => void; existing: Product[] }) {
  const a = useA(); const lang = useUI(s => s.lang);
  const [rows, setRows] = useState<Product[] | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const read = async (f: File | undefined) => {
    if (!f) return; setErr('');
    try { const text = await f.text(); const ps = parseShopifyCsv(text); if (!ps.length) throw new Error('empty'); setRows(ps); }
    catch { setErr(lang === 'ar' ? 'الملف مش بصيغة تصدير شوبيفاي' : 'This file is not a Shopify product export'); }
  };
  const run = async () => {
    if (!rows) return; setBusy(true);
    for (const r of rows) { const ex = existing.find(e => e.slug === r.slug); await ds.admin.saveProduct(ex ? { ...ex, ...r, id: ex.id } : r); }
    setBusy(false); onDone();
  };
  return (
    <div className="modal" role="dialog" aria-label={a('importCsv')}>
      <div className="modal-scrim" onClick={onClose} />
      <div className="modal-box wide">
        <div className="drawer-head"><h2>{a('importCsv')}</h2><button className="icon-btn" onClick={onClose} aria-label={a('close')}>{Icon.close}</button></div>
        <p className="fine">{a('csvHelp')}</p>
        <label className="ed-upload wide">{Icon.plus}<span>CSV</span><input type="file" accept=".csv,text/csv" onChange={e => read(e.target.files?.[0])} /></label>
        {err && <p className="err">{err}</p>}
        {rows && <>
          <p><strong>{num(rows.length, lang)}</strong> {a('csvFound')}</p>
          <div className="scroll"><table className="adm-table"><thead><tr><th>{a('name')}</th><th>{a('category')}</th><th>{a('price')}</th><th>{a('stock')}</th><th>{a('colors')}</th><th>{a('images')}</th></tr></thead>
            <tbody>{rows.slice(0, 50).map(r => <tr key={r.slug}><td>{r.name}<span className="fine" dir="ltr">{r.slug}</span></td><td>{r.category}</td><td>{money(r.price, lang)}</td><td>{num(r.stock, lang)}</td><td>{r.colors.map(c => c.name.en).join(', ')}</td><td>{num(r.images.length, lang)}</td></tr>)}</tbody></table></div>
          <p className="fine">{a('csvImgNote')}</p>
          <div className="modal-foot"><button className="btn primary" onClick={run} disabled={busy}>{a('doImport')} ({num(rows.length, lang)})</button></div>
        </>}
      </div>
    </div>
  );
}
