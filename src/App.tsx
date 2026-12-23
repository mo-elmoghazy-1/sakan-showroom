import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Hotspot, Scene } from './data/types';
import { useRoute } from './lib/router';
import { useData } from './store/data';
import { useUI } from './store/ui';
import { useT } from './lib/i18n';
import { ShowroomViewer, type ViewerApi } from './ui/components/ShowroomViewer';
import { LuxuryHeader, CollectionDrawer, Toast, MobileMenu } from './ui/components/Chrome';
import { ShowroomHUD } from './ui/pages/Showroom';
import { Home } from './ui/pages/Home';
import { Catalog } from './ui/pages/Catalog';
import { ProductPage, Favorites, CartPage, Checkout, Orders, About, Contact, NotFound } from './ui/pages/Shop';
import { LoadingScreen } from './ui/components/LoadingScreen';

const Admin = lazy(() => import('./ui/pages/admin/Admin'));

class ErrorBoundary extends Component<{ children: ReactNode; label: string }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="page"><div className="wrap empty"><h2>{this.props.label}</h2><button className="btn ghost" onClick={() => { this.setState({ err: false }); location.reload(); }}>↻</button></div></div>;
  }
}

export default function App() {
  const route = useRoute();
  const t = useT();
  const { ready, error, load, settings } = useData();
  const lang = useUI(s => s.lang);
  const [api, setApi] = useState<ViewerApi | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [focused, setFocused] = useState<Hotspot | null>(null);
  const [walking, setWalking] = useState<{ on: boolean; room?: string }>({ on: false });
  const [heroVisible, setHeroVisible] = useState(true);
  const [stageReady, setStageReady] = useState(false);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  useEffect(() => { if (settings) document.title = `${settings.brandName} — ${lang === 'ar' ? 'معرض أثاث' : 'Furniture showroom'}`; }, [settings, lang]);
  // leaving the apartment closes any open product and resets scroll for normal pages
  useEffect(() => { if (route.name !== 'showroom' && focused) api?.unfocus(); if (route.name !== 'home' && route.name !== 'showroom') window.scrollTo(0, 0); }, [route.name]); // eslint-disable-line

  useEffect(() => { if (api) setScene(api.current()); }, [api]);
  // arriving in the showroom mid-intro: finish the intro at once
  useEffect(() => { if (route.name === 'showroom') api?.skipIntro(); }, [route.name, api]);

  const isHome = route.name === 'home';
  const isShowroom = route.name === 'showroom';
  const stageActive = isShowroom || (isHome && heroVisible);
  const onHero = useCallback((v: boolean) => setHeroVisible(v), []);

  if (error) return <div className="fatal"><p>{t('error')}</p><button className="btn ghost" onClick={() => load()}>{t('retry')}</button></div>;
  if (!ready) return <LoadingScreen />;

  let page: ReactNode = null;
  switch (route.name) {
    case 'home': page = <Home api={api} onHeroVisible={onHero} />; break;
    case 'showroom': page = <ShowroomHUD api={api} scene={scene} focused={focused} walking={walking} roomParam={route.param} />; break;
    case 'collections': page = <Catalog />; break;
    case 'category': page = <Catalog category={route.param} />; break;
    case 'search': page = <Catalog search />; break;
    case 'product': page = <ProductPage slug={route.param} />; break;
    case 'favorites': page = <Favorites />; break;
    case 'cart': page = <CartPage />; break;
    case 'checkout': page = <Checkout />; break;
    case 'orders': page = <Orders />; break;
    case 'about': page = <About />; break;
    case 'contact': page = <Contact />; break;
    case 'admin': page = <Suspense fallback={<LoadingScreen />}><Admin section={route.param} viewerApi={api} /></Suspense>; break;
    default: page = <NotFound />;
  }

  const showStage = isHome || isShowroom;
  return (
    <div className={`app r-${route.name} ${showStage ? 'with-stage' : ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <ErrorBoundary label={t('error')}>
        <ShowroomViewer active={stageActive} explore={isShowroom}
          onApi={setApi} onScene={setScene} onFocus={setFocused} onWalk={(on, room) => setWalking({ on, room })} onReady={() => setStageReady(true)} />
      </ErrorBoundary>
      {route.name !== 'admin' && <LuxuryHeader variant={showStage ? 'overlay' : 'solid'} />}
      <MobileMenu />
      <main id="main" className={showStage ? 'over-stage' : ''} data-stage-ready={stageReady}>
        <ErrorBoundary label={t('error')}>{page}</ErrorBoundary>
      </main>
      <CollectionDrawer fromShowroom={isShowroom} />
      <Toast />
    </div>
  );
}
