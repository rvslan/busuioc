#!/usr/bin/env node
// Local server for Busuioc Automat 3000. It serves public/, the same files Vercel serves, and the
// functions in api/ (the link preview of a shared score).
//
//   npm run dev          http://localhost:3000 (on a phone this is tap mode only)
//   npm run dev:https    https://<your-computer-ip>:3443, so phones allow the motion sensor
//
// Options: --https, --port <n>, --host <address> (default 0.0.0.0, so a phone on your Wi-Fi can reach it)
//
// Phones only give motion-sensor data to HTTPS pages. --https makes a self-signed certificate
// (once, into .certs/). Your phone will warn that it isn't trusted: for a local test that's
// expected, so open the advanced options and continue to the page.

import { createServer as createHttpServer, type IncomingHttpHeaders, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createReadStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'public');
const CERTS = join(ROOT, '.certs');

// The functions' keys (the Upstash Redis database, see lib/redis.ts) come from .env when there is one.
// On Vercel they are the project's environment variables. Node 20.12 or later reads the file.
if (existsSync(join(ROOT, '.env'))) process.loadEnvFile?.(join(ROOT, '.env'));

const args = process.argv.slice(2);
const opt = <T>(name: string, fallback: T) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const useHttps = args.includes('--https');
const port = Number(opt('--port', useHttps ? 3443 : 3000));
const host = opt('--host', '0.0.0.0');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function lanIp() {
  for (const list of Object.values(networkInterfaces())) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) return n.address;
  }
  return '127.0.0.1';
}

function certificate(ip: string) {
  const cert = join(CERTS, 'cert.pem'), key = join(CERTS, 'key.pem');
  if (!existsSync(cert) || !existsSync(key)) {
    mkdirSync(CERTS, { recursive: true });
    const base = ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365',
      '-subj', '/CN=aghiasma-local', '-keyout', key, '-out', cert];
    try {
      execFileSync('openssl', [...base, '-addext', `subjectAltName=IP:${ip},IP:127.0.0.1,DNS:localhost`], { stdio: 'ignore' });
    } catch {
      try {
        execFileSync('openssl', base, { stdio: 'ignore' });
      } catch {
        console.error("Couldn't create a certificate with openssl. Run `npm run dev` instead (tap mode on phones).");
        process.exit(1);
      }
    }
  }
  return { cert: readFileSync(cert), key: readFileSync(key) };
}

// The routes in vercel.json that send an address elsewhere, as Vercel applies them, so /?lang=el gets
// public/index.el.html here too, and a link-preview bot's /?draci=12 gets api/dare.ts. Only what
// vercel.json uses: a path pattern, conditions on the query and headers (has, missing), and a
// destination; routes that only set headers are skipped. Read on every request, so a new vercel.json
// (npm run build) needs no restart.
type Cond = { type: string; key: string; value?: string };
type Route = { src?: string; dest?: string; handle?: string; has?: Cond[]; missing?: Cond[] };
function rewrite(url: URL, headers: IncomingHttpHeaders) {
  let routes: Route[] = [];
  try { routes = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')).routes || []; } catch { /* no routes */ }
  const value = (h: Cond) => (h.type === 'query' ? url.searchParams.get(h.key) : h.type === 'header' ? headers[h.key.toLowerCase()] ?? null : null);
  const holds = (h: Cond) => value(h) !== null && (h.value === undefined || new RegExp(`^(?:${h.value})$`).test(String(value(h))));
  for (const r of routes) {
    if (r.handle) break;   // the files come next
    if (!r.dest || !new RegExp(`^(?:${r.src})$`).test(url.pathname)) continue;
    if ((r.has || []).every(holds) && !(r.missing || []).some(holds)) return r.dest;
  }
  return url.pathname;
}

// A function in api/ (api/card.ts answers /api/card), called the way Vercel calls it: with a web
// Request, for its export named after the method, sending back the Response it returns.
async function callApi(name: string, req: IncomingMessage, res: ServerResponse, search: string) {
  const mod = await import(pathToFileURL(join(ROOT, 'api', `${name}.ts`)).href);
  const fn: ((r: Request) => Promise<Response>) | undefined = mod[req.method || 'GET'];
  if (!fn) { res.writeHead(405).end(); return; }
  const headers = Object.entries(req.headers).filter((h): h is [string, string] => typeof h[1] === 'string');
  // like Vercel: the client's address in x-forwarded-for (api/score.ts limits saves by it)
  if (!req.headers['x-forwarded-for']) headers.push(['x-forwarded-for', req.socket.remoteAddress || '']);
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req);
  const request = new Request(`http://${req.headers.host || 'localhost'}/api/${name}${search}`, { method: req.method, headers, body });
  const answer = await fn(request);
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  res.end(req.method === 'HEAD' || !answer.body ? undefined : Buffer.from(await answer.arrayBuffer()));
}

// a request's body, up to 64 KB (the functions take far less)
const readBody = (req: IncomingMessage) => new Promise<Buffer>((done, fail) => {
  const parts: Buffer[] = [];
  let size = 0;
  req.on('data', (chunk: Buffer) => {
    size += chunk.length;
    if (size > 65536) { fail(new Error('body too large')); req.destroy(); } else parts.push(chunk);
  });
  req.on('end', () => done(Buffer.concat(parts)));
  req.on('error', fail);
});

async function handle(req: IncomingMessage, res: ServerResponse) {
  let path, url;
  try {
    url = new URL(req.url || '/', 'http://localhost');
    path = decodeURIComponent(rewrite(url, req.headers));
  } catch {
    res.writeHead(400).end();
    return;
  }
  const api = /^\/api\/([a-z][\w-]*)$/.exec(path);   // not api/_card/: folders starting with _ hold no functions
  if (api && existsSync(join(ROOT, 'api', `${api[1]}.ts`))) {
    try { await callApi(api[1], req, res, url.search); } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500).end(); }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {   // files only take GET and HEAD; the functions say for themselves
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(PUBLIC, path));
  if (!file.startsWith(PUBLIC + sep)) {   // no escaping public/ with ../
    res.writeHead(403).end();
    return;
  }
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not a file');
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}

const ip = lanIp();
const server = useHttps ? createHttpsServer(certificate(ip), handle) : createHttpServer(handle);
server.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Try: npm run dev -- --port 4000` : e.message);
  process.exit(1);
});
server.listen(port, host, () => {
  const scheme = useHttps ? 'https' : 'http';
  console.log('Busuioc Automat 3000');
  console.log(`  On this computer:  ${scheme}://localhost:${port}`);
  if (host === '0.0.0.0') console.log(`  On your phone:     ${scheme}://${ip}:${port}  (same Wi-Fi)`);
  if (!useHttps) console.log('  Shaking needs HTTPS on phones: use npm run dev:https');
  console.log('  Ctrl+C to stop.');
});
