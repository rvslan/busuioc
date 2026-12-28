// Install as an app. The service worker (sw/sw.ts) keeps a copy of the game, so it opens at once and plays
// offline. After the first finished round, a banner over the bottom of the menu offers to install it, and
// the about sheet keeps a button for later. Chrome and Edge (Android, computers) have an install dialog of
// their own, which the banner's button opens. iPhone has none, so there the banner shows where Safari keeps
// "Add to Home Screen". Once installed, or in an app's built-in browser (which can't install), nothing shows.
import { $, el, t, toast, save, store, G, onShow } from './core.js';

const LATER = 30 * 864e5;   // ms: "Nu acum" puts the banner away for 30 days

const ua = navigator.userAgent;
// Safari and the other browsers on iPhone and iPad (iPads say they are Macs), but not the built-in
// browsers of Facebook, Instagram, Line or the Google app
const iOS = (/iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) &&
  /Safari\//.test(ua) && !/FBAN|FBAV|Instagram|Line\/|GSA\//.test(ua);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let offer: BeforeInstallPromptEvent | null = null;   // Chrome's install dialog, held for our button (it opens once)
let asked = false;    // the about sheet's button asked for the iPhone steps
const banner = $('pwa'), aboutBtn = $('pwa-menu');

// Losing the connection, and getting it back: a word from the devils (net.* in the locale files). Not in a
// round or its pause, where the bubble would sit over the game; the game plays on offline anyway.
function netJoke(kind: 'off' | 'on') {
  if (i18next.isInitialized && !G.on && !G.busy && !G.paused) toast(t(`net.${kind}`), 3200);
}
addEventListener('offline', () => netJoke('off'));
addEventListener('online', () => netJoke('on'));

// Shows or hides the banner and the about sheet's button. main.ts calls it once the progress is loaded.
export function paint() {
  const can = !installed() && (offer || iOS);
  aboutBtn.hidden = !can;
  banner.classList.toggle('ios', !offer);
  const away = Date.now() - (save.pwaLater || 0) < LATER;
  banner.hidden = !(can && (asked || (save.games >= 1 && !away)));
}
function later() {
  asked = false;
  save.pwaLater = Date.now();
  store();
  paint();
}
// Chrome: its dialog; iPhone: the steps. The about sheet's button calls it too (main.ts).
export async function install() {
  if (!offer) {
    asked = true;
    paint();
    if (!banner.hidden) $('pwa-ok').focus();
    return;
  }
  const o = offer;
  offer = null;
  o.prompt();
  const { outcome } = await o.userChoice;
  if (outcome === 'accepted') paint(); else later();
}

addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; paint(); });
addEventListener('appinstalled', () => { offer = null; paint(); });
$('pwa-yes').addEventListener('click', install);
$('pwa-no').addEventListener('click', later);
$('pwa-ok').addEventListener('click', later);
onShow(screen => { if (screen === el.menu) paint(); });

// The offline copy. Not while developing on this computer or the local network, so edits show at once
// (add ?sw to the address to try it there); a copy left from such a try is removed.
const devHost = /^(localhost|127\.[\d.]+|\[::1\]|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+|[\w-]+\.local)$/.test(location.hostname);
try {
  const sw = navigator.serviceWorker;
  if (sw && devHost && !/[?&]sw\b/.test(location.search)) {
    sw.getRegistrations().then(rs => rs.forEach(r => r.unregister()), () => {});
  } else if (sw) {
    // When a new version takes over a page that had the old one, load it the next time the app comes back
    // from the background to the menu, where there is nothing to lose. A first visit has nothing to replace.
    const had = !!sw.controller;
    let fresh = false;
    sw.addEventListener('controllerchange', () => { fresh = had; });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && fresh && el.menu.classList.contains('on') && el.sheet.hidden && el.langs.hidden) location.reload();
    });
    const register = () => sw.register('/sw.js').catch(err => console.warn('No offline copy:', err));
    if (document.readyState === 'complete') register(); else addEventListener('load', register);
  }
} catch (e) { /* no service workers here, as in a sandboxed frame */ }
