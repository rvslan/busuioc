// The menu's loading bar, a joke: it fills up, then sticks at 99% for good while its line keeps
// promising progress. A tap shows the next line; every fifth tap it reaches 100%... for a moment.
// It runs only while the menu is on screen.
import { $, el, t } from './core.js';
import { calm } from './fx.js';

const STUCK = 99;
// the climb, as [ms, %]: quick, a stall, a jump, then a crawl, like a real one
const CLIMB = [[0, 0], [300, 34], [700, 38], [950, 71], [1500, 93], [1900, 98], [2300, STUCK]];
const SWAP = 2600;      // ms between lines
const DONE_EVERY = 5;   // taps to "finish"
const DONE_LEN = 1500;  // ms at 100% before it drops back

const box = $('load');
const msgs = box.querySelectorAll('.l-msg'), pcts = box.querySelectorAll('.l-pct');
let on = false, line = 0, taps = 0, t0 = 0, raf = 0, swapT = 0, doneT = 0;

function setPct(p) {
  box.style.setProperty('--p', p);
  for (const n of pcts) n.textContent = Math.floor(p) + '%';
}
// Shows the current line. Also called when the language changes (main.js).
export function paintLoad() {
  if (!i18next.isInitialized) return;   // the page's own first line stays until the texts load
  const list = t('menu.loading', { returnObjects: true });
  const text = doneT ? t('menu.loadDone') : Array.isArray(list) ? list[line % list.length] : '';
  for (const n of msgs) n.textContent = text;
}
function next() { line++; paintLoad(); }
// a new line stays its full time
function swapEvery() { clearInterval(swapT); swapT = setInterval(next, SWAP); }

function climb(now) {
  const ms = now - t0;
  let i = 1;
  while (i < CLIMB.length - 1 && CLIMB[i][0] < ms) i++;
  const [a, pa] = CLIMB[i - 1], [b, pb] = CLIMB[i];
  const p = ms >= b ? pb : pa + (pb - pa) * (ms - a) / (b - a);
  setPct(p);
  raf = p < STUCK ? requestAnimationFrame(climb) : 0;
}

function start() {
  if (on) return;
  on = true;
  line = 0;
  taps = 0;
  paintLoad();
  swapEvery();
  if (calm.matches) { setPct(STUCK); return; }
  setPct(0);
  t0 = performance.now();
  raf = requestAnimationFrame(climb);
}
function stop() {
  on = false;
  cancelAnimationFrame(raf);
  clearInterval(swapT);
  clearTimeout(doneT);
  raf = swapT = doneT = 0;
  box.classList.remove('done');
}

box.addEventListener('click', () => {
  if (!on || doneT) return;
  taps++;
  if (taps % DONE_EVERY === 0) {
    cancelAnimationFrame(raf);
    raf = 0;
    clearInterval(swapT);
    box.classList.add('done');
    setPct(100);
    doneT = setTimeout(() => {
      doneT = 0;
      box.classList.remove('done');
      setPct(STUCK);
      next();
      swapEvery();
    }, DONE_LEN);
    paintLoad();
    return;
  }
  if (!calm.matches) box.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
  next();
  swapEvery();
});

// The menu is on screen while it has the class "on" (see show in core.js).
const menuOn = () => el.menu.classList.contains('on');
new MutationObserver(() => (menuOn() ? start() : stop())).observe(el.menu, { attributes: true, attributeFilter: ['class'] });
if (menuOn()) start();
