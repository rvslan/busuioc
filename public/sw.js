// The service worker: it keeps a copy of the whole game, so the installed app opens at once and plays
// offline. Every version of the game gets its own copy, named after VERSION. A new version is
// downloaded in the background and takes over when it is complete; pwa.js reloads the page next time it
// comes back to the menu. Pages and files always come from one copy, so they never mix versions.
// The fonts (fonts/) are kept as they are used, in a copy of their own: a page needs only the files
// for its own alphabet, and the rest would add 1.3 MB to every copy.

/* files: written by scripts/build-pages.js (npm run pages) */
const VERSION = '6fd7de2479a5';
const FILES = [
  '/game/boss.js',
  '/game/config.js',
  '/game/core.js',
  '/game/dare.js',
  '/game/days.js',
  '/game/egg.js',
  '/game/fx.js',
  '/game/imps.js',
  '/game/loading.js',
  '/game/lurk.js',
  '/game/main.js',
  '/game/poke.js',
  '/game/pwa.js',
  '/game/round.js',
  '/game/sprites.js',
  '/i18n.js',
  '/img/basil.webp',
  '/img/demon-cry.webp',
  '/img/icon-192.png',
  '/img/logo-400.webp',
  '/img/logo-660.webp',
  '/img/logo.webp',
  '/index.bg.html',
  '/index.el.html',
  '/index.en.html',
  '/index.html',
  '/index.mk.html',
  '/index.ro.html',
  '/index.ru.html',
  '/index.sr.html',
  '/index.uk.html',
  '/locales/bg.json',
  '/locales/el.json',
  '/locales/en.json',
  '/locales/mk.json',
  '/locales/ro.json',
  '/locales/ru.json',
  '/locales/sr.json',
  '/locales/uk.json',
  '/manifest.webmanifest',
  '/sound.js',
  '/sounds/chant-loop.wav',
  '/sounds/click.wav',
  '/sounds/jingle.wav',
  '/style.css',
  '/vendor/i18next.min.js',
];
/* /files */

const GAME = 'busuioc-' + VERSION, FONTS = 'busuioc-fonts-2';   // -2: from the site, not Google (the old copy is deleted)
const LANGS = FILES.map(f => /^\/index\.(\w+)\.html$/.exec(f)).filter(Boolean).map(m => m[1]);
const HAVE = new Set(FILES);

self.addEventListener('install', e => {
  // around the browser's own cache (the sounds' header lets it keep them a day): straight from the server
  e.waitUntil(caches.open(GAME)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('busuioc-') && k !== GAME && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/fonts/')) { e.respondWith(font(e)); return; }
    // the pages as Vercel serves them: /?lang=el is index.el.html, / and anything else on it is index.html
    let path = url.pathname;
    if (req.mode === 'navigate' && path === '/') path = LANGS.includes(url.searchParams.get('lang')) ? `/index.${url.searchParams.get('lang')}.html` : '/index.html';
    if (HAVE.has(path)) e.respondWith(caches.match(path, { cacheName: GAME }).then(hit => hit || fetch(req)));
    return;
  }
});

// fonts: the kept copy once there is one (a font file never changes under its name); the network the first time.
function font(e) {
  const req = e.request;
  return caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) e.waitUntil(c.put(req, res.clone()));
    return res;
  })));
}
