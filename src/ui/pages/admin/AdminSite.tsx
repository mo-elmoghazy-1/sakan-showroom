import { useState } from 'react';
import type { SiteContent, Settings, L10n } from '../../../data/types';
import { ds, useData } from '../../../store/data';
import { useUI } from '../../../store/ui';
import { useA } from './adminText';

// Content management (homepage, banner, story, featured, testimonials) and store settings.
export default function AdminSite({ tab }: { tab: 'content' | 'settings' }) {
  return tab === 'content' ? <ContentForm /> : <SettingsForm />;
}

function Bi({ label, value, onChange, area }: { label: string; value: L10n; onChange: (v: L10n) => void; area?: boolean }) {
  const I = area ? 'textarea' : 'input';
  return (
    <div className="bi">
      <label className="field"><span>{label} (ع)</span><I dir="rtl" rows={area ? 4 : undefined} value={value.ar} onChange={(e: any) => onChange({ ...value, ar: e.target.value })} /></label>
      <label className="field"><span>{label} (EN)</span><I dir="ltr" rows={area ? 4 : undefined} value={value.en} onChange={(e: any) => onChange({ ...value, en: e.target.value })} /></label>
    </div>
  );
}

function SaveBar({ onSave, saved }: { onSave: () => void; saved: boolean }) {
  const a = useA();
  return <div className="savebar">{saved && <span className="fine ok">{a('saved')}</span>}<button className="btn primary" onClick={onSave}>{a('save')}</button></div>;
}

function ContentForm() {
  const a = useA(); const lang = useUI(s => s.lang); const products = useData(d => d.products);
  const [c, setC] = useState<SiteContent>(() => structuredClone(useData.getState().content!));
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => { setC(s => ({ ...s, [k]: v })); setSaved(false); };
  const save = async () => { await ds.admin.saveContent(c); await useData.getState().load(); setSaved(true); };
  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('content')}</h1><SaveBar onSave={save} saved={saved} /></header>
      <section className="adm-card"><Bi label={a('heroTitle')} value={c.heroTitle} onChange={v => set('heroTitle', v)} /><Bi label={a('heroText')} value={c.heroText} onChange={v => set('heroText', v)} /></section>
      <section className="adm-card"><h2>{a('banner')}</h2><label className="check"><input type="checkbox" checked={c.banner.on} onChange={e => set('banner', { ...c.banner, on: e.target.checked })} /> {a('visible')}</label><Bi label={a('banner')} value={c.banner.text} onChange={v => set('banner', { ...c.banner, text: v })} /></section>
      <section className="adm-card"><Bi label={a('story')} value={c.story} onChange={v => set('story', v)} area /></section>
      <section className="adm-card"><h2>{a('featured')}</h2>
        <div className="chip-row">{products.map(p => <button key={p.id} type="button" className={`chip ${c.featured.includes(p.id) ? 'on' : ''}`} onClick={() => set('featured', c.featured.includes(p.id) ? c.featured.filter(x => x !== p.id) : [...c.featured, p.id])}>{p.name}</button>)}</div></section>
      <section className="adm-card"><h2>{a('testimonials')}</h2><p className="fine">{a('testimonialsNote')}</p>
        {c.testimonials.map((t, i) => <div key={i} className="ed-row wide"><input value={t.name} placeholder={a('name')} onChange={e => set('testimonials', c.testimonials.map((x, k) => k === i ? { ...x, name: e.target.value } : x))} /><Bi label="" value={t.text} onChange={v => set('testimonials', c.testimonials.map((x, k) => k === i ? { ...x, text: v } : x))} /><button className="link" onClick={() => set('testimonials', c.testimonials.filter((_, k) => k !== i))}>{a('remove')}</button></div>)}
        <button className="link" onClick={() => set('testimonials', [...c.testimonials, { name: '', text: { ar: '', en: '' } }])}>+ {a('add')}</button></section>
      <span hidden>{lang}</span>
    </div>
  );
}

function SettingsForm() {
  const a = useA();
  const [s, setS] = useState<Settings>(() => structuredClone(useData.getState().settings!));
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => { setS(x => ({ ...x, [k]: v })); setSaved(false); };
  const save = async () => { await ds.admin.saveSettings(s); await useData.getState().load(); setSaved(true); };
  const logo = async (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => set('logoImage', String(r.result)); r.readAsDataURL(f); };
  return (
    <div className="adm-page">
      <header className="adm-head"><h1>{a('settings')}</h1><SaveBar onSave={save} saved={saved} /></header>
      <section className="adm-card grid2">
        <label className="field"><span>{a('brandName')}</span><input value={s.brandName} dir="ltr" onChange={e => { set('brandName', e.target.value); set('logoText', e.target.value.toUpperCase()); }} /></label>
        <label className="field"><span>{a('brandNameAr')}</span><input value={s.brandNameAr} dir="rtl" onChange={e => set('brandNameAr', e.target.value)} /></label>
        <label className="field"><span>{a('logo')}</span><input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" onChange={e => logo(e.target.files?.[0])} /></label>
        {s.logoImage && <div className="logo-prev"><img src={s.logoImage} alt="" /><button className="link" onClick={() => set('logoImage', undefined)}>{a('remove')}</button></div>}
        <label className="field"><span>{a('currency')}</span><input value={s.currency} disabled /></label>
      </section>
      <section className="adm-card grid2"><h2>{a('contact')}</h2>
        <label className="field"><span>{a('phone')}</span><input value={s.phone} dir="ltr" onChange={e => set('phone', e.target.value)} /></label>
        <label className="field"><span>{a('whatsapp')}</span><input value={s.whatsapp} dir="ltr" onChange={e => set('whatsapp', e.target.value)} /></label>
        <label className="field"><span>{a('email')}</span><input value={s.email} dir="ltr" onChange={e => set('email', e.target.value)} /></label>
        <Bi label={a('address')} value={s.address} onChange={v => set('address', v)} />
      </section>
      <section className="adm-card grid2"><h2>{a('delivery')} · {a('tax')}</h2>
        <label className="field"><span>{a('deliveryFee')}</span><input type="number" min={0} value={s.deliveryFee} onChange={e => set('deliveryFee', +e.target.value)} /></label>
        <label className="field"><span>{a('freeOver')}</span><input type="number" min={0} value={s.freeDeliveryOver} onChange={e => set('freeDeliveryOver', +e.target.value)} /></label>
        <Bi label={a('delivery')} value={s.deliveryNote} onChange={v => set('deliveryNote', v)} />
        <label className="field"><span>{a('taxRate')}</span><input type="number" min={0} max={100} value={Math.round(s.taxRate * 100)} onChange={e => set('taxRate', +e.target.value / 100)} /></label>
        <label className="check"><input type="checkbox" checked={s.taxIncluded} onChange={e => set('taxIncluded', e.target.checked)} /> {a('taxIncluded')}</label>
        <Bi label={a('warranty')} value={s.warranty} onChange={v => set('warranty', v)} />
      </section>
      <section className="adm-card"><h2>{a('payments')}</h2>
        <label className="check"><input type="checkbox" checked={s.payments.cod} onChange={e => set('payments', { ...s.payments, cod: e.target.checked })} /> COD</label>
        <label className="check"><input type="checkbox" checked={s.payments.bank} onChange={e => set('payments', { ...s.payments, bank: e.target.checked })} /> {a('bankDetails')}</label>
        <label className="field"><span>{a('bankDetails')}</span><textarea rows={3} value={s.payments.bankDetails} onChange={e => set('payments', { ...s.payments, bankDetails: e.target.value })} /></label>
        <label className="check off"><input type="checkbox" checked={false} disabled /> {a('onlineGateway')}</label>
        <p className="fine">{a('onlineNote')}</p>
      </section>
      <section className="adm-card grid2"><h2>{a('social')} · {a('seo')}</h2>
        <label className="field"><span>Instagram</span><input dir="ltr" value={s.social.instagram || ''} onChange={e => set('social', { ...s.social, instagram: e.target.value })} /></label>
        <label className="field"><span>Facebook</span><input dir="ltr" value={s.social.facebook || ''} onChange={e => set('social', { ...s.social, facebook: e.target.value })} /></label>
        <label className="field"><span>TikTok</span><input dir="ltr" value={s.social.tiktok || ''} onChange={e => set('social', { ...s.social, tiktok: e.target.value })} /></label>
        <label className="field"><span>{a('seoTitle')}</span><input value={s.seo.title} onChange={e => set('seo', { ...s.seo, title: e.target.value })} /></label>
        <label className="field full"><span>{a('seoDesc')}</span><textarea rows={2} value={s.seo.description} onChange={e => set('seo', { ...s.seo, description: e.target.value })} /></label>
      </section>
    </div>
  );
}
