// Builds the static GitHub Pages preview of the WOOD DECOR theme from the local preview server.
// Usage: STATIC=1 PORT=4410 node harness/server.js &  then  node static/export.mjs <outDir> <basePath>
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const H = require('/home/user/wd-tools/harness/server.js');
const OUT = process.argv[2]; const BASE = process.argv[3] || '';
const SRV = 'http://localhost:4410';
const THEME = '/home/user/wood-decor-theme'; const REAL = '/home/user/sakan/public/photos/real';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });

const fix = (html) => html
  .replace(/(href|src|action|data-url|data-img|data-zoom|srcset|content)="\/(?!\/)/g, `$1="${BASE}/`)
  .replace(/, \/(img|assets)\//g, `, ${BASE}/$1/`)
  .replace(/url\(\/(?!\/)/g, `url(${BASE}/`)
  .replace(/":\s*"\/(?!\/)/g, `": "${BASE}/`)
  .replace(/(\w): "\/(?!\/)/g, `$1: "${BASE}/`)
  .replace(/"(\/(?:img|products|collections|pages|cart|search|en)[^"]*)"/g, (m, p1) => `"${BASE}${p1}"`)
  .replace(new RegExp(`${BASE.replace(/\//g, '\\/')}${BASE.replace(/\//g, '\\/')}`, 'g'), BASE);

const pages = ['/', '/pages/about', '/collections', '/collections/all', ...H.COLS.map((c) => `/collections/${c.handle}`), '/cart', '/search', ...H.PRODUCTS.map((p) => `/products/${p.handle}`)];
let n = 0;
for (const lang of ['ar', 'en']) {
  for (const p of pages) {
    const url = (lang === 'en' ? '/en' : '') + (p === '/' && lang === 'en' ? '' : p);
    const res = await fetch(SRV + (url || '/'));
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    const html = fix(await res.text());
    const dir = path.join(OUT, url); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html); n++;
  }
}
// 404 (GitHub Pages serves /404.html from the site root)
fs.writeFileSync(path.join(OUT, '404.html'), fix(await (await fetch(SRV + '/missing-page')).text()));

// assets: theme assets + shim + data, product images
fs.mkdirSync(path.join(OUT, 'assets')); fs.mkdirSync(path.join(OUT, 'img/real'), { recursive: true });
for (const f of fs.readdirSync(`${THEME}/assets`)) fs.copyFileSync(`${THEME}/assets/${f}`, path.join(OUT, 'assets', f));
fs.copyFileSync('/home/user/wd-tools/static/preview-shim.js', path.join(OUT, 'assets/preview-shim.js'));
fs.writeFileSync(path.join(OUT, 'assets/wd-soon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="#F4F0EA"/><text x="80" y="84" text-anchor="middle" font-family="Manrope,sans-serif" font-size="11" letter-spacing="3" fill="#8A5A33">WOOD DECOR</text></svg>');
fs.appendFileSync(path.join(OUT, 'assets/theme.css'), `\n/* static preview only */\n.preview-pill{position:fixed;z-index:999;inset-inline-start:12px;bottom:12px;max-width:calc(100% - 24px);padding:7px 12px;border-radius:30px;background:rgba(37,37,37,.86);color:#F1EAE0;font:500 11px/1.3 'Manrope','IBM Plex Sans Arabic',system-ui,sans-serif;pointer-events:none;backdrop-filter:blur(6px)}\n.tpl-product .preview-pill{bottom:84px}@media (min-width:990px){.tpl-product .preview-pill{bottom:12px}}\n`);
const used = new Set();
for (const p of H.PRODUCTS) for (const m of p.media) used.add(path.basename(m.preview_image.src));
for (const f of used) fs.copyFileSync(path.join(REAL, f), path.join(OUT, 'img/real', f));

const L = (k, lang) => k.split('.').reduce((o, x) => o && o[x], H.LOCALES[lang]);
const strings = {};
for (const lang of ['ar', 'en']) {
  const ar = lang === 'ar';
  strings[lang] = {
    title: L('cart.title', lang), remove: L('cart.remove', lang), subtotal: L('cart.subtotal', lang), ask: L('products.price_on_request', lang), checkout: L('cart.checkout', lang), view: L('cart.view', lang),
    continue: L('cart.continue', lang), empty: L('cart.empty', lang), taxes: L('cart.taxes_shipping_at_checkout', lang), error: L('cart.error', lang), close: L('general.close', lang),
    qty_minus: L('products.qty_minus', lang), qty_plus: L('products.qty_plus', lang), quantity: L('products.quantity', lang), sold_out: L('products.sold_out', lang), in_stock: L('products.in_stock', lang),
    count: L('collections.count', lang), clear: L('collections.clear', lang), no_match: L('collections.empty', lang),
    no_results: L('search.no_results', lang), products: L('search.products', lang), collections: L('search.collections', lang), view_all: L('search.view_all', lang), results_for: L('search.results_for', lang),
    checkout_preview: ar ? 'دي معاينة تصميم. الدفع الحقيقي بيشتغل على متجر Shopify.' : 'This is a design preview. Real checkout runs on the Shopify store.',
    newsletter_preview: ar ? 'دي معاينة تصميم. الاشتراك الحقيقي بيتسجل في متجر Shopify.' : 'This is a design preview. Real sign-ups are saved in the Shopify store.',
  };
}
const data = {
  base: BASE, strings,
  collections: H.COLS.map((c) => ({ handle: c.handle, title: c.title })),
  products: H.PRODUCTS.map((p) => ({ handle: p.handle, path: `/products/${p.handle}`, title: p.title, type: p.type, en: p.handle.replace(/-/g, ' '),
    option: p.options[0], colors: (p.options_with_values[0] || {values: []}).values, ask: (p.tags || []).includes('price-on-request'), price: p.price, available: p.available, created: p.created_at,
    image: p.featured_media ? `${BASE}${p.featured_media.preview_image.src}` : `${BASE}/assets/wd-soon.svg`,
    variants: p.variants.map((v) => ({ id: v.id, title: v.title, price: v.price, available: v.available, image: v.featured_media ? `${BASE}${v.featured_media.preview_image.src}` : null })) })),
};
fs.writeFileSync(path.join(OUT, 'assets/preview-data.js'), `window.__previewData=${JSON.stringify(data)};`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log('pages', n, 'images', used.size);
