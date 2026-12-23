import { useEffect, useState, type ReactNode } from 'react';
import type { Product } from '../../data/types';
import { idbGet } from '../../lib/idb';
import { useFavs, useUI } from '../../store/ui';
import { useT, money, pick } from '../../lib/i18n';
import { href } from '../../lib/router';

// Small shared pieces: icons, image resolver, price, heart, product card.

export const Icon = {
  bag: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>,
  heart: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></svg>,
  search: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>,
  close: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  menu: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>,
  arrow: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  plus: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>,
  minus: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>,
  cube: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" /><path d="M4 7.5 12 12l8-4.5M12 12v9" /></svg>,
  image: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1" /><path d="m4 16 5-5 4 4 3-3 4 4" /></svg>,
  check: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>,
  compare: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16M16 4v16M4 8h8M12 16h8" /></svg>,
  door: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h10v17M4 21h16M13 12h.01" /></svg>,
};

const imgCache = new Map<string, string>();
/** Image that also resolves admin uploads kept in IndexedDB (idb:key). */
// Our sample photos ship in two widths; the browser picks the one the screen needs.
export function srcSetFor(src?: string): string | undefined {
  const r = src?.match(/^(photos\/real\/[\w-]+)\.webp$/); if (r) return `${r[1]}-400.webp 400w, ${src} 800w`;
  const m = src?.match(/^(photos\/(scene-[\w-]+|p\d\d))\.webp$/); if (!m) return undefined;
  return m[2].startsWith('scene') ? `${m[1]}-900.webp 900w, ${src} 1417w` : `${m[1]}-480.webp 480w, ${src} 900w`;
}

export function Img({ src, alt, className, loading = 'lazy', sizes, onLoad }: { src?: string; alt: string; className?: string; loading?: 'lazy' | 'eager'; sizes?: string; onLoad?: (img: HTMLImageElement) => void }) {
  const [url, setUrl] = useState(() => (src && !src.startsWith('idb:') ? src : imgCache.get(src || '') || ''));
  const [ok, setOk] = useState(true);
  useEffect(() => {
    setOk(true);
    if (!src) { setUrl(''); return; }
    if (!src.startsWith('idb:')) { setUrl(src); return; }
    if (imgCache.has(src)) { setUrl(imgCache.get(src)!); return; }
    idbGet(src.slice(4)).then(u => { if (u) { imgCache.set(src, u); setUrl(u); } else setOk(false); });
  }, [src]);
  if (!url || !ok) return <span className={`img-fallback ${className || ''}`} role="img" aria-label={alt}>{Icon.image}</span>;
  const ss = srcSetFor(url);
  return <img className={className} src={url} srcSet={ss} sizes={ss ? sizes || '(max-width: 700px) 50vw, 25vw' : sizes} alt={alt} loading={loading} decoding="async" onLoad={onLoad ? (e) => onLoad(e.currentTarget) : undefined} onError={() => setOk(false)} />;
}

export function Price({ value, className }: { value: number; className?: string }) {
  const lang = useUI(s => s.lang);
  return <span className={`price ${className || ''}`}>{money(value, lang)}</span>;
}

export function Heart({ id, className }: { id: string; className?: string }) {
  const t = useT(); const on = useFavs(s => s.ids.includes(id)); const toggle = useFavs(s => s.toggle);
  return (
    <button type="button" className={`heart ${on ? 'on' : ''} ${className || ''}`} aria-pressed={on} aria-label={on ? t('favoritesRemove') : t('favoritesAdd')}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }}>{Icon.heart}</button>
  );
}

export function SampleTag() { const t = useT(); return <span className="sample-tag" title={t('sampleNote')}>{t('sample')}</span>; }

export function Stock({ p }: { p: Product }) {
  const t = useT();
  if (p.stock <= 0) return <span className="stock mto">{t('madeToOrder')}{p.leadTimeDays ? ` · ${p.leadTimeDays} ${t('days')}` : ''}</span>;
  if (p.stock <= 2) return <span className="stock low">{t('lowStock')}</span>;
  return <span className="stock ok">{t('inStock')}</span>;
}

export function ProductCard({ p, compare, onCompare, index = 0 }: { p: Product; compare?: boolean; onCompare?: () => void; index?: number }) {
  const t = useT();
  return (
    <article className="pcard" style={{ ['--i' as string]: index }}>
      <a className="pcard-media" href={href('product', p.slug)} aria-label={p.name}>
        <Img src={p.images[0]} alt={p.name} className="pcard-img" />
        {p.images[1] && <Img src={p.images[1]} alt="" className="pcard-img alt" />}
      </a>
      <Heart id={p.id} className="pcard-heart" />
      <div className="pcard-body">
        <a href={href('product', p.slug)} className="pcard-name">{p.name}</a>
        <p className="pcard-short">{pick(p.short, t.lang)}</p>
        <div className="pcard-row">
          <Price value={p.price} />
          <span className="swatches" aria-label={t('colors')}>{p.colors.slice(0, 4).map(c => <i key={c.id} style={{ background: c.swatch }} title={pick(c.name, t.lang)} />)}</span>
        </div>
        {onCompare && <label className="pcard-compare"><input type="checkbox" checked={!!compare} onChange={onCompare} /> {t('compare')}</label>}
      </div>
    </article>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="empty-art" viewBox="0 0 160 90" aria-hidden="true">
        <path className="e-floor" d="M10 80h140" />
        <path className="e-sofa" d="M36 70V52a8 8 0 0 1 8-8h72a8 8 0 0 1 8 8v18M30 70h100M40 56h80" />
        <path className="e-lamp" d="M130 80V30c0-10-8-16-18-16" /><circle className="e-glow" cx="112" cy="18" r="6" />
      </svg>
      <h2>{title}</h2><p>{text}</p>{action}
    </div>
  );
}

export function Qty({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const t = useT();
  return (
    <div className="qty" role="group" aria-label={t('quantity')}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="-">{Icon.minus}</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 20} aria-label="+">{Icon.plus}</button>
    </div>
  );
}
