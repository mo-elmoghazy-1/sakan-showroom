import { useEffect, useState } from 'react';

// Hash router. The site is hosted as static files (and inside a sandboxed frame), so each
// route is a plain #name:
//   #home  #showroom  #showroom-<room>  #collections  #category-<slug>  #product-<slug>
//   #search  #favorites  #cart  #checkout  #about  #contact  #orders  #admin  #admin-<section>
export interface Route { name: string; param?: string }

const PREFIXES = ['showroom', 'category', 'product', 'admin'];
export function parse(hash: string): Route {
  const h = decodeURIComponent(hash.replace(/^#/, '')).trim();
  if (!h || h === 'home') return { name: 'home' };
  for (const p of PREFIXES) if (h === p) return { name: p }; else if (h.startsWith(p + '-')) return { name: p, param: h.slice(p.length + 1) };
  return { name: h };
}
export function href(name: string, param?: string) { return '#' + (param ? `${name}-${param}` : name); }
export function go(name: string, param?: string) {
  const next = href(name, param);
  if (location.hash === next) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
  location.hash = next;
}
export function useRoute(): Route {
  const [r, setR] = useState(() => parse(location.hash));
  useEffect(() => {
    const on = () => setR(parse(location.hash));
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
