// Shared scores. The results' Share!!! link carries an id, /?lang=ro&p=k7m2x9qa4c, instead of the score
// itself, and the score it stands for is kept here, in Upstash Redis (lib/redis.ts): { n: 123, lang: 'ro',
// name: 'Ion' } under p:<id>, for 30 days. The name is the one the sharer typed (Share!!! asks), if any;
// nothing else is kept: no device, no address.
//
// Redis deletes a score itself when its 30 days are up (EX), so nothing needs cleaning up. That bounds
// the database: the free plan's 500,000 operations a month allow at most about 100,000 saves (each
// costs 4 to 5 with api/score.ts's limit), so at most about 100,000 scores of about 100 bytes are kept
// at a time, some 15 MB of the plan's 250 MB. A link opened after 30 days just has no challenge.
//
// The game makes the id up itself (src/game/dare.ts), so the share sheet opens on the tap without
// waiting for the server, and saves it with the score through api/score.ts. An id is saved once: a
// second save under it is refused, unless it is the same score again (a retry).
import { redis } from './redis.ts';

export const LINK = 'p';                       // the address's key for the id
export const ID = /^[2-9a-hjkmnp-z]{10}$/;     // the game's alphabet: no 0 and o, no 1, l and i
const KEEP = 30 * 24 * 60 * 60;   // seconds
const key = (id: string) => `p:${id}`;
export type Score = { n: number; lang: string; name?: string };

// A name as it's kept: letters (any alphabet), digits, spaces, - and ', at most 20; anything else
// becomes a space. No dots, so a name can't be a web address in a preview. The game cleans it the
// same way before sending (src/game/dare.ts).
export const cleanName = (s: unknown) => [...String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}'’ -]+/gu, ' ').replace(/\s+/g, ' ').trim()]
  .slice(0, 20).join('').trim();

// the score saved under an id, as { n, lang, name? }, or null (no such id, or it has expired)
export async function findScore(id: string | null): Promise<Score | null> {
  if (id === null || !ID.test(id)) return null;
  const v = await redis.get<Score>(key(id));
  return v && Number.isInteger(v.n) ? v : null;
}

// true once the id holds this score: saved now, or by an earlier try
export async function saveScore(id: string, n: number, lang: string, name = '') {
  const value = name ? { n, lang, name } : { n, lang };
  if ((await redis.set(key(id), value, { nx: true, ex: KEEP })) === 'OK') return true;
  const v = await redis.get<Score>(key(id));
  return !!v && v.n === n && v.lang === lang && (v.name || '') === name;
}
