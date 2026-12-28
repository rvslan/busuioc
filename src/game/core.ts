// Shared by the other modules: page elements, texts, the saved progress, the round's state and the rank card.
import type { TOptions } from 'i18next';
import { KEY, RANKS, need } from './config.js';

// an element of the page by id; T for the kinds that need more than HTMLElement (canvas, input, svg)
export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;

export const el = {
  menu: $('menu'), play: $('play'), end: $('end'), sheet: $('sheet'), langs: $('langs'),
  basil: $<HTMLImageElement>('basil'), count: $('count'), hint: $('hint'), har: $('har'), pct: $('pct'),
  ring: $('ring'), arc: $<SVGCircleElement>('arc'), time: $('time'), count3: $('count3'), c3: $('c3'), c3hint: $('c3hint'),
  harBox: document.querySelector('.har') as HTMLElement, fx: $<HTMLCanvasElement>('fx'), toast: $('toast'),
  pauseBtn: $<HTMLButtonElement>('pause'), paused: $('paused'), pzJoke: $('pz-joke'), pzState: $('pz-state'), spName: $('sp-name'), spLine: $('sp-line'),
  peek: $('peek'), taunt: $('taunt'), gleaf: $('gleaf'), miracle: $('miracle'),
  bossHp: $('boss-hp'), bossFill: $('boss-fill'), bossMsg: $('bossmsg'), bossRes: $('boss-res'), verdict: $('verdict'), stamp: $('stamp'), fury: $('fury'),
};
type Watcher = (screen: HTMLElement) => void;
const watchers: Watcher[] = [];
// fn(screen) runs each time a screen comes up (the page starts on the menu without a call)
export const onShow = (fn: Watcher) => { watchers.push(fn); };
export function show(screen: HTMLElement) {
  for (const s of [el.menu, el.play, el.end]) s.classList.toggle('on', s === screen);
  for (const fn of watchers) fn(screen);
}

// texts come from i18next (see i18n.ts); list() for the keys that hold a list of texts
export const t = (key: string, opts: TOptions = {}): string => i18next.t(key, opts) as string;
export const list = <T = string>(key: string): T[] => i18next.t(key, { returnObjects: true }) as unknown as T[];
export const buzz = (p: number | number[]) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };
// a line in the bubble at the bottom of the screen, for ms
let toastT = 0;
export function toast(text: string, ms = 2200) {
  el.toast.textContent = text;
  el.toast.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.toast.classList.remove('on'), ms);
}

/* ---------- saved progress ---------- */
// a shared score still to be saved on the server (dare.ts)
export interface Pending { id: string; n: number; lang: string; name?: string }
export const save = {
  draci: 0, best: 0, games: 0, mute: false,
  lang: null as string | null,    // null follows the browser
  pwaLater: 0,                    // when the install banner was put away (pwa.ts)
  dare: 0, dareName: '',          // a friend's score to beat, and their name (dare.ts)
  name: '',                       // yours, for sharing
  pending: [] as Pending[],       // shared scores still to save
};
export type Save = typeof save;
export function load(d?: HotData) {
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ }
  if (d && d.save) Object.assign(save, d.save);
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

/* ---------- the round ---------- */
export const G = {
  on: false, busy: false, paused: false, pausedAt: 0, joke: -1, ad: -1, token: 0, t0: 0, sec: -1, n: 0, har: 0,
  hits: [] as { t: number; p: number }[], zeal: 0, zs: 0, mode: 'tap' as 'tap' | 'motion',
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
export interface Rank { r: number; name: string; have: number; need: number }
export function rankOf(total: number): Rank {
  let r = 1, left = total;
  while (r < RANKS && left >= need(r)) { left -= need(r); r++; }
  return { r, name: list('rank.names')[r - 1], have: left, need: r < RANKS ? need(r) : 0 };
}
export function card(p: 'm' | 'e', total: number, { label, up = false, end = false }: { label: string; up?: boolean; end?: boolean }) {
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
