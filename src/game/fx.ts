// The effects canvas over the play screen: water flicked off the basil, sparkles, smoke and
// the things that fall. imps.ts and boss.ts draw their devils on it too.
import { el } from './core.js';
import { sprites } from './sprites.js';

export const cx = el.fx.getContext('2d')!;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');   // then the devils fade instead of hopping and spinning
export let W = 0, H = 0;

// Particles: drop (water; aimed ones stay opaque until they land, c colors them), star, puff (smoke
// and steam that swell as they fade), ring (the flash of a poof), ember, spr (a sprite that spins
// as it falls: a dropped pitchfork, the boss's crown and sunglasses). Position and speed in px and
// px/s, t its age and d its life in seconds; g is gravity in px/s², 420 when left out.
export type Part = { x: number; y: number; vx: number; vy: number; t: number; d: number; g?: number; aim?: boolean } & (
  | { k: 'drop'; r: number; c?: string | null }
  | { k: 'star' | 'ring'; r: number }
  | { k: 'puff'; r: number; a: number; c: string }
  | { k: 'ember'; r: number; c: string }
  | { k: 'spr'; img: string; w: number; h: number; spin: number });
let parts: Part[] = [];

function size() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = el.fx.clientWidth; H = el.fx.clientHeight;
  el.fx.width = Math.round(W * dpr); el.fx.height = Math.round(H * dpr);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(size).observe(el.fx);

// a node's box in canvas coordinates
export type Box = { x: number; y: number; w: number; h: number };
export function rel(node: Element): Box {
  const a = node.getBoundingClientRect(), b = el.fx.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}
// the basil's box (unlike the basil, it doesn't swing)
export const layout = () => rel(el.basil.parentElement!);

export const addPart = (p: Part) => { parts.push(p); };
export const hasParts = () => parts.length > 0;
export const wipe = () => cx.clearRect(0, 0, W, H);
export function resetFx() { parts = []; wipe(); }

export function spray(n: number) {
  const b = rel(el.basil);
  for (let i = 0; i < n; i++) {
    const x = b.x + b.w * (.15 + Math.random() * .7), y = b.y + b.h * (.05 + Math.random() * .4);
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 160 + Math.random() * 260;
    parts.push({ k: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .55 + Math.random() * .3, r: 1.8 + Math.random() * 2.2 });
  }
}
export function burst() {
  const b = rel(el.basil), x = b.x + b.w / 2, y = b.y + b.h * .3;
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, v = 100 + Math.random() * 220;
    parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: .6 + Math.random() * .4, r: 3 + Math.random() * 4 });
  }
}
// a driven-out demon: the crying devil flies off the screen
export function flee() {
  const b = rel(el.basil), img = document.createElement('img');
  img.src = 'img/demon-cry.webp';
  img.alt = '';
  img.className = 'flee';
  img.style.left = (b.x + b.w / 2 - 37) + 'px';
  img.style.top = (b.y + b.h * .25) + 'px';
  const side = Math.random() < .5 ? -1 : 1;
  img.style.setProperty('--dx', side * (90 + Math.random() * 90) + 'px');
  img.style.setProperty('--rot', side * (20 + Math.random() * 40) + 'deg');
  el.play.appendChild(img);
  setTimeout(() => img.remove(), 1000);
}

function star(x: number, y: number, r: number) {
  cx.beginPath();
  cx.moveTo(x, y - r); cx.quadraticCurveTo(x, y, x + r, y); cx.quadraticCurveTo(x, y, x, y + r);
  cx.quadraticCurveTo(x, y, x - r, y); cx.quadraticCurveTo(x, y, x, y - r);
  cx.fill();
}
// draws the particles (see Part), dt seconds on
export function drawParts(dt: number) {
  parts = parts.filter(p => (p.t += dt) < p.d);
  for (const p of parts) {
    const u = p.t / p.d, x = p.x + p.vx * p.t, y = p.y + p.vy * p.t + (p.g ?? 420) * p.t * p.t;
    cx.globalAlpha = p.aim ? 1 : 1 - u * u;
    if (p.k === 'drop') {
      cx.fillStyle = p.c || '#d8eeff';
      cx.beginPath(); cx.arc(x, y, p.r, 0, 7); cx.fill();
    } else if (p.k === 'star') {
      cx.fillStyle = '#f5c542';
      star(x, y, p.r);
    } else if (p.k === 'puff') {
      cx.globalAlpha = p.a * (1 - u);
      cx.fillStyle = p.c;
      cx.beginPath(); cx.arc(x, y, p.r * (1 + u * 1.2), 0, 7); cx.fill();
    } else if (p.k === 'ring') {
      cx.globalAlpha = 1 - u;
      cx.strokeStyle = '#fff3c9';
      cx.lineWidth = 1 + 3 * (1 - u);
      cx.beginPath(); cx.arc(x, y, p.r * (.4 + u), 0, 7); cx.stroke();
    } else if (p.k === 'ember') {
      cx.fillStyle = p.c;
      cx.beginPath(); cx.arc(x, y, p.r * (1 - u * .6), 0, 7); cx.fill();
    } else if (p.k === 'spr' && sprites[p.img]) {
      cx.save();
      cx.translate(x, y); cx.rotate(p.spin * p.t);
      cx.drawImage(sprites[p.img], -p.w / 2, -p.h / 2, p.w, p.h);
      cx.restore();
    }
  }
  cx.globalAlpha = 1;
}

// the shared bits of a devil's death: a flash, a cloud of smoke, sparks (more, and wider, for the boss)
export function poofAt(x: number, y: number, s: number, { puffs = 9, embers = 6, wide = 1 } = {}) {
  const still = calm.matches;
  if (!still) parts.push({ k: 'ring', x, y, vx: 0, vy: 0, g: 0, t: 0, d: .22 * wide, r: s * .5 });
  for (let i = 0; i < puffs; i++) {
    const a = Math.random() * Math.PI * 2, v = still ? 8 : (35 + Math.random() * 75) * wide;
    parts.push({ k: 'puff', x: x + Math.cos(a) * s * .15, y: y + Math.sin(a) * s * .15, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: still ? 0 : -70,
      t: 0, d: .5 + Math.random() * .3, r: s * (.09 + Math.random() * .08), a: .75, c: i % 2 ? '#e2ddec' : '#bdb5cc' });
  }
  if (still) return;
  for (let i = 0; i < embers; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = (110 + Math.random() * 130) * wide;
    parts.push({ k: 'ember', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 380, t: 0, d: .45 + Math.random() * .25, r: 1.8 + Math.random() * 1.4, c: ['#ff9a3c', '#f5c542', '#e5484d'][i % 3] });
  }
}
// holy water landing on a devil: a splash (golden in the miracle), and steam off its head unless it is done for
export function sizzleAt(x: number, y: number, s: number, { steam, gold }: { steam: boolean; gold: boolean }) {
  const c = gold ? '#ffe27a' : null;
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 70 + Math.random() * 110;
    parts.push({ k: 'drop', x, y: y - s * .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .35, r: 1.4 + Math.random(), c });
  }
  for (let i = 0; i < (steam ? 3 : 0); i++) {
    parts.push({ k: 'puff', x: x + (Math.random() - .5) * s * .5, y: y - s * .4, vx: (Math.random() - .5) * 30, vy: -50 - Math.random() * 50, g: -60,
      t: 0, d: .5 + Math.random() * .25, r: s * (.07 + Math.random() * .05), a: .6, c: '#fff' });
  }
}
// drops thrown from the basil at a point, landing in T seconds; from: fractions of the basil's height
export function throwAt(tx: number, ty: number, spread: number, T: number, from: [number, number], gold: boolean) {
  const b = rel(el.basil);
  for (let i = 0; i < 3; i++) {
    const x = b.x + b.w * (.3 + Math.random() * .4), y = b.y + b.h * (from[0] + Math.random() * (from[1] - from[0]));
    const ex = tx + (Math.random() - .5) * spread, ey = ty + (Math.random() - .5) * spread * .75, d = T * (.85 + i * .1);
    parts.push({ k: 'drop', aim: true, x, y, vx: (ex - x) / d, vy: (ey - y) / d - 420 * d, t: 0, d, r: 2 + Math.random() * 1.5, c: gold ? '#ffe27a' : null });
  }
}
