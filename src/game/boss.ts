// The boss: every BOSS_EVERY-th round the devils' boss comes himself (Scaraoțchi in Romanian,
// boss.* in the locale files). He drops in over the basil, crowned and in sunglasses, with a
// health bar at the top of the screen, and every shake or tap throws drops up at him: one splash,
// one more on a hard flick, one more in the miracle. No imps come while he is there. Drive him out
// in time and he counts for BOSS_BONUS demons; if the round ends first, he laughs and flies off.
import { BOSS_EVERY, BOSS_HP, BOSS_BONUS, FORCE_BOSS } from './config.js';
import { G, el, t, buzz, save, drawCount } from './core.js';
import { cx, calm, rel, addPart, poofAt, sizzleAt, throwAt, flee, burst, type Box } from './fx.js';
import { HORN, RED, line, shape, dot, sprite, sprites } from './sprites.js';

const BOSS_W = 160, BOSS_H = 156, Z = 2.2;    // drawing units, raster pixels per unit
const IN = .8, DIE = .9, AWAY = .8, HURT = .3;   // seconds: dropping in, going up in smoke, flying off, wincing
const size = (L: Box) => Math.max(110, Math.min(170, L.h * .36));   // from the basil's height
// pend: his drops on their way, seconds until each lands; die, away: seconds of going up in smoke, of flying off
const boss = { on: false, hp: 0, age: 0, ph: 0, hurt: 0, pend: [] as number[], die: null as number | null, away: null as number | null, x: 0, y: 0, beaten: false };
let sayT = 0;

// this round (the next one, once a round has ended) is his
export const bossRound = () => FORCE_BOSS || (save.games + 1) % BOSS_EVERY === 0;

/* ---------- the drawings: smug, hit, beaten; the crown and the sunglasses fly off on their own ---------- */
const SKIN = '#4f8a30', SHADE = '#3c6c22', GOLD = '#f5c542', LENS = '#15131c';
const CROWN = shape('M60 58L57 33L69 45L80 27L91 45L103 33L100 58Z', GOLD, 3)
  + `<circle cx="69" cy="52" r="3" fill="${RED}"/><circle cx="80" cy="50.5" r="3.4" fill="#3d8bd9"/><circle cx="91" cy="52" r="3" fill="${RED}"/>`;
const SHADES = shape('M48 81H77V89Q77 99 62.5 99Q48 99 48 89Z', LENS) + shape('M83 81H112V89Q112 99 97.5 99Q83 99 83 89Z', LENS)
  + line('M77 84H83M48 83L38 78M112 83L122 78', 3)
  + '<path d="M53 85H60M88 85H95" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>';
const FACES = {
  bmad: line('M46 72L72 79M114 72L88 79', 5) + SHADES
    + shape('M62 112Q82 126 102 106Q84 117 62 112Z', '#3a0d0d') + '<path d="M92 112.5l2.6 7 3.2-8.4z" fill="#fff"/>',
  bouch: line('M52 81L67 89L52 97M108 81L93 89L108 97', 4.5) + `<g transform="translate(0 -21)">${SHADES}</g>`   // glasses knocked up onto his forehead
    + shape('M80 104C96 104 98 128 80 128C62 128 64 104 80 104Z', '#3a0d0d') + `<path d="M70 123Q80 116 90 123Q80 128 70 123Z" fill="${RED}"/>`
    + shape('M125 72C120 79 119 84 124 86C129 86 130 80 125 72Z', '#7cc8f0', 2)
    + `<ellipse cx="46" cy="106" rx="7" ry="4" fill="${RED}" opacity=".45"/><ellipse cx="114" cy="106" rx="7" ry="4" fill="${RED}" opacity=".45"/>`,
  bdead: line('M53 81L68 96M68 81L53 96M92 81L107 96M107 81L92 96', 4.5) + line('M60 114Q70 108 80 114T100 114', 3.5)
    + shape('M84 115C84 130 98 130 96 115Z', RED, 2.4),
};
type Face = keyof typeof FACES;
function bossBody(face: Face) {
  const arm = (d: string) => line(d, 13) + `<path d="${d}" fill="none" stroke="${SKIN}" stroke-width="8" stroke-linecap="round"/>`;
  return line('M44 132C28 146 12 146 8 132', 3.5) + shape('M8 132L1 120L15 121Z', SHADE)                              // tail
    + shape('M38 92L8 72L16 94L3 108L38 114Z', SHADE, 3) + shape('M122 92L152 72L144 94L157 108L122 114Z', SHADE, 3)   // wings
    + arm('M42 96Q-6 104 36 126') + arm('M118 96Q166 104 124 126')                                                    // arms akimbo
    + shape('M55 66C40 52 33 32 39 14C46 31 57 43 69 54Z', HORN, 3) + shape('M105 66C120 52 127 32 121 14C114 31 103 43 91 54Z', HORN, 3)
    + dot(62, 148, 13, 6.5, SHADE, 3) + dot(98, 148, 13, 6.5, SHADE, 3)                                            // feet
    + dot(80, 100, 47, 47, SKIN, 3.6) + `<path d="M36 118C50 150 110 150 124 118C110 142 50 142 36 118Z" fill="${SHADE}"/>`
    + dot(37, 125, 8, 8, SKIN, 3) + dot(123, 125, 8, 8, SKIN, 3)                                                    // fists on his hips
    + (face === 'bdead' ? '' : CROWN) + FACES[face];
}
for (const k of Object.keys(FACES) as Face[]) sprite(k, bossBody(k), { w: BOSS_W, h: BOSS_H, z: Z });
sprite('crown', CROWN, { x: 54, y: 24, w: 52, h: 38, z: Z });
sprite('shades', SHADES, { x: 34, y: 74, w: 92, h: 30, z: Z });

/* ---------- moving ---------- */
const speed = () => boss.hp < BOSS_HP / 2 ? 1.8 : 1;   // angrier once half beaten
// where he is, `ahead` seconds from now: dropping in from above, then swaying over the basil, below the timer
function bossAt(L: Box, ahead = 0) {
  const s = size(L), h = s * BOSS_H / BOSS_W, ring = rel(el.ring);
  const x = L.x + L.w / 2, y = Math.max(ring.y + ring.h + h / 2 + 4, L.y + L.h * .08);
  if (calm.matches) return { x, y, s };
  const u = Math.min(1, (boss.age + ahead) / IN), ph = boss.ph + ahead * speed();
  return { x: x + Math.sin(ph * 1.1) * L.w * .16, y: y - (1 - u) * (1 - u) * (y + h) + Math.sin(ph * 2.3) * 6, s };
}
const paintHp = () => { el.bossFill.style.width = (Math.max(0, boss.hp) / BOSS_HP * 100).toFixed(1) + '%'; };
function say(text: string) {
  el.bossMsg.textContent = text;
  el.bossMsg.classList.remove('pop');
  void el.bossMsg.offsetWidth;
  el.bossMsg.classList.add('pop');
  clearTimeout(sayT);
  sayT = setTimeout(() => { el.bossMsg.textContent = ''; }, 2400);
}

/* ---------- the fight ---------- */
export function startBoss() {
  Object.assign(boss, { on: true, hp: BOSS_HP, age: 0, ph: 0, hurt: 0, pend: [], die: null, away: null, beaten: false });
  paintHp();
  el.bossHp.hidden = false;
  S.boss();
  buzz([40, 60, 40]);
}
export function strikeBoss(p: number, L: Box) {
  for (let n = 1 + Number(G.mode === 'motion' && p > .55) + Number(G.miracleEnd > 0); n > 0; n--) {
    const T = .22, to = bossAt(L, T);
    throwAt(to.x, to.y - to.s * .05, to.s * .5, T, [.3, .5], G.miracleEnd > 0);
    boss.pend.push(T);
  }
}
function hit(L: Box) {
  if (!boss.on) return;
  boss.hp -= 1;
  paintHp();
  const { x, y, s } = bossAt(L);
  sizzleAt(x, y, s * .6, { steam: boss.hp > 0, gold: G.miracleEnd > 0 });
  if (boss.hp <= 0) { beaten(L); return; }
  boss.hurt = HURT;
  S.sizzle();
}
// driven out: a big poof, his crown and sunglasses fly off, and he counts for BOSS_BONUS demons
function beaten(L: Box) {
  const { x, y, s } = bossAt(L), side = Math.random() < .5 ? -1 : 1;
  Object.assign(boss, { on: false, die: 0, x, y, beaten: true });
  el.bossHp.hidden = true;
  poofAt(x, y, s * .7, { puffs: 18, embers: 14, wide: 1.6 });
  if (!calm.matches) {
    addPart({ k: 'spr', img: 'crown', w: s * 52 / BOSS_W, h: s * 38 / BOSS_W, x, y: y - s * .4, vx: side * (40 + Math.random() * 40), vy: -330, g: 900, t: 0, d: 1.2, spin: side * 6 });
    addPart({ k: 'spr', img: 'shades', w: s * 92 / BOSS_W, h: s * 30 / BOSS_W, x, y: y - s * .08, vx: -side * (30 + Math.random() * 40), vy: -220, g: 900, t: 0, d: 1.1, spin: -side * 5 });
  }
  G.n += BOSS_BONUS;
  drawCount();
  flee(); burst(); burst();
  S.bossDown();
  buzz([60, 40, 120]);
  say(t('boss.beaten', { bonus: BOSS_BONUS }));
}
// the round ended with him still there: he laughs and flies off
export function bossLeaves() {
  if (!boss.on) return;
  boss.on = false;
  boss.away = 0;
  el.bossHp.hidden = true;
  S.laugh();
}
export function resetBoss() {
  Object.assign(boss, { on: false, pend: [], die: null, away: null, beaten: false });
  el.bossHp.hidden = true;
  el.bossMsg.textContent = '';
}

/* ---------- each frame ---------- */
// He only moves while the round runs; going up in smoke and flying off finish even when it stops.
export function stepBoss(dt: number, L: Box) {
  if (boss.die != null && (boss.die += dt) > DIE) boss.die = null;
  if (boss.away != null && (boss.away += dt) > AWAY) boss.away = null;
  if (!boss.on || !G.on) return;
  boss.age += dt;
  boss.ph += dt * speed();
  boss.hurt = Math.max(0, boss.hurt - dt);
  for (let i = boss.pend.length - 1; i >= 0; i--) if ((boss.pend[i] -= dt) <= 0) { boss.pend.splice(i, 1); hit(L); }
}
export function drawBoss(L: Box) {
  if (!boss.on && boss.die == null && boss.away == null) return;
  const still = calm.matches;
  let k = 'bmad', x, y, s, r = 0, a = 1, z = 1;
  if (boss.die != null) {
    const u = boss.die / DIE;
    k = 'bdead'; x = boss.x; y = boss.y; s = size(L);
    if (still) a = 1 - u;
    else { z = u < .12 ? 1 + u : 1.12 * (1 - (u - .12) / .88); r = u * u * 9; y -= s * .4 * u; }
  } else {
    ({ x, y, s } = bossAt(L));
    if (boss.away != null) {
      const u = boss.away / AWAY;
      if (still) a = 1 - u; else { y -= u * u * (y + s * 1.5); r = Math.sin(boss.away * 20) * .1; }
    } else if (boss.hurt > 0) { k = 'bouch'; if (!still) x += Math.sin(boss.age * 60) * 4 * boss.hurt / HURT; }
    else if (!still) r = Math.sin(boss.ph * 1.4) * .06;
    if (still && boss.away == null) a = Math.min(1, boss.age / .4);
  }
  const img = sprites[k];
  if (!img || z <= 0) return;
  const h = s * BOSS_H / BOSS_W;
  cx.save();
  cx.globalAlpha = a;
  cx.translate(x, y); cx.rotate(r); cx.scale(z, z);
  cx.drawImage(img, -s / 2, -h / 2, s, h);
  cx.restore();
  cx.globalAlpha = 1;
}
export const bossFighting = () => boss.on;
export const bossBusy = () => boss.on || boss.die != null;          // no imps until he is gone
export const bossMoving = () => boss.die != null || boss.away != null;
export const bossBeaten = () => boss.beaten;
