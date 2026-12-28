// Writes the files that let search engines and link previews see each language, and the service worker's
// list of files. `npm run build` runs it after tsc has written the game's .js files into public/ (Vercel
// builds on every deploy, see buildCommand in vercel.json, and npm run dev first). `npm run check` runs it
// with --check, which writes nothing and fails if a file kept in git is out of date:
//
//   public/index.html          its search block, between <!-- seo --> and <!-- /seo -->: title, description,
//                              canonical address, the other languages (hreflang), link-preview tags, structured data
//   public/index.<code>.html   one page per language: index.html with that language's search block and its
//                              menu, sheets and buttons already translated, for crawlers and previews that don't
//                              run scripts. Vercel serves it for /?lang=<code> (see the routes in vercel.json).
//                              Not kept in git (.gitignore): each build writes them fresh, so --check skips them.
//   public/sitemap.xml         every language's address, with its alternates
//   vercel.json                its "routes": /?lang=<code> to public/index.<code>.html (server.ts follows them too).
//                              They are routes, not rewrites, because Vercel applies rewrites only after looking
//                              for a file, and / always finds index.html. Other routes in the file are kept.
//   public/sw.js               the service worker as tsc wrote it from src/sw/sw.ts, with its list of files to
//                              keep for offline play and VERSION, a hash of their contents: any change to the
//                              game makes installed copies update. Build output, so --check skips it too.
//   public/game/build.js       when this build was made and from which commit, for the about sheet (see
//                              src/game/build.ts). Build output too.
//
// The languages are the NAMES in src/i18n.ts; the texts are the locale files (seo.* for the search block).
// Change SITE if the game moves to its own domain.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import i18next, { type TOptions } from 'i18next';

const SITE = 'https://busuioc.vercel.app';
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=ro.symphonyapps.busuioc';
const APP_STORE = 'https://apps.apple.com/us/app/busuioc/id6813050251';
const IMAGE = { src: `${SITE}/img/share.jpg`, width: 1200, height: 630 };
const OG_LOCALE: Record<string, string> = { ro: 'ro_RO', en: 'en_US', el: 'el_GR', bg: 'bg_BG', sr: 'sr_RS', mk: 'mk_MK', ru: 'ru_RU', uk: 'uk_UA' };
const DEFAULT = 'ro';   // the language index.html is written in

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const check = process.argv.includes('--check');

const names = /const NAMES\b[^={]*= \{([^}]*)\}/.exec(read('src/i18n.ts'));
if (!names) throw new Error('src/i18n.ts: no NAMES list found');
const LANGS = [...names[1].matchAll(/(\w+)\s*:/g)].map(m => m[1]);
for (const code of LANGS) if (!OG_LOCALE[code]) throw new Error(`build-pages.ts: add ${code} to OG_LOCALE`);

const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pageUrl = (code: string | null) => (code ? `${SITE}/?lang=${code}` : `${SITE}/`);

// one i18next per language, with English as the fallback, as in the browser
const locales = Object.fromEntries(LANGS.map(code => [code, JSON.parse(read(`public/locales/${code}.json`))]));
const T: Record<string, (key: string, opts?: TOptions) => string> = {};
for (const code of LANGS) {
  const inst = i18next.createInstance();
  await inst.init({ lng: code, fallbackLng: 'en', resources: { [code]: { translation: locales[code] }, en: { translation: locales.en } }, interpolation: { escapeValue: false } });
  T[code] = (key, opts = {}) => inst.t(key, opts) as string;
}

// the search block: `code` is null for index.html itself (the address without ?lang, which follows the browser)
function seoBlock(code: string | null) {
  const lang = code || DEFAULT, t = T[lang], url = pageUrl(code);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: 'Busuioc Automat 3000',
    alternateName: 'Automatic Basil 3000',
    url,
    description: t('seo.description'),
    inLanguage: code || LANGS,
    image: IMAGE.src,
    genre: ['Parody', 'Casual'],
    gamePlatform: 'Web browser',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    playMode: 'SinglePlayer',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    sameAs: [PLAY_STORE, APP_STORE],
  };
  return [
    '<!-- seo: written by scripts/build-pages.ts from the locale files (seo.*); edit those and run npm run build -->',
    `<title>${esc(t('seo.title'))}</title>`,
    `<meta name="description" content="${esc(t('seo.description'))}">`,
    `<link rel="canonical" href="${url}">`,
    ...LANGS.map(c => `<link rel="alternate" hreflang="${c}" href="${pageUrl(c)}">`),
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(null)}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Busuioc Automat 3000">',
    `<meta property="og:title" content="${esc(t('seo.title'))}">`,
    `<meta property="og:description" content="${esc(t('seo.description'))}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${IMAGE.src}">`,
    `<meta property="og:image:width" content="${IMAGE.width}">`,
    `<meta property="og:image:height" content="${IMAGE.height}">`,
    `<meta property="og:image:alt" content="${esc(t('seo.imageAlt'))}">`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}">`,
    ...LANGS.filter(c => c !== lang).map(c => `<meta property="og:locale:alternate" content="${OG_LOCALE[c]}">`),
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
    '<!-- /seo -->',
  ].join('\n');
}
const SEO = /<!-- seo[\s\S]*?<!-- \/seo -->/;

// Fill in the texts the browser would: every data-i18n element (see localize in i18n.ts), plus the
// texts the game writes at start (the rank card, the counters, the language button).
function translate(html: string, code: string) {
  const t = T[code];
  const parts = (spec: string) => spec.split(';').map(p => /^\s*(?:\[([\w-]+)\])?\s*(\S+)\s*$/.exec(p)).filter(m => m !== null).map(([, attr = 'text', key]) => ({ attr, key }));
  const setAttr = (tag: string, attr: string, value: string) => {
    const re = new RegExp(`(\\s${attr}=")[^"]*(")`);
    return re.test(tag) ? tag.replace(re, `$1${esc(value)}$2`) : tag.replace(/\s*\/?>$/, m => ` ${attr}="${esc(value)}"${m}`);
  };
  // replace an element's content, from the end of its opening tag to the next closing tag of its kind
  const fill = (out: string, at: number, name: string, content: string) => {
    const end = out.indexOf(`</${name}>`, at);
    if (end < 0) throw new Error(`no </${name}> after position ${at}`);
    return out.slice(0, at) + content + out.slice(end);
  };
  const fixed: Record<string, string> = {
    lang: code.toUpperCase(),
    'm-label': t('rank.canon'), 'e-label': t('rank.yours'),
    'm-name': t('rank.names.0'), 'e-name': t('rank.names.0'),
    count: t('play.count', { count: 0 }), won: t('end.won', { count: 0 }),
    'sh-h': t('sheet.whatTitle'),
  };
  let out = html.replace(/<html lang="[^"]*"/, `<html lang="${code}"`);
  const open = /<(\w+)\b[^>]*>/g;
  let m;
  while ((m = open.exec(out))) {
    let tag = m[0];
    const name = m[1], spec = /\sdata-i18n="([^"]*)"/.exec(tag), id = /\sid="([^"]*)"/.exec(tag);
    let content: string | null = null;
    if (spec) {
      for (const { attr, key } of parts(spec[1])) {
        if (attr === 'text') content = esc(t(key));
        else if (attr === 'html') content = t(key);
        else tag = setAttr(tag, attr, t(key));
      }
    }
    if (id && id[1] in fixed) content = esc(fixed[id[1]]);
    if (tag !== m[0] || content !== null) {
      out = out.slice(0, m.index) + tag + out.slice(m.index + m[0].length);
      const at = m.index + tag.length;
      if (content !== null) out = fill(out, at, name, content);
      open.lastIndex = at;
    }
  }
  return out;
}

function sitemap() {
  const alternates = [...LANGS.map(c => [c, pageUrl(c)]), ['x-default', pageUrl(null)]]
    .map(([c, href]) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${esc(href)}"/>`).join('\n');
  const urls = [pageUrl(null), ...LANGS.map(pageUrl)].map(loc => `  <url>\n    <loc>${esc(loc)}</loc>\n${alternates}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Written by scripts/build-pages.ts: run npm run build after changing the languages. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

// --- the files
const files: Record<string, string> = {};
const index = read('public/index.html');
if (!SEO.test(index)) throw new Error('public/index.html: no <!-- seo --> ... <!-- /seo --> block in <head>');
files['public/index.html'] = index.replace(SEO, () => seoBlock(null));
for (const code of LANGS) {
  const page = translate(files['public/index.html'].replace(SEO, () => seoBlock(code)), code);
  files[`public/index.${code}.html`] = page.replace(/^<!DOCTYPE html>\n/, `<!DOCTYPE html>\n<!-- Written by scripts/build-pages.ts from index.html and locales/${code}.json: don't edit it, run npm run build. -->\n`);
}
files['public/sitemap.xml'] = sitemap();
const vercel = JSON.parse(read('vercel.json'));
// keep the other routes (like the sounds' cache header), then the languages, then the files
type Route = { handle?: string; dest?: string };
const isOurs = (r: Route) => r.handle === 'filesystem' || /^\/index\.\w+\.html$/.test(r.dest || '');
vercel.routes = [
  ...(vercel.routes || []).filter((r: Route) => !isOurs(r)),
  ...LANGS.map(code => ({ src: '/', has: [{ type: 'query', key: 'lang', value: code }], dest: `/index.${code}.html` })),
  { handle: 'filesystem' },
];
files['vercel.json'] = JSON.stringify(vercel, null, 2) + '\n';

// The service worker's copy of the game: every file in public/ but what only crawlers, link previews
// and the install dialog ask for. Pages written above count as written now, not as on disk. Not for
// --check: the worker and the game's .js files are build output, which a check doesn't need.
const SW = /\/\* files: [^*]*\*\/[\s\S]*?\/\* \/files \*\//;
const NOT_OFFLINE = /^(sw\.js|sitemap\.xml|robots\.txt|llms\.txt|google\w*\.html|img\/share\.jpg|img\/icon-(?!192\.)[\w-]+\.png|vendor\/.*\.txt|fonts\/.*)$|(^|\/)\./;
const walk = (dir: string, base = ''): string[] => readdirSync(new URL(dir, root), { withFileTypes: true })
  .flatMap(d => (d.isDirectory() ? walk(`${dir}${d.name}/`, `${base}${d.name}/`) : [base + d.name]));
function serviceWorker() {
  // (language pages left on disk from an earlier run don't count: only this run's, so a deploy agrees)
  const ours = Object.keys(files).filter(p => p.startsWith('public/')).map(p => p.slice('public/'.length));
  const onDisk = walk('public/').filter(f => !/^index\.\w+\.html$/.test(f));
  const offline = [...new Set([...onDisk, ...ours])].filter(f => !NOT_OFFLINE.test(f)).sort();
  const hash = createHash('sha256');
  for (const f of offline) if (f !== BUILD) hash.update(f + '\0').update(files['public/' + f] ?? readFileSync(new URL('public/' + f, root))).update('\0');
  const sw = read('public/sw.js');
  if (!SW.test(sw)) throw new Error('public/sw.js: no /* files: ... */ ... /* /files */ block (run tsc -p src/sw first)');
  return sw.replace(SW, () => [
    '/* files: written by scripts/build-pages.ts (npm run build) */',
    `const VERSION = '${hash.digest('hex').slice(0, 12)}';`,
    'const FILES = [',
    ...offline.map(f => `  '/${f}',`),
    '];',
    '/* /files */',
  ].join('\n'));
}

// The about sheet's build line (src/game/build.ts): now, and the commit Vercel builds, or locally git's
// HEAD. It changes on every build, so it stays out of VERSION's hash above: a deploy that changes nothing
// in the game (the README, say) doesn't make installed copies download the whole game again. An installed
// copy keeps the line of the build it came from, which has the same game.
const BUILD = 'game/build.js';
function buildInfo() {
  let commit = process.env.VERCEL_GIT_COMMIT_SHA || '';
  if (!commit) {
    try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not a git checkout */ }
  }
  const built = { date: new Date().toISOString(), commit: /^[0-9a-f]{7,40}$/.test(commit) ? commit : '' };
  return `// Written by scripts/build-pages.ts (npm run build), see src/game/build.ts.\nexport const BUILT = ${JSON.stringify(built)};\n`;
}
if (!check) {
  files['public/' + BUILD] = buildInfo();
  files['public/sw.js'] = serviceWorker();
}

// the language pages aren't kept in git, so a check doesn't ask for them (npm run build writes them)
const built = (path: string) => /^public\/index\.\w+\.html$/.test(path);
const stale = [];
for (const [path, text] of Object.entries(files)) {
  if (check && built(path)) continue;
  let now = null;
  try { now = read(path); } catch (e) { /* new file */ }
  if (now === text) continue;
  stale.push(path);
  if (!check) writeFileSync(new URL(path, root), text);
}
if (check) {
  if (stale.length) { console.error(`Out of date, run npm run build: ${stale.join(', ')}`); process.exit(1); }
  console.log(`pages ok: ${LANGS.length} languages`);
} else console.log(stale.length ? `wrote ${stale.join(', ')}` : 'pages already up to date');
