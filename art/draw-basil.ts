// Draws the basil bunch for the play screen, 348×636 with the handle near the bottom
// (the game swings it around a point at 92% of its height).
// The game uses version 2, the bolder cartoon: public/img/basil.webp is art/basil.svg exported at 2×
// (696×1272) to WebP. Versions 1 (cleaned up), 3 (flat modern) and 4 (photo: dried, in flower) are the others.
//   node art/draw-basil.ts [1|2|3|4] [out.svg]     default: version 2 to art/basil.svg
//   cwebp -q 80 -m 6 -sharp_yuv -alpha_q 100 basil-2x.png -o public/img/basil.webp
//   (basil-2x.png: the SVG rendered at 696×1272 with a transparent background, e.g. in Chrome)
// The layout is seeded, so the same version always comes out the same.
import { writeFileSync } from 'node:fs';

const W = 348, H = 636, CX = 174;
const r2 = (n: number) => Math.round(n * 10) / 10;

// a cubic bezier's four points [x, y]; a leaf (or bract) at x, y, turned a degrees, l long and w wide
type Curve = number[][];
type LeafBase = { x: number; y: number; a: number; l: number; w: number; tip?: boolean };
type Leaf = LeafBase & { shade: number };   // shade: 0..1, picks its colour
type Rand = () => number;
type StemOpts = { len?: number; fan?: number; jit?: number };

function rng(seed: number): Rand {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// cubic bezier point and tangent
const bez = (p: Curve, t: number) => {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]);
};
const tan = (p: Curve, t: number) => {
  const u = 1 - t;
  return [0, 1].map(i => 3 * u * u * (p[1][i] - p[0][i]) + 6 * u * t * (p[2][i] - p[1][i]) + 3 * t * t * (p[3][i] - p[2][i]));
};
const pathOf = (p: Curve) => `M${r2(p[0][0])} ${r2(p[0][1])}C${p.slice(1).map(q => `${r2(q[0])} ${r2(q[1])}`).join(' ')}`;

// one stem: rises from the wrap and fans out, bowing outward toward its tip
function stem(s: number, R: Rand, { len = 400, fan = 25, jit = 1 }: StemOpts = {}): Curve {
  const th = (s * fan + (R() - .5) * 5 * jit) * Math.PI / 180, th2 = th * 1.28;
  const L = len * (1 - Math.pow(Math.abs(s), 1.3) * .34) * (.93 + R() * .12 * jit);
  const x1 = CX + s * 24, y1 = 436;
  return [[CX + s * 16, 520], [x1 + Math.sin(th) * 30, y1 - Math.cos(th) * 30],
    [x1 + Math.sin(th) * L * .55, y1 - Math.cos(th) * L * .55], [x1 + Math.sin(th2) * L, y1 - Math.cos(th2) * L]];
}
// a side branch leaving a stem at t, turned outward
function branch(p: Curve, t: number, side: number, R: Rand, scale = 1): Curve {
  const [x, y] = bez(p, t), [dx, dy] = tan(p, t);
  const a = Math.atan2(dy, dx) + side * (24 + R() * 12) * Math.PI / 180, a2 = a + side * .12;
  let len = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]) * (.3 + R() * .12) * scale;
  const end = (l: number) => [x + Math.cos(a2) * l, y + Math.sin(a2) * l];
  while (len > 30) { const [ex, ey] = end(len); if (ex > 16 && ex < W - 16 && ey > 16) break; len *= .9; }
  return [[x, y], [x + Math.cos(a) * len * .35, y + Math.sin(a) * len * .35], end(len * .7), end(len)];
}

// almond leaf pointing along +x, base at 0,0
const leafD = (l: number, w: number) => `M0 0C${r2(l * .22)} ${r2(-w * .62)} ${r2(l * .68)} ${r2(-w * .56)} ${r2(l)} 0C${r2(l * .68)} ${r2(w * .56)} ${r2(l * .22)} ${r2(w * .62)} 0 0Z`;
const halfD = (l: number, w: number) => `M0 0C${r2(l * .22)} ${r2(-w * .62)} ${r2(l * .68)} ${r2(-w * .56)} ${r2(l)} 0Z`;

// step: pixels between leaf pairs along the stem, so long and short stems are equally leafy
function leavesOn(p: Curve, R: Rand, { from = 0, step = 22, size = [12, 16], width = .62, spread = 52, tipScale = .8 }:
  { from?: number; step?: number; size?: number[]; width?: number; spread?: number; tipScale?: number }) {
  const out: Leaf[] = [];
  let k = 0;
  let t0 = from;
  const clear = 404 - R() * 50;                          // staggered, so the leaves don't start in one band
  while (t0 < .9 && bez(p, t0)[1] > clear) t0 += .01;
  let len = 0;
  for (let i = 0; i < 24; i++) { const a = bez(p, i / 24), b = bez(p, (i + 1) / 24); len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const dt = step / len;
  for (let t = t0; t < .95; t += dt * (.85 + R() * .3), k++) {
    const [x, y] = bez(p, t), [dx, dy] = tan(p, t), a = Math.atan2(dy, dx) * 180 / Math.PI;
    const grow = 1 - Math.max(0, t - .7) * .9;           // a little smaller toward the tip
    const fore = k % 2 ? .62 : 1;        // every other pair is turned away from us
    for (const side of [-1, 1]) {
      const l = (size[0] + R() * (size[1] - size[0])) * grow * (fore === 1 ? 1 : .85);
      out.push({ x, y, a: a + side * (spread + (R() - .5) * 26), l, w: l * width * fore, shade: R() });
    }
  }
  // tip: a small closed bud of three leaves
  const [x, y] = bez(p, 1), [dx, dy] = tan(p, 1), a = Math.atan2(dy, dx) * 180 / Math.PI;
  const l = size[0] * tipScale;
  for (const da of [-24, 24, 0]) out.push({ x, y, a: a + da, l: l * (da ? .9 : 1.05), w: l * width * .9, shade: R(), tip: true });
  return out;
}

// the bunch: same layout for every version
function layout(nFront: number, nBack: number, seed: number, opts: StemOpts & { branchy?: number; second?: number } = {}) {
  const R = rng(seed);
  const front: Curve[] = [], back: Curve[] = [];
  const add = (list: Curve[], p: Curve, s: number, scale: number) => {
    list.push(p);
    if (R() < (opts.branchy ?? .75)) list.push(branch(p, .38 + R() * .2, Math.abs(s) < .15 ? (R() < .5 ? -1 : 1) : Math.sign(s), R, scale));
    if (opts.second && R() < opts.second) list.push(branch(p, .52 + R() * .16, R() < .5 ? -1 : 1, R, scale * .8));   // version 4 only
  };
  for (let i = 0; i < nFront; i++) {
    const s = -1 + 2 * i / (nFront - 1);
    add(front, stem(s, R, opts), s, 1);
  }
  for (let i = 0; i < nBack; i++) {
    const s = -1 + 2 * (i + .5) / nBack;
    add(back, stem(s * .92, R, { ...opts, len: (opts.len || 400) * .9 }), s, .9);
  }
  return { R, front, back };
}

const g = (attrs: string, body: string) => `<g ${attrs}>${body}</g>`;
const leafUse = (lf: LeafBase, d: string) => `<path transform="translate(${r2(lf.x)} ${r2(lf.y)}) rotate(${r2(lf.a)})" d="${d}"/>`;
const pick = <T>(arr: T[], v: number) => arr[Math.min(arr.length - 1, Math.floor(v * arr.length))];

// cut stem ends below the wrap
function cuts(n: number, R: Rand) {
  return Array.from({ length: n }, (_, i) => {
    const s = -1 + 2 * i / (n - 1);
    const x0 = CX + s * 22, x1 = CX + s * 30 + (R() - .5) * 6, y1 = 598 + R() * 14;
    return { x0, y0: 552, x1, y1 };
  });
}

// the red wool wrap: a short cylinder, wider at the top
const WRAP = { top: 430, bot: 560, wt: 39, wb: 33, sag: 11 };
const wrapD = () => {
  const { top, bot, wt, wb, sag } = WRAP;
  return `M${CX - wt} ${top}Q${CX} ${top + sag * 2} ${CX + wt} ${top}L${CX + wb} ${bot}Q${CX} ${bot + sag * 2} ${CX - wb} ${bot}Z`;
};

// a stripe across the wrap as a filled band, its ends exactly on the wrap's sides (no clipping needed)
const bandFill = (f: number, thick: number) => {
  const { top, bot, wt, wb, sag } = WRAP;
  const at = (y: number) => wt + (wb - wt) * (y - top) / (bot - top);
  const yc = top + (bot - top) * f, y1 = yc - thick / 2, y2 = yc + thick / 2;
  return `M${r2(CX - at(y1))} ${r2(y1)}Q${CX} ${r2(y1 + sag * 2)} ${r2(CX + at(y1))} ${r2(y1)}L${r2(CX + at(y2))} ${r2(y2)}Q${CX} ${r2(y2 + sag * 2)} ${r2(CX - at(y2))} ${r2(y2)}Z`;
};

// two broad leaves resting on the wrap, and the tricolour ribbon with its medal
const BROAD = [
  { x: 156, y: 436, a: 200, l: 64, w: 30 },
  { x: 190, y: 436, a: -24, l: 58, w: 27 },
];
const ribbonStripes = (x: number, y: number) => {
  // three stripes hanging from the medal, drifting right as they fall
  const cols = [0, 1, 2];
  return cols.map(i => {
    // the three stripes end on one straight slant
    const ox = x - 10 + i * 7, w = 7, e = y + 98;
    return `M${ox} ${y}C${ox + 3} ${y + 34} ${ox + 16} ${y + 60} ${ox + 14} ${e + i * 5}L${ox + 14 + w} ${e + (i + 1) * 5}C${ox + 16 + w} ${y + 60} ${ox + 3 + w} ${y + 34} ${ox + w} ${y}Z`;
  });
};
const MEDAL = { x: 187, y: 441 };

function svg(body: string, title: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${body}</svg>\n`;
}

/* ---------- 1. cleaned up: the current drawing, crisp ---------- */
function v1() {
  const { R, front, back } = layout(11, 7, 7, {});
  const out = [];
  // back sprigs, grey-green like the current image's shadow stems
  out.push(g('fill="none" stroke="#7d8a6c" stroke-width="4" stroke-linecap="round"', back.map(p => `<path d="${pathOf(p)}"/>`).join('')));
  const bl = back.flatMap(p => leavesOn(p, R, { size: [13, 18], step: 19 }));
  for (const [c, f] of [['#6c7a5d', 0], ['#7f8d6f', .5]] as [string, number][]) out.push(g(`fill="${c}"`, bl.filter(l => (l.shade >= f) === (f > 0)).map(l => leafUse(l, leafD(l.l, l.w))).join('')));
  // front stems: pale with a soft darker edge
  out.push(g('fill="none" stroke-linecap="round"', front.map(p => `<path d="${pathOf(p)}" stroke="#9fa65f" stroke-width="6.5"/><path d="${pathOf(p)}" stroke="#dcdd9c" stroke-width="3.6"/>`).join('')));
  const fl = front.flatMap(p => leavesOn(p, R, { size: [14, 19], step: 17 }));
  const greens = ['#24561f', '#2f6c29', '#3d8034'];
  greens.forEach((c, i) => out.push(g(`fill="${c}"`, fl.filter(l => pick([0, 1, 2], l.shade) === i).map(l => leafUse(l, leafD(l.l, l.w))).join(''))));
  out.push(g('fill="#4f9440" opacity=".55"', fl.filter(l => !l.tip && l.shade > .6).map(l => leafUse(l, halfD(l.l * .9, l.w * .8))).join('')));
  // cut ends
  const cs = cuts(9, R);
  out.push(g('stroke-linecap="round" fill="none"', cs.map(c => `<path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="#a4a962" stroke-width="7"/><path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="#d6d897" stroke-width="4"/>`).join('')));
  // knitted wrap: rows of red yarn, each a fat rounded band, so the sides come out lumpy
  const rows = 14;
  out.push(`<path d="${wrapD()}" fill="#9c121b"/>`);
  for (let i = 0; i < rows; i++) {
    const f = i / (rows - 1) * .94 + .03, wob = (R() - .5) * 4;
    const { top, bot, wt, wb, sag } = WRAP, y = top + (bot - top) * f, w = wt + (wb - wt) * f - 4 + wob;
    const d = (dy: number, ww: number) => `M${r2(CX - ww)} ${r2(y + dy)}Q${CX} ${r2(y + dy + sag * 2)} ${r2(CX + ww)} ${r2(y + dy)}`;
    out.push(`<path d="${d(0, w)}" fill="none" stroke="#b9171f" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="${d(3.2, w - 3)}" fill="none" stroke="#7e0d15" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="${d(-2.6, w - 5)}" fill="none" stroke="#e0434a" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`);
  }
  // broad leaves
  for (const b of BROAD) {
    const t = `transform="translate(${b.x} ${b.y}) rotate(${b.a})"`;
    out.push(`<path ${t} d="${leafD(b.l, b.w)}" fill="#2e7a2f"/><path ${t} d="${halfD(b.l, b.w)}" fill="#46963f"/><path ${t} d="M2 0L${b.l * .8} 0" stroke="#1f5a22" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
  }
  // ribbon and medal
  const rs = ribbonStripes(MEDAL.x, MEDAL.y);
  out.push(`<path d="${rs[0]}" fill="#22409b"/><path d="${rs[1]}" fill="#f3c41b"/><path d="${rs[2]}" fill="#d1202b"/>`);
  out.push(`<circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="8.5" fill="#c99520"/><circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="6" fill="#f0c544"/><circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="2.6" fill="#d1202b"/>`);
  return svg(out.join(''), 'Basil bunch, cleaned up');
}

/* ---------- 2. bolder cartoon: fewer, bigger leaves, thick outlines like the logo and demon ---------- */
function v2() {
  const INK = '#1c140c';
  const { R, front, back } = layout(9, 5, 11, { branchy: .6 });
  const out = [];
  const tube = (p: Curve, fill: string, w: number) => `<path d="${pathOf(p)}" stroke="${INK}" stroke-width="${w + 5}"/><path d="${pathOf(p)}" stroke="${fill}" stroke-width="${w}"/>`;
  const leaf = (l: LeafBase, fill: string, shade: string) => {
    const t = `translate(${r2(l.x)} ${r2(l.y)}) rotate(${r2(l.a)})`;
    return `<g transform="${t}"><path d="${leafD(l.l, l.w)}" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="${halfD(l.l, l.w)}" fill="${shade}"/><path d="${leafD(l.l, l.w)}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      (l.tip ? '' : `<path d="M3 0L${r2(l.l * .72)} 0" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`) + '</g>';
  };
  out.push(g('fill="none" stroke-linecap="round"', back.map(p => tube(p, '#6f8f45', 3)).join('')));
  out.push(back.flatMap(p => leavesOn(p, R, { size: [24, 30], step: 30, width: .58 })).map(l => leaf(l, '#3f7a35', '#356c2d')).join(''));
  out.push(g('fill="none" stroke-linecap="round"', front.map(p => tube(p, '#d4d88c', 3.6)).join('')));
  out.push(front.flatMap(p => leavesOn(p, R, { size: [25, 32], step: 27, width: .58, tipScale: .75 })).map(l => leaf(l, '#63ad45', '#4e9638')).join(''));
  const cs = cuts(7, R);
  out.push(g('fill="none" stroke-linecap="round"', cs.map(c => `<path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="${INK}" stroke-width="11"/><path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="#d4d88c" stroke-width="6"/>`).join('')));
  out.push(`<path d="${wrapD()}" fill="#d42a33"/>`);
  out.push(`<path d="M${CX - 30} ${WRAP.top + 16}L${CX - 26} ${WRAP.bot + 2}" stroke="#f0757a" stroke-width="7" stroke-linecap="round" opacity=".9"/>`);
  out.push(g(`fill="${INK}" opacity=".55"`, Array.from({ length: 6 }, (_, i) => `<path d="${bandFill((i + 1) / 7, 2)}"/>`).join('')));
  out.push(`<path d="${wrapD()}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`);
  for (const b of BROAD) out.push(leaf({ ...b }, '#4f9c3c', '#3d8530'));
  const rs = ribbonStripes(MEDAL.x, MEDAL.y);
  out.push(`<path d="${rs[0]}" fill="#2448b0"/><path d="${rs[1]}" fill="#ffd21f"/><path d="${rs[2]}" fill="#e02631"/>`);
  out.push(`<path d="${rs.join('')}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`);
  out.push(`<circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="9.5" fill="#f3c33d" stroke="${INK}" stroke-width="2.6"/><circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="3.4" fill="#e02631"/>`);
  return svg(out.join(''), 'Basil bunch, bolder cartoon');
}

/* ---------- 3. flat modern: no outlines, simple two-tone shapes ---------- */
function v3() {
  const { R, front, back } = layout(10, 6, 23, { jit: .6 });
  const out = [];
  const twoTone = (ls: Leaf[], base: string, light: string) => g(`fill="${base}"`, ls.map(l => leafUse(l, leafD(l.l, l.w))).join('')) + g(`fill="${light}"`, ls.map(l => leafUse(l, halfD(l.l, l.w))).join(''));
  out.push(g('fill="none" stroke="#2f5f3e" stroke-width="3.6" stroke-linecap="round"', back.map(p => `<path d="${pathOf(p)}"/>`).join('')));
  out.push(twoTone(back.flatMap(p => leavesOn(p, R, { size: [19, 24], step: 24, width: .55 })), '#2c6140', '#367550'));
  out.push(g('fill="none" stroke="#b9d27a" stroke-width="3.8" stroke-linecap="round"', front.map(p => `<path d="${pathOf(p)}"/>`).join('')));
  out.push(twoTone(front.flatMap(p => leavesOn(p, R, { size: [20, 25], step: 21, width: .55, spread: 48 })), '#3f9a55', '#5cb86a'));
  const cs = cuts(8, R);
  out.push(g('fill="none" stroke="#b9d27a" stroke-width="5.5" stroke-linecap="round"', cs.map(c => `<path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}"/>`).join('')));
  out.push(`<path d="${wrapD()}" fill="#e0483f"/>`);
  out.push(g('fill="#c0342f"', Array.from({ length: 4 }, (_, i) => `<path d="${bandFill((i + 1) / 5, 7)}"/>`).join('')));
  out.push(`<path d="M${CX - 33} ${WRAP.top + 12}L${CX - 28} ${WRAP.bot}" stroke="#f07a6c" stroke-width="6" stroke-linecap="round" opacity=".7"/>`);
  for (const b of BROAD) {
    const t = `transform="translate(${b.x} ${b.y}) rotate(${b.a})"`;
    out.push(`<path ${t} d="${leafD(b.l, b.w)}" fill="#358c4b"/><path ${t} d="${halfD(b.l, b.w)}" fill="#4fae62"/>`);
  }
  const rs = ribbonStripes(MEDAL.x, MEDAL.y);
  out.push(`<path d="${rs[0]}" fill="#2a4fb8"/><path d="${rs[1]}" fill="#ffcf2e"/><path d="${rs[2]}" fill="#e33a3a"/>`);
  out.push(`<circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="9" fill="#f2b632"/><circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="5" fill="#ffd96b"/>`);
  return svg(out.join(''), 'Basil bunch, flat modern');
}


/* ---------- 4. photo: the cartoon, with the details of a real dried bunch ----------
   Taller and more upright, bare stems below, flowering spikes of small stacked clusters on top,
   dried olive and brown colours, a finely wound red wool wrap with a loose loop of thread. */
function spikeOn(p: Curve, R: Rand, { ts = .46, gap = 8.5, size = 10 }: { ts?: number; gap?: number; size?: number }) {
  let len = 0;
  for (let i = 0; i < 24; i++) { const a = bez(p, i / 24), b = bez(p, (i + 1) / 24); len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const whorls: Leaf[] = [], leaves: Leaf[] = [];
  // a few small dried leaf pairs just under the spike
  for (let t = ts - .22; t < ts - .02; t += 20 / len * (.8 + R() * .4)) {
    if (bez(p, t)[1] > 370) continue;
    const [x, y] = bez(p, t), [dx, dy] = tan(p, t), a = Math.atan2(dy, dx) * 180 / Math.PI;
    for (const side of [-1, 1]) {
      const l = 17 + R() * 6;
      leaves.push({ x, y, a: a + side * (60 + R() * 22), l, w: l * .56, shade: R() });
    }
  }
  // the spike: whorls of small rounded bracts, smaller toward the tip
  for (let t = ts; t < .99; t += gap / len * (.85 + R() * .3)) {
    const [x, y] = bez(p, t), [dx, dy] = tan(p, t), a = Math.atan2(dy, dx) * 180 / Math.PI;
    const taper = 1 - (t - ts) / (1 - ts) * .45;
    for (const side of [-1, 1]) {
      const l = size * taper * (.85 + R() * .3);
      whorls.push({ x, y, a: a + side * (64 + R() * 30), l, w: l * .82, shade: R() });
    }
    // the cluster's middle, so the spike reads as a fat column and not a ladder
    whorls.push({ x: x + Math.cos((a - 90) * Math.PI / 180) * .5, y, a: a + (R() - .5) * 30, l: size * taper * .7, w: size * taper * .62, shade: R() });
  }
  const [x, y] = bez(p, 1), [dx, dy] = tan(p, 1), a = Math.atan2(dy, dx) * 180 / Math.PI;
  whorls.push({ x, y, a, l: size * .6, w: size * .45, shade: R(), tip: true });
  return { whorls, leaves };
}

function v4() {
  const INK = '#1c140c';
  const { R, front, back } = layout(12, 8, 31, { len: 400, fan: 23, branchy: .8, second: .6 });
  const out = [];
  const tube = (p: Curve, fill: string, w: number) => `<path d="${pathOf(p)}" stroke="${INK}" stroke-width="${w + 4.2}"/><path d="${pathOf(p)}" stroke="${fill}" stroke-width="${w}"/>`;
  const bract = (l: LeafBase, fill: string) => `<path transform="translate(${r2(l.x)} ${r2(l.y)}) rotate(${r2(l.a)})" d="${leafD(l.l, l.w)}" fill="${fill}" stroke="#3b2f16" stroke-width="1.3" stroke-linejoin="round"/>`;
  const leaf = (l: LeafBase, fill: string, shade: string, vein = true) => {
    const t = `translate(${r2(l.x)} ${r2(l.y)}) rotate(${r2(l.a)})`;
    return `<g transform="${t}"><path d="${leafD(l.l, l.w)}" fill="${fill}"/><path d="${halfD(l.l, l.w)}" fill="${shade}"/>` +
      `<path d="${leafD(l.l, l.w)}" fill="none" stroke="${INK}" stroke-width="${l.l > 30 ? 2.4 : 1.8}" stroke-linejoin="round"/>` +
      (vein ? `<path d="M2 0L${r2(l.l * .72)} 0" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>` : '') + '</g>';
  };
  // dried colours: mostly olive and yellow-green, some khaki, a little brown
  const dried = (v: number) => (v < .28 ? '#8f9f3c' : v < .52 ? '#a9ad48' : v < .68 ? '#c2b75c' : v < .88 ? '#a39251' : '#8a6a3a');
  const driedBack = (v: number) => (v < .5 ? '#6c7a33' : v < .85 ? '#7d7340' : '#6a5230');
  const sprig = (list: Curve[], stemFill: string, w: number, colour: (v: number) => string, leafFill: string, leafShade: string, size: number) => list.map(p => {
    const { whorls, leaves } = spikeOn(p, R, { size });
    return `<g fill="none" stroke-linecap="round">${tube(p, stemFill, w)}</g>` +
      leaves.map(l => leaf(l, leafFill, leafShade)).join('') +
      whorls.map(l => bract(l, colour(l.shade))).join('');
  }).join('');
  out.push(sprig(back, '#a7a06a', 2.2, driedBack, '#66783a', '#5a6a32', 13));
  out.push(sprig(front, '#d6cf94', 2.6, dried, '#879b40', '#768a36', 14.5));
  // many thin cut ends below the wrap
  const cs = cuts(11, R);
  out.push(g('fill="none" stroke-linecap="round"', cs.map(c => `<path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="${INK}" stroke-width="8"/><path d="M${r2(c.x0)} ${c.y0}L${r2(c.x1)} ${r2(c.y1)}" stroke="#d6cf94" stroke-width="3.8"/>`).join('')));
  // the loose loop of red thread, hanging off the wrap's lower right (drawn under the wrap)
  const loop = `M${CX + 26} ${WRAP.bot - 22}C${CX + 62} ${WRAP.bot - 14} ${CX + 66} ${WRAP.bot + 34} ${CX + 44} ${WRAP.bot + 40}C${CX + 24} ${WRAP.bot + 45} ${CX + 20} ${WRAP.bot + 16} ${CX + 30} ${WRAP.bot - 2}`;
  out.push(`<path d="${loop}" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/><path d="${loop}" fill="none" stroke="#e3242b" stroke-width="3.4" stroke-linecap="round"/>`);
  // bright red wool, wound tight: many fine windings
  out.push(`<path d="${wrapD()}" fill="#e3242b"/>`);
  out.push(g('fill="#a8131c" opacity=".7"', Array.from({ length: 22 }, (_, i) => `<path d="${bandFill((i + .5) / 22, 1.3)}"/>`).join('')));
  out.push(g('fill="#ff6a6a" opacity=".45"', Array.from({ length: 11 }, (_, i) => `<path d="${bandFill((i * 2 + 1.5) / 22, 1)}"/>`).join('')));
  out.push(`<path d="M${CX - 30} ${WRAP.top + 16}L${CX - 26} ${WRAP.bot + 2}" stroke="#ff8a8a" stroke-width="6" stroke-linecap="round" opacity=".55"/>`);
  out.push(`<path d="${wrapD()}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`);
  // a stray turn of thread across the wrap
  out.push(`<path d="M${CX - 34} ${WRAP.top + 70}C${CX - 10} ${WRAP.top + 92} ${CX + 14} ${WRAP.top + 64} ${CX + 34} ${WRAP.top + 84}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${CX - 34} ${WRAP.top + 70}C${CX - 10} ${WRAP.top + 92} ${CX + 14} ${WRAP.top + 64} ${CX + 34} ${WRAP.top + 84}" fill="none" stroke="#f04048" stroke-width="2" stroke-linecap="round"/>`);
  for (const b of BROAD) out.push(leaf({ ...b }, '#7f9a3a', '#6c8530'));
  const rs = ribbonStripes(MEDAL.x, MEDAL.y);
  out.push(`<path d="${rs[0]}" fill="#2448b0"/><path d="${rs[1]}" fill="#ffd21f"/><path d="${rs[2]}" fill="#e02631"/>`);
  out.push(`<path d="${rs.join('')}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`);
  out.push(`<circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="9.5" fill="#f3c33d" stroke="${INK}" stroke-width="2.6"/><circle cx="${MEDAL.x}" cy="${MEDAL.y}" r="3.4" fill="#e02631"/>`);
  return svg(out.join(''), 'Basil bunch, dried and in flower');
}

const which = process.argv[2] || '2';
const draw = ({ 1: v1, 2: v2, 3: v3, 4: v4 } as Record<string, () => string>)[which];
if (!draw) { console.error('version must be 1, 2, 3 or 4'); process.exit(1); }
const out = process.argv[3] || new URL('./basil.svg', import.meta.url);
writeFileSync(out, draw());
console.log(`version ${which} written to ${out}`);
