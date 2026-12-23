import { lazy, Suspense, useEffect, useState } from 'react';
import type { ViewerApi } from '../../components/ShowroomViewer';
import type { Order } from '../../../data/types';
import { ds, useData } from '../../../store/data';
import { useUI } from '../../../store/ui';
import { DEMO_ADMIN } from '../../../data/local';
import { href, go } from '../../../lib/router';
import { money, num } from '../../../lib/i18n';
import { Logo } from '../../components/Chrome';
import { Img, Icon } from '../../components/bits';
import { LoadingScreen } from '../../components/LoadingScreen';
import { A, useA, ConfirmButton } from './adminText';
import { statusLabel } from '../Shop';
import './admin.css';

const Products = lazy(() => import('./AdminProducts'));
const OrdersMod = lazy(() => import('./AdminOrders'));
const Showroom = lazy(() => import('./AdminShowroom'));
const SiteMod = lazy(() => import('./AdminSite'));

// Admin dashboard shell: sign-in gate, sidebar, sections.
// Demo mode signs in against a local demo account (shown on the form) — it is a gate for the
// demonstration, not security. In production the Supabase data source enforces roles server-side.
export default function Admin({ section, viewerApi }: { section?: string; viewerApi: ViewerApi | null }) {
  const a = useA();
  const [session, setSession] = useState<{ email: string; role: string } | null | undefined>(undefined);
  useEffect(() => { ds.admin.session().then(setSession); }, []);
  if (session === undefined) return <LoadingScreen />;
  if (!session) return <SignIn onIn={() => ds.admin.session().then(setSession)} />;
  const sec = section || 'overview';
  const nav: [string, string][] = [['overview', a('overview')], ['products', a('products')], ['orders', a('orders')], ['customers', a('customers')], ['showroom', a('showroomEditor')], ['content', a('content')], ['settings', a('settings')]];
  return (
    <div className="adm">
      <aside className="adm-side">
        <Logo />
        <nav>{nav.map(([k, label]) => <a key={k} href={href('admin', k === 'overview' ? undefined : k)} className={k === sec ? 'on' : ''}>{label}</a>)}</nav>
        <div className="adm-side-foot">
          <span className="fine">{session.email}</span>
          {ds.kind === 'local' && <span className="adm-demo">{a('demoMode')}</span>}
          <a className="link" href={href('home')}>{a('viewSite')}</a>
          <button type="button" className="link" onClick={async () => { await ds.admin.signOut(); setSession(null); }}>{a('signOut')}</button>
        </div>
      </aside>
      <section className="adm-main">
        <Suspense fallback={<div className="adm-loading">…</div>}>
          {sec === 'overview' && <Overview />}
          {sec === 'products' && <Products />}
          {(sec === 'orders' || sec === 'customers') && <OrdersMod tab={sec} />}
          {sec === 'showroom' && <Showroom viewerApi={viewerApi} />}
          {(sec === 'content' || sec === 'settings') && <SiteMod tab={sec} />}
        </Suspense>
      </section>
    </div>
  );
}

function SignIn({ onIn }: { onIn: () => void }) {
  const a = useA(); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const r = await ds.admin.signIn(email, pw); setBusy(false); if (r.ok) onIn(); else setErr(a('badLogin')); };
  return (
    <div className="adm-login">
      <form onSubmit={submit} className="adm-card">
        <Logo />
        <h1>{a('signIn')}</h1>
        <label className="field"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} dir="ltr" required /></label>
        <label className="field"><span>{a('password')}</span><input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} dir="ltr" required /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary wide" disabled={busy}>{a('signIn')}</button>
        {ds.kind === 'local' && <div className="adm-note"><strong>{a('demoMode')}</strong><p>{a('demoLoginNote')}</p><code dir="ltr">{DEMO_ADMIN.email} · {DEMO_ADMIN.password}</code>
          <button type="button" className="link" onClick={() => { setEmail(DEMO_ADMIN.email); setPw(DEMO_ADMIN.password); }}>{a('fillDemo')}</button></div>}
        <a className="link" href={href('home')}>← {a('viewSite')}</a>
      </form>
    </div>
  );
}

function Overview() {
  const a = useA(); const lang = useUI(s => s.lang); const products = useData(d => d.products);
  const [orders, setOrders] = useState<Order[]>([]);
  const [all, setAll] = useState(products);
  useEffect(() => { ds.admin.listOrders().then(setOrders); ds.listProducts({ includeHidden: true }).then(setAll); }, []);
  const live = orders.filter(o => o.status !== 'cancelled');
  const revenue = live.filter(o => o.paymentStatus === 'paid' || o.status === 'delivered').reduce((s, o) => s + o.total, 0);
  const sales = live.reduce((s, o) => s + o.total, 0);
  const pending = orders.filter(o => o.status === 'pending').length;
  const completed = orders.filter(o => o.status === 'delivered').length;
  const best = Object.entries(live.flatMap(o => o.lines).reduce<Record<string, number>>((m, l) => { m[l.productId] = (m[l.productId] || 0) + l.qty; return m; }, {})).sort((x, y) => y[1] - x[1]).slice(0, 5);
  const low = all.filter(p => p.stock <= 2).sort((x, y) => x.stock - y.stock).slice(0, 6);
  const activity = orders.flatMap(o => o.history.map(h => ({ ...h, o }))).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 8);
  const max = Math.max(1, ...best.map(b => b[1]));
  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('overview')}</h1><button className="btn ghost" onClick={() => go('admin', 'orders')}>{a('orders')} →</button></header>
      {!orders.length && <p className="adm-hint">{a('noOrdersYet')}</p>}
      <div className="kpis">
        <div className="kpi"><span>{a('totalSales')}</span><strong>{money(sales, lang)}</strong></div>
        <div className="kpi"><span>{a('revenue')}</span><strong>{money(revenue, lang)}</strong><em>{a('revenueNote')}</em></div>
        <div className="kpi"><span>{a('totalOrders')}</span><strong>{num(orders.length, lang)}</strong></div>
        <div className="kpi"><span>{a('pending')}</span><strong className={pending ? 'warn' : ''}>{num(pending, lang)}</strong></div>
        <div className="kpi"><span>{a('completed')}</span><strong>{num(completed, lang)}</strong></div>
      </div>
      <div className="adm-cols">
        <section className="adm-card"><h2>{a('bestSellers')}</h2>
          {best.length ? <ul className="bars">{best.map(([id, q]) => { const p = all.find(x => x.id === id); return <li key={id}><span>{p?.name || id}</span><i style={{ width: `${(q / max) * 100}%` }} /><b>{num(q, lang)}</b></li>; })}</ul> : <p className="fine">{a('nothingYet')}</p>}
        </section>
        <section className="adm-card"><h2>{a('lowStock')}</h2>
          <ul className="mini-list">{low.map(p => <li key={p.id}><Img src={p.images[0]} alt="" /><span>{p.name}</span><b className={p.stock === 0 ? 'bad' : 'warn'}>{num(p.stock, lang)}</b></li>)}</ul>
        </section>
        <section className="adm-card"><h2>{a('recent')}</h2>
          {activity.length ? <ul className="mini-list act">{activity.map((h, i) => <li key={i}><span dir="ltr">{h.o.number}</span><span>{h.status === 'note' ? h.text : h.status === 'payment' ? `${a('payment')}: ${h.text}` : statusLabel(h.status, lang)}</span><time>{new Date(h.at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })}</time></li>)}</ul> : <p className="fine">{a('nothingYet')}</p>}
        </section>
      </div>
      {ds.kind === 'local' && <section className="adm-card"><h2>{a('demoData')}</h2><p className="fine">{a('demoDataNote')}</p>
        <ConfirmButton label={a('resetDemo')} confirm={a('resetConfirm')} onConfirm={async () => { await ds.admin.resetDemo(); await useData.getState().load(); location.reload(); }} /></section>}
      <p className="fine">{Icon.door} <a className="link" href={href('admin', 'showroom')}>{a('showroomEditor')}</a></p>
    </div>
  );
}
export { A };
