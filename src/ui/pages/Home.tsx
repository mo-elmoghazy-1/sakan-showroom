import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ViewerApi } from '../components/ShowroomViewer';
import { useData } from '../../store/data';
import { useUI } from '../../store/ui';
import { useT, pick } from '../../lib/i18n';
import { href, go } from '../../lib/router';
import { Img, ProductCard } from '../components/bits';
import { Footer } from '../components/Footer';
import { prefersReducedMotion } from '../../lib/motion';

gsap.registerPlugin(ScrollTrigger);

// CinematicHero + scroll-told editorial sections.
export function Home({ api, onHeroVisible }: { api: ViewerApi | null; onHeroVisible: (v: boolean) => void }) {
  const t = useT();
  const { content, products, showroom } = useData();
  const { introSeen, setIntroSeen } = useUI();
  const [phase, setPhase] = useState<'logo' | 'enter' | 'ready'>(introSeen ? 'ready' : 'logo');
  const hero = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  // ---- opening sequence: dark → logo → apartment fades in, camera enters → headline → CTAs
  useEffect(() => {
    if (!api || started.current) return;
    started.current = true;
    const reduce = prefersReducedMotion();
    if (introSeen || reduce) { setPhase('ready'); api.playIntro(); if (reduce) api.skipIntro(); return; }
    const tl = gsap.timeline();
    tl.fromTo('.intro-mark path', { strokeDashoffset: 120 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', stagger: 0.15 })
      .fromTo('.intro-word span', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'power3.out' }, 0.5)
      .to('.intro-logo', { opacity: 0, y: -10, duration: 0.6, ease: 'power2.in' }, 2.1)
      .add(() => { setPhase('enter'); api.playIntro(() => { setPhase('ready'); setIntroSeen(); }); }, 2.3)
      .to(curtain.current, { opacity: 0, duration: 1.4, ease: 'power2.inOut' }, 2.3);
    return () => { tl.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  const skip = () => { gsap.killTweensOf('.intro-mark path, .intro-word span, .intro-logo'); if (curtain.current) curtain.current.style.opacity = '0'; api?.skipIntro(); setPhase('ready'); setIntroSeen(); };

  // headline reveal once the camera settles
  useEffect(() => {
    if (phase !== 'ready' || !hero.current) return;
    const q = gsap.utils.selector(hero.current);
    gsap.fromTo(q('.hero-title .mask > span'), { yPercent: 115 }, { yPercent: 0, duration: 1.1, stagger: 0.1, ease: 'power4.out' });
    gsap.fromTo(q('.hero-sub, .hero-ctas > *, .hero-scroll'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, delay: 0.35, ease: 'power3.out' });
  }, [phase]);

  // pause the stage when the hero leaves the screen
  useEffect(() => {
    if (!hero.current) return;
    const io = new IntersectionObserver(([e]) => onHeroVisible(e.isIntersecting), { threshold: 0.02 });
    io.observe(hero.current); return () => { io.disconnect(); onHeroVisible(false); };
  }, [onHeroVisible]);

  // scroll storytelling
  useLayoutEffect(() => {
    if (!page.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.st-line').forEach(el => gsap.fromTo(el, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 1, scrollTrigger: { trigger: el, start: 'top 88%' } }));
      gsap.utils.toArray<HTMLElement>('.st-fade').forEach(el => gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 1, scrollTrigger: { trigger: el, start: 'top 85%' } }));
      gsap.utils.toArray<HTMLElement>('.st-par img').forEach(el => gsap.fromTo(el, { yPercent: -8, scale: 1.12 }, { yPercent: 8, scale: 1.12, ease: 'none', scrollTrigger: { trigger: el, scrub: true } }));
      const strip = document.querySelector<HTMLElement>('.rooms-strip');
      if (strip && window.innerWidth > 900) {
        const dist = () => strip.scrollWidth - window.innerWidth + 80;
        gsap.to(strip, { x: () => (document.dir === 'rtl' ? 1 : -1) * dist(), ease: 'none', scrollTrigger: { trigger: '.rooms-pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
      }
    }, page);
    const r = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { clearTimeout(r); ctx.revert(); };
  }, [products.length, t.lang]);

  const featured = (content?.featured || []).map(id => products.find(p => p.id === id)).filter(Boolean) as typeof products;
  const rooms = (showroom?.rooms || []).slice().sort((a, b) => a.order - b.order);
  const roomImg = (roomId: string) => showroom?.scenes.find(s => s.room === roomId)?.image;
  const mats = [
    { k: 'wood', img: 'photos/real/shell-armchair-wood-legs-white-2.webp', ar: 'أرجل خشب طبيعي', en: 'Natural wood legs', tar: 'خشب متين بتقاطعات معدن تثبّت الكرسي.', ten: 'Solid wood with metal cross-braces for stability.' },
    { k: 'fabric', img: 'photos/real/upholstered-chair-wood-legs-detail-1.webp', ar: 'تنجيد مريح', en: 'Comfortable upholstery', tar: 'خياطة واضحة وقعدة تريحك.', ten: 'Clean stitching and a seat that holds you.' },
    { k: 'chrome', img: 'photos/real/bar-stool-gas-lift-chrome-orange-2.webp', ar: 'كروم لامع', en: 'Polished chrome', tar: 'قاعدة ثابتة وارتفاع بيتظبط.', ten: 'A steady base with adjustable height.' },
    { k: 'marble', img: 'photos/real/nesting-tables-marble-pedestal-grey-marble-2.webp', ar: 'رخام وخشب', en: 'Marble and wood finishes', tar: 'أسطح بعروق طبيعية وألوان كتير.', ten: 'Surfaces with natural veining in many tones.' },
  ];

  return (
    <div className="home" ref={page}>
      <section className="hero" ref={hero}>
        {phase !== 'ready' && (
          <div className="intro" ref={curtain}>
            <div className="intro-logo" aria-hidden="true">
              <svg className="intro-mark" viewBox="0 0 64 64"><path d="M10 54V28L32 10l22 18v26" pathLength={120} strokeDasharray={120} /><path d="M24 54V40h16v14" pathLength={120} strokeDasharray={120} /></svg>
              <div className="intro-word" dir="ltr">{'SAKAN'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
            </div>
          </div>
        )}
        {phase !== 'ready' && <button type="button" className="skip" onClick={skip}>{t('skip')}</button>}
        <div className={`hero-copy ${phase === 'ready' ? 'on' : ''}`}>
          <h1 className="hero-title">
            <span className="mask"><span>{pick(content?.heroTitle, t.lang)}</span></span>
          </h1>
          <p className="hero-sub">{pick(content?.heroText, t.lang)}</p>
          <div className="hero-ctas">
            <a className="btn primary lg" href={href('showroom')}>{t('enterShowroom')}</a>
            <a className="btn ghost lg" href={href('collections')}>{t('exploreCollection')}</a>
          </div>
        </div>
        <div className={`hero-scroll ${phase === 'ready' ? 'on' : ''}`} aria-hidden="true"><i /></div>
      </section>

      <div className="editorial">
        <section className="story wrap">
          <h2 className="display"><span className="mask"><span className="st-line">{t('storyTitle')}</span></span></h2>
          <p className="story-text st-fade">{pick(content?.story, t.lang)}</p>
        </section>

        <section className="rooms-pin">
          <div className="rooms-head wrap"><h2 className="display st-fade">{t('roomsTitle')}</h2></div>
          <div className="rooms-strip">
            {rooms.map((r, i) => (
              <a key={r.id} className="room-card" href={href('showroom', r.id)} style={{ ['--i' as string]: i }}>
                <div className="room-img st-par"><Img src={roomImg(r.id)} alt={pick(r.name, t.lang)} sizes="(max-width: 700px) 85vw, 40vw" /></div>
                <div className="room-meta"><span className="room-no">0{i + 1}</span><h3>{pick(r.name, t.lang)}</h3><p>{pick(r.mood, t.lang)}</p><span className="room-go">{t('walkIn')} →</span></div>
              </a>
            ))}
          </div>
        </section>

        <section className="materials wrap">
          <h2 className="display st-fade">{t('materialsTitle')}</h2>
          <div className="mat-grid">
            {mats.map(m => (
              <figure key={m.k} className="mat st-fade">
                <div className="mat-img st-par"><Img src={m.img} alt={t.lang === 'ar' ? m.ar : m.en} /></div>
                <figcaption><strong>{t.lang === 'ar' ? m.ar : m.en}</strong><span>{t.lang === 'ar' ? m.tar : m.ten}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="featured wrap">
          <div className="sec-head"><h2 className="display st-fade">{t('featuredTitle')}</h2><a className="link" href={href('collections')}>{t('everything')} →</a></div>
          <div className="grid">{featured.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}</div>
          <p className="sample-line">{t('sampleNote')}</p>
        </section>

        <section className="visit">
          <div className="wrap visit-in st-fade">
            <h2 className="display">{t('visitTitle')}</h2>
            <div className="hero-ctas"><button type="button" className="btn primary lg" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => go('showroom'), 500); }}>{t('enterShowroom')}</button><a className="btn ghost lg" href={href('contact')}>{t('contact')}</a></div>
          </div>
        </section>
        <Footer />
      </div>
    </div>
  );
}
