// Checks public/locales/*.json against en.json (part of `npm run check`):
// every file parses, has the same keys, the same {{placeholders}} and $t() references, lists of the
// same length (lists of records, like pause.sponsors, with the same fields), and every plural form its language uses for whole numbers (from Intl.PluralRules).
// It also checks that the languages listed in public/i18n.js and the files match.
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../public/locales/', import.meta.url);
const PLURAL = /_(zero|one|two|few|many|other)$/;
const problems = [];

// flatten { a: { b: 'x' } } into { 'a.b': 'x' }; lists stay whole
function flat(obj, pre = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '.', out);
    else out[pre + k] = v;
  }
  return out;
}
// the {{...}}, $t(...) and <tags> in a text, sorted, so two texts can be compared
const marks = s => (String(s).match(/\{\{\s*\w+\s*\}\}|\$t\([^)]*\)|<\/?\w+>/g) || []).map(m => m.replace(/\s/g, '')).sort().join(' ');
// group plural forms: 'play.count_one' and 'play.count_other' become 'play.count'
function grouped(texts) {
  const out = {};
  for (const [key, v] of Object.entries(texts)) {
    const m = PLURAL.exec(key), base = m ? key.slice(0, m.index) : key;
    out[base] ||= { forms: new Set(), texts: [] };
    if (m) out[base].forms.add(m[1]);
    out[base].texts.push(v);
  }
  return out;
}
// the plural forms a language uses for whole numbers
function formsFor(code) {
  const rules = new Intl.PluralRules(code), forms = new Set();
  for (let n = 0; n <= 1000; n++) forms.add(rules.select(n));
  return forms;
}

const codes = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
const files = {};
for (const code of codes) {
  try { files[code] = grouped(flat(JSON.parse(readFileSync(new URL(code + '.json', dir), 'utf8')))); }
  catch (e) { problems.push(`${code}.json: ${e.message}`); }
}

const en = files.en;
if (!en) problems.push('en.json is missing or broken');
for (const code of codes) {
  const file = files[code];
  if (!file || !en) continue;
  const need = formsFor(code);
  for (const base of Object.keys(en)) if (!file[base]) problems.push(`${code}: missing ${base}`);
  for (const [base, entry] of Object.entries(file)) {
    const ref = en[base];
    if (!ref) { problems.push(`${code}: ${base} is not in en.json`); continue; }
    if (ref.forms.size) {
      for (const f of need) if (!entry.forms.has(f)) problems.push(`${code}: ${base}_${f} is missing`);
      for (const f of entry.forms) if (!need.has(f)) problems.push(`${code}: ${base}_${f} is never used in this language`);
    } else if (entry.forms.size) problems.push(`${code}: ${base} has plural forms but en.json doesn't`);
    const want = marks(ref.texts[0]);
    for (const v of entry.texts) {
      if (Array.isArray(ref.texts[0]) !== Array.isArray(v)) { problems.push(`${code}: ${base} should ${Array.isArray(ref.texts[0]) ? '' : 'not '}be a list`); continue; }
      if (Array.isArray(v)) {
        if (v.length !== ref.texts[0].length) problems.push(`${code}: ${base} has ${v.length} items, en.json has ${ref.texts[0].length}`);
        v.forEach((item, i) => {
          const like = ref.texts[0][i];
          if (like && typeof like === 'object') {
            // a record ({ name, line }): the same fields as en.json, none of them empty
            const want = Object.keys(like).sort().join(), have = item && typeof item === 'object' ? Object.keys(item).sort().join() : '';
            if (have !== want) problems.push(`${code}: ${base}[${i}] has the fields "${have}", en.json has "${want}"`);
            else for (const [k, s] of Object.entries(item)) if (typeof s !== 'string' || !s.trim()) problems.push(`${code}: ${base}[${i}].${k} is empty`);
          } else if (typeof item !== 'string' || !item.trim()) problems.push(`${code}: ${base}[${i}] is empty`);
        });
      } else if (typeof v !== 'string' || !v.trim()) problems.push(`${code}: ${base} is empty`);
      else if (marks(v) !== want) problems.push(`${code}: ${base} has "${marks(v)}", en.json has "${want}"`);
    }
  }
}

// the languages public/i18n.js offers must be exactly the files here
const src = readFileSync(new URL('../public/i18n.js', import.meta.url), 'utf8');
const names = /const NAMES = \{([^}]*)\}/.exec(src);
const listed = names ? [...names[1].matchAll(/(\w+)\s*:/g)].map(m => m[1]).sort() : [];
if (!names) problems.push('i18n.js: no NAMES list found');
else if (listed.join() !== codes.join()) problems.push(`i18n.js lists ${listed.join(', ')} but locales/ has ${codes.join(', ')}`);

if (problems.length) {
  console.error(problems.map(p => '  ' + p).join('\n'));
  process.exit(1);
}
console.log(`locales ok: ${codes.join(', ')}`);
