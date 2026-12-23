// Renders every product image and the light-mode stills from the 3D models.
// Needs the dev server running (npx vite). Output: public/renders/*.webp + src/data/seed/lite-manifest.json
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const only = process.argv[2] || 'all';
const OUT = 'public/renders'; fs.mkdirSync(`${OUT}/nodes`, { recursive: true });
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true, protocolTimeout: 600000 });
const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message));
await p.setViewport({ width: 1600, height: 1000 });
await p.goto('http://localhost:5173/render.html', { waitUntil: 'networkidle0', timeout: 300000 });
await p.waitForFunction('window.R && window.R.ready', { timeout: 300000 });
const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
const info = await p.evaluate(() => ({ products: R.products, nodes: R.nodes }));
if (only === 'all' || only === 'products') {
  for (const pr of info.products) {
    for (const [ci, col] of pr.colors.entries()) {
      const views = ci === 0 ? ['hero', 'front', 'side', 'detail'] : ['hero'];
      for (const v of views) save(`${OUT}/${pr.slug}-${col}-${v}.webp`, await p.evaluate((s, c, v) => R.studio(s, c, v), pr.slug, col, v));
      if (ci === 0) { const rs = await p.evaluate((id) => R.roomShot(id), pr.id); if (rs) save(`${OUT}/${pr.slug}-${col}-room.webp`, rs); }
    }
    console.log('done', pr.slug);
  }
}
if (only === 'all' || only === 'nodes') {
  const manifest = { aspect: 1.6, nodes: {}, portraitAspect: 0.5625, portrait: {} };
  await p.setViewport({ width: 1600, height: 1600 });
  for (const id of info.nodes) {
    const r = await p.evaluate((id) => R.nodeShot(id, false), id);
    save(`${OUT}/nodes/${id}.webp`, r.img);
    manifest.nodes[id] = { img: `renders/nodes/${id}.webp`, dots: r.dots, links: r.links };
    const q = await p.evaluate((id) => R.nodeShot(id, true), id);
    save(`${OUT}/nodes/${id}-p.webp`, q.img);
    manifest.portrait[id] = { img: `renders/nodes/${id}-p.webp`, dots: q.dots, links: q.links };
    console.log('node', id, r.dots.length, r.links.length, q.dots.length, q.links.length);
  }
  fs.writeFileSync('src/data/seed/lite-manifest.json', JSON.stringify(manifest, null, 1));
}
await b.close();
