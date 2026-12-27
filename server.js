#!/usr/bin/env node
// Local server for Busuioc Automat 3000. It serves public/, the same files Vercel serves.
//
//   npm run dev          http://localhost:3000 (on a phone this is tap mode only)
//   npm run dev:https    https://<your-computer-ip>:3443, so phones allow the motion sensor
//
// Options: --https, --port <n>, --host <address> (default 0.0.0.0, so a phone on your Wi-Fi can reach it)
//
// Phones only give motion-sensor data to HTTPS pages. --https makes a self-signed certificate
// (once, into .certs/). Your phone will warn that it isn't trusted: for a local test that's
// expected, so open the advanced options and continue to the page.

import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createReadStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'public');
const CERTS = join(ROOT, '.certs');

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const useHttps = args.includes('--https');
const port = Number(opt('--port', useHttps ? 3443 : 3000));
const host = opt('--host', '0.0.0.0');

const TYPES = {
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

function certificate(ip) {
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

// The routes in vercel.json that send an address to another file, as Vercel applies them, so
// /?lang=el gets public/index.el.html here too. Only what vercel.json uses: a path pattern, conditions
// on the query, and a destination; header routes are skipped. Read on every request, so a new
// vercel.json (npm run pages) needs no restart.
function rewrite(url) {
  let routes = [];
  try { routes = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')).routes || []; } catch { /* no routes */ }
  for (const r of routes) {
    if (r.handle) break;   // the files come next
    if (!r.dest || !new RegExp(`^(?:${r.src})$`).test(url.pathname)) continue;
    const ok = (r.has || []).every(h => h.type === 'query' && url.searchParams.has(h.key)
      && (h.value === undefined || new RegExp(`^(?:${h.value})$`).test(url.searchParams.get(h.key))));
    if (ok) return r.dest;
  }
  return url.pathname;
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let path;
  try {
    path = decodeURIComponent(rewrite(new URL(req.url, 'http://localhost')));
  } catch {
    res.writeHead(400).end();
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
server.on('error', e => {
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
