import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const B = 'http://localhost:4500/sakan-showroom/docs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function shot(url, w, h, mobile, y, out, sel) {
  const pg = await b.newPage(); await pg.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  await pg.goto(B + url, { waitUntil: 'networkidle0' }); await wait(600);
  if (sel) await pg.evaluate((s) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' }); }, sel);
  else await pg.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
  await wait(1200); await pg.screenshot({ path: out }); await pg.close();
}
await shot('/', 1440, 900, false, 2600, '/tmp/wdshots/wa-desk-ar.png');
await shot('/', 390, 844, true, 2200, '/tmp/wdshots/wa-phone-ar.png');
await shot('/products/upholstered-chair-wood-legs', 1440, 900, false, 0, '/tmp/wdshots/wa-pdp-desk-ar.png', '.pdp__buy');
await shot('/products/upholstered-chair-wood-legs', 390, 844, true, 0, '/tmp/wdshots/wa-pdp-phone-ar.png', '.pdp__ask');
await b.close();
