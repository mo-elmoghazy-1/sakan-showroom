import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useT, pick } from '../../lib/i18n';
import { useCart, useUI, useFavs } from '../../store/ui';
import { useData } from '../../store/data';
import { href, go } from '../../lib/router';
import { Icon, Img, Price, Qty, Empty } from './bits';

// LuxuryHeader, CollectionDrawer (cart), Toast and the mobile menu.

export function Logo() {
  const s = useData(d => d.settings);
  return (
    <a href={href('home')} className="logo" aria-label={s?.brandName || 'Home'}>
      {s?.logoImage ? <img src={s.logoImage} alt={s.brandName} /> : <>
        <span className="logo-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 27V14L16 5l11 9v13" /><path d="M12 27v-7h8v7" /></svg></span>
        <span className="logo-word">{s?.logoText || 'SAKAN'}</span>
      </>}
    </a>
  );
}

export function LuxuryHeader({ variant }: { variant: 'overlay' | 'solid' }) {
  const t = useT();
  const count = useCart(s => s.lines.reduce((a, l) => a + l.qty, 0));
  const favs = useFavs(s => s.ids.length);
  const { setCartOpen, setLang, setMenuOpen, menuOpen } = useUI();
  const badge = useRef<HTMLSpanElement>(null);
  const prev = useRef(count);
  useEffect(() => { if (count > prev.current && badge.current) gsap.fromTo(badge.current, { scale: 1.8 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.5)' }); prev.current = count; }, [count]);
  return (
    <header className={`hdr ${variant}`}>
      <button type="button" className="icon-btn hdr-menu" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t('menu')}>{menuOpen ? Icon.close : Icon.menu}</button>
      <Logo />
      <nav className="hdr-nav" aria-label="Main">
        <a href={href('showroom')}>{t('showroom')}</a>
        <a href={href('collections')}>{t('collections')}</a>
        <a href={href('about')}>{t('about')}</a>
        <a href={href('contact')}>{t('contact')}</a>
      </nav>
      <div className="hdr-tools">
        <button type="button" className="lang" onClick={() => setLang(t.lang === 'ar' ? 'en' : 'ar')}>{t('language')}</button>
        <a className="icon-btn" href={href('search')} aria-label={t('search')}>{Icon.search}</a>
        <a className="icon-btn hide-sm" href={href('favorites')} aria-label={t('favorites')}>{Icon.heart}{favs > 0 && <span className="dotc">{favs}</span>}</a>
        <button type="button" className="icon-btn bag" onClick={() => setCartOpen(true)} aria-label={`${t('myCollection')} (${count})`}>
          {Icon.bag}<span ref={badge} className={`badge ${count ? '' : 'zero'}`}>{count}</span>
        </button>
      </div>
    </header>
  );
}

export function MobileMenu() {
  const t = useT(); const { menuOpen, setMenuOpen } = useUI(); const cats = useData(d => d.categories);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    if (menuOpen) gsap.fromTo(ref.current.querySelectorAll('a'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.5, ease: 'power3.out' });
  }, [menuOpen]);
  useEffect(() => { const c = () => setMenuOpen(false); window.addEventListener('hashchange', c); return () => window.removeEventListener('hashchange', c); }, [setMenuOpen]);
  return (
    <div ref={ref} className={`mmenu ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
      <nav className="mmenu-main">
        <a href={href('showroom')}>{t('showroom')}</a>
        <a href={href('collections')}>{t('collections')}</a>
        <a href={href('favorites')}>{t('favorites')}</a>
        <a href={href('orders')}>{t('orders')}</a>
        <a href={href('about')}>{t('about')}</a>
        <a href={href('contact')}>{t('contact')}</a>
      </nav>
      <nav className="mmenu-cats">{cats.map(c => <a key={c.slug} href={href('category', c.slug)}>{pick(c.name, t.lang)}</a>)}</nav>
    </div>
  );
}

export function useCartTotals() {
  const lines = useCart(s => s.lines); const products = useData(d => d.products); const settings = useData(d => d.settings);
  const rows = lines.map(l => {
    const p = products.find(x => x.id === l.productId);
    const size = p?.sizes?.find(s => s.id === l.sizeId);
    const unit = p ? p.price + (size?.priceDelta || 0) : 0;
    return { l, p, color: p?.colors.find(c => c.id === l.colorId), size, unit, total: unit * l.qty };
  }).filter(r => r.p);
  const subtotal = rows.reduce((a, r) => a + r.total, 0);
  const delivery = !settings || !rows.length ? 0 : subtotal >= settings.freeDeliveryOver ? 0 : settings.deliveryFee;
  return { rows, subtotal, delivery, total: subtotal + delivery };
}

export function CartLines({ compact }: { compact?: boolean }) {
  const t = useT(); const { setQty, remove } = useCart(); const { rows } = useCartTotals();
  return (
    <ul className={`cart-lines ${compact ? 'compact' : ''}`}>
      {rows.map(({ l, p, color, size, unit, total }) => (
        <li key={l.key} className="cart-line">
          <a href={href('product', p!.slug)} className="cl-img"><Img src={color?.images?.[0] || p!.images[0]} alt={p!.name} /></a>
          <div className="cl-body">
            <a href={href('product', p!.slug)} className="cl-name">{p!.name}</a>
            <span className="cl-var">{[pick(color?.name, t.lang), pick(size?.name, t.lang)].filter(Boolean).join(' · ')}</span>
            <span className="cl-unit"><Price value={unit} /></span>
            <div className="cl-row"><Qty value={l.qty} onChange={(n) => setQty(l.key, n)} /><button type="button" className="link" onClick={() => remove(l.key)}>{t('remove')}</button></div>
          </div>
          <Price value={total} className="cl-total" />
        </li>
      ))}
    </ul>
  );
}

export function Totals() {
  const t = useT(); const { subtotal, delivery, total } = useCartTotals();
  return (
    <dl className="totals">
      <div><dt>{t('subtotal')}</dt><dd><Price value={subtotal} /></dd></div>
      <div><dt>{t('deliveryFee')}</dt><dd>{delivery ? <Price value={delivery} /> : t('free')}</dd></div>
      <div className="grand"><dt>{t('total')}</dt><dd><Price value={total} /></dd></div>
      <p className="fine">{t('taxIncl')}</p>
    </dl>
  );
}

export function CollectionDrawer({ fromShowroom }: { fromShowroom: boolean }) {
  const t = useT(); const { cartOpen, setCartOpen } = useUI(); const { rows } = useCartTotals();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setCartOpen(false);
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [setCartOpen]);
  useEffect(() => { const c = () => setCartOpen(false); window.addEventListener('hashchange', c); return () => window.removeEventListener('hashchange', c); }, [setCartOpen]);
  useEffect(() => { if (cartOpen) panel.current?.focus(); }, [cartOpen]);
  return (
    <div className={`drawer-wrap ${cartOpen ? 'open' : ''}`} aria-hidden={!cartOpen}>
      <div className="drawer-scrim" onClick={() => setCartOpen(false)} />
      <div className="drawer" role="dialog" aria-label={t('myCollection')} tabIndex={-1} ref={panel}>
        <div className="drawer-head">
          <h2 className="caps">{t('myCollectionCaps')}</h2>
          <button type="button" className="icon-btn" onClick={() => setCartOpen(false)} aria-label={t('close')}>{Icon.close}</button>
        </div>
        {rows.length ? (
          <>
            <div className="drawer-body"><CartLines compact /></div>
            <div className="drawer-foot">
              <Totals />
              <a className="btn primary wide" href={href('checkout')}>{t('checkout')}</a>
              <div className="drawer-links">
                <a className="link" href={href('cart')}>{t('viewCollection')}</a>
                <button type="button" className="link" onClick={() => { setCartOpen(false); if (!fromShowroom) go('showroom'); }}>{t('backToApartment')}</button>
              </div>
            </div>
          </>
        ) : (
          <Empty title={t('emptyCollection')} text={t('emptyCollectionText')} action={<button type="button" className="btn ghost" onClick={() => { setCartOpen(false); go('showroom'); }}>{t('enterShowroom')}</button>} />
        )}
      </div>
    </div>
  );
}

export function Toast() {
  const toast = useUI(s => s.toast); const ref = useRef<HTMLDivElement>(null); const t = useT(); const setCartOpen = useUI(s => s.setCartOpen);
  useEffect(() => {
    if (!toast || !ref.current) return;
    const tl = gsap.timeline();
    tl.fromTo(ref.current, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }).to(ref.current, { y: 20, opacity: 0, duration: 0.4, delay: 2.6 });
    return () => { tl.kill(); };
  }, [toast?.id]);
  if (!toast) return null;
  return (
    <div ref={ref} className="toast" role="status" aria-live="polite">
      {toast.img && <Img src={toast.img} alt="" className="toast-img" />}
      <span>{toast.text}</span>
      <button type="button" className="link" onClick={() => setCartOpen(true)}>{t('viewCollection')}</button>
    </div>
  );
}
