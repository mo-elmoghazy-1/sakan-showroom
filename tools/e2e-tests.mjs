import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const B = 'http://localhost:4400';
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const res = []; const errors = [];
const ok = (name, cond, extra = '') => res.push(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const page = async (url, mobile = false) => {
  const pg = await b.newPage();
  pg.on('pageerror', (e) => errors.push(`${url}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
  await pg.setViewport(mobile ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
  await pg.goto(B + url, { waitUntil: 'networkidle0' }); await wait(1200); return pg;
};
const click = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); }, sel);
for (let i = 0; i < 10; i++) await fetch(B + '/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ line: 1, quantity: 0 }) });

// 1 home: sections render, no overflow
let pg = await page('/en');
ok('home renders 9 sections', (await pg.$$('main > .shopify-section')).length === 9);
ok('home no horizontal overflow (desktop)', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
ok('transparent header over hero', await pg.evaluate(() => document.querySelector('[data-header]').classList.contains('is-clear')));
await pg.evaluate(() => scrollTo(0, 900)); await wait(400);
ok('header turns solid after scroll', await pg.evaluate(() => !document.querySelector('[data-header]').classList.contains('is-clear')));
// mega menu
await pg.evaluate(() => scrollTo(0, 0)); await wait(300);
await click(pg, '[data-mega-toggle]'); await wait(500);
ok('mega menu opens', await pg.evaluate(() => document.querySelector('.nav-item.has-mega').classList.contains('is-open')));
// quick add from best sellers
await click(pg, '.fprods .card__add [data-add-btn]'); await wait(1500);
ok('quick add opens cart drawer', await pg.evaluate(() => document.querySelector('#CartDrawer').open));
const cc = await pg.evaluate(() => document.querySelector('[data-cart-count]').textContent.trim()); ok('cart count shows 1', cc === '1', 'count=' + cc + ' server=' + JSON.stringify(await (await fetch(B + '/cart.js')).json().then((c) => c.item_count)));
ok('drawer lists 1 line', (await pg.$$('#CartDrawer .line')).length === 1);
// qty plus in drawer
await click(pg, '#CartDrawer [data-line-change="2"]'); await wait(1200);
ok('drawer quantity +1 updates count to 2', await pg.evaluate(() => document.querySelector('[data-cart-count]').textContent.trim() === '2'));
await click(pg, '#CartDrawer .line__remove'); await wait(1200);
ok('remove empties cart', await pg.evaluate(() => document.querySelector('[data-cart-count]').classList.contains('is-empty')));
await click(pg, '#CartDrawer [data-close]'); await wait(600);
ok('drawer closes', await pg.evaluate(() => !document.querySelector('#CartDrawer').open));
// search
await click(pg, '[data-open="search"]'); await wait(600);
await pg.type('[data-predictive-input]', 'كرسي'); await wait(1500);
ok('predictive search shows products', (await pg.$$('.pred__item')).length > 0, `${(await pg.$$('.pred__item')).length} items`);
await pg.screenshot({ path: '/tmp/shots/e2e-search.png' });
await pg.close();

// 2 mobile home overflow + menu drawer
pg = await page('/', true);
ok('home no horizontal overflow (phone, Arabic)', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
ok('page is RTL in Arabic', await pg.evaluate(() => document.documentElement.dir === 'rtl'));
await click(pg, '[data-open="menu-drawer"]'); await wait(800);
ok('mobile menu opens', await pg.evaluate(() => document.querySelector('#MenuDrawer').open));
await pg.screenshot({ path: '/tmp/shots/e2e-menu-m.png' });
await pg.close();

// 3 collection filters + sort + load more
pg = await page('/en/collections/all');
const count0 = (await pg.$$('[data-results-grid] .card')).length;
await click(pg, '[data-open="filters"]'); await wait(700);
await pg.evaluate(() => { const i = Array.from(document.querySelectorAll('#FiltersDrawer input[name="filter.p.product_type"]')).find((x) => x.value === 'كراسي مكتب'); i.click(); });
await wait(1800);
const count1 = (await pg.$$('[data-results-grid] .card')).length;
ok('type filter narrows results', count1 > 0 && count1 < count0, `${count0} -> ${count1}`);
ok('URL carries the filter', await pg.evaluate(() => location.search.includes('filter.p.product_type')));
ok('filter drawer stays open while choosing', await pg.evaluate(() => document.querySelector('#FiltersDrawer').open));
await click(pg, '#FiltersDrawer [type=submit]'); await wait(700);
await pg.select('#SortBy', 'price-descending'); await wait(1800);
const prices = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-results-grid] .price__now')).map((e) => Number(e.textContent.replace(/[^\d.]/g, ''))));
ok('sort by price high to low', prices.every((p, i) => i === 0 || prices[i - 1] >= p), prices.join(','));
await pg.goto(B + '/en/collections/all', { waitUntil: 'networkidle0' });
await pg.evaluate(() => { document.querySelector('#FiltersDrawer input[name="filter.v.price.lte"]').value = '3500'; document.querySelector('#FiltersDrawer input[name="filter.v.price.lte"]').dispatchEvent(new Event('input', { bubbles: true })); });
await wait(2500);
const prices2 = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-results-grid] .price__now')).map((e) => Number(e.textContent.replace(/[^\d.]/g, ''))));
ok('price filter keeps only <= 3500', prices2.length > 0 && prices2.every((p) => p <= 3500), prices2.join(','));
await pg.close();
pg = await page('/en/collections/all');
// pagination: 22 products, 24 per page => no pager; use search with 24? skip if no pager
const hasMore = await pg.$('[data-load-more]');
ok('load more hidden when one page', !hasMore);
await pg.close();

// 4 product page: variant change, add to cart, sticky bar, zoom
pg = await page('/en/products/tufted-chair-wood-legs');
const v0 = await pg.$eval('[data-variant-input]', (e) => e.value);
await pg.evaluate(() => document.querySelectorAll('[data-option-input]')[1].click()); await wait(500);
const v1 = await pg.$eval('[data-variant-input]', (e) => e.value);
ok('variant changes on colour pick', v0 !== v1);
ok('URL gets ?variant=', await pg.evaluate(() => location.search.includes('variant=')));
await click(pg, '[data-product-form] [data-add-btn]'); await wait(1500);
ok('product add to cart opens drawer', await pg.evaluate(() => document.querySelector('#CartDrawer').open));
await click(pg, '#CartDrawer [data-close]'); await wait(500);
await pg.evaluate(() => scrollTo(0, 1600)); await wait(600);
await click(pg, '[data-zoom]'); await wait(600);
ok('zoom dialog opens', await pg.evaluate(() => document.querySelector('[data-zoom-dialog]').open));
await pg.close();
pg = await page('/en/products/tufted-swivel-chair');
await pg.evaluate(() => document.querySelectorAll('[data-option-input]')[1].click()); await wait(500);
ok('sold-out variant disables add button', await pg.evaluate(() => document.querySelector('[data-product-form] [data-add-btn]').disabled));
ok('sold-out colour is marked', await pg.evaluate(() => document.querySelectorAll('.opt__swatch.is-unavailable').length === 1));
await pg.close();
pg = await page('/products/tufted-chair-wood-legs', true);
await pg.evaluate(() => scrollTo(0, 2400)); await wait(900);
ok('phone sticky buy bar appears', await pg.evaluate(() => document.querySelector('[data-buybar]').classList.contains('is-on')));
await pg.screenshot({ path: '/tmp/shots/e2e-pdp-m.png' });
await pg.close();

// 5 cart page
pg = await page('/en/cart');
ok('cart page lists the line', (await pg.$$('[data-cart-page] .line')).length === 1);
await click(pg, '[data-cart-page] [data-line-change="2"]'); await wait(1300);
ok('cart page quantity update', await pg.evaluate(() => document.querySelector('[data-cart-page] [data-line-input]').value === '2'));
ok('checkout button posts to /cart with name=checkout', await pg.evaluate(() => { const b = document.querySelector('[data-cart-page] [name=checkout]'); return b && b.form && b.form.action.endsWith('/cart'); }));
await pg.screenshot({ path: '/tmp/shots/e2e-cart.png' });
await pg.close();

// 6 showroom: walk, focus, add, overview, deep link, escape
pg = await page('/en/pages/showroom');
await click(pg, '.vs-room.is-current .vs-door[data-go="dining"]'); await wait(2200);
ok('doorway walks to dining', await pg.evaluate(() => document.querySelector('.vs-room.is-current').dataset.room === 'dining'));
ok('room title follows', await pg.evaluate(() => !document.querySelector('[data-room-text="dining"]').hidden));
ok('showroom not scrolled sideways', await pg.evaluate(() => document.querySelector('[data-showroom]').scrollLeft === 0));
await click(pg, '.vs-room.is-current .vs-dot'); await wait(1600);
ok('hotspot opens panel', await pg.evaluate(() => document.querySelector('[data-panel]').classList.contains('is-open')));
ok('panel shows Shopify price', await pg.evaluate(() => /LE/.test(document.querySelector('[data-vp-price]').textContent)));
await pg.evaluate(() => document.querySelectorAll('.vp__vals button')[1].click()); await wait(300);
ok('panel colour switch changes variant', await pg.evaluate(() => document.querySelector('[data-vp-variant]').value !== ''));
await click(pg, '[data-vp-add]'); await wait(1500);
ok('panel add to cart updates count', await pg.evaluate(() => Number(document.querySelector('[data-cart-count]').textContent) >= 3));
await pg.keyboard.press('Escape'); await wait(1300);
ok('Escape returns camera to room', await pg.evaluate(() => !document.querySelector('[data-showroom]').classList.contains('is-focused')));
await click(pg, '[data-overview-open]'); await wait(500);
ok('overview opens', await pg.evaluate(() => !document.querySelector('[data-overview]').hidden));
await click(pg, '.vs-ov-card[data-go="office"]'); await wait(2200);
ok('overview card walks to office', await pg.evaluate(() => document.querySelector('.vs-room.is-current').dataset.room === 'office'));
await pg.close();
pg = await page('/en/pages/showroom?product=shell-armchair-wood-legs'); await wait(2200);
ok('deep link opens the product in its room', await pg.evaluate(() => document.querySelector('.vs-room.is-current').dataset.room === 'dining' && document.querySelector('[data-panel]').classList.contains('is-open')));
await pg.close();
pg = await page('/pages/showroom', true);
ok('phone showroom: no page overflow', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await pg.close();
// reduced motion
pg = await b.newPage(); await pg.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await pg.setViewport({ width: 1440, height: 900 }); await pg.goto(B + '/en', { waitUntil: 'networkidle0' }); await wait(500);
ok('reduced motion shows content without animation', await pg.evaluate(() => getComputedStyle(document.querySelector('.hero__in')).opacity === '1'));
await pg.close();
// language switch
pg = await page('/en');
await pg.evaluate(() => document.querySelector('.lang-switch__btn').click()); await pg.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {});
ok('language switch goes to Arabic', await pg.evaluate(() => document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl'));
await pg.close();

console.log(res.join('\n'));
console.log('PASS', res.filter((r) => r.startsWith('PASS')).length, '/', res.length);
console.log('JS errors:', JSON.stringify(errors));
await b.close();
