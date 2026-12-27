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
ok('home renders 13 sections', (await pg.$$('main > .shopify-section')).length === 13);
ok('home is a shop: no rooms or craft sections, 5 category tiles, 5 category rows', await pg.evaluate(() => !document.querySelector('.room-card, [data-craft-item]') && document.querySelectorAll('.fcol').length === 5 && document.querySelectorAll('.fprods').length === 5));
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
// pagination: 46 real products, 24 per page => load more appears
const n0 = (await pg.$$('[data-results-grid] [data-product-card]')).length;
ok('load more shows with 46 products', !!(await pg.$('[data-load-more]')));
await click(pg, '[data-load-more]'); await wait(1800);
const n1 = (await pg.$$('[data-results-grid] [data-product-card]')).length;
ok('load more adds the next products', n1 > n0, `${n0} -> ${n1}`);
await pg.close();

// 4 product page: variant change, add to cart, sticky bar, zoom
pg = await page('/en/products/modern-dining-chair');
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
pg = await page('/products/two-tier-glass-tables');
await pg.evaluate(() => document.querySelectorAll('[data-option-input]')[1].click()); await wait(500);
ok('size option shows its own price (2,750)', await pg.evaluate(() => document.querySelector('[data-pdp-price]').textContent.includes('2,750')));
await pg.close();
pg = await page('/products/tulip-dining-chair');
ok('price on request: no price, no add to cart, WhatsApp ask instead', await pg.evaluate(() => document.querySelector('[data-pdp-price]').textContent.includes('السعر عند الطلب') && !document.querySelector('[data-product-form] [data-add-btn]') && !document.querySelector('[data-buybar]') && /wa\.me\/201070901978\?text=/.test(document.querySelector('.pdp__ask--main').href)));
await pg.close();
pg = await page('/products/lux-medical-office-chair');
ok('Lux chair: 1,950, fabric colour change shows 2,050, no emoji in the description', await pg.evaluate(async () => { const a = document.querySelector('[data-pdp-price]').textContent.includes('1,950'); document.querySelectorAll('[data-option-input]')[1].click(); await new Promise((r) => setTimeout(r, 400)); return a && document.querySelector('[data-pdp-price]').textContent.includes('2,050') && !/[\u{1F300}-\u{1FAFF}]/u.test(document.querySelector('.pdp').innerText); }));
await pg.close();
pg = await page('/products/tufted-chair-wood-legs');
ok('provisional product shows the details-coming note and no made-up description', await pg.evaluate(() => !!document.querySelector('.pdp__pending') && !document.querySelector('.pdp__lead')));
await pg.close();
pg = await page('/products/kitchen-bar-table');
ok('priced product without photo shows a calm placeholder and its sizes', await pg.evaluate(() => !!document.querySelector('.pdp__gallery .soon') && document.querySelector('[data-pdp-price]').textContent.includes('1,600') && document.querySelectorAll('.acc__body li').length === 2));
await pg.close();
pg = await page('/collections/all');
ok('real prices from the price lists on the cards', await pg.evaluate(() => [...document.querySelectorAll('[data-product-card]')].some((c) => c.textContent.includes('طقم ترابيزات معدن كيج') && c.textContent.includes('3,750'))));
await pg.close();
pg = await page('/products/modern-dining-chair', true);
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

// 6 home sections that replaced the showroom: statement, materials band, product spotlight
pg = await page('/en');
ok('no links to the old showroom page', await pg.evaluate(() => !document.querySelector('a[href*="/pages/showroom"]')));
ok('statement words split for the scroll effect', await pg.evaluate(() => document.querySelectorAll('.manifesto__text .mw').length > 10));
ok('statement keeps full text for screen readers', await pg.evaluate(() => document.querySelector('.manifesto__text .visually-hidden').textContent.length > 60));
const lit0 = await pg.evaluate(() => document.querySelectorAll('.manifesto__text .mw.is-lit').length);
await pg.evaluate(() => { const e = document.querySelector('.manifesto__text'); scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * 0.3); }); await wait(900);
await pg.evaluate(() => { const e = document.querySelector('.manifesto__text'); scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * 0.3); }); await wait(900);
const lit1 = await pg.evaluate(() => document.querySelectorAll('.manifesto__text .mw.is-lit').length);
ok('statement words light up while scrolling', lit1 > lit0, `${lit0} -> ${lit1}`);
ok('materials band moves', await pg.evaluate(() => getComputedStyle(document.querySelector('.band__track')).animationName === 'band'));
await pg.evaluate(() => { const e = document.querySelector('.spot'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 40); }); await wait(600);
const f0 = await pg.evaluate(() => [...document.querySelectorAll('[data-spot-fig]')].findIndex((f) => f.classList.contains('is-on')));
await wait(5600);
const f1 = await pg.evaluate(() => [...document.querySelectorAll('[data-spot-fig]')].findIndex((f) => f.classList.contains('is-on')));
ok('spotlight changes colour on its own', f1 !== f0, `${f0} -> ${f1}`);
await pg.evaluate(() => document.querySelectorAll('[data-spot-pick]')[1].click()); await wait(300);
ok('spotlight colour pick shows that colour', await pg.evaluate(() => document.querySelectorAll('[data-spot-fig]')[1].classList.contains('is-on') && document.querySelectorAll('[data-spot-pick]')[1].getAttribute('aria-pressed') === 'true'));
await wait(4300);
ok('spotlight stays on the picked colour', await pg.evaluate(() => document.querySelectorAll('[data-spot-fig]')[1].classList.contains('is-on')));
ok('spotlight button opens the product', await pg.evaluate(() => /\/products\/cage-nesting-tables$/.test(document.querySelector('.spot__ctas .btn').getAttribute('href'))));
ok('room cards link to collections', await pg.evaluate(() => [...document.querySelectorAll('.room-card')].every((a) => /\/collections\//.test(a.getAttribute('href')))));
await pg.close();
pg = await page('/', true);
ok('phone home with new sections: no overflow', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await pg.close();
pg = await page('/en/products/modern-dining-chair');
ok('product page asks about the piece on WhatsApp', await pg.evaluate(() => { const a = document.querySelector('[data-wa-ask]'); if (!a) return false; const u = new URL(a.href); return u.host === 'wa.me' && u.pathname === '/201070901978' && u.searchParams.get('text').includes(document.querySelector('.pdp h1, h1').textContent.trim()); }));
ok('product page has no showroom link', await pg.evaluate(() => !document.querySelector('.pdp__showroom')));
await pg.close();
pg = await page('/en');
ok('footer shows both phone numbers', await pg.evaluate(() => JSON.stringify([...document.querySelectorAll('footer a[href^="tel:"]')].map((a) => a.getAttribute('href'))) === JSON.stringify(['tel:01096798665', 'tel:01015915117'])));
ok('WhatsApp button opens the WhatsApp number', await pg.evaluate(() => document.querySelector('.wa-float').getAttribute('href') === 'https://wa.me/201070901978'));
ok('WhatsApp button stays hidden at the top', await pg.evaluate(() => !document.querySelector('.wa-float').classList.contains('is-on')));
await pg.evaluate(() => scrollTo({ top: innerHeight * 1.5, behavior: 'instant' })); await wait(700);
ok('WhatsApp button shows after scrolling', await pg.evaluate(() => document.querySelector('.wa-float').classList.contains('is-on') && getComputedStyle(document.querySelector('.wa-float')).opacity === '1'));
ok('WhatsApp button is quiet (not green, small)', await pg.evaluate(() => { const w = document.querySelector('.wa-float'); const cs = getComputedStyle(w); return w.offsetHeight <= 44 && !/37, 211, 102/.test(getComputedStyle(w.querySelector('.icon')).color); }));
await pg.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await wait(800);
ok('WhatsApp button hides over the footer', await pg.evaluate(() => !document.querySelector('.wa-float').classList.contains('is-on')));
ok('Facebook and TikTok links in footer', await pg.evaluate(() => document.querySelector('footer a[aria-label="Facebook"]').href.includes('facebook.com/wood.decor.eg') && document.querySelector('footer a[aria-label="TikTok"]').href.includes('tiktok.com/@wooddecor.eg')));
await pg.close();
pg = await page('/');
ok('no factory or manufacturing wording anywhere on the home page', await pg.evaluate(() => !/مصنع|نصنع|صناعة|الصنعة|المصدر|factory|manufactur/i.test(document.body.innerText)));
await pg.evaluate(() => document.fonts.ready);
ok('Arabic headings use Alexandria, text uses IBM Plex, accents use Ruqaa', await pg.evaluate(() => getComputedStyle(document.querySelector('.h-section')).fontFamily.includes('WD Head') && getComputedStyle(document.body).fontFamily.includes('WD Body') && [...document.querySelectorAll('.accent')].length >= 2 && [...document.querySelectorAll('.accent')].every((a) => getComputedStyle(a).fontFamily.includes('WD Art'))));
ok('the four fonts load', await pg.evaluate(() => { const l = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')); return ['WD Head', 'WD Body', 'WD Art', 'Manrope'].every((f) => l.includes(f)); }));
ok('accents never clip their letters', await pg.evaluate(() => [...document.querySelectorAll('.accent')].every((a) => a.scrollHeight <= a.clientHeight + 1)));
await pg.close();
pg = await page('/en');
ok('English page shows no Arabic accent line', await pg.evaluate(() => !document.querySelector('.accent')));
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

// v2: wood & tree touch and phone UX
pg = await page('/');
ok('leaf shade on hero, proof and story', await pg.evaluate(() => document.querySelectorAll('[data-leafshade]').length === 3 && !!document.querySelector('.hero [data-leafshade]')));
ok('leaf shade image loads', await pg.evaluate(() => fetch(getComputedStyle(document.querySelector('.leafshade i')).backgroundImage.slice(5, -2)).then((r) => r.ok)));
ok('tree rings drawn around section numbers', await pg.evaluate(() => document.querySelectorAll('.eyebrow .num .rings').length >= 10 && !!document.getElementById('wd-rings')));
await pg.evaluate(() => scrollTo(0, document.querySelector('.proof').offsetTop)); await wait(1200);
ok('rings grow when the section shows', await pg.evaluate(() => document.querySelector('.proof .num').classList.contains('is-grown')));
ok('proof strip shows address, page and WhatsApp', await pg.evaluate(() => { const t = document.querySelector('.proof').textContent; return document.querySelectorAll('.proof__item').length === 3 && t.includes('الخصوص') && !!document.querySelector('.proof a[href*="facebook.com"]') && !!document.querySelector('.proof a[href*="wa.me"]'); }));
ok('rail ends with a see-all tile when the row is cut', await pg.evaluate(() => { const m = document.querySelector('.fprods .rail__more'); return !!m && /13/.test(m.textContent); }));
ok('category tiles come right after the hero', await pg.evaluate(() => document.querySelector('main > .shopify-section:nth-child(2) .fcols') !== null));
await pg.close();
pg = await page('/', true);
ok('phone: category tiles in two columns', await pg.evaluate(() => { const t = [...document.querySelectorAll('.fcol')]; return t[1].getBoundingClientRect().top === t[2].getBoundingClientRect().top; }));
ok('phone: menu lists the 5 categories with pictures', await pg.evaluate(() => document.querySelectorAll('#MenuDrawer .m-cat').length === 5 && document.querySelectorAll('#MenuDrawer .m-cat img').length >= 4));
await pg.close();
pg = await page('/collections/chairs');
ok('price-on-request card opens WhatsApp with the piece name', await pg.evaluate(() => { const a = document.querySelector('.card__ask'); return !!a && a.href.startsWith('https://wa.me/') && decodeURIComponent(a.href).includes('بخياطة'); }));
ok('filters hide groups with one useful choice', await pg.evaluate(() => ![...document.querySelectorAll('#FiltersDrawer summary')].some((s) => /التوفر|Availability/.test(s.textContent))));
await pg.close();
pg = await page('/products/lux-medical-office-chair');
ok('WhatsApp question names the chosen option', await pg.evaluate(() => decodeURIComponent(document.querySelector('[data-wa-ask]').href).includes('(أسود)')));
await pg.evaluate(() => { const i = document.querySelectorAll('[data-option-index] input')[1]; i.click(); }); await wait(300);
ok('WhatsApp question follows a new option', await pg.evaluate(() => decodeURIComponent(document.querySelector('[data-wa-ask]').href).includes('لون قماش آخر')));
ok('product text is not repeated in details', await pg.evaluate(() => { const lead = document.querySelector('.pdp__lead').textContent.trim().slice(0, 30); return !document.querySelector('.pdp__acc .acc__body').textContent.includes(lead); }));
await pg.evaluate(() => document.querySelector('[data-add-btn]').click()); await wait(1500);
ok('cart offers asking on WhatsApp with the items', await pg.evaluate(() => { const a = document.querySelector('#CartDrawer [data-cart-wa]'); return !!a && decodeURIComponent(a.href).includes('كرسي لوكس'); }));
ok('cart count label updates for screen readers', await pg.evaluate(() => !/فارغة/.test(document.querySelector('[data-cart-count-label]').textContent)));
await pg.close();

// v2.1: framed hero photo, no blue tap flash, soft press
for (const mob of [true, false]) {
  pg = await page('/', mob);
  ok(`hero shows the real showroom photo whole (${mob ? 'phone' : 'desktop'})`, await pg.evaluate(() => { const f = document.querySelector('.hero__frame-img'); const r = f.getBoundingClientRect(); const img = f.querySelector('img'); return !!img && /hero-room/.test(img.currentSrc || img.src) && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.width > 200 && img.complete && img.naturalWidth > 0; }));
  ok(`no blue tap highlight (${mob ? 'phone' : 'desktop'})`, await pg.evaluate(() => getComputedStyle(document.querySelector('.card__title a') || document.querySelector('a')).webkitTapHighlightColor === 'rgba(0, 0, 0, 0)'));
  await pg.close();
}
pg = await page('/collections/chairs', true);
const pt = await pg.evaluate(() => { const c = document.querySelector('.card .card__media'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
await pg.mouse.move(pt[0], pt[1]); await pg.mouse.down(); await wait(320);
ok('card answers a tap with a soft press', await pg.evaluate(() => getComputedStyle(document.querySelector('.card .card__media')).transform !== 'none'));
await Promise.all([pg.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), pg.mouse.up()]);
ok('the tap opens the product', /\/products\//.test(pg.url()));
await pg.close();

// v2.2: whole pictures, showroom chairs on white
pg = await page('/', true);
ok('category tiles show the whole piece', await pg.evaluate(() => [...document.querySelectorAll('.fcol__media img')].every((i) => getComputedStyle(i).objectFit === 'contain')));
ok('no picture on the home page is cropped', await pg.evaluate(() => [...document.querySelectorAll('img')].every((img) => { const cs = getComputedStyle(img); const r = img.getBoundingClientRect(); if (!img.naturalWidth || r.width < 40 || cs.objectFit !== 'cover') return true; const ia = img.naturalWidth / img.naturalHeight, ba = r.width / r.height; return Math.abs(1 - Math.min(ia, ba) / Math.max(ia, ba)) < 0.04; })));
await pg.close();
pg = await page('/collections/office-chairs', true);
ok('showroom chairs now sit on white like the rest', await pg.evaluate(async () => { const names = ['lux-medical', 'kia-medical', 'fox-office', 'gaming-chair']; const imgs = [...document.querySelectorAll('.card__media img')].filter((i) => names.some((n) => (i.currentSrc || i.src).includes(n))); const c = document.createElement('canvas'); c.width = c.height = 20; const x = c.getContext('2d'); const out = []; for (const i of imgs) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = i.currentSrc || i.src; await im.decode(); x.drawImage(im, 0, 0, 20, 20); const d = x.getImageData(1, 1, 1, 1).data; out.push(d[0] > 245 && d[1] > 245 && d[2] > 245); } return out.length >= 4 && out.every(Boolean); }));
await pg.close();

console.log(res.join('\n'));
console.log('PASS', res.filter((r) => r.startsWith('PASS')).length, '/', res.length);
console.log('JS errors:', JSON.stringify(errors));
await b.close();
