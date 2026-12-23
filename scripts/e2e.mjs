// Functional flow test in a real (headless) Chrome: catalogue, PDP, cart persistence, checkout,
// order lookup, admin sign-in, order status update, showroom focus/return.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:5173/';
const shots = process.argv[3] || '/tmp/shots/e2e';
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true, protocolTimeout: 300000 });
const p = await b.newPage(); const errs = []; const results = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.setViewport({ width: 1366, height: 860 });
await p.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); sessionStorage.setItem('x', '1'); } } catch {} });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ok = (name, cond) => { results.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); };
const go = async (h, w = 1200) => { await p.evaluate(hh => { location.hash = hh; }, h); await sleep(w); };
await p.goto(base, { waitUntil: 'networkidle0', timeout: 180000 }); await sleep(1500);
// catalogue
await go('collections'); ok('collections lists products', (await p.$$('.pcard')).length >= 15);
await go('category-office-chairs'); ok('category filter', (await p.$$('.pcard')).length === 5);
await go('search', 800); await p.type('.search-box input', 'رخام'); await sleep(600); const n = (await p.$$('.pcard')).length; ok('search "marble" finds pieces', n >= 2 && n < 10);
await p.screenshot({ path: `${shots}-search.png` });
// product page + add
await go('product-shell-armchair-wood-legs', 1500); ok('PDP renders', !!(await p.$('.pdp')));
await p.click('.swatch-row .swatch:nth-child(2)'); await sleep(300);
await p.click('.pdp-buy .btn.primary'); await sleep(800);
await p.screenshot({ path: `${shots}-pdp.png` });
ok('cart badge = 1', (await p.$eval('.badge', e => e.textContent)) === '1');
// persistence across reload
await p.reload({ waitUntil: 'networkidle0' }); await sleep(1500);
ok('cart persists after refresh', (await p.$eval('.badge', e => e.textContent)) === '1');
// favorites
await go('product-executive-office-chair-quilted', 1200); await p.click('.pdp-buy .heart'); await sleep(300); await go('favorites'); ok('favorites list', (await p.$$('.pcard')).length === 1);
// compare
await go('collections'); const cbs = await p.$$('.pcard-compare input'); await cbs[0].click(); await cbs[1].click(); await sleep(300);
await p.click('.compare-bar .btn.primary'); await sleep(500); ok('compare table', !!(await p.$('.cmp-table'))); await p.screenshot({ path: `${shots}-compare.png` }); await p.click('.modal .icon-btn');
// checkout
await go('checkout', 1200);
await p.click('.co-form button, form.checkout button[type=submit]').catch(() => {}); await sleep(300);
ok('validation blocks empty form', (await p.$$('.field.bad')).length >= 3);
await p.type('#co-name', 'Test Customer'); await p.type('#co-phone', '01001234567'); await p.select('#co-city', 'Cairo'); await p.type('#co-address', '12 Example Street, Zamalek');
await p.click('form.checkout button[type=submit]'); await sleep(2000);
const num = await p.$eval('.done strong', e => e.textContent).catch(() => '');
ok('order placed with number', /^SK-\d+/.test(num)); await p.screenshot({ path: `${shots}-done.png` });
ok('cart cleared after order', (await p.$eval('.badge', e => e.textContent)) === '0');
// order lookup
await go('orders'); await p.type('.inline-form input', '01001234567'); await p.click('.inline-form .btn'); await sleep(800); ok('order lookup finds it', (await p.$$('.order-card')).length === 1);
// admin
await go('admin', 1500); ok('admin asks to sign in', !!(await p.$('.adm-login')));
await p.type('input[type=email]', 'wrong@x.com'); await p.type('input[type=password]', 'nope'); await p.click('.adm-login .btn.primary'); await sleep(800); ok('admin rejects bad login', !!(await p.$('.adm-login .err')));
await p.click('.adm-note .link'); await p.click('.adm-login .btn.primary'); await sleep(1500); ok('admin signs in', !!(await p.$('.adm-side')));
await p.screenshot({ path: `${shots}-admin.png` });
ok('overview shows order', (await p.$$eval('.kpi strong', e => e.map(x => x.textContent))).some(t => /1|١/.test(t)));
await go('admin-orders', 1200); await p.click('.adm-table tr.click'); await sleep(500); await p.select('.modal select', 'confirmed'); await sleep(600);
ok('order status updated', (await p.$$eval('.timeline li', e => e.length)) >= 2); await p.screenshot({ path: `${shots}-order.png` });
await p.click('.modal .icon-btn');
await go('admin-products', 1200); ok('products table', (await p.$$('.adm-table tbody tr')).length >= 20); await p.screenshot({ path: `${shots}-products.png` });
await go('admin-showroom', 4000); ok('showroom editor photo + points', !!(await p.$('.ed-photo img')) && (await p.$$('.ed-pt')).length >= 3); await p.screenshot({ path: `${shots}-editor.png` });
await go('admin-settings', 1000); ok('settings form', (await p.$$('.adm-card')).length >= 4);
// showroom focus and return
await go('showroom', 5000);
const before = await p.evaluate(() => JSON.parse(sessionStorage.getItem('sk-explore') || '{}'));
const dot = await p.$('.sk-dot:not(.off)');
if (dot) { await dot.click(); await sleep(3000); ok('product panel opens from apartment', !!(await p.$('.pdp-panel'))); await p.screenshot({ path: `${shots}-panel.png` });
  await p.click('.panel-close'); await sleep(2500); ok('panel closes', !(await p.$('.pdp-panel')));
  const t0 = await p.$eval('.ps-cam', e => getComputedStyle(e).transform); ok('camera returns exactly', t0 === 'none' || t0 === 'matrix(1, 0, 0, 1, 0, 0)');
} else ok('hotspot visible', false);
const room1 = await p.$eval('.hud-room-name', e => e.textContent).catch(() => '');
const door = await p.$('.hs-link'); if (door) { await door.click(); await sleep(3500); const room2 = await p.$eval('.hud-room-name', e => e.textContent).catch(() => ''); ok('doorway walks to another room', !!room2 && room2 !== room1); await p.screenshot({ path: `${shots}-room2.png` }); } else ok('doorway visible', false);
console.log(results.join('\n')); console.log(errs.slice(0, 15).join('\n') || 'no console errors');
await b.close();
