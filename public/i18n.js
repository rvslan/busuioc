// Busuioc Automat 3000: translations, with i18next (vendor/i18next.min.js, copied by `npm run vendor`).
// The texts are in locales/ro.json and locales/en.json. Plurals use i18next's _one/_few/_other
// endings, which follow the browser's plural rules: in Romanian "few" is 0, 2–19 and 101–119
// ("2 draci") and "other" is 20 and up ("20 de draci").
// In index.html, data-i18n="key" sets an element's text, "[attr]key" sets an attribute and
// "[html]key" its markup; join several with ";". index.html keeps the Romanian text, so the
// page reads right before the files arrive and for crawlers that don't run scripts.
const I18N = (() => {
  const LANGS = ['ro', 'en'];

  // First visit: the browser's languages decide (Romanian for ro or mo, English for the rest).
  function detect() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (const tag of list) {
      const base = String(tag).toLowerCase().split('-')[0];
      if (base === 'ro' || base === 'mo') return 'ro';
      if (base === 'en') return 'en';
    }
    return 'en';
  }

  // ?lang=ro or ?lang=en in the address (any case, ro-RO works too); anything else is ignored
  function fromUrl() {
    const q = new URLSearchParams(location.search).get('lang');
    const base = q && q.toLowerCase().split('-')[0];
    return LANGS.includes(base) ? base : null;
  }

  const load = code => fetch(`locales/${code}.json`).then(r => {
    if (!r.ok) throw new Error(`locales/${code}.json: HTTP ${r.status}`);
    return r.json();
  });
  // Both files are small, so both load up front and the RO/EN button switches at once.
  const ready = Promise.all(LANGS.map(load)).then(files => i18next.init({
    lng: 'ro',
    fallbackLng: 'en',
    supportedLngs: LANGS,
    resources: Object.fromEntries(LANGS.map((code, i) => [code, { translation: files[i] }])),
    interpolation: { escapeValue: false },   // texts go in as textContent; the [html] ones are ours
  }));

  function localize(root = document) {
    for (const node of root.querySelectorAll('[data-i18n]')) {
      for (const part of node.dataset.i18n.split(';')) {
        const m = /^\s*(?:\[([\w-]+)\])?\s*(\S+)\s*$/.exec(part);
        if (!m) continue;
        const [, attr = 'text', key] = m, text = i18next.t(key);
        if (attr === 'text') node.textContent = text;
        else if (attr === 'html') node.innerHTML = text;
        else node.setAttribute(attr, text);
      }
    }
  }

  return { LANGS, detect, fromUrl, ready, localize };
})();
