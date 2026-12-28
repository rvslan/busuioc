// Shared by the other modules: page elements, texts, the saved progress, the round's state and the rank card.
import { KEY, RANKS, need } from './config.js';

export const $ = id => document.getElementById(id);

export const el = {
  menu: $('menu'), play: $('play'), end: $('end'), sheet: $('sheet'), langs: $('langs'),
  basil: $('basil'), count: $('count'), hint: $('hint'), har: $('har'), pct: $('pct'),
  ring: $('ring'), arc: $('arc'), time: $('time'), count3: $('count3'), c3: $('c3'), c3hint: $('c3hint'),
  harBox: document.querySelector('.har'), fx: $('fx'), toast: $('toast'),
  pauseBtn: $('pause'), paused: $('paused'), pzJoke: $('pz-joke'), pzState: $('pz-state'), spName: $('sp-name'), spLine: $('sp-line'),
  peek: $('peek'), taunt: $('taunt'), gleaf: $('gleaf'), miracle: $('miracle'),
  bossHp: $('boss-hp'), bossFill: $('boss-fill'), bossMsg: $('bossmsg'), bossRes: $('boss-res'), verdict: $('verdict'), stamp: $('stamp'), fury: $('fury'),
};
const watchers = [];
// fn(screen) runs each time a screen comes up (the page starts on the menu without a call)
export const onShow = fn => { watchers.push(fn); };
export function show(screen) {
  for (const s of [el.menu, el.play, el.end]) s.classList.toggle('on', s === screen);
  for (const fn of watchers) fn(screen);
}

// texts come from i18next (see i18n.js)
export const t = (key, opts) => i18next.t(key, opts);
export const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

/* ---------- saved progress ---------- */
export const save = { draci: 0, best: 0, games: 0, mute: false, lang: null, pwaLater: 0, dare: 0, dareName: '', name: '', pending: [] };   // lang: null follows the browser; pwaLater: when the install banner was put away (pwa.js); dare, dareName: a friend's score to beat and their name; name: yours, for sharing; pending: shared scores still to save (dare.js)
export function load(d) {
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ }
  if (d && d.save) Object.assign(save, d.save);
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

/* ---------- the round ---------- */
export const G = {
  on: false, busy: false, paused: false, pausedAt: 0, joke: -1, ad: -1, token: 0, t0: 0, sec: -1, n: 0, har: 0, hits: [], zeal: 0, zs: 0, mode: 'tap',
  // round time in ms (it stops while paused): last shake or tap, the taunt, the miracle, the last "too hard" line
  lastHit: 0, taunting: false, tauntAt: 0, tauntIdx: -1, miracleAt: Infinity, miracleEnd: 0, furyAt: -Infinity, furyIdx: -1,
  boss: false,   // this round the boss comes
};
export function drawHar() {
  el.har.style.width = G.har.toFixed(1) + '%';
  el.pct.textContent = Math.floor(G.har) + '%';
}
export function drawCount() {
  el.count.textContent = t('play.count', { count: G.n });
}

/* ---------- rank card ---------- */
export function rankOf(total) {
  let r = 1, left = total;
  while (r < RANKS && left >= need(r)) { left -= need(r); r++; }
  return { r, name: t('rank.names', { returnObjects: true })[r - 1], have: left, need: r < RANKS ? need(r) : 0 };
}
export function card(p, total, { label, up = false, end = false }) {
  const k = rankOf(total);
  $(p + '-card').classList.toggle('up', up);
  $(p + '-label').textContent = label;
  $(p + '-badge').textContent = `${k.r} / ${RANKS}`;
  $(p + '-name').textContent = k.name;
  $(p + '-bar').style.width = k.need ? (k.have / k.need * 100).toFixed(1) + '%' : '100%';
  $(p + '-left').textContent = k.need ? t(end ? 'rank.leftEnd' : 'rank.leftMenu', { count: k.need - k.have }) : t('rank.top');
  $(p + '-frac').textContent = k.need ? `${k.have}/${k.need}` : '';
}
export const menuCard = () => card('m', save.draci, { label: t('rank.canon') });
