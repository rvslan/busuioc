// The menu's lurking devil: leave the menu alone for a while and the round's taunting devil peeks in
// there too, with a line that gets ruder every few seconds (menu.taunts, in order; the last one stays).
// Any touch or key sends him off and starts the wait over. He waits while the about sheet or the
// language list is open, and only lurks while the menu is on screen.
import { MENU_IDLE, MENU_SWAP } from './config.js';
import { el, t, list, onShow } from './core.js';

// a copy of the round's devil (#peek), so the drawing lives in one place in index.html
const box = el.peek.cloneNode(true) as HTMLElement, say = box.querySelector('.taunt') as HTMLElement;
box.id = 'lurk';
say.id = 'lurk-say';
say.textContent = '';
el.menu.append(box);

let line = -1, waitT = 0, swapT = 0;

// He stands at the right edge beside the logo, with his line over it: just above the subtitle (the
// holy days' jokes are there), unless that would push the bubble under the top buttons (small phones).
function place() {
  const menu = el.menu.getBoundingClientRect(), sub = el.menu.querySelector('.sub')!.getBoundingClientRect(),
    bar = el.menu.querySelector('.bar')!.getBoundingClientRect();
  const lift = -say.offsetTop;   // how far his bubble rises above him
  box.style.top = Math.max(sub.top - 4 - box.offsetHeight, bar.bottom + 6 + lift) - menu.top + 'px';
}

function out() {
  if (!el.sheet.hidden || !el.langs.hidden || !i18next.isInitialized) { wait(); return; }
  const n = list('menu.taunts').length;
  line = (line + 1) % n;
  say.textContent = t(`menu.taunts.${line}`);   // one at a time, so the $t(menu.go) inside resolves
  place();
  box.classList.add('on');
  if (line < n - 1) swapT = setTimeout(out, MENU_SWAP);
}
function away() {
  clearTimeout(waitT);
  clearTimeout(swapT);
  box.classList.remove('on');
}
function wait() {
  away();
  waitT = setTimeout(out, MENU_IDLE);
}

const menuOn = () => el.menu.classList.contains('on');
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { if (menuOn()) wait(); }, true);
onShow(screen => (screen === el.menu ? wait() : away()));
if (menuOn()) wait();
