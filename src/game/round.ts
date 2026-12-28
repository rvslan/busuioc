// A round: the countdown, 30 seconds of shaking (or tapping), the jokes along the way, pause, the end.
// Every shake fills the grace (har) bar; each full bar drives out one demon (drac).
import {
  ROUND, WARN, STEP, GO, SHAKE_ON, SHAKE_OFF, MIN_GAP, HAR_TAP, HAR_SHAKE, ZEAL_WINDOW, ZEAL_FULL,
  IDLE, TAUNT_SWAP, MIRACLE_CHANCE, MIRACLE_LEN, FORCE_MIRACLE, BOSS_BONUS, VERDICTS, FURY, FURY_GAP, FURY_LEN, ROW, ROW_GAP,
  PAUSE_LONG, PAUSE_NEXT,
} from './config.js';
import { $, el, show, t, list, buzz, save, store, G, drawHar, drawCount, rankOf, card, menuCard } from './core.js';
import { layout, hasParts, wipe, resetFx, drawParts, spray, burst, flee, calm } from './fx.js';
import { strikeImps, stepImps, drawImps, killAllImps, impsLeft, impsDying, clearImps } from './imps.js';
import { dareLine } from './dare.js';
import { bossRound, startBoss, strikeBoss, stepBoss, drawBoss, bossLeaves, resetBoss, bossFighting, bossBusy, bossMoving, bossBeaten } from './boss.js';

/* ---------- motion sensor ---------- */
const M = { listening: false, got: false, armed: true, last: 0, gx: 0, gy: 0, gz: 0 };
function onMotion(e: DeviceMotionEvent) {
  let m;
  const a = e.acceleration;
  if (a && a.x != null) {
    m = Math.hypot(a.x, a.y ?? 0, a.z ?? 0);
  } else {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null) return;
    M.gx += (g.x - M.gx) * .1; M.gy += ((g.y ?? 0) - M.gy) * .1; M.gz += ((g.z ?? 0) - M.gz) * .1;   // gravity estimate
    m = Math.hypot(g.x - M.gx, (g.y ?? 0) - M.gy, (g.z ?? 0) - M.gz);
  }
  M.got = true;
  if (!G.on) return;
  const now = performance.now();
  if (m < SHAKE_OFF) M.armed = true;
  else if (M.armed && m > SHAKE_ON && now - M.last > MIN_GAP) {
    M.armed = false;
    M.last = now;
    sprinkle(Math.min(1, (m - SHAKE_ON) / 20));
  }
}
// Must be called straight from a tap: iPhones ask for permission here (Safari only, so not in TypeScript's list).
const Motion = DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?(): Promise<'granted' | 'denied'> };
function askMotion() {
  if (!window.isSecureContext || !('DeviceMotionEvent' in window)) return Promise.resolve(false);
  const listen = () => {
    if (!M.listening) { addEventListener('devicemotion', onMotion); M.listening = true; }
    return true;
  };
  if (typeof Motion.requestPermission === 'function') {
    try {
      return Motion.requestPermission().then(r => (r === 'granted' ? listen() : false), () => false);
    } catch (e) { return Promise.resolve(false); }
  }
  return Promise.resolve(listen());
}

/* ---------- frame loop (runs only while something moves) ---------- */
const CIRC = 2 * Math.PI * 44;
let raf = 0, lastT = 0;
function loop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
function frame(now: number) {
  const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0;
  lastT = now;
  if (G.on) {
    const left = Math.max(0, ROUND - (now - G.t0) / 1000), sec = Math.ceil(left);
    el.arc.style.strokeDashoffset = (CIRC * (1 - left / ROUND)).toFixed(1);
    if (sec !== G.sec) {
      G.sec = sec;
      el.time.textContent = ':' + String(sec).padStart(2, '0');
      // the warning starts as the second ticks over, so each pulse lands on a second
      el.ring.classList.toggle('low', sec <= WARN);
      el.harBox.classList.toggle('low', sec <= WARN);
    }
    const ms = now - G.t0;
    if (!G.taunting ? ms - G.lastHit > IDLE : ms - G.tauntAt > TAUNT_SWAP) taunt(ms);
    if (ms >= G.miracleAt) miracle(ms);
    if (G.miracleEnd && ms >= G.miracleEnd) endMiracle();
    while (G.hits.length && now - G.hits[0].t > ZEAL_WINDOW) G.hits.shift();
    G.zeal += (Math.min(1, G.hits.length / ZEAL_FULL) - G.zeal) * Math.min(1, dt * 8);
    if (Math.abs(G.zeal - G.zs) > .03) { G.zs = G.zeal; S.chantZeal(G.zeal); }
    if (left <= 0) end();
  }
  wipe();
  if (G.on || impsLeft() || bossFighting() || bossMoving()) {
    const L = layout();
    stepBoss(dt, L);
    stepImps(dt, L, !bossBusy());
    drawBoss(L);
    drawImps(L);
  }
  drawParts(dt);
  raf = (G.on || G.busy || hasParts() || impsDying() || bossMoving()) ? requestAnimationFrame(frame) : 0;
}

/* ---------- playing ---------- */
// a random place in a list of n, not the one shown last time
function fresh(n: number, last: number) {
  let j;
  do { j = Math.floor(Math.random() * n); } while (n > 1 && j === last);
  return j;
}
let swingDir = 1, swingT = 0;
function swing(p: number) {
  swingDir = -swingDir;
  el.basil.style.transform = `rotate(${swingDir * (10 + p * 16)}deg)`;
  clearTimeout(swingT);
  swingT = setTimeout(() => { el.basil.style.transform = ''; }, 140);
}
// one shake (p: 0 soft .. 1 hard) or one tap (p = .5)
export function sprinkle(p: number) {
  if (!G.on) return;
  const now = performance.now();
  G.hits.push({ t: now, p });   // for the chant's swell and for "too hard"
  G.lastHit = now - G.t0;
  if (G.taunting) untaunt();
  G.har += (G.mode === 'motion' ? HAR_SHAKE[0] + (HAR_SHAKE[1] - HAR_SHAKE[0]) * p : HAR_TAP) * (G.miracleEnd ? 2 : 1);
  swing(p);
  S.jingle();
  spray(5);
  if (bossFighting()) strikeBoss(p, layout()); else strikeImps(p, layout());
  while (G.har >= 100) {
    G.har -= 100;
    G.n += 1;
    buzz(35);
    flee(); burst();
    drawCount();
  }
  drawHar();
  tooHard(now);
}

/* ---------- too hard: a church lady tells you to go easy ---------- */
let furyT = 0;
function tooHard(now: number) {
  const ms = now - G.t0;
  if (G.miracleEnd || ms - G.furyAt < FURY_GAP) return;   // in the miracle, the more the better
  let sum = 0;
  for (const h of G.hits) if (now - h.t <= ZEAL_WINDOW) sum += h.p;
  if (sum < FURY) return;
  G.furyAt = ms;
  const lines = list('play.tooHard.' + (G.mode === 'motion' ? 'shake' : 'tap'));
  G.furyIdx = fresh(lines.length, G.furyIdx);
  el.fury.textContent = lines[G.furyIdx];
  el.fury.classList.add('on');
  S.shush();
  clearTimeout(furyT);
  furyT = setTimeout(hush, FURY_LEN);
}
function hush() {
  clearTimeout(furyT);
  el.fury.classList.remove('on');
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
function showCount(text: string, word = false) {
  el.c3.textContent = text;
  el.c3.className = word ? 'word' : '';
  void el.c3.offsetWidth;
  el.c3.classList.add('pop');
}
// everything back to the start of a round, or to nothing
function clearRound() {
  untaunt();
  hush();
  endMiracle();
  clearImps();
  resetBoss();
  resetFx();
}

// Rounds in a row: those begun less than ROW_GAP after the last one ended or was given up. Every ROW-th,
// the countdown has a word about your arm (play.row in the locale files) instead of the controls.
let inRow = 0, lastOver = -Infinity;
function rowLine() {
  inRow = performance.now() - lastOver > ROW_GAP ? 1 : inRow + 1;
  return inRow % ROW ? '' : t(`play.row.${(inRow / ROW - 1) % list('play.row').length}`, { n: inRow });
}

export async function begin() {
  if (G.busy || G.on) return;
  S.init();
  const motion = askMotion();          // called inside the tap, before any await
  const token = ++G.token;
  G.busy = true;
  const row = rowLine();
  Object.assign(G, { n: 0, har: 0, hits: [], zeal: 0, zs: 0, sec: -1, paused: false, furyAt: -Infinity, boss: bossRound() });
  el.paused.hidden = true;
  el.pauseBtn.disabled = true;        // nothing to pause during the countdown
  clearRound();
  G.lastHit = 0;
  G.miracleAt = FORCE_MIRACLE ? 4000 : Math.random() < MIRACLE_CHANCE ? 6000 + Math.random() * 14000 : Infinity;
  show(el.play);
  drawHar(); drawCount();
  el.time.textContent = ':' + ROUND;
  el.arc.style.strokeDashoffset = '0';
  el.ring.classList.remove('low');
  el.harBox.classList.remove('low');
  el.hint.textContent = '';
  el.c3.textContent = '';
  el.c3hint.textContent = '';
  el.c3hint.classList.toggle('boss', G.boss);
  el.count3.hidden = false;
  loop();
  const motionOk = await motion;
  if (token !== G.token) return;
  const touch = matchMedia('(pointer: coarse)').matches;
  G.mode = motionOk ? 'motion' : 'tap';
  const hintFor = (mode: string) => t('play.hint.' + (mode === 'motion' ? 'motion'
    : touch ? (window.isSecureContext ? 'touch' : 'touchHttp')
    : 'desk'));
  // in his round, the countdown warns that the boss is coming instead of explaining the controls
  const hint3 = () => (G.boss ? t('boss.warn', { n: save.games + 1 }) : row || hintFor(G.mode));
  el.c3hint.textContent = hint3();
  S.chantStart((3 * STEP + GO) / 1000, ROUND);   // the chant starts half a second after the tap, as in the app
  for (const n of ['3', '2', '1']) {
    showCount(n);
    await sleep(STEP);
    if (token !== G.token) return;
  }
  if (G.mode === 'motion' && !M.got) G.mode = 'tap';   // no sensor data arrived: fall back to taps
  el.c3hint.textContent = hint3();
  showCount(t('play.go'), true);
  await sleep(GO);
  if (token !== G.token) return;
  el.count3.hidden = true;
  el.hint.textContent = hintFor(G.mode);
  el.hint.classList.remove('gone');
  setTimeout(() => el.hint.classList.add('gone'), 2500);
  G.busy = false;
  G.on = true;
  G.t0 = performance.now();
  M.armed = true;
  el.pauseBtn.disabled = false;
  if (G.boss) startBoss();
  loop();
}

/* ---------- idle taunt: a devil peeks in when nobody shakes ---------- */
function taunt(ms: number) {
  const lines = list('play.taunts');
  G.tauntIdx = fresh(lines.length, G.tauntIdx);
  el.taunt.textContent = lines[G.tauntIdx];
  el.peek.classList.add('on');
  G.taunting = true;
  G.tauntAt = ms;
}
function untaunt() {
  el.peek.classList.remove('on');
  G.taunting = false;
}

/* ---------- golden-leaf miracle: a few seconds of double grace ---------- */
function miracle(ms: number) {
  G.miracleAt = Infinity;
  G.miracleEnd = ms + MIRACLE_LEN;
  untaunt();                         // the golden leaf scares the devil off
  G.lastHit = ms;                    // and he stays away while it shines
  S.miracle();
  buzz([30, 40, 30]);
  el.gleaf.classList.remove('go');
  void el.gleaf.offsetWidth;
  el.gleaf.classList.add('go');
  el.miracle.textContent = t('play.miracle');
  el.miracle.classList.remove('pop');
  void el.miracle.offsetWidth;
  el.miracle.classList.add('pop');
  el.basil.classList.add('gold');
  el.harBox.classList.add('gold');
  burst(); burst();
}
function endMiracle() {
  G.miracleEnd = 0;
  el.miracle.textContent = '';
  el.basil.classList.remove('gold');
  el.harBox.classList.remove('gold');
}

/* ---------- pause: the clock stops, the chant fades, a joke and a fake sponsor ---------- */
// A long pause: after PAUSE_LONG ms the joke gives way to the devils making themselves at home (pause.long),
// a line further every PAUSE_NEXT ms, and the last one stays. By the wall clock, so a phone that slept
// through the pause (switching apps pauses too) comes back to the last line.
let pzSince = 0, pzTick = 0;
function settle() {
  const lines = list('pause.long'), k = Math.floor((Date.now() - pzSince - PAUSE_LONG) / PAUSE_NEXT);
  const line = k < 0 ? '' : lines[Math.min(k, lines.length - 1)];
  if (line && el.pzJoke.textContent !== line) el.pzJoke.textContent = line;
}
function unsettle() { clearInterval(pzTick); }
export function pause() {
  if (!G.on) return;
  G.on = false;
  G.paused = true;
  G.pausedAt = performance.now();
  S.chantHold(true);
  untaunt();
  hush();
  const jokes = list('pause.jokes'), ads = list<{ name: string; line: string }>('pause.sponsors');
  G.joke = fresh(jokes.length, G.joke);
  el.pzJoke.textContent = jokes[G.joke];
  G.ad = fresh(ads.length, G.ad);
  el.spName.textContent = ads[G.ad].name;
  el.spLine.textContent = ads[G.ad].line;
  el.pzState.textContent = `${t('pause.left', { count: Math.max(1, G.sec) })} · ${t('play.count', { count: G.n })}`;
  el.paused.hidden = false;
  pzSince = Date.now();
  unsettle();
  pzTick = setInterval(settle, 1000);
  $('resume').focus();
}
export function resume() {
  if (!G.paused) return;
  G.paused = false;
  unsettle();
  el.paused.hidden = true;
  (document.activeElement as HTMLElement | null)?.blur();   // so Space sprinkles instead of pressing a button
  G.t0 += performance.now() - G.pausedAt;
  G.lastHit = performance.now() - G.t0;   // the idle clock starts again after a pause
  G.hits = [];
  M.armed = true;
  S.chantHold(false);
  G.on = true;
  loop();
}
// give up: back to the menu, the round not counted
export function quit() {
  G.token += 1;
  lastOver = performance.now();
  unsettle();
  G.on = false;
  G.busy = false;
  G.paused = false;
  el.paused.hidden = true;
  clearRound();
  S.chantStop(.15);
  el.count3.hidden = true;
  show(el.menu);
  menuCard();
}

// the joke about a score: its own line for a few scores (end.numbers: 1, 7 for the deadly sins, 13 for the
// devil's dozen), otherwise one of its band's lines (end.verdicts); never the line shown last time
let lastVerdict = '';
function verdict(n: number) {
  const own = i18next.exists(`end.numbers.${n}`) ? t(`end.numbers.${n}`) : '';
  if (own && own !== lastVerdict) return (lastVerdict = own);
  let band = VERDICTS[0][0];
  for (const [name, min] of VERDICTS) if (n >= min) band = name;
  const lines = list('end.verdicts.' + band).filter(l => l !== lastVerdict);
  lastVerdict = lines[Math.floor(Math.random() * lines.length)];
  return lastVerdict;
}

// A new best round, beating an earlier best (the first round that scores has nothing to beat): the
// RECORD stamp lies over the crying devil, with the record it beat. `old` is that record, or null.
// It slams down when the results show (its CSS animation); STAMP_AT is when it lands, for the thump.
const STAMP_AT = 680;
function stamp(old: number | null) {
  el.stamp.hidden = old === null;
  if (old === null) return;
  el.stamp.querySelector('b')!.textContent = t('end.record');
  el.stamp.querySelector('small')!.textContent = t('end.recordOld', { n: old });
}
// Once the results are on screen: as big as the room allows, its middle a little right of and below the
// devil's. When he's squeezed small (a short phone, a score on two lines) it goes up beside the home button,
// over the empty end of the top bar, instead of shrinking to nothing.
function placeStamp() {
  const s = el.stamp, hero = s.parentElement!.getBoundingClientRect(), won = $('won').getBoundingClientRect();
  const bar = el.end.querySelector('.bar')!.getBoundingClientRect(), home = $('home').getBoundingClientRect();
  s.style.setProperty('--fit', '1');
  const full = s.getBoundingClientRect();   // tilted, at full size
  type Room = { left: number; right: number; top: number; bottom: number };
  const fits = (r: Room) => Math.min(1, (r.bottom - r.top - 8) / full.height, (r.right - r.left - 8) / full.width);
  const devil = { left: hero.left, right: hero.right, top: hero.top, bottom: Math.min(hero.bottom, won.top) };
  const corner = { left: home.right + 6, right: bar.right, top: bar.top, bottom: won.top };
  const room = fits(devil) >= .8 || fits(devil) >= fits(corner) ? devil : corner;
  const fit = Math.max(.55, fits(room)), w = full.width * fit, h = full.height * fit;
  const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  s.style.setProperty('--fit', fit.toFixed(3));
  s.style.left = within(hero.left + hero.width * .62, room.left + w / 2 + 4, room.right - w / 2 - 4) - hero.left + 'px';
  s.style.top = within(hero.top + hero.height * .66, room.top + h / 2 + 4, room.bottom - h / 2 - 4) - hero.top + 'px';
}
addEventListener('resize', () => { if (!el.stamp.hidden && el.end.classList.contains('on')) placeStamp(); });

function end() {
  G.on = false;
  lastOver = performance.now();
  S.chantStop(.08);                // the app cuts the chant when the round ends
  untaunt();
  endMiracle();
  if (killAllImps(layout())) S.poof();   // the imps still standing go up in smoke together, with one poof
  bossLeaves();
  buzz([80, 50, 80]);
  const before = rankOf(save.draci).r;
  save.draci += G.n;
  save.games += 1;
  const old = save.best;
  if (G.n > save.best) save.best = G.n;
  store();
  const up = rankOf(save.draci).r > before;
  $('won').textContent = t('end.won', { count: G.n });
  // the boss's round: driven out or not; otherwise a warning when he comes next
  const res = G.boss ? t(bossBeaten() ? 'boss.won' : 'boss.lost', { bonus: BOSS_BONUS }) : bossRound() ? t('boss.next') : '';
  el.bossRes.textContent = res;
  el.bossRes.hidden = !res;
  // a friend's score to beat (dare.ts), even beside the boss's news; otherwise a joke about the score
  const dare = dareLine(G.n);
  el.verdict.textContent = dare || (res ? '' : verdict(G.n));
  el.verdict.hidden = !dare && !!res;
  el.verdict.classList.toggle('dare', !!dare);
  card('e', save.draci, { label: t(up ? 'rank.promoted' : 'rank.yours'), up, end: true });
  stamp(old > 0 && G.n > old ? old : null);
  setTimeout(() => {
    if (G.on || G.busy) return;
    show(el.end);
    $('again').focus({ preventScroll: true });
    if (el.stamp.hidden) return;
    placeStamp();
    setTimeout(() => { if (el.end.classList.contains('on')) { S.stamp(); buzz(40); } }, calm.matches ? 0 : STAMP_AT);
  }, 600);
}
