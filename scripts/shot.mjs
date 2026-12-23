// usage: node scripts/shot.mjs <url> <out.png> <w> <h> [jsBeforeShot] [waitMs]
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const [url, out, w = 1440, h = 900, js = '', wait = 2500] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
await p.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
await p.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
await new Promise(r => setTimeout(r, +wait));
if (js) { await p.evaluate(js); await new Promise(r => setTimeout(r, +wait)); }
await p.screenshot({ path: out });
console.log(errs.slice(0, 15).join('\n') || 'no errors');
await b.close();
