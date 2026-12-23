import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Product } from '../../data/types';
import { useData } from '../../store/data';
import { useCompare } from '../../store/ui';
import { useT, pick, money, num } from '../../lib/i18n';
import { href, go } from '../../lib/router';
import { ProductCard, Empty, Icon, Img, Price } from '../components/bits';
import { Footer } from '../components/Footer';

type Sort = 'featured' | 'priceAsc' | 'priceDesc' | 'new';

// Collections, category and search share one catalogue view.
export function Catalog({ category, search }: { category?: string; search?: boolean }) {
  const t = useT();
  const { products, categories } = useData();
  const cat = categories.find(c => c.slug === category);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('featured');
  const [colorF, setColorF] = useState<string[]>([]);
  const [matF, setMatF] = useState<string[]>([]);
  const maxPrice = useMemo(() => Math.max(1000, ...products.map(p => p.price)), [products]);
  const [cap, setCap] = useState(maxPrice);
  const [open, setOpen] = useState(false);
  const { ids: cmp, toggle: toggleCmp, clear: clearCmp } = useCompare();
  const [showCmp, setShowCmp] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setCap(maxPrice), [maxPrice]);
  useEffect(() => { if (search) input.current?.focus(); }, [search]);

  // filter vocabulary from the data itself
  const colorGroups = useMemo(() => groupColors(products), [products]);
  const matGroups = ['walnut', 'marble', 'leather', 'boucle', 'velvet', 'linen', 'bronze', 'travertine', 'wool', 'oak'];
  const matOf = (p: Product) => p.materials.map(m => m.en.toLowerCase()).join(' ');

  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let l = products.filter(p => (!category || p.category === category));
    if (words.length) l = l.filter(p => { const hay = [p.name, p.short.ar, p.short.en, p.description.ar, p.description.en, ...p.materials.flatMap(m => [m.ar, m.en]), ...p.colors.flatMap(c => [c.name.ar, c.name.en]), pick(categories.find(c => c.slug === p.category)?.name, 'ar'), pick(categories.find(c => c.slug === p.category)?.name, 'en')].join(' ').toLowerCase(); return words.every(w => hay.includes(w)); });
    if (colorF.length) l = l.filter(p => p.colors.some(c => colorF.includes(colorKey(c.swatch))));
    if (matF.length) l = l.filter(p => matF.some(m => matOf(p).includes(m)));
    l = l.filter(p => p.price <= cap);
    if (sort === 'priceAsc') l = [...l].sort((a, b) => a.price - b.price);
    if (sort === 'priceDesc') l = [...l].sort((a, b) => b.price - a.price);
    if (sort === 'new') l = [...l].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return l;
  }, [products, category, q, colorF, matF, cap, sort, categories]);

  useEffect(() => {
    if (!grid.current) return;
    gsap.fromTo(grid.current.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.04, ease: 'power3.out' });
  }, [category, list.length, sort]);

  const activeCount = colorF.length + matF.length + (cap < maxPrice ? 1 : 0);
  const clear = () => { setColorF([]); setMatF([]); setCap(maxPrice); setQ(''); };
  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);

  return (
    <div className="page catalog">
      <header className="cat-head wrap">
        <p className="crumbs"><a href={href('collections')}>{t('collections')}</a>{cat && <> / <span>{pick(cat.name, t.lang)}</span></>}</p>
        <h1 className="display">{search ? t('search') : cat ? pick(cat.name, t.lang) : t('everything')}</h1>
        {cat && <p className="lead">{pick(cat.blurb, t.lang)}</p>}
        <div className="cat-tabs scroll" role="tablist">
          <a role="tab" aria-selected={!category} className={!category ? 'on' : ''} href={href('collections')}>{t('all')}</a>
          {categories.map(c => <a role="tab" aria-selected={c.slug === category} key={c.slug} className={c.slug === category ? 'on' : ''} href={href('category', c.slug)}>{pick(c.name, t.lang)}</a>)}
        </div>
      </header>

      <div className="wrap cat-bar">
        <label className="search-box">{Icon.search}<input ref={input} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('search')} /></label>
        <button type="button" className={`chip ${open ? 'on' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open}>{t('filters')}{activeCount ? ` · ${num(activeCount, t.lang)}` : ''}</button>
        <label className="sort"><span className="sr">{t('sort')}</span>
          <select value={sort} onChange={e => setSort(e.target.value as Sort)}>
            <option value="featured">{t('sortFeatured')}</option><option value="priceAsc">{t('sortPriceAsc')}</option><option value="priceDesc">{t('sortPriceDesc')}</option><option value="new">{t('sortNew')}</option>
          </select>
        </label>
        <span className="count">{num(list.length, t.lang)} {t('results')}</span>
      </div>

      <div className={`wrap filters ${open ? 'open' : ''}`}>
        <div className="f-group"><h3 className="label">{t('priceRange')}</h3>
          <input type="range" min={0} max={maxPrice} step={500} value={cap} onChange={e => setCap(+e.target.value)} aria-label={t('priceRange')} />
          <output>{money(0, t.lang)} – {money(cap, t.lang)}</output></div>
        <div className="f-group"><h3 className="label">{t('color')}</h3>
          <div className="swatch-row">{colorGroups.map(g => <button key={g.key} type="button" className={`swatch ${colorF.includes(g.key) ? 'on' : ''}`} style={{ ['--sw' as string]: g.hex }} aria-pressed={colorF.includes(g.key)} title={g.key} onClick={() => toggle(colorF, setColorF, g.key)}><span className="sr">{g.key}</span></button>)}</div></div>
        <div className="f-group"><h3 className="label">{t('material')}</h3>
          <div className="chip-row">{matGroups.filter(m => products.some(p => matOf(p).includes(m))).map(m => <button key={m} type="button" className={`chip ${matF.includes(m) ? 'on' : ''}`} onClick={() => toggle(matF, setMatF, m)}>{matLabel(m, t.lang)}</button>)}</div></div>
        {activeCount > 0 && <button type="button" className="link" onClick={clear}>{t('clear')}</button>}
      </div>

      <div className="wrap">
        {list.length ? (
          <div className="grid" ref={grid}>{list.map((p, i) => <ProductCard key={p.id} p={p} index={i} compare={cmp.includes(p.id)} onCompare={() => toggleCmp(p.id)} />)}</div>
        ) : (
          <Empty title={t('noResults')} text={t('noResultsText')} action={<button type="button" className="btn ghost" onClick={clear}>{t('clear')}</button>} />
        )}
        <p className="sample-line">{t('sampleNote')}</p>
      </div>

      {cmp.length > 0 && (
        <div className="compare-bar">
          <span>{t('compareHint')}</span>
          <div className="cmp-thumbs">{cmp.map(id => { const p = products.find(x => x.id === id); return p ? <Img key={id} src={p.images[0]} alt={p.name} /> : null; })}</div>
          <button type="button" className="btn primary" disabled={cmp.length < 2} onClick={() => setShowCmp(true)}>{t('compare')} ({num(cmp.length, t.lang)})</button>
          <button type="button" className="link" onClick={clearCmp}>{t('clear')}</button>
        </div>
      )}
      {showCmp && <CompareSheet ids={cmp} onClose={() => setShowCmp(false)} />}
      <Footer />
    </div>
  );
}

function CompareSheet({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const t = useT(); const { products, categories } = useData();
  const list = ids.map(id => products.find(p => p.id === id)).filter(Boolean) as Product[];
  const rows: [string, (p: Product) => React.ReactNode][] = [
    [t('price'), p => <Price value={p.price} />],
    [t('categories'), p => pick(categories.find(c => c.slug === p.category)?.name, t.lang)],
    [t('dimensions'), p => p.dimensions.w ? <span dir="ltr">{p.dimensions.w} × {p.dimensions.d} × {p.dimensions.h} cm</span> : t('tbd')],
    [t('materials'), p => p.materials.length ? p.materials.map(m => pick(m, t.lang)).join(' · ') : t('tbd')],
    [t('colors'), p => <span className="swatches">{p.colors.map(c => <i key={c.id} style={{ background: c.swatch }} title={pick(c.name, t.lang)} />)}</span>],
    [t('leadTime'), p => p.leadTimeDays ? `${num(p.leadTimeDays, t.lang)} ${t('days')}` : '—'],
  ];
  return (
    <div className="modal" role="dialog" aria-label={t('comparing')}>
      <div className="modal-scrim" onClick={onClose} />
      <div className="modal-box wide">
        <div className="drawer-head"><h2 className="caps">{t('comparing')}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>{Icon.close}</button></div>
        <div className="scroll">
          <table className="cmp-table">
            <thead><tr><th />{list.map(p => <th key={p.id}><a href={href('product', p.slug)} onClick={onClose}><Img src={p.images[0]} alt={p.name} /><span>{p.name}</span></a></th>)}</tr></thead>
            <tbody>{rows.map(([label, f]) => <tr key={label}><th scope="row">{label}</th>{list.map(p => <td key={p.id}>{f(p)}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <div className="modal-foot"><button type="button" className="btn ghost" onClick={() => { onClose(); go('collections'); }}>{t('continueShopping')}</button></div>
      </div>
    </div>
  );
}

// Colour families for the filter, derived from swatch hex values.
function colorKey(hex: string) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510; const sat = Math.max(r, g, b) - Math.min(r, g, b);
  if (l < 0.2) return 'black';
  if (sat < 22) return l > 0.7 ? 'ivory' : 'grey';
  if (r > g && g > b && r - b > 70) return l > 0.55 ? 'sand' : r - g > 40 ? 'rust' : 'brown';
  if (g >= r) return 'green';
  return 'brown';
}
const COLOR_HEX: Record<string, string> = { black: '#262422', ivory: '#d9d1c3', grey: '#88837c', sand: '#b89c7d', rust: '#7a3b25', brown: '#4e321f', green: '#4b5038' };
function groupColors(ps: Product[]) { const set = new Set<string>(); ps.forEach(p => p.colors.forEach(c => set.add(colorKey(c.swatch)))); return [...set].map(key => ({ key, hex: COLOR_HEX[key] })); }
const MAT: Record<string, [string, string]> = { walnut: ['جوز', 'Walnut'], marble: ['رخام', 'Marble'], leather: ['جلد', 'Leather'], boucle: ['بوكليه', 'Bouclé'], velvet: ['قطيفة', 'Velvet'], linen: ['كتان', 'Linen'], bronze: ['برونز', 'Bronze'], travertine: ['ترافرتين', 'Travertine'], wool: ['صوف', 'Wool'], oak: ['أرو', 'Oak'] };
const matLabel = (m: string, lang: 'ar' | 'en') => MAT[m]?.[lang === 'ar' ? 0 : 1] || m;
