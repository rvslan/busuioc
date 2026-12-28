// The logo's easter egg. Tap the logo seven times in a row: each tap wobbles it a little more, then
// a church lady off screen scolds you ("Nu te juca cu cele sfinte!") and throws her slipper at the
// devil in it. The logo is left crooked until the next tap or until the menu comes back. Each time
// brings the next line (egg.lines in the locale files), and the slipper comes from the other side.
import { $, el, list, buzz, onShow } from './core.js';
import { calm } from './fx.js';

const TAPS = 7;          // taps in a row
const GAP = 1500;        // ms: a longer pause starts the count over
const FLY = 1100;        // ms: the slipper's whole flight
const HIT = .32;         // the part of the flight before it lands
const SAY = 3000;        // ms the line stays up
const TILT = 7;          // degrees the logo is left crooked
const AIM = [.42, .41];  // the devil's head, as fractions of the logo drawing

const logo = $<HTMLImageElement>('logo'), say = $('egg-say'), papuc = $('papuc'), bar = el.menu.querySelector('.bar') as HTMLElement;
let taps = 0, last = 0, times = 0, busy = false, tilt = 0, fly: Animation | null = null, timers: number[] = [];
const later = (fn: () => void, ms: number) => { timers.push(setTimeout(fn, ms)); };
function clear() { for (const id of timers) clearTimeout(id); timers = []; }

// the drawing inside the logo's box (object-fit: contain), in the menu's coordinates
function drawing() {
  const m = el.menu.getBoundingClientRect(), r = logo.getBoundingClientRect();
  const nw = logo.naturalWidth || 760, nh = logo.naturalHeight || 680, k = Math.min(r.width / nw, r.height / nh);
  const w = nw * k, h = nh * k;
  return { x: r.left - m.left + (r.width - w) / 2, y: r.top - m.top + (r.height - h) / 2, w, h, W: m.width, H: m.height, top: bar.getBoundingClientRect().bottom - m.top };
}

// taps 1 to 6: a wobble, a little wider each time, to either side
function wobble(n: number) {
  if (calm.matches) return;
  const a = (1.5 + n * .7) * (n % 2 ? 1 : -1);
  logo.animate([{ transform: 'none' }, { transform: `rotate(${a}deg) scale(.97)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
function straighten() {
  const a = tilt;
  tilt = 0;
  logo.style.transform = '';
  if (!calm.matches) logo.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${-a * .35}deg)` }, { transform: `rotate(${a * .12}deg)` }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
}

function stars(x: number, y: number) {
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('i'), a = Math.PI * 2 * i / 6 + Math.random() * .6, d = 36 + Math.random() * 24;
    s.className = 'egg-star';
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    el.menu.appendChild(s);
    const to = (f: number) => `translate(${Math.cos(a) * d * f}px, ${Math.sin(a) * d * f}px) rotate(${90 * f}deg)`;
    s.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: to(.75), opacity: 1, offset: .5 }, { transform: to(1), opacity: 0 }],
      { duration: 600, easing: 'ease-out' }).onfinish = () => s.remove();
  }
}

// the slipper lands on the devil's head: side is 1 when it came from the right, -1 from the left
function land(x: number, y: number, side: number) {
  S.smack();
  buzz(40);
  tilt = -side * TILT;
  logo.style.transform = `rotate(${tilt}deg)`;
  if (calm.matches) return;
  stars(x, y);
  logo.animate([
    { transform: 'none' },
    { transform: `translateX(${-side * 8}px) rotate(${tilt * .4}deg) scale(.93, 1.05)`, offset: .14 },
    { transform: `rotate(${tilt * 1.7}deg)`, offset: .42 },
    { transform: `rotate(${tilt * .6}deg)`, offset: .72 },
    { transform: `rotate(${tilt}deg)` },
  ], { duration: 700, easing: 'ease-out' });
}

function scold() {
  clear();   // a quick second time: the first one's line mustn't take this one's down
  const n = times++, side = n % 2 ? -1 : 1, d = drawing();
  const lines = list('egg.lines');
  say.textContent = Array.isArray(lines) ? lines[n % lines.length] : '';
  say.style.top = Math.max(d.top + 6, d.y) + 'px';
  say.classList.toggle('l', side < 0);
  say.classList.add('on');
  later(() => say.classList.remove('on'), SAY);

  papuc.classList.toggle('l', side < 0);
  papuc.hidden = false;
  busy = true;
  const pw = papuc.offsetWidth, ph = papuc.offsetHeight, hx = d.x + d.w * AIM[0], hy = d.y + d.h * AIM[1];
  const at = (x: number, y: number, deg: number) => `translate(${x - pw / 2}px, ${y - ph / 2}px) rotate(${deg}deg)`;
  if (calm.matches) {
    // no flight: it is just there on the devil's head for a moment
    papuc.style.transform = at(hx, hy - ph * .25, -side * 16);
    land(hx, hy, side);
    later(() => { busy = false; }, FLY);
    later(() => { papuc.hidden = true; papuc.style.transform = ''; }, SAY);
    return;
  }
  S.whoosh();
  // in from off screen, spinning, onto the devil's head; it bounces back up a little and drops off the bottom
  fly = papuc.animate([
    { transform: at(side > 0 ? d.W + pw : -pw, d.y + d.h * .12, 0), easing: 'linear' },
    { transform: at(hx, hy, -side * 600), offset: HIT, easing: 'ease-out' },
    { transform: at(hx + side * 55, hy - 45, -side * 760), offset: .5, easing: 'ease-in' },
    { transform: at(hx + side * 90, d.H + ph, -side * 1020) },
  ], { duration: FLY });
  fly.onfinish = () => { papuc.hidden = true; fly = null; busy = false; };
  later(() => land(hx, hy, side), FLY * HIT);
}

logo.addEventListener('click', () => {
  if (busy) return;
  S.init();
  const now = performance.now();
  if (now - last > GAP) taps = 0;
  last = now;
  if (++taps === TAPS) { taps = 0; scold(); return; }
  if (tilt) straighten(); else wobble(taps);
});

// leaving the menu (or coming back to it) puts everything away and the logo straight
onShow(() => {
  clear();
  if (fly) fly.cancel();
  fly = null;
  for (const a of logo.getAnimations()) a.cancel();
  for (const s of el.menu.querySelectorAll('.egg-star')) s.remove();
  papuc.hidden = true;
  papuc.style.transform = logo.style.transform = '';
  say.classList.remove('on');
  taps = tilt = 0;
  busy = false;
});
