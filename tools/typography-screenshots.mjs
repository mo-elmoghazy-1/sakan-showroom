import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const B = 'http://localhost:4400';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
async function shot(url, w, h, mobile, sel, file, offset = 120) {
  const pg = await b.newPage(); await pg.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  await pg.goto(B + url, { waitUntil: 'networkidle0' }); await pg.evaluate(() => document.fonts.ready); await wait(500);
  if (sel) { await pg.evaluate((s, o) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - o, behavior: 'instant' }); }, sel, offset); await wait(2600); }
  else await wait(2600);
  await pg.screenshot({ path: '/tmp/wdshots/' + file });
  if (!out.length) out.push(await pg.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight)));
  await pg.close();
}
await shot('/', 1440, 900, false, null, 't-hero-desk-ar.png');
await shot('/', 390, 844, true, null, 't-hero-phone-ar.png');
await shot('/', 1440, 900, false, '.manifesto', 't-manifesto-desk-ar.png', 40);
await shot('/', 390, 844, true, '.band', 't-band-phone-ar.png', 300);
await shot('/', 1440, 900, false, '.rooms, .section-shop-by-room, [class*=room]', 't-rooms-desk-ar.png', 60);
await shot('/', 1440, 900, false, '.story, [class*=story]', 't-story-desk-ar.png', 60);
await shot('/products/upholstered-chair-wood-legs', 1440, 900, false, null, 't-pdp-desk-ar.png');
await shot('/en', 1440, 900, false, null, 't-hero-desk-en.png');
await shot('/en/products/upholstered-chair-wood-legs', 390, 844, true, null, 't-pdp-phone-en.png');
console.log(JSON.stringify(out));
await b.close();
