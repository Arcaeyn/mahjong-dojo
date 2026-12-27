// node tests/serve.mjs: the website on http://localhost:4173 with a pretend Google Sheet behind it. The password is "test".
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { google, revenueCat } from './fake-google.mjs';

const root = new URL('..', import.meta.url).pathname, port = Number(process.env.PORT) || 4173;
const g = google({ http: revenueCat() });
for (const [slug, name] of [['sarah', 'Sarah'], ['mei', 'Mei']]) g.owner({ type: 'link', slug, name });
for (let i = 0; i < 400; i++) g.post({ type: 'visit', variant: ['appstore', 'open', 'open', 'tap', 'hop'][i % 5], source: ['tiktok', 'instagram', 'direct', 'sarah'][i % 4] });
g.sheets['AB test visits'].rows.slice(1).forEach((r, i) => { r[0] = new Date(Date.now() - (i % 60) * 36e5); }); // over the last 2 and a half days
g.owner({ type: 'connect', service: 'revenuecat', key: 'sk_test' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/exec') {
    let body = ''; for await (const c of req) body += c;
    res.setHeader('content-type', 'application/json');
    const d = g.post(JSON.parse(body));
    if (process.env.OLD && d.v) d.v = 2; // the page as it looks before the sheet's script is updated
    res.end(JSON.stringify(d)); return;
  }
  for (const p of [path, path + '.html', join(path, 'index.html')]) {
    const file = join(root, normalize(p));
    if (!file.startsWith(root)) break;
    try {
      let data = await readFile(file);
      if (p === '/waitlist/config.js') data = String(data).replace(/ENDPOINT = '[^']*'/, "ENDPOINT = '/exec'");
      res.setHeader('content-type', TYPES[extname(p)] || 'text/plain'); res.end(data); return;
    } catch { /* try the next one */ }
  }
  res.statusCode = 404; res.end('Not found');
}).listen(port, () => console.log(`http://localhost:${port}/dashboard`));
