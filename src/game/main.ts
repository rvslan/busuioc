// Busuioc Automat 3000, web version. Entry point: the menu, languages, sharing, the controls, boot.
// Shake the phone (or tap) for 30 seconds to drive out demons; they raise your rank, 40 steps.
// The modules: config.ts (tuning), core.ts (shared state), round.ts (a round), fx.ts (effects canvas),
// imps.ts and boss.ts (the devils on it), sprites.ts (their drawings), loading.ts (the menu's stuck
// loading bar), egg.ts (the logo's easter egg), days.ts (holy days on the menu), lurk.ts (the devil who
// peeks in when the menu is left alone), poke.ts (poking the crying devil on the results), pwa.ts
// (installing as an app, the offline copy), dare.ts (a friend's score to beat, from a shared link).
// sound.ts and i18n.ts load first.
import { RANKS, BABEL, BABEL_IN } from './config.js';
import { $, el, show, t, list, save, load, store, G, rankOf, menuCard } from './core.js';
import { begin, pause, resume, quit, sprinkle } from './round.js';
import { paintLoad } from './loading.js';
import { paintDay } from './days.js';
import { takeDare, paintDare, dareParam, sendPending, cleanName } from './dare.js';
import { install, paint as paintPwa } from './pwa.js';
import { BUILT } from './build.js';
import './egg.js';
import './lurk.js';
import './poke.js';
import './away.js';

/* ---------- language (i18next, see i18n.ts) ---------- */
// The browser picks the language on the first visit; a choice from the language list is saved and wins.
function setLang(code: string) {
  return I18N.use(code).then(() => {
    const now = i18next.language;
    document.documentElement.lang = now;
    $('lang').textContent = now.toUpperCase();
    // the tab title and description follow too (each language's page also has them in its HTML, see build-pages.ts)
    document.title = t('seo.title');
    const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (desc) desc.content = t('seo.description');
    I18N.localize();
    paintDay();
    paintDare();
    paintLangs();
    paintMute();
    menuCard();
    paintLoad();
    paintBuild();
  });
}

// The about sheet's last line: when this version was built (on Vercel, the deploy), in the reader's language
// and time zone, and its commit, which opens the code on GitHub. Left out when the build didn't say.
const REPO = 'https://github.com/rvslan/busuioc';
function paintBuild() {
  const line = $('build'), date = new Date(BUILT.date);
  line.hidden = !BUILT.commit || Number.isNaN(date.getTime());
  if (line.hidden) return;
  const when = dateIn(i18next.language, date);
  const link = document.createElement('a');
  link.href = `${REPO}/commit/${BUILT.commit}`;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = t('sheet.build', { id: BUILT.commit.slice(0, 7) });
  line.replaceChildren(`${t('sheet.updated', { date: when })} · `, link);
}
// A date and time in a language. A browser without that language's dates (Chrome has no Macedonian ones)
// would write it in its own language instead, so it gets the numbers: 28.12.2026, 13:05.
function dateIn(lang: string, date: Date) {
  if (Intl.DateTimeFormat.supportedLocalesOf(lang).length) return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeStyle: 'short' }).format(date);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getDate()}.${two(date.getMonth() + 1)}.${date.getFullYear()}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}

// The language list: every language under its own name, the current one marked.
const langList = $('lang-list');
for (const code of I18N.LANGS) {
  const b = document.createElement('button'), name = document.createElement('span'), tag = document.createElement('b');
  b.type = 'button';
  b.lang = code;
  b.dataset.lang = code;
  name.textContent = I18N.NAMES[code];
  tag.textContent = code.toUpperCase();
  b.append(name, tag);
  langList.appendChild(document.createElement('li')).appendChild(b);
}
const langButtons = [...langList.querySelectorAll('button')];
function paintLangs() {
  for (const b of langButtons) b.setAttribute('aria-current', String(b.dataset.lang === i18next.language));
}
function openLangs() {
  el.langs.hidden = false;
  (langButtons.find(b => b.dataset.lang === i18next.language) || langButtons[0]).focus();
}
function closeLangs() { el.langs.hidden = true; $('lang').focus(); }
// Changing the language again and again (BABEL times in BABEL_IN ms) brings the tower of Babel (lang.babel),
// in the language you end on.
let changes: number[] = [];
function babel() {
  const now = performance.now();
  changes = changes.filter(c => now - c < BABEL_IN).concat(now);
  if (changes.length < BABEL) return false;
  changes = [];
  return true;
}
function chooseLang(code: string) {
  closeLangs();
  const tower = code !== i18next.language && babel();
  save.lang = code;
  store();
  setLang(code).then(() => { if (tower) toast(t('lang.babel'), 3200); })
    .catch(err => console.error('Translations did not load:', err));
  // keep the address in step, so a copied address opens in this language too
  try { const u = new URL(location.href); u.searchParams.set('lang', code); history.replaceState(history.state, '', u); } catch (e) { /* ignore */ }
}

/* ---------- share ---------- */
let toastT = 0;
function toast(text: string, ms = 2200) {
  el.toast.textContent = text;
  el.toast.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.toast.classList.remove('on'), ms);
}
// Shared links carry the sharer's language (?lang=ro), so friends get the game in it, and from the
// results the round's score, as an id (&p=k7m2x9qa4c): a challenge for whoever opens it (dare.ts).
const shareUrl = (n: number, name: string) => `${location.origin}${location.pathname}?lang=${i18next.language}${n > 0 ? `&${dareParam(n, name)}` : ''}`;
async function shareOut(text: string, copied: string, n = 0, name = '') {
  const url = shareUrl(n, name);
  if (navigator.share) {
    try { await navigator.share({ title: 'Busuioc Automat 3000', text, url }); return; } catch (e) { if ((e as Error | null)?.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast(copied); } catch (e) { toast(`${text} ${url}`); }
}
// results: your score and rank, and a dare; the link stands for the score, and your name, which
// Share!!! asks first (filled in from last time, or none). Its Send is a tap of its own, so the
// phone's share sheet still opens.
const named = $('named'), nameIn = $<HTMLInputElement>('nm-in');
function share() {
  if (!(G.n > 0)) { shareScore(''); return; }   // no score in the link, so no name to go with it
  nameIn.value = save.name || '';
  named.hidden = false;
  (nameIn.value ? $('nm-send') : nameIn).focus();   // with no name yet, the keyboard comes up for it
}
function closeNamed() { named.hidden = true; $('share').focus(); }
function shareScore(name: string) {
  closeNamed();
  const k = rankOf(save.draci);
  shareOut(`${t('share.text', { count: G.n, rank: k.name, r: k.r, of: RANKS })} ${t('dare.ask')}`, t('share.copied'), G.n, name);
}
$('nm-form').addEventListener('submit', e => {
  e.preventDefault();
  save.name = cleanName(nameIn.value);
  store();
  shareScore(save.name);
});
$('nm-skip').addEventListener('click', () => shareScore(''));
named.addEventListener('click', e => { if (e.target === named) closeNamed(); });
// menu: an invitation to the game
const shareGame = () => shareOut(t('share.invite'), t('share.linkCopied'));

/* ---------- sheets: "Ce e asta?!" and "Despre" ---------- */
let sheetFrom: HTMLElement | null = null;
function openSheet(kind: 'what' | 'about', from: HTMLElement) {
  sheetFrom = from;
  $('sh-h').textContent = t(kind === 'what' ? 'sheet.whatTitle' : 'sheet.aboutTitle');
  $('sh-what').hidden = kind !== 'what';
  $('sh-about').hidden = kind === 'what';
  el.sheet.hidden = false;
  $('sh-ok').focus();
}
function closeSheet() { el.sheet.hidden = true; if (sheetFrom) sheetFrom.focus(); }

/* ---------- controls ---------- */
function paintMute() {
  S.setMuted(save.mute);
  const b = $('snd1');
  b.classList.toggle('muted', save.mute);
  b.setAttribute('aria-pressed', String(save.mute));
  if (i18next.isInitialized) b.setAttribute('aria-label', t(save.mute ? 'menu.soundOn' : 'menu.soundOff'));
}
// and it says something about the devils, a different line each time (sound.* in the locale files)
const soundSaid = { off: 0, on: 0 };
function soundJoke() {
  const kind = save.mute ? 'off' : 'on', lines = list(`sound.${kind}`);
  if (lines.length) toast(lines[soundSaid[kind]++ % lines.length], 3200);
}
$('snd1').addEventListener('click', () => { save.mute = !save.mute; store(); S.init(); paintMute(); soundJoke(); });
$('lang').addEventListener('click', openLangs);
langList.addEventListener('click', e => { const b = (e.target as Element).closest('button'); if (b) chooseLang(b.dataset.lang!); });
// a tap on the dark backdrop closes the list
el.langs.addEventListener('click', e => { if (e.target === el.langs) closeLangs(); });
// every button clicks, like the app (this runs after the button's own handler)
document.addEventListener('click', e => { if ((e.target as Element).closest('button')) { S.init(); S.click(); } });
$('info').addEventListener('click', e => openSheet('about', e.currentTarget as HTMLElement));
$('what').addEventListener('click', e => openSheet('what', e.currentTarget as HTMLElement));
$('sh-ok').addEventListener('click', closeSheet);
$('pwa-menu').addEventListener('click', () => { closeSheet(); install(); });
$('go').addEventListener('click', begin);
$('again').addEventListener('click', begin);
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', resume);
$('giveup').addEventListener('click', quit);
// switching apps or tabs mid-round pauses it; coming back, the menu's subtitle may have a new hour to tell (days.ts)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (i18next.isInitialized) { paintDay(); paintDare(); }
});
$('home').addEventListener('click', () => { show(el.menu); menuCard(); });
$('share').addEventListener('click', share);
$('share-game').addEventListener('click', shareGame);
el.play.addEventListener('pointerdown', e => {
  if (!G.on || (e.target as Element).closest('button')) return;
  e.preventDefault();
  sprinkle(.5);
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !el.sheet.hidden) { closeSheet(); return; }
  if (e.key === 'Escape' && !el.langs.hidden) { closeLangs(); return; }
  if (e.key === 'Escape' && !named.hidden) { closeNamed(); return; }
  const pauseKey = e.key === 'Escape' || e.key === 'p' || e.key === 'P';
  if (pauseKey && G.paused) { e.preventDefault(); resume(); return; }
  if (pauseKey && G.on) { e.preventDefault(); pause(); return; }
  if (G.on && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    if (!e.repeat) sprinkle(.5);
  }
});

/* ---------- boot ---------- */
// The play and results screens' pictures are loading="lazy" in index.html, so they don't hold up the
// menu's first paint. Once the page has loaded, fetch them, ready for the first round.
const warm = () => { for (const img of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) img.loading = 'eager'; };
if (document.readyState === 'complete') warm(); else addEventListener('load', warm, { once: true });

function start(d: HotData) {
  load(d);
  takeDare();
  sendPending();
  paintMute();
  paintPwa();
  // setLang also fills in the rank card. Without the locale files the menu keeps its Romanian text.
  // ?lang=mk in the address wins for this visit; then the saved choice, then the browser
  setLang(I18N.fromUrl() || save.lang || I18N.detect()).catch(err => console.error('Translations did not load:', err));
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ save }));
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data || {} : {});
