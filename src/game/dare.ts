// A friend's challenge. The results' Share!!! link stands for the round's score, so it spreads the game
// as a dare: whoever opens it sees "A friend cast out 12 devils. How many can you?" as the menu's
// subtitle, kept between visits until they beat it. After each round the results line says how many
// more it takes, or that they won, and then it's gone (dare.* in the locale files).
//
// The link carries an id (?lang=ro&p=k7m2x9qa4c), not the number: the game makes the id up and saves it
// with the score on the server (api/score.ts, lib/scores.ts). Links shared offline, and the ones from
// before the ids, carry the score itself (?lang=ro&draci=12); the game takes both.
//
// Share!!! first asks the sharer's name (main.ts); it goes with the score, and the friend's menu says
// "Ion: I cast out 12 devils! How many can you?": their own first-person headline, so no language
// needs a he or she form.
import { t, save, store, type Pending } from './core.js';
import { paintDay } from './days.js';

const DARE = 'draci';                        // the address's key for a score
const LINK = 'p';                            // ...and for a saved score's id
const ID = /^[2-9a-hjkmnp-z]{10}$/;          // as lib/scores.ts: no 0 and o, no 1, l and i
const ABC = '23456789abcdefghjkmnpqrstuvwxyz';
const sub = document.querySelector('#menu .sub') as HTMLElement;
const isScore = (n: number) => Number.isInteger(n) && n > 0 && n <= 9999;
// a name as the server keeps it (lib/scores.ts): letters, digits, spaces, - and ', at most 20; no dots, so no web addresses
export const cleanName = (s?: string | null) => [...String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}'’ -]+/gu, ' ').replace(/\s+/g, ' ').trim()]
  .slice(0, 20).join('').trim();

// After the saved game loads: the score in the address becomes the challenge (a newer link replaces an
// older one). An id's score comes from the server, so it shows a moment later; offline it doesn't come.
// Both leave the address, so a reload after beating it doesn't bring it back; so does &play, which the
// link preview's page adds when it sends a browser on (api/dare.ts).
export function takeDare() {
  try {
    const u = new URL(location.href), v = u.searchParams.get(DARE), id = u.searchParams.get(LINK);
    if (v === null && id === null) return;
    if (v !== null && /^\d{1,4}$/.test(v)) setDare(+v);
    if (id !== null && ID.test(id)) {
      fetch(`/api/score?id=${id}`).then(r => (r.ok ? r.json() : null)).then(s => s && setDare(s.n, cleanName(s.name))).catch(() => {});
    }
    u.searchParams.delete(DARE);
    u.searchParams.delete(LINK);
    u.searchParams.delete('play');
    history.replaceState(history.state, '', u);
  } catch (e) { /* ignore */ }
}
function setDare(n: number, name = '') {
  if (!isScore(n)) return;
  save.dare = n;
  save.dareName = name;
  store();
  if (i18next.isInitialized) paintDare();   // otherwise setLang paints it
}

// What a shared link adds for the round's score n and the sharer's name (main.ts): its id, made up
// here. The save runs in the background, so the share sheet opens on the tap, and a friend opens the
// link later anyway. Sharing the same again gives the same link. Offline, the link carries the
// number instead, and no name.
let last: Pending | null = null;
export function dareParam(n: number, name = '') {
  if (!navigator.onLine) return `${DARE}=${n}`;
  const lang = i18next.language;
  if (!last || last.n !== n || last.lang !== lang || (last.name || '') !== name) {
    last = { id: Array.from(crypto.getRandomValues(new Uint8Array(10)), b => ABC[b % ABC.length]).join(''), n, lang };
    if (name) last.name = name;
    send(last);
  }
  return `${LINK}=${last.id}`;
}
// keepalive: the save goes through even if the phone puts the page away for the share sheet. A save
// that fails on the way or on a busy server is kept (the last five) and tried again when the game
// next starts or comes back online; one the server refuses is dropped.
function send(s: Pending) {
  fetch('/api/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s), keepalive: true })
    .then(r => { if (r.status === 429 || r.status >= 500) throw new Error(`score not saved: ${r.status}`); })
    .catch(() => {
      const list = Array.isArray(save.pending) ? save.pending : [];
      if (!list.some(p => p.id === s.id)) { save.pending = [...list, s].slice(-5); store(); }
    });
}
export function sendPending() {
  const list = Array.isArray(save.pending) ? save.pending : [];
  if (!list.length || !navigator.onLine) return;
  save.pending = [];
  store();
  list.forEach(send);
}
addEventListener('online', sendPending);

// Called when the language changes (main.ts), after the holy day's line: a challenge goes over it.
// Once beaten, the usual subtitle (or the day's) is back.
export function paintDare() {
  const on = save.dare > 0;
  if (!on && !sub.classList.contains('dare')) return;
  sub.classList.toggle('dare', on);
  if (on) {
    sub.textContent = save.dareName ? `${save.dareName}: ${t('dare.title', { count: save.dare })} ${t('dare.you')}` : t('dare.menu', { count: save.dare });
    return;
  }
  sub.textContent = t('menu.sub');
  paintDay();
}

// The results line for a round, or '' without a challenge. Beating the friend's score ends it.
export function dareLine(n: number) {
  const d = save.dare;
  if (!(d > 0)) return '';
  if (n <= d) return t('dare.left', { count: d - n + 1, friend: d });
  save.dare = 0;
  save.dareName = '';
  store();
  paintDare();
  return t('dare.won', { friend: d });
}
