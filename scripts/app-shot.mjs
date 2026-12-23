// node scripts/app-shot.mjs <baseUrl> <outPrefix> <w> <h> <tier> <steps.json>
// steps: [{hash, wait, js, shot}]
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const [base, out, w, h, tier, stepsJson, mobile] = process.argv.slice(2);
const steps = JSON.parse(stepsJson);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
const p = await b.newPage(); const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
p.on('requestfailed', r => errs.push('reqfail: ' + r.url().slice(-80)));
await p.setViewport({ width: +w, height: +h, isMobile: mobile === '1', hasTouch: mobile === '1', deviceScaleFactor: 1 });
await p.evaluateOnNewDocument((tier) => { try { localStorage.setItem('sk-quality', tier); } catch {} }, tier);
await p.goto(base, { waitUntil: 'networkidle0', timeout: 180000 });
for (const [i, s] of steps.entries()) {
  if (s.hash !== undefined) await p.evaluate((hh) => { location.hash = hh; }, s.hash);
  if (s.js) { try { await p.evaluate(s.js); } catch (e) { errs.push('step js: ' + e.message); } }
  if (s.click) { try { await p.click(s.click); } catch (e) { errs.push('click ' + s.click + ': ' + e.message); } }
  await new Promise(r => setTimeout(r, s.wait ?? 1500));
  if (s.shot) await p.screenshot({ path: `${out}-${s.shot}.png`, fullPage: !!s.full });
  if (s.log) console.log(s.shot || i, await p.evaluate(s.log));
}
console.log(errs.slice(0, 20).join('\n') || 'no errors');
await b.close();
