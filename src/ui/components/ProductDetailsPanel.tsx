import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Product } from '../../data/types';
import { useT, pick, num } from '../../lib/i18n';
import { useCart, useUI } from '../../store/ui';
import { href } from '../../lib/router';
import { Img, Price, Heart, SampleTag, Stock, Icon } from './bits';
import { ProductGallery } from './ProductGallery';

// The panel that opens when the camera reaches a piece in the apartment.
// Desktop: a column on the inline-end side, the room stays visible. Phone: a bottom sheet.
export function ProductDetailsPanel({ product, colorId, onColor, onClose }: { product: Product; colorId?: string; onColor: (c: string) => void; onClose: () => void }) {
  const t = useT();
  const add = useCart(s => s.add);
  const showToast = useUI(s => s.showToast);
  const [size, setSize] = useState(product.sizes?.find(s => !s.priceDelta)?.id || product.sizes?.[0]?.id);
  const [more, setMore] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const el = useRef<HTMLElement>(null);
  const color = product.colors.find(c => c.id === colorId) || product.colors[0];
  const price = product.price + (product.sizes?.find(s => s.id === size)?.priceDelta || 0);
  const images = !color.images?.length ? product.images : color.images.length > 1 ? color.images : [...color.images, ...product.images.slice(1)];

  useEffect(() => {
    setSize(product.sizes?.find(s => !s.priceDelta)?.id || product.sizes?.[0]?.id); setMore(false);
    if (!el.current) return;
    const kids = el.current.querySelectorAll('.reveal');
    gsap.fromTo(el.current, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' });
    gsap.fromTo(kids, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, delay: 0.15, ease: 'power2.out' });
  }, [product.id]);

  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  const onAdd = () => {
    add({ productId: product.id, colorId: color.id, sizeId: size });
    setJustAdded(true); setTimeout(() => setJustAdded(false), 1800);
    showToast(`${product.name} — ${t('added')}`, color.images?.[0] || product.images[0]);
  };

  return (
    <aside ref={el} className="pdp-panel" role="dialog" aria-modal="false" aria-label={product.name}>
      <div className="sheet-grip" aria-hidden="true" />
      <button type="button" className="icon-btn panel-close" onClick={onClose} aria-label={t('close')}>{Icon.close}</button>
      <div className="panel-scroll">
        <div className="reveal panel-gallery"><ProductGallery images={images} name={product.name} compact /></div>
        <div className="reveal panel-head">
          <SampleTag />
          <h2>{product.name}</h2>
          <p className="panel-short">{pick(product.short, t.lang)}</p>
          <div className="panel-price"><Price value={price} /><Stock p={product} /></div>
        </div>
        <div className="reveal">
          <h3 className="label">{t('colors')} <span>{pick(color.name, t.lang)}</span></h3>
          <div className="swatch-row" role="radiogroup" aria-label={t('colors')}>
            {product.colors.map(c => (
              <button key={c.id} type="button" role="radio" aria-checked={c.id === color.id} className={`swatch ${c.id === color.id ? 'on' : ''}`} style={{ ['--sw' as string]: c.swatch }} onClick={() => onColor(c.id)} title={pick(c.name, t.lang)}><span className="sr">{pick(c.name, t.lang)}</span></button>
            ))}
          </div>
        </div>
        {product.sizes && (
          <div className="reveal">
            <h3 className="label">{t('sizes')}</h3>
            <div className="chip-row">{product.sizes.map(s => <button key={s.id} type="button" className={`chip ${s.id === size ? 'on' : ''}`} onClick={() => setSize(s.id)}>{pick(s.name, t.lang)}</button>)}</div>
          </div>
        )}
        <dl className="reveal spec">
          <div><dt>{t('materials')}</dt><dd>{product.materials.length ? product.materials.map(m => pick(m, t.lang)).join(' · ') : t('tbd')}</dd></div>
          <div><dt>{t('dimensions')}</dt>{product.dimensions.w ? <dd dir="ltr">{num(product.dimensions.w, t.lang)} × {num(product.dimensions.d, t.lang)} × {num(product.dimensions.h, t.lang)} cm</dd> : <dd>{t('tbd')}</dd>}</div>
          <div><dt>{t('availability')}</dt><dd><Stock p={product} />{product.leadTimeDays ? ` · ${t('leadTime')} ${num(product.leadTimeDays, t.lang)} ${t('days')}` : ''}</dd></div>
        </dl>
        <div className="reveal panel-desc">
          <p className={more ? '' : 'clamp'}>{pick(product.description, t.lang)}</p>
          {!more && <button type="button" className="link" onClick={() => setMore(true)}>…</button>}
        </div>
      </div>
      <div className="panel-actions">
        <button type="button" className={`btn primary ${justAdded ? 'done' : ''}`} onClick={onAdd}>
          <span className="btn-label">{justAdded ? <>{Icon.check}{t('added')}</> : t('addToCollection')}</span>
        </button>
        <Heart id={product.id} className="btn-heart" />
        <a className="btn ghost" href={href('product', product.slug)}>{t('fullDetails')}</a>
      </div>
    </aside>
  );
}
