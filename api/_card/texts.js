// The game's texts for the link preview of a shared score (dare.js, card.js), from public/locales/.
// Files in folders starting with _ are not functions of their own on Vercel. vercel.json's
// "functions" includes the locale files and this folder with each function; process.cwd() is the
// project's root, on Vercel as in server.js.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const LANGS = ['ro', 'en', 'el', 'bg', 'sr', 'mk', 'ru', 'uk'];
export const asset = name => readFileSync(join(process.cwd(), 'api/_card', name));

const loaded = {};
const locale = code => (loaded[code] ||= JSON.parse(readFileSync(join(process.cwd(), 'public/locales', code + '.json'), 'utf8')));

// ?lang= as the game reads it (any case, mk-MK works too); Romanian, like the page at /, otherwise
export const langOf = v => {
  const code = String(v || '').toLowerCase().split('-')[0];
  return LANGS.includes(code) ? code : 'ro';
};
// a score as the game takes it from a link: a whole number from 1 to 9999, otherwise null
export const scoreOf = v => (/^\d{1,4}$/.test(v || '') && +v > 0 ? +v : null);

// A text as i18next gives it: the plural form for `count` when the key has them, English when the
// language lacks the key, {{name}} filled in from vars (left as is with no value, for splitting).
export function text(code, key, vars = {}) {
  const [group, name] = key.split('.');
  const find = c => {
    const g = locale(c)[group] || {};
    return vars.count === undefined ? g[name] : g[`${name}_${new Intl.PluralRules(c).select(vars.count)}`] ?? g[name];
  };
  const s = find(code) ?? find('en');
  if (typeof s !== 'string') throw new Error(`no text ${key}`);
  return s.replace(/\{\{(\w+)\}\}/g, (all, k) => (vars[k] === undefined ? all : String(vars[k])));
}

// The headline of a shared score and its dare: "Am alungat 123 de draci!" and "Poți mai mult?"
export const headline = (code, n) => text(code, 'dare.title', { count: n });
export const dare = code => text(code, 'dare.ask');
