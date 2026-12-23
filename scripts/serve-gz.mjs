// node scripts/serve-gz.mjs <dir> <port>  — static server with gzip for text, like a real host
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const [dir, port] = process.argv.slice(2);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
http.createServer((q, r) => {
  let f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); }
    const ext = path.extname(f), h = { 'content-type': T[ext] || 'application/octet-stream', 'cache-control': 'no-store' };
    if (/html|js|css|json|svg/.test(ext) && /gzip/.test(q.headers['accept-encoding'] || '')) { d = zlib.gzipSync(d, { level: 6 }); h['content-encoding'] = 'gzip'; }
    r.writeHead(200, h); r.end(d); });
}).listen(+port);
