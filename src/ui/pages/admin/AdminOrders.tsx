import { useEffect, useMemo, useState } from 'react';
import type { Order, OrderStatus, PaymentStatus, Customer } from '../../../data/types';
import { ds } from '../../../store/data';
import { useUI } from '../../../store/ui';
import { money, num } from '../../../lib/i18n';
import { statusLabel } from '../Shop';
import { Icon } from '../../components/bits';
import { useA } from './adminText';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'in_production', 'out_for_delivery', 'delivered', 'cancelled'];
const PAY: PaymentStatus[] = ['unpaid', 'awaiting_transfer', 'paid', 'refunded'];
const PAY_L: Record<PaymentStatus, [string, string]> = { unpaid: ['لم يُدفع', 'Unpaid'], awaiting_transfer: ['في انتظار التحويل', 'Awaiting transfer'], paid: ['مدفوع', 'Paid'], refunded: ['مسترد', 'Refunded'] };
const fmtDate = (s: string, lang: string) => new Date(s).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminOrders({ tab }: { tab: 'orders' | 'customers' }) {
  return tab === 'orders' ? <Orders /> : <Customers />;
}

function Orders() {
  const a = useA(); const lang = useUI(s => s.lang);
  const [list, setList] = useState<Order[]>([]); const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [open, setOpen] = useState<Order | null>(null);
  const reload = () => ds.admin.listOrders().then(setList);
  useEffect(() => { reload(); }, []);
  const shown = useMemo(() => list.filter(o => (!st || o.status === st) && (!q || [o.number, o.customer.name, o.customer.phone, o.customer.city].join(' ').toLowerCase().includes(q.toLowerCase()))), [list, q, st]);
  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('orders')} <small>{num(list.length, lang)}</small></h1></header>
      <div className="adm-bar"><input type="search" placeholder={a('search')} value={q} onChange={e => setQ(e.target.value)} />
        <select value={st} onChange={e => setSt(e.target.value)}><option value="">{a('all')}</option>{STATUSES.map(s => <option key={s} value={s}>{statusLabel(s, lang)}</option>)}</select></div>
      {!list.length && <p className="adm-hint">{a('noOrdersYet')}</p>}
      <div className="scroll"><table className="adm-table">
        <thead><tr><th>#</th><th>{a('date')}</th><th>{a('customer')}</th><th>{a('total')}</th><th>{a('payment')}</th><th>{a('status')}</th><th /></tr></thead>
        <tbody>{shown.map(o => <tr key={o.id} onClick={() => setOpen(o)} className="click">
          <td dir="ltr"><strong>{o.number}</strong></td><td>{fmtDate(o.createdAt, lang)}</td><td>{o.customer.name}<span className="fine" dir="ltr">{o.customer.phone}</span></td>
          <td>{money(o.total, lang)}</td><td>{PAY_L[o.paymentStatus][lang === 'ar' ? 0 : 1]}</td><td><span className={`pill s-${o.status}`}>{statusLabel(o.status, lang)}</span></td><td><button className="link">{a('edit')}</button></td></tr>)}</tbody>
      </table></div>
      {open && <OrderSheet o={open} onClose={() => setOpen(null)} onChange={(o) => { setOpen(o); reload(); }} />}
    </div>
  );
}

function OrderSheet({ o, onClose, onChange }: { o: Order; onClose: () => void; onChange: (o: Order) => void }) {
  const a = useA(); const lang = useUI(s => s.lang); const [note, setNote] = useState(''); const [notes, setNotes] = useState(o.internalNotes || '');
  const upd = async (patch: Parameters<typeof ds.admin.updateOrder>[1], n?: string) => onChange(await ds.admin.updateOrder(o.id, patch, n));
  return (
    <div className="modal" role="dialog" aria-label={o.number}>
      <div className="modal-scrim" onClick={onClose} />
      <div className="modal-box wide">
        <div className="drawer-head"><h2 dir="ltr">{o.number}</h2><button className="icon-btn" onClick={onClose} aria-label={a('close')}>{Icon.close}</button></div>
        <div className="sheet-grid">
          <section>
            <h3 className="label">{a('customer')}</h3>
            <dl className="spec"><div><dt>{a('name')}</dt><dd>{o.customer.name}</dd></div><div><dt>{a('phone')}</dt><dd dir="ltr">{o.customer.phone}</dd></div>{o.customer.email && <div><dt>{a('email')}</dt><dd dir="ltr">{o.customer.email}</dd></div>}<div><dt>{a('city')}</dt><dd>{o.customer.city}</dd></div><div><dt>{a('address')}</dt><dd>{o.customer.address}</dd></div>{o.notes && <div><dt>{a('notes')}</dt><dd>{o.notes}</dd></div>}</dl>
            <h3 className="label">{a('items')}</h3>
            <ul className="done-lines">{o.lines.map((l, i) => <li key={i}><span>{l.name} {l.colorName ? `· ${l.colorName}` : ''} {l.sizeName ? `· ${l.sizeName}` : ''} × {num(l.qty, lang)}</span><span>{money(l.total, lang)}</span></li>)}
              <li><span>{a('delivery')}</span><span>{money(o.delivery, lang)}</span></li><li className="grand"><span>{a('total')}</span><span>{money(o.total, lang)}</span></li></ul>
          </section>
          <section>
            <label className="field"><span>{a('status')}</span><select value={o.status} onChange={e => upd({ status: e.target.value as OrderStatus })}>{STATUSES.map(s => <option key={s} value={s}>{statusLabel(s, lang)}</option>)}</select></label>
            <label className="field"><span>{a('paymentStatus')} · {o.payment.toUpperCase()}</span><select value={o.paymentStatus} onChange={e => upd({ paymentStatus: e.target.value as PaymentStatus })}>{PAY.map(s => <option key={s} value={s}>{PAY_L[s][lang === 'ar' ? 0 : 1]}</option>)}</select></label>
            <label className="field"><span>{a('internalNotes')}</span><textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} onBlur={() => notes !== (o.internalNotes || '') && upd({ internalNotes: notes })} /></label>
            <div className="inline-form"><input value={note} onChange={e => setNote(e.target.value)} placeholder={a('addNote')} /><button className="btn ghost" disabled={!note.trim()} onClick={() => { upd({}, note); setNote(''); }}>{a('add')}</button></div>
            <h3 className="label">{a('history')}</h3>
            <ol className="timeline">{o.history.slice().reverse().map((h, i) => <li key={i}><time>{fmtDate(h.at, lang)}</time><span>{h.status === 'note' ? h.text : h.status === 'payment' ? `${a('payment')}: ${PAY_L[h.text as PaymentStatus]?.[lang === 'ar' ? 0 : 1] || h.text}` : statusLabel(h.status, lang)}</span></li>)}</ol>
          </section>
        </div>
      </div>
    </div>
  );
}

function Customers() {
  const a = useA(); const lang = useUI(s => s.lang);
  const [list, setList] = useState<Customer[]>([]); const [orders, setOrders] = useState<Order[]>([]); const [q, setQ] = useState(''); const [open, setOpen] = useState<Customer | null>(null);
  useEffect(() => { ds.admin.listCustomers().then(setList); ds.admin.listOrders().then(setOrders); }, []);
  const shown = list.filter(c => !q || [c.name, c.phone, c.city].join(' ').toLowerCase().includes(q.toLowerCase()));
  const spent = (c: Customer) => orders.filter(o => c.orders.includes(o.id) && o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('customers')} <small>{num(list.length, lang)}</small></h1></header>
      <div className="adm-bar"><input type="search" placeholder={a('search')} value={q} onChange={e => setQ(e.target.value)} /></div>
      {!list.length && <p className="adm-hint">{a('noOrdersYet')}</p>}
      <div className="scroll"><table className="adm-table">
        <thead><tr><th>{a('name')}</th><th>{a('phone')}</th><th>{a('city')}</th><th>{a('orders')}</th><th>{a('total')}</th></tr></thead>
        <tbody>{shown.map(c => <tr key={c.id} className="click" onClick={() => setOpen(c)}><td>{c.name}</td><td dir="ltr">{c.phone}</td><td>{c.city}</td><td>{num(c.orders.length, lang)}</td><td>{money(spent(c), lang)}</td></tr>)}</tbody>
      </table></div>
      {open && (
        <div className="modal" role="dialog" aria-label={open.name}><div className="modal-scrim" onClick={() => setOpen(null)} />
          <div className="modal-box">
            <div className="drawer-head"><h2>{open.name}</h2><button className="icon-btn" onClick={() => setOpen(null)} aria-label={a('close')}>{Icon.close}</button></div>
            <dl className="spec"><div><dt>{a('phone')}</dt><dd dir="ltr">{open.phone}</dd></div>{open.email && <div><dt>{a('email')}</dt><dd dir="ltr">{open.email}</dd></div>}<div><dt>{a('address')}</dt><dd>{open.city} · {open.address}</dd></div></dl>
            <h3 className="label">{a('orders')}</h3>
            <ul className="done-lines">{orders.filter(o => open.orders.includes(o.id)).map(o => <li key={o.id}><span dir="ltr">{o.number}</span><span className={`pill s-${o.status}`}>{statusLabel(o.status, lang)}</span><span>{money(o.total, lang)}</span></li>)}</ul>
            <label className="field"><span>{a('notes')}</span><textarea rows={3} defaultValue={open.notes} onBlur={async e => { const c = { ...open, notes: e.target.value }; await ds.admin.saveCustomer(c); setList(l => l.map(x => x.id === c.id ? c : x)); }} /></label>
          </div></div>
      )}
    </div>
  );
}
