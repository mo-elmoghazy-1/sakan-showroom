import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Order, PaymentMethod } from '../../data/types';
import { useData, ds } from '../../store/data';
import { useCart, useFavs, useUI } from '../../store/ui';
import { useT, pick, num, money } from '../../lib/i18n';
import { href, go } from '../../lib/router';
import { Img, Price, Heart, SampleTag, Stock, ProductCard, Empty, Qty, Icon } from '../components/bits';
import { ProductGallery } from '../components/ProductGallery';
import { CartLines, Totals, useCartTotals } from '../components/Chrome';
import { Footer } from '../components/Footer';

// ---------------------------------------------------------------- product details page
export function ProductPage({ slug }: { slug?: string }) {
  const t = useT();
  const { bySlug, products, settings, showroom } = useData();
  const p = slug ? bySlug(slug) : undefined;
  const add = useCart(s => s.add); const showToast = useUI(s => s.showToast);
  const [colorId, setColorId] = useState<string | undefined>();
  const [size, setSize] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { setColorId(p?.colors[0]?.id); setSize(p?.sizes?.find(s => !s.priceDelta)?.id || p?.sizes?.[0]?.id); setQty(1); window.scrollTo(0, 0); }, [p?.id]);
  useEffect(() => { if (root.current) gsap.fromTo(root.current.querySelectorAll('.reveal'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out' }); }, [p?.id]);
  if (!p) return <NotFound />;
  const color = p.colors.find(c => c.id === colorId) || p.colors[0];
  const images = !color.images?.length ? p.images : color.images.length > 1 ? color.images : [...color.images, ...p.images.slice(1)];
  const price = p.price + (p.sizes?.find(s => s.id === size)?.priceDelta || 0);
  const inScene = showroom?.scenes.find(s => s.hotspots.some(h => h.productId === p.id));
  const related = products.filter(x => x.id !== p.id && x.visible && !x.archived && (x.category === p.category || inScene?.hotspots.some(h => h.productId === x.id))).slice(0, 4);
  const onAdd = () => { add({ productId: p.id, colorId: color.id, sizeId: size }, qty); setAdded(true); setTimeout(() => setAdded(false), 1800); showToast(`${p.name} — ${t('added')}`, color.images?.[0] || p.images[0]); };
  return (
    <div className="page product" ref={root}>
      <div className="wrap pdp">
        <div className="pdp-media reveal"><ProductGallery images={images} name={p.name} /></div>
        <div className="pdp-info">
          <p className="crumbs reveal"><a href={href('collections')}>{t('collections')}</a> / <a href={href('category', p.category)}>{pick(useData.getState().categories.find(c => c.slug === p.category)?.name, t.lang)}</a></p>
          <div className="reveal"><SampleTag /></div>
          <h1 className="display reveal">{p.name}</h1>
          <p className="lead reveal">{pick(p.short, t.lang)}</p>
          <div className="pdp-price reveal"><Price value={price} /><Stock p={p} /></div>
          <div className="reveal">
            <h3 className="label">{t('colors')} <span>{pick(color.name, t.lang)}</span></h3>
            <div className="swatch-row">{p.colors.map(c => <button key={c.id} type="button" className={`swatch ${c.id === color.id ? 'on' : ''}`} style={{ ['--sw' as string]: c.swatch }} aria-pressed={c.id === color.id} onClick={() => setColorId(c.id)} title={pick(c.name, t.lang)}><span className="sr">{pick(c.name, t.lang)}</span></button>)}</div>
          </div>
          {p.sizes && <div className="reveal"><h3 className="label">{t('sizes')}</h3><div className="chip-row">{p.sizes.map(s => <button key={s.id} type="button" className={`chip ${s.id === size ? 'on' : ''}`} onClick={() => setSize(s.id)}>{pick(s.name, t.lang)}</button>)}</div></div>}
          <div className="pdp-buy reveal">
            <Qty value={qty} onChange={setQty} />
            <button type="button" className={`btn primary lg ${added ? 'done' : ''}`} onClick={onAdd}>{added ? <>{Icon.check} {t('added')}</> : t('addToCollection')}</button>
            <Heart id={p.id} className="btn-heart" />
          </div>
          {inScene && <a className="btn ghost wide reveal" href={href('showroom', inScene.room)} onClick={() => { try { sessionStorage.setItem('sk-focus', p.id); } catch { /* */ } }}>{Icon.image} {t('seeInRoom')}</a>}
          <div className="pdp-acc reveal">
            <details open><summary>{t('description')}</summary><p>{pick(p.description, t.lang)}</p></details>
            <details open><summary>{t('materials')} · {t('dimensions')}</summary>
              <dl className="spec"><div><dt>{t('materials')}</dt><dd>{p.materials.length ? p.materials.map(m => pick(m, t.lang)).join(' · ') : t('tbd')}</dd></div>
                <div><dt>{t('dimensions')}</dt>{p.dimensions.w ? <dd dir="ltr">W {p.dimensions.w} × D {p.dimensions.d} × H {p.dimensions.h} cm</dd> : <dd>{t('tbd')}</dd>}</div>
                <div><dt>{t('availability')}</dt><dd><Stock p={p} />{p.leadTimeDays ? ` · ${t('leadTime')} ${num(p.leadTimeDays, t.lang)} ${t('days')}` : ''}</dd></div></dl></details>
            <details><summary>{t('delivery')}</summary><p>{pick(settings?.deliveryNote, t.lang)} {settings && settings.freeDeliveryOver ? `${t('free')} ≥ ${money(settings.freeDeliveryOver, t.lang)}` : ''}</p></details>
            <details><summary>{t('warranty')}</summary><p>{pick(settings?.warranty, t.lang)}</p></details>
          </div>
        </div>
      </div>
      {related.length > 0 && <section className="wrap related"><h2 className="display sm">{t('related')}</h2><div className="grid">{related.map((r, i) => <ProductCard key={r.id} p={r} index={i} />)}</div></section>}
      <Footer />
    </div>
  );
}

// ---------------------------------------------------------------- favorites
export function Favorites() {
  const t = useT(); const ids = useFavs(s => s.ids); const products = useData(d => d.products);
  const list = ids.map(id => products.find(p => p.id === id)).filter(Boolean) as typeof products;
  return (
    <div className="page"><div className="wrap">
      <h1 className="display">{t('favorites')}</h1>
      {list.length ? <div className="grid">{list.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}</div>
        : <Empty title={t('emptyFav')} text={t('emptyFavText')} action={<a className="btn ghost" href={href('showroom')}>{t('enterShowroom')}</a>} />}
    </div><Footer /></div>
  );
}

// ---------------------------------------------------------------- cart page
export function CartPage() {
  const t = useT(); const { rows } = useCartTotals();
  return (
    <div className="page"><div className="wrap">
      <h1 className="display caps">{t('myCollectionCaps')}</h1>
      {rows.length ? (
        <div className="cart-page">
          <CartLines />
          <aside className="summary"><Totals /><a className="btn primary wide lg" href={href('checkout')}>{t('checkout')}</a>
            <div className="drawer-links"><a className="link" href={href('collections')}>{t('continueShopping')}</a><a className="link" href={href('showroom')}>{t('backToApartment')}</a></div></aside>
        </div>
      ) : <Empty title={t('emptyCollection')} text={t('emptyCollectionText')} action={<a className="btn ghost" href={href('showroom')}>{t('enterShowroom')}</a>} />}
    </div><Footer /></div>
  );
}

// ---------------------------------------------------------------- checkout
const CITIES = [['القاهرة', 'Cairo'], ['الجيزة', 'Giza'], ['الإسكندرية', 'Alexandria'], ['القاهرة الجديدة', 'New Cairo'], ['الشيخ زايد', 'Sheikh Zayed'], ['٦ أكتوبر', '6th of October'], ['العين السخنة', 'Ain Sokhna'], ['الساحل الشمالي', 'North Coast'], ['محافظة أخرى', 'Other governorate']];
export function Checkout() {
  const t = useT(); const settings = useData(d => d.settings); const lines = useCart(s => s.lines); const clear = useCart(s => s.clear);
  const { rows } = useCartTotals();
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', city: '', notes: '' });
  const [pay, setPay] = useState<PaymentMethod>('cod');
  const [errs, setErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [fail, setFail] = useState('');
  useEffect(() => { try { const d = sessionStorage.getItem('sk-co'); if (d) setF(JSON.parse(d)); } catch { /* */ } }, []);
  useEffect(() => { try { sessionStorage.setItem('sk-co', JSON.stringify(f)); } catch { /* */ } }, [f]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF(s => ({ ...s, [k]: e.target.value }));
  const validate = () => {
    const e: string[] = [];
    if (f.name.trim().length < 3) e.push('name');
    if (!/^(\+?20)?0?1[0125]\d{8}$/.test(f.phone.replace(/[\s-]/g, ''))) e.push('phone');
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.push('email');
    if (f.address.trim().length < 8) e.push('address');
    if (!f.city) e.push('city');
    return e;
  };
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault(); setFail('');
    const e = validate(); setErrs(e); if (e.length) { document.getElementById(`co-${e[0]}`)?.focus(); return; }
    setBusy(true);
    try {
      const o = await ds.createOrder({ customer: { name: f.name, phone: f.phone, email: f.email || undefined, address: f.address, city: f.city }, notes: f.notes, lines: lines.map(l => ({ productId: l.productId, colorId: l.colorId, sizeId: l.sizeId, qty: l.qty })), payment: pay });
      setDone(o); clear(); try { sessionStorage.removeItem('sk-co'); } catch { /* */ }
      await useData.getState().load();
      window.scrollTo({ top: 0 });
    } catch (err) { const fields = (err as { fields?: string[] }).fields; if (fields?.length) setErrs(fields); setFail(t('error')); }
    finally { setBusy(false); }
  };
  if (done) return <OrderDone o={done} />;
  if (!rows.length) return <div className="page"><div className="wrap"><Empty title={t('emptyCollection')} text={t('emptyCollectionText')} action={<a className="btn ghost" href={href('showroom')}>{t('enterShowroom')}</a>} /></div></div>;
  const err = (k: string) => errs.includes(k);
  const pm = settings?.payments;
  return (
    <div className="page"><div className="wrap">
      <h1 className="display">{t('checkout')}</h1>
      <form className="checkout" onSubmit={submit} noValidate>
        <section className="co-form">
          <h2 className="label">{t('yourDetails')}</h2>
          <Field id="co-name" label={t('name')} error={err('name') ? t('required') : ''}><input id="co-name" autoComplete="name" value={f.name} onChange={set('name')} required /></Field>
          <Field id="co-phone" label={t('phone')} error={err('phone') ? t('invalidPhone') : ''}><input id="co-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={f.phone} onChange={set('phone')} placeholder="01xxxxxxxxx" required /></Field>
          <Field id="co-email" label={t('email')} error={err('email') ? t('required') : ''}><input id="co-email" type="email" autoComplete="email" dir="ltr" value={f.email} onChange={set('email')} /></Field>
          <Field id="co-city" label={t('city')} error={err('city') ? t('required') : ''}><select id="co-city" value={f.city} onChange={set('city')} required><option value="" />{CITIES.map(c => <option key={c[1]} value={c[1]}>{t.lang === 'ar' ? c[0] : c[1]}</option>)}</select></Field>
          <Field id="co-address" label={t('address')} error={err('address') ? t('required') : ''}><textarea id="co-address" autoComplete="street-address" rows={2} value={f.address} onChange={set('address')} required /></Field>
          <Field id="co-notes" label={t('notes')}><textarea id="co-notes" rows={2} value={f.notes} onChange={set('notes')} /></Field>
          <h2 className="label">{t('payment')}</h2>
          <div className="pay-opts" role="radiogroup">
            {pm?.cod && <label className={`pay ${pay === 'cod' ? 'on' : ''}`}><input type="radio" name="pay" checked={pay === 'cod'} onChange={() => setPay('cod')} /><strong>{t('cod')}</strong><span>{t('codNote')}</span></label>}
            {pm?.bank && <label className={`pay ${pay === 'bank' ? 'on' : ''}`}><input type="radio" name="pay" checked={pay === 'bank'} onChange={() => setPay('bank')} /><strong>{t('bank')}</strong><span>{t('bankNote')}</span></label>}
            <label className={`pay off`} aria-disabled="true"><input type="radio" name="pay" disabled /><strong>{t('online')}</strong><span>{pm?.online ? pm.onlineProvider : t('onlineOff')}</span></label>
          </div>
          {err('payment') && <p className="err">{t('error')}</p>}
        </section>
        <aside className="summary">
          <h2 className="label">{t('orderSummary')}</h2>
          <CartLines compact />
          <Totals />
          <button type="submit" className="btn primary wide lg" disabled={busy}>{busy ? t('placing') : t('placeOrder')}</button>
          {fail && <p className="err" role="alert">{fail}</p>}
          {ds.kind === 'local' && <p className="fine">{t('demoOrder')}</p>}
        </aside>
      </form>
    </div><Footer /></div>
  );
}
function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return <div className={`field ${error ? 'bad' : ''}`}><label htmlFor={id}>{label}</label>{children}{error && <span className="err" id={`${id}-e`}>{error}</span>}</div>;
}
function OrderDone({ o }: { o: Order }) {
  const t = useT(); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) gsap.fromTo(ref.current.querySelectorAll('.reveal'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out' }); }, []);
  return (
    <div className="page"><div className="wrap done" ref={ref}>
      <svg className="done-mark reveal" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" /><path d="m21 33 8 8 15-17" /></svg>
      <h1 className="display reveal">{t('orderPlaced')}</h1>
      <p className="reveal lead">{t('orderNumber')}: <strong dir="ltr">{o.number}</strong></p>
      <p className="reveal">{t('orderNext')}</p>
      <ul className="done-lines reveal">{o.lines.map(l => <li key={l.productId + l.colorId + l.sizeId}><span>{l.name} × {num(l.qty, t.lang)}</span><Price value={l.total} /></li>)}<li className="grand"><span>{t('total')}</span><Price value={o.total} /></li></ul>
      {o.demo && <p className="fine reveal">{t('demoOrder')}</p>}
      <div className="hero-ctas reveal"><a className="btn primary" href={href('orders')}>{t('findOrders')}</a><a className="btn ghost" href={href('showroom')}>{t('backToApartment')}</a></div>
    </div></div>
  );
}

// ---------------------------------------------------------------- orders lookup
const STATUS: Record<string, [string, string]> = { pending: ['قيد المراجعة', 'Pending'], confirmed: ['اتأكد', 'Confirmed'], in_production: ['في التصنيع', 'In production'], out_for_delivery: ['في الطريق', 'Out for delivery'], delivered: ['اتسلم', 'Delivered'], cancelled: ['اتلغى', 'Cancelled'] };
export const statusLabel = (s: string, lang: 'ar' | 'en') => STATUS[s]?.[lang === 'ar' ? 0 : 1] || s;
export function Orders() {
  const t = useT(); const [phone, setPhone] = useState(''); const [list, setList] = useState<Order[] | null>(null); const [busy, setBusy] = useState(false);
  const find = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setList(await ds.findOrders(phone)); setBusy(false); };
  return (
    <div className="page"><div className="wrap narrow">
      <h1 className="display">{t('findOrders')}</h1><p className="lead">{t('findOrdersText')}</p>
      <form className="inline-form" onSubmit={find}><input type="tel" dir="ltr" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01xxxxxxxxx" aria-label={t('phone')} required /><button className="btn primary" disabled={busy}>{t('find')}</button></form>
      {list && (list.length ? <ul className="order-list">{list.map(o => (
        <li key={o.id} className="order-card"><div><strong dir="ltr">{o.number}</strong><span>{new Date(o.createdAt).toLocaleDateString(t.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' })}</span></div>
          <span className={`pill s-${o.status}`}>{statusLabel(o.status, t.lang)}</span><Price value={o.total} /></li>))}</ul>
        : <Empty title={t('noResults')} text={t('findOrdersText')} />)}
    </div><Footer /></div>
  );
}

// ---------------------------------------------------------------- about / contact / 404
export function About() {
  const t = useT(); const { content, settings } = useData();
  return (
    <div className="page"><div className="wrap narrow about">
      <h1 className="display">{settings?.brandName} <span className="ar-name">{settings?.brandNameAr}</span></h1>
      <p className="lead big">{pick(content?.story, t.lang)}</p>
      <div className="about-img"><Img src="photos/scene-living.webp" alt="" sizes="(max-width: 900px) 100vw, 900px" /></div>
      <p>{pick(settings?.warranty, t.lang)}</p><p>{pick(settings?.deliveryNote, t.lang)}</p>
      <a className="btn primary" href={href('showroom')}>{t('enterShowroom')}</a>
    </div><Footer /></div>
  );
}
export function Contact() {
  const t = useT(); const s = useData(d => d.settings);
  const items = [[t('phone'), s?.phone], ['WhatsApp', s?.whatsapp], ['Email', s?.email]].filter(([, v]) => v) as [string, string][];
  return (
    <div className="page"><div className="wrap narrow">
      <h1 className="display">{t('contact')}</h1>
      <p className="lead">{pick(s?.address, t.lang)}</p>
      {items.length ? <dl className="spec big">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd dir="ltr">{v}</dd></div>)}</dl>
        : <p className="fine">{t.lang === 'ar' ? 'بيانات التواصل بتتضاف من لوحة التحكم > الإعدادات.' : 'Contact details are added in Admin > Settings.'}</p>}
    </div><Footer /></div>
  );
}
export function NotFound() {
  const t = useT();
  return <div className="page"><div className="wrap"><Empty title={t('notFound')} text="" action={<button className="btn ghost" onClick={() => go('home')}>{t('goHome')}</button>} /></div></div>;
}
