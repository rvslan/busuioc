// Busuioc Automat 3000: translations, with i18next (vendor/i18next.min.js, copied by `npm run vendor`).
// The texts are in locales/<code>.json, one file per language in NAMES. Plurals use i18next's
// _one/_few/_other endings, which follow the browser's plural rules: in Romanian "few" is 0, 2–19
// and 101–119 ("2 draci") and "other" is 20 and up ("20 de draci"); Serbian uses one/few/other too;
// Russian and Ukrainian use one/few/many (1 чёрт, 2 чёрта, 5 чертей); Greek, Bulgarian, Macedonian
// and English need only one/other.
// In index.html, data-i18n="key" sets an element's text, "[attr]key" sets an attribute and
// "[html]key" its markup; join several with ";". index.html keeps the Romanian text, so the
// page reads right before the files arrive and for crawlers that don't run scripts.
const I18N = (() => {
  // Each language under its own name, in the order the language list shows them.
  const NAMES: Record<string, string> = { ro: 'Română', en: 'English', el: 'Ελληνικά', bg: 'Български', sr: 'Српски', mk: 'Македонски', ru: 'Русский', uk: 'Українська' };
  const LANGS = Object.keys(NAMES);
  // Browser and address codes that mean one of ours: Moldovan and Montenegrin.
  const ALIAS: Record<string, string> = { mo: 'ro', cnr: 'sr' };
  const pick = (tag: string | null | undefined) => {
    const base = String(tag || '').toLowerCase().split(/[-_]/)[0];
    const code = ALIAS[base] || base;
    return LANGS.includes(code) ? code : null;
  };

  // First visit: the first of the browser's languages that we have, otherwise English.
  function detect() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const tag of list) { const code = pick(tag); if (code) return code; }
    return 'en';
  }

  // ?lang=mk in the address (any case, mk-MK works too); a language we don't have is ignored
  const fromUrl = () => pick(new URLSearchParams(location.search).get('lang'));

  // Files load the first time they're needed (English at once, as the fallback), and a failed
  // load is forgotten so the next try fetches it again.
  const files: Record<string, Promise<Record<string, unknown>>> = {};
  function file(code: string) {
    if (!files[code]) {
      files[code] = fetch(`locales/${code}.json`)
        .then(r => { if (!r.ok) throw new Error(`locales/${code}.json: HTTP ${r.status}`); return r.json(); })
        .catch(err => { delete files[code]; throw err; });
    }
    return files[code];
  }
  const ready = file('en').then(en => i18next.init({
    lng: 'en',
    fallbackLng: 'en',
    supportedLngs: LANGS,
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },   // texts go in as textContent; the [html] ones are ours
  }));
  // If English fails to load before the game asks for a language, that is not an error yet:
  // use() still rejects, and the game reports it then.
  ready.catch(() => {});

  // Switch to a language, fetching its file first. When two switches overlap, the later one wins.
  let wanted: string | null = null;
  function use(code: string) {
    if (!LANGS.includes(code)) code = 'en';
    wanted = code;
    return Promise.all([ready, file(code)]).then(([, texts]) => {
      if (!i18next.hasResourceBundle(code, 'translation')) i18next.addResourceBundle(code, 'translation', texts);
      if (wanted === code) return i18next.changeLanguage(code);
    });
  }

  function localize(root: ParentNode = document) {
    for (const node of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
      for (const part of (node.dataset.i18n || '').split(';')) {
        const m = /^\s*(?:\[([\w-]+)\])?\s*(\S+)\s*$/.exec(part);
        if (!m) continue;
        const [, attr = 'text', key] = m, text = i18next.t(key);
        if (attr === 'text') node.textContent = text;
        else if (attr === 'html') node.innerHTML = text;
        else node.setAttribute(attr, text);
      }
    }
  }

  return { NAMES, LANGS, detect, fromUrl, use, localize };
})();
