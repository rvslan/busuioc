// A shared score behind its id (lib/scores.ts). When Share!!! makes a challenge link, the game saves the
// round's score here, with the sharer's name if they gave one (POST {id, n, lang, name?}); when a
// friend opens the link, the game reads it back (GET /api/score?id=k7m2x9qa4c gives {n, lang, name?}).
import { createHash } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { redis } from '../lib/redis.ts';
import { ID, cleanName, findScore, saveScore } from '../lib/scores.ts';
import { LANGS } from './_card/texts.ts';

// 30 saves an hour from one address is far more than anyone shares; past that, 429, and the game tries
// again later (src/game/dare.ts). Per hour, not per minute, so one address can't eat the free plan's
// 500,000 database operations a month. A fixed window costs the fewest operations: about 3 a check,
// none for an address already turned away (kept in the function's memory). The address is kept only
// as a hash, for that hour.
const limiter = new Ratelimit({ redis, limiter: Ratelimit.fixedWindow(30, '1 h'), prefix: 'rl:score' });

const json = (body: unknown, status: number, cache = 'no-store') => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache },
});

export async function GET(request: Request) {
  let v;
  try { v = await findScore(new URL(request.url).searchParams.get('id')); } catch (e) { console.error(e); return json({ error: 'unavailable' }, 503); }
  if (!v) return json({ error: 'not found' }, 404);   // not kept: the game may still be saving it
  // a saved score never changes: browsers keep it a day, Vercel's CDN for its 30 days (or until the next deploy)
  return json(v.name ? { n: v.n, lang: v.lang, name: v.name } : { n: v.n, lang: v.lang }, 200, 'public, max-age=86400, s-maxage=2592000');
}

export async function POST(request: Request) {
  // only from the game's own pages: a browser always sends Origin with a page's POST
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: 'forbidden' }, 403);
  if (+(request.headers.get('content-length') || 0) > 512) return json({ error: 'too large' }, 413);
  let body: Record<string, unknown> | null;
  try { body = await request.json() as Record<string, unknown> | null; } catch { return json({ error: 'bad request' }, 400); }
  const { id, n, lang, name = '' } = body || {};
  if (typeof id !== 'string' || !ID.test(id) || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 9999
    || typeof lang !== 'string' || !LANGS.includes(lang) || typeof name !== 'string') {
    return json({ error: 'bad request' }, 400);
  }
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  try {
    const { success } = await limiter.limit(createHash('sha256').update(ip).digest('base64url').slice(0, 22));
    if (!success) return json({ error: 'too many' }, 429);
    if (!(await saveScore(id, n, lang, cleanName(name)))) return json({ error: 'taken' }, 409);
  } catch (e) {
    console.error(e);
    return json({ error: 'unavailable' }, 503);
  }
  return json({ id }, 201);
}
