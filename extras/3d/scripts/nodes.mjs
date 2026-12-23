// Screenshot the lab page at every node: node scripts/nodes.mjs <outdir> [w] [h] [nodeIds,comma]
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const [out, w = 1280, h = 800, only = ''] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
const p = await b.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.setViewport({ width: +w, height: +h });
await p.goto('http://localhost:5173/lab.html?q=high', { waitUntil: 'networkidle0', timeout: 180000 });
await new Promise(r => setTimeout(r, 3000));
const ids = only ? only.split(',') : await p.evaluate(() => E.config.nodes.map(n => n.id));
for (const id of ids) {
  await p.evaluate((id) => { if (id.startsWith('@')) E.focusPlacement(id.slice(1)); else E.goToNode(id, { instant: true }); }, id);
  await new Promise(r => setTimeout(r, id.startsWith('@') ? 2200 : 900));
  await p.screenshot({ path: `${out}/${id.replace('@','P-')}.png` });
}
console.log(errs.slice(0, 10).join('\n') || 'no errors');
await b.close();
