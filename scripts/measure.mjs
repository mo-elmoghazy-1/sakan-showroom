// node scripts/measure.mjs <baseUrl> <label>
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const [base, label, selArg, tier] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
async function run(name, hash, mobile, readySel) {
  const p = await b.newPage();
  const c = await p.target().createCDPSession();
  await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  let bytes = 0; c.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
  if (mobile) {
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 4e6 / 8, uploadThroughput: 1e6 / 8 });
    await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  } else await p.setViewport({ width: 1440, height: 900 });
  await p.evaluateOnNewDocument(() => {
    window.__lcp = 0; window.__fcp = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  });
  if (tier) await p.evaluateOnNewDocument((t) => { try { localStorage.setItem('sk-quality', t); } catch {} }, tier);
  await c.send('Performance.enable');
  const t0 = Date.now();
  await p.goto(base + hash, { waitUntil: 'load', timeout: 300000 });
  const loadMs = Date.now() - t0;
  let readyMs = null;
  if (readySel) { try { await p.waitForSelector(readySel, { timeout: 120000 }); readyMs = Date.now() - t0; } catch { readyMs = 'timeout'; } }
  try { await p.waitForNetworkIdle({ idleTime: 800, timeout: 120000 }); } catch {}
  await new Promise(r => setTimeout(r, 1000));
  const m = await p.evaluate(() => ({ fcp: Math.round(window.__fcp), lcp: Math.round(window.__lcp), dcl: Math.round(performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd || 0) }));
  const pm = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const r = { label, name, mobile, MB: +(bytes / 1048576).toFixed(2), loadMs, readyMs, ...m, scriptS: +(pm.ScriptDuration || 0).toFixed(2), heapMB: +((pm.JSHeapUsedSize || 0) / 1048576).toFixed(1) };
  console.log(JSON.stringify(r));
  await p.close();
}
const sel = selArg || '.sk-dot, .hs-dot';
await run('home', '#home', false, null);
await run('home', '#home', true, null);
await run('showroom', '#showroom', false, sel);
await run('showroom', '#showroom', true, sel);
await b.close();
