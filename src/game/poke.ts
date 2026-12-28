// Poke the crying devil on the results screen: each tap he jolts, his tears fly and he whines a line
// (end.pokes in the locale files); the fifth time he runs off the screen (end.flee). He is back on the
// next results screen.
import { $, el, t, list, buzz, onShow } from './core.js';
import { calm } from './fx.js';

const FLEE_AT = 5;                        // taps before he runs off
const SAY = 2200;                         // ms a line stays up
const EYES: [number, number][] = [[.41, .25], [.57, .26]];    // his eyes, as fractions of the picture

const demon = el.end.querySelector('.demon') as HTMLElement, say = $('cry-say');
let pokes = 0, gone = false, sayT = 0, runner: Animation | null = null;

// his picture's box, in the results screen's coordinates
type Box = { x: number; y: number; w: number; h: number; W: number };
function box(): Box {
  const e = el.end.getBoundingClientRect(), r = demon.getBoundingClientRect();
  return { x: r.left - e.left, y: r.top - e.top, w: r.width, h: r.height, W: e.width };
}

// his line, coming from the top right of his head, kept on the screen
function speak(text: string, b: Box) {
  say.textContent = text;
  const side = parseFloat(getComputedStyle(el.end).paddingLeft);
  say.style.left = Math.max(side, Math.min(b.x + b.w * .64, b.W - side - say.offsetWidth)) + 'px';
  say.style.top = Math.max(4, b.y + b.h * .2 - say.offsetHeight) + 'px';
  say.classList.add('on');
  clearTimeout(sayT);
  sayT = setTimeout(() => say.classList.remove('on'), SAY);
}

function tears(b: Box) {
  for (const [fx, fy] of EYES) {
    const dir = fx < .5 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const d = document.createElement('i'), dx = dir * (22 + Math.random() * 38), up = 18 + Math.random() * 26;
      d.className = 'tear';
      d.style.left = b.x + b.w * fx + 'px';
      d.style.top = b.y + b.h * fy + 'px';
      el.end.appendChild(d);
      d.animate([
        { transform: 'translate(0, 0) scale(.5)', opacity: 1 },
        { transform: `translate(${dx * .6}px, ${-up}px) scale(1)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx}px, ${b.h * .3}px) scale(.8)`, opacity: 0 },
      ], { duration: 650 + Math.random() * 200, easing: 'cubic-bezier(.3, .6, .6, 1)' }).onfinish = () => d.remove();
    }
  }
}

function poke() {
  if (gone) return;
  S.init();
  pokes++;
  const b = box();
  if (pokes >= FLEE_AT) {
    gone = true;
    speak(t('end.flee'), b);
    S.whoosh();
    buzz(30);
    // off he goes, up and away to the right (with reduced motion he just isn't there any more)
    if (calm.matches) { demon.style.opacity = '0'; return; }
    runner = demon.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(-10px, 12px) scale(1.06, .9)', opacity: 1, offset: .18 },
      { transform: `translate(${b.W * .7}px, ${-b.y - b.h}px) rotate(30deg) scale(.5)`, opacity: 0 },
    ], { duration: 700, easing: 'ease-in', fill: 'forwards' });
    return;
  }
  const lines = list('end.pokes');
  speak(lines[(pokes - 1) % lines.length], b);
  S.sob();
  buzz(20);
  if (calm.matches) return;
  demon.animate([
    { transform: 'none' }, { transform: 'translateY(5px) scale(1.07, .9)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' },
  ], { duration: 420, easing: 'ease-out' });
  tears(b);
}
demon.addEventListener('click', poke);

// every time a screen comes up he is back, dry-eyed, ready for more
onShow(() => {
  clearTimeout(sayT);
  say.classList.remove('on');
  if (runner) runner.cancel();
  runner = null;
  for (const a of demon.getAnimations()) if (!('animationName' in a)) a.cancel();   // the jolts, not his CSS wail
  for (const d of el.end.querySelectorAll('.tear')) d.remove();
  demon.style.opacity = '';
  pokes = 0;
  gone = false;
});
