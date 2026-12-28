// The service worker: it keeps a copy of the whole game, so the installed app opens at once and plays
// offline. Every version of the game gets its own copy, named after VERSION. A new version is
// downloaded in the background and takes over when it is complete; pwa.ts reloads the page next time it
// comes back to the menu. Pages and files always come from one copy, so they never mix versions.
// The fonts (fonts/) are kept as they are used, in a copy of their own: a page needs only the files
// for its own alphabet, and the rest would add 1.3 MB to every copy.
// It is a classic script in the worker's scope: `sw` is that scope, typed as a service worker's.

/* files: written into the built public/sw.js by scripts/build-pages.ts (npm run build) */
const VERSION: string = 'dev';
const FILES: string[] = [];
/* /files */

const sw = self as unknown as ServiceWorkerGlobalScope;
const GAME = 'busuioc-' + VERSION, FONTS = 'busuioc-fonts-2';   // -2: from the site, not Google (the old copy is deleted)
const LANGS = FILES.map(f => /^\/index\.(\w+)\.html$/.exec(f)?.[1]).filter(code => code !== undefined);
const HAVE = new Set(FILES);

sw.addEventListener('install', e => {
  // around the browser's own cache (the sounds' header lets it keep them a day): straight from the server
  e.waitUntil(caches.open(GAME)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => sw.skipWaiting()));
});

sw.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('busuioc-') && k !== GAME && k !== FONTS).map(k => caches.delete(k))))
    .then(() => sw.clients.claim()));
});

sw.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/fonts/')) { e.respondWith(font(e)); return; }
    // the pages as Vercel serves them: /?lang=el is index.el.html, / and anything else on it is index.html
    let path = url.pathname;
    const lang = url.searchParams.get('lang') ?? '';
    if (req.mode === 'navigate' && path === '/') path = LANGS.includes(lang) ? `/index.${lang}.html` : '/index.html';
    if (HAVE.has(path)) e.respondWith(caches.match(path, { cacheName: GAME }).then(hit => hit || fetch(req)));
    return;
  }
});

// fonts: the kept copy once there is one (a font file never changes under its name); the network the first time.
function font(e: FetchEvent) {
  const req = e.request;
  return caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) e.waitUntil(c.put(req, res.clone()));
    return res;
  })));
}
