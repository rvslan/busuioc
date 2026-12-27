#!/usr/bin/env node
// Checks the game's ES modules (public/game/*.js) without a browser:
// - each file's syntax (node --check, as a module)
// - every name a module imports is exported by the module it comes from
// - every imported name is used
// Run by `npm run check`.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dir = new URL('../public/game/', import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const problems = [];

// names declared by `export const a = 1, b = [2, 3];`: split on top-level commas
function declarators(list) {
  const names = [];
  let depth = 0, start = 0;
  for (let i = 0; i <= list.length; i++) {
    const ch = list[i];
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    else if ((ch === ',' && depth === 0) || i === list.length) {
      const m = /^\s*([A-Za-z_$][\w$]*)/.exec(list.slice(start, i));
      if (m) names.push(m[1]);
      start = i + 1;
    }
  }
  return names;
}

const exportsOf = {}, sources = {};
for (const f of files) {
  const src = readFileSync(new URL(f, dir), 'utf8');
  sources[f] = src;
  try {
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: src, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    problems.push(`${f}: syntax error\n${String(e.stderr).trim()}`);
  }
  const names = new Set();
  for (const m of src.matchAll(/^export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of src.matchAll(/^export\s+(?:const|let|var)\s+([^;]+);/gm)) declarators(m[1]).forEach(n => names.add(n));
  exportsOf[f] = names;
}

for (const f of files) {
  const src = sources[f];
  for (const m of src.matchAll(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([\w.-]+)'/gm)) {
    const from = m[2], names = m[1].split(',').map(s => s.trim()).filter(Boolean);
    if (!exportsOf[from]) { problems.push(`${f}: imports from ${from}, which is not in public/game/`); continue; }
    const body = src.slice(m.index + m[0].length);
    for (const spec of names) {
      // `paint as paintPwa`: the export is paint, the module uses paintPwa
      const [n, local = n] = spec.split(/\s+as\s+/);
      if (!exportsOf[from].has(n)) problems.push(`${f}: imports ${n} from ${from}, which does not export it`);
      else if (!new RegExp(`(^|[^\\w$.])${local.replace('$', '\\$')}(?![\\w$])`).test(body)) problems.push(`${f}: imports ${spec} from ${from} but never uses it`);
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`modules ok: ${files.join(', ')}`);
