// Lokaler Test ohne Vercel-Konto: node dev-server.js  →  http://localhost:3000
// Zeigt die Seiten aus public/ und leitet POST /api/cerere an api/cerere.js weiter (wie auf Vercel).
// Die Werte für n8n liest er aus .env.local (Vorlage: env.local.example). Nur die Standardbibliothek von Node.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(root, '.env.local');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#')) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  console.log('.env.local geladen');
} else {
  console.log('Hinweis: keine .env.local gefunden, das Formular meldet dann „Server nicht eingerichtet“.');
}
const { POST } = await import('./api/cerere.js');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const PORT = Number(process.env.PORT || 3000);

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/cerere') {
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    const request = new Request(url, { method: 'POST', headers: req.headers, body: Readable.toWeb(req), duplex: 'half' });
    const r = await POST(request);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
    console.log(new Date().toLocaleTimeString(), 'POST /api/cerere →', r.status);
    return;
  }
  let file = path.join(root, 'public', decodeURIComponent(url.pathname));
  if (!file.startsWith(path.join(root, 'public'))) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Seite läuft: http://localhost:${PORT}/  (Formular: http://localhost:${PORT}/angebot/)`));
