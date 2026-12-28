// Imps: little devils around the basil that sizzle and die under the holy water.
// They are only for show: the grace bar still decides how many demons a round drives out.
// Each shake or tap throws drops at one imp (two on a hard flick or in the miracle). A hit imp
// winces and steams; one hit too many and it goes up in smoke, drops its pitchfork and maybe
// shouts a last word. New ones keep hopping in from the edges, more while you shake hard.
import { IMPS, IMP_HP, CRY_CHANCE } from './config.js';
import { G, el, list } from './core.js';
import { cx, calm, W, addPart, poofAt, sizzleAt, throwAt, type Box } from './fx.js';
import { INK, HORN, RED, line, shape, dot, sprite, sprites } from './sprites.js';

const SPOTS: [number, number][] = [[-.1, .2], [0, .48], [-.08, .74], [1.1, .28], [1, .56], [1.08, .8]];   // three each side: fractions of the basil's width, height
const IMP_W = 118, IMP_H = 120, FORK_W = 30, FORK_H = 116;   // drawing units
const DIE = .6, HURT = .35;  // seconds of going up in smoke, of wincing
const size = (L: Box) => Math.max(42, Math.min(64, L.h * .14));   // from the basil's height
// spot: its place in SPOTS; flip: 1 facing right, -1 left; from: x it hops in from; enter, age, hurt, die: seconds;
// ph: its bobbing's phase; pend: the drops on their way to it, seconds until each lands; x, y: where it died
type Imp = { spot: number; flip: number; from: number; age: number; enter: number; ph: number; hp: number; pend: number[]; hurt: number; die: number | null; x: number; y: number };
let imps: Imp[] = [], impWait = 0, cryUntil = 0;

/* ---------- the drawings: three moods, and the pitchfork alone ---------- */
const SKIN = '#5f9a3a', SHADE = '#4b7f2d';
const arm = (d: string, hx: number, hy: number) => line(d, 8.5) + `<path d="${d}" fill="none" stroke="${SKIN}" stroke-width="4.5" stroke-linecap="round"/>` + dot(hx, hy, 5.5, 5.5, SKIN);
const PRONGS = 'M102 24V112M94 29V17M110 29V17M102 27V9M94 29Q102 34 110 29';
const FORK = `<path d="${PRONGS}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${PRONGS}" fill="none" stroke="${RED}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="M94 11l-4 7h8zM102 3l-4 7h8zM110 11l-4 7h8z" fill="${RED}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
const FACES = {
  mad: dot(42, 64, 7.5, 9, '#fff') + dot(62, 64, 7.5, 9, '#fff') + `<circle cx="45" cy="66" r="3.6" fill="${INK}"/><circle cx="65" cy="66" r="3.6" fill="${INK}"/>`
    + line('M33 52L48 58M71 52L56 58', 4) + shape('M39 79Q52 93 66 78Q52 86 39 79Z', '#3a0d0d', 2.4)
    + '<path d="M45 81.5l2.5 5.5 2.5-4.5zM58 82l2.5 5 2.4-5.6z" fill="#fff"/>',
  ouch: line('M35 58L46 64L35 70M69 58L58 64L69 70', 3.6) + shape('M52 76C62 76 63 92 52 92C41 92 42 76 52 76Z', '#3a0d0d', 2.4)
    + `<path d="M46 89Q52 84 58 89Q52 92 46 89Z" fill="${RED}"/>` + shape('M74 50C70 56 69 60 73 62C77 62 78 57 74 50Z', '#7cc8f0', 1.6)
    + `<ellipse cx="33" cy="76" rx="5" ry="3" fill="${RED}" opacity=".45"/><ellipse cx="71" cy="76" rx="5" ry="3" fill="${RED}" opacity=".45"/>`,
  dead: line('M37 59L47 69M47 59L37 69M57 59L67 69M67 59L57 69', 3.6) + line('M41 83Q46.5 79 52 83T63 83', 3)
    + shape('M55 84C55 94 63 94 62 84Z', RED, 2.2),
};
type Face = keyof typeof FACES;
// Facing right, pitchfork in its right hand. The dead one has thrown up both arms and lost the fork.
function impBody(face: Face) {
  const dead = face === 'dead';
  return line('M33 93C22 104 10 106 7 96', 3) + shape('M7 96L1 87L12 88Z', SHADE, 2.4)                       // tail
    + shape('M25 64L10 55L14 66L8 74L25 77Z', SHADE) + shape('M79 64L94 55L90 66L96 74L79 77Z', SHADE)      // wings
    + (dead ? arm('M77 75Q88 71 91 59', 91, 57) : FORK + arm('M77 77Q90 77 99 71', 101, 70))
    + arm('M27 75Q16 71 13 59', 13, 57)
    + shape('M39 46C32 38 29 29 31 20C38 26 44 32 49 39Z', HORN, 2.8) + shape('M65 46C72 38 75 29 73 20C66 26 60 32 55 39Z', HORN, 2.8)
    + dot(41, 104, 9, 5.5, SHADE, 2.5) + dot(63, 104, 9, 5.5, SHADE, 2.5)                                   // feet
    + dot(52, 70, 30, 32, SKIN, 3.2) + `<path d="M25 83C34 100 70 100 79 83C70 96 34 96 25 83Z" fill="${SHADE}"/>`
    + FACES[face];
}
for (const k of Object.keys(FACES) as Face[]) sprite(k, impBody(k), { w: IMP_W, h: IMP_H });
sprite('fork', FORK, { x: 88, w: FORK_W, h: FORK_H });

/* ---------- moving ---------- */
// where an imp is `age` seconds after it appeared: hopping in from the edge, then bobbing at its spot
function impAt(m: Imp, age: number, L: Box) {
  const [fx, fy] = SPOTS[m.spot];
  let x = L.x + L.w * fx, y = L.y + L.h * fy;
  if (calm.matches) return { x, y };
  const u = age / m.enter;
  if (u < 1) {
    x = m.from + (x - m.from) * (1 - (1 - u) * (1 - u));
    y -= Math.sin(u * Math.PI) * size(L) * .7;
  }
  return { x, y: y + Math.sin(age * 3.1 + m.ph) * 4 };
}
function spawn(L: Box) {
  const taken = new Set(imps.filter(m => m.die == null).map(m => m.spot));
  const free = SPOTS.map((_, i) => i).filter(i => !taken.has(i));
  if (!free.length) return;
  const spot = free[Math.floor(Math.random() * free.length)], left = SPOTS[spot][0] < .5;
  imps.push({
    spot, flip: left ? 1 : -1, from: left ? -size(L) : W + size(L), age: 0, enter: .45 + Math.random() * .25, ph: Math.random() * 7,
    hp: Math.random() < .25 ? 1 : IMP_HP, pend: [], hurt: 0, die: null, x: 0, y: 0,
  });
}

/* ---------- hitting ---------- */
// every shake or tap: drops fly from the basil at one imp, or two, each still standing after the hits already on their way
export function strikeImps(p: number, L: Box) {
  const dmg = G.miracleEnd ? IMP_HP : 1;
  const open = imps.filter(m => m.die == null && m.hp - m.pend.length * dmg > 0);
  let n = G.miracleEnd || (G.mode === 'motion' && p > .55) ? 2 : 1;
  while (n-- > 0 && open.length) {
    const m = open.splice(Math.floor(Math.random() * open.length), 1)[0], T = .2, to = impAt(m, m.age + T, L);
    throwAt(to.x, to.y, size(L) * .4, T, [.08, .25], G.miracleEnd > 0);
    m.pend.push(T);
  }
}
function hit(m: Imp, L: Box) {
  if (m.die != null) return;
  m.hp -= G.miracleEnd ? IMP_HP : 1;
  const { x, y } = impAt(m, m.age, L);
  sizzleAt(x, y, size(L), { steam: m.hp > 0, gold: G.miracleEnd > 0 });
  if (m.hp <= 0) { kill(m, L, false); return; }
  m.hurt = HURT;
  S.sizzle();
}
// poof: it dies where it stands and drops its pitchfork. `quiet` skips the sound and the last word.
function kill(m: Imp, L: Box, quiet: boolean) {
  const { x, y } = impAt(m, m.age, L), s = size(L);
  m.die = 0; m.x = x; m.y = y;
  poofAt(x, y, s);
  if (!calm.matches) {
    addPart({ k: 'spr', img: 'fork', w: s * FORK_W / IMP_W, h: s * FORK_H / IMP_W, x: x + m.flip * s * 43 / IMP_W, y, vx: m.flip * (25 + Math.random() * 40), vy: -170, g: 900,
      t: 0, d: .9, spin: m.flip * (7 + Math.random() * 5) });
  }
  if (quiet) return;
  S.poof();
  if (Math.random() < CRY_CHANCE) lastWord(x, y - s * .75);
}
// When the round ends, the imps still standing go up in smoke together. True if there were any.
export function killAllImps(L: Box) {
  const left = imps.filter(m => m.die == null);
  for (const m of left) kill(m, L, true);
  return left.length > 0;
}
// a speech bubble over the dying imp, one at a time
function lastWord(x: number, y: number) {
  const now = performance.now(), words = list('play.cries');
  if (now < cryUntil || !Array.isArray(words)) return;
  cryUntil = now + 1000;
  const p = document.createElement('p');
  p.className = 'cry';
  p.setAttribute('aria-hidden', 'true');
  p.textContent = words[Math.floor(Math.random() * words.length)];
  p.style.top = y + 'px';
  el.play.appendChild(p);
  const half = p.offsetWidth / 2 + 6;
  p.style.left = Math.max(half, Math.min(W - half, x)) + 'px';
  setTimeout(() => p.remove(), 950);
}

/* ---------- each frame ---------- */
// Imps only move while the round runs; the dying ones finish going up in smoke even when it stops.
// `more`: new ones may come (not while the boss is there).
export function stepImps(dt: number, L: Box, more: boolean) {
  if (G.on && more && (impWait -= dt) <= 0 && imps.filter(m => m.die == null).length < Math.round(IMPS[0] + (IMPS[1] - IMPS[0]) * G.zeal)) {
    spawn(L);
    impWait = .25 + Math.random() * .45;
  }
  for (const m of imps) {
    if (m.die != null) { m.die += dt; continue; }
    if (!G.on) continue;
    m.age += dt;
    m.hurt = Math.max(0, m.hurt - dt);
    for (let i = m.pend.length - 1; i >= 0; i--) if ((m.pend[i] -= dt) <= 0) { m.pend.splice(i, 1); hit(m, L); }
  }
  imps = imps.filter(m => m.die == null || m.die < DIE);
}
export function drawImps(L: Box) {
  const still = calm.matches, s0 = size(L), h = s0 * IMP_H / IMP_W;
  for (const m of imps) {
    let x, y, k = 'mad', s = 1, r = 0, a = 1;
    if (m.die != null) {
      const u = m.die / DIE;
      k = 'dead'; x = m.x; y = m.y;
      if (still) a = 1 - u;
      else { s = u < .15 ? 1 + u * 1.4 : 1.21 * (1 - (u - .15) / .85); r = m.flip * u * u * 8; y -= s0 * .5 * u; }
    } else {
      ({ x, y } = impAt(m, m.age, L));
      if (m.hurt > 0) { k = 'ouch'; if (!still) x += Math.sin(m.age * 70) * 3 * m.hurt / HURT; }
      else if (!still) r = Math.sin(m.age * (G.taunting ? 9 : 2.6) + m.ph) * .12;   // they snicker along with the taunting devil
      if (still) a = Math.min(1, m.age / .3);
    }
    const img = sprites[k];
    if (!img || s <= 0) continue;
    cx.save();
    cx.globalAlpha = a;
    cx.translate(x, y); cx.rotate(r); cx.scale(m.flip * s, s);
    cx.drawImage(img, -s0 / 2, -h / 2, s0, h);
    cx.restore();
  }
  cx.globalAlpha = 1;
}
export const impsLeft = () => imps.length > 0;
export const impsDying = () => imps.some(m => m.die != null);
export function clearImps() { imps = []; impWait = 0; }
