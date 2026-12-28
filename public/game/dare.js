// A friend's challenge. The results' Share!!! link carries the round's score (?lang=ro&draci=12), so it
// spreads the game as a dare: whoever opens it sees "A friend cast out 12 devils. How many can you?" as
// the menu's subtitle, kept between visits until they beat it. After each round the results line says
// how many more it takes, or that they won, and then it's gone (dare.* in the locale files).
import { t, save, store } from './core.js';
import { paintDay } from './days.js';

export const DARE = 'draci';   // the address's key for the score
const sub = document.querySelector('#menu .sub');

// After the saved game loads: a score in the address becomes the challenge (a newer link replaces an
// older one), and it leaves the address, so a reload after beating it doesn't bring it back; so does
// &play, which the link preview's page adds when it sends a browser on (api/dare.js).
export function takeDare() {
  try {
    const u = new URL(location.href), v = u.searchParams.get(DARE);
    if (v === null) return;
    if (/^\d{1,4}$/.test(v) && +v > 0) { save.dare = +v; store(); }
    u.searchParams.delete(DARE);
    u.searchParams.delete('play');
    history.replaceState(history.state, '', u);
  } catch (e) { /* ignore */ }
}

// Called when the language changes (main.js), after the holy day's line: a challenge goes over it.
// Once beaten, the usual subtitle (or the day's) is back.
export function paintDare() {
  const on = save.dare > 0;
  if (!on && !sub.classList.contains('dare')) return;
  sub.classList.toggle('dare', on);
  if (on) { sub.textContent = t('dare.menu', { count: save.dare }); return; }
  sub.textContent = t('menu.sub');
  paintDay();
}

// The results line for a round, or '' without a challenge. Beating the friend's score ends it.
export function dareLine(n) {
  const d = save.dare;
  if (!(d > 0)) return '';
  if (n <= d) return t('dare.left', { count: d - n + 1, friend: d });
  save.dare = 0;
  store();
  paintDare();
  return t('dare.won', { friend: d });
}
