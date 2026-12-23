import { useData } from '../../store/data';
import { useT, pick } from '../../lib/i18n';
import { href } from '../../lib/router';
import { Logo } from './Chrome';

export function Footer() {
  const t = useT(); const { categories, settings } = useData();
  return (
    <footer className="footer">
      <div className="wrap foot-grid">
        <div className="foot-brand"><Logo /><p>{pick(settings?.address, t.lang)}</p></div>
        <nav aria-label={t('categories')}><h3 className="label">{t('categories')}</h3>{categories.slice(0, 6).map(c => <a key={c.slug} href={href('category', c.slug)}>{pick(c.name, t.lang)}</a>)}</nav>
        <nav aria-label={t('collections')}><h3 className="label">&nbsp;</h3>{categories.slice(6).map(c => <a key={c.slug} href={href('category', c.slug)}>{pick(c.name, t.lang)}</a>)}</nav>
        <nav aria-label="Site"><h3 className="label">{settings?.brandName}</h3>
          <a href={href('showroom')}>{t('showroom')}</a><a href={href('orders')}>{t('orders')}</a><a href={href('about')}>{t('about')}</a><a href={href('contact')}>{t('contact')}</a><a href={href('admin')}>{t('admin')}</a>
        </nav>
      </div>
      <div className="wrap foot-base"><span>© {new Date().getFullYear()} {settings?.brandName}</span><span className="fine">{t('sampleNote')}</span></div>
    </footer>
  );
}
