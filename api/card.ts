// The picture in a shared score's link preview (dare.ts): /api/card?n=123&lang=ro, 1200×630 PNG.
// The logo, and the score in big gold numbers inside its language's headline, "Am alungat 123 de
// draci!", then the dare, "Poți mai mult?", on the game's dark background, with the crying devil.
// With the sharer's name, the card comes by the saved score's id, /api/card?p=k7m2x9qa4c&lang=ro,
// and the name heads it ("Ion:"), so a card only ever shows a name someone saved with a score.
// Drawn by @vercel/og; it reads TrueType fonts, not woff2, so _card/ keeps its own copies.
import { ImageResponse } from '@vercel/og';
import { asset, langOf, scoreOf, headline, dare } from './_card/texts.ts';
import { LINK, findScore, type Score } from '../lib/scores.ts';

const W = 1200, H = 630;
const FONTS = [
  // numbers in Fredoka, like the game; words in Playpen Sans, which has every language's letters
  // (Fredoka lacks Greek, Cyrillic and ă, ș, ț)
  { name: 'Fredoka', data: asset('fredoka-700.ttf'), weight: 700, style: 'normal' },
  { name: 'Playpen Sans', data: asset('playpen-sans-700.ttf'), weight: 700, style: 'normal' },
] as const;
const png = (name: string) => `data:image/png;base64,${asset(name).toString('base64')}`;
const LOGO = png('logo.png'), DEVIL = png('demon.png');

// a satori element: what JSX would make, without JSX
type Element = ConstructorParameters<typeof ImageResponse>[0];
const h = (type: string, props: object, ...children: unknown[]) =>
  ({ type, props: { ...props, children: children.length > 1 ? children : children[0] } }) as unknown as Element;

const notFound = () => new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams, code = langOf(q.get('lang'));
  let n = scoreOf(q.get('n')), name = '';
  if (q.has(LINK)) {
    let v: Score | null = null;
    try { v = await findScore(q.get(LINK)); } catch (e) { console.error(e); }
    if (!v) return notFound();
    ({ n, name = '' } = v);
  }
  if (!n) return notFound();
  // the headline around the number: "Am alungat" 123 "de draci!"
  const line = headline(code, n), at = line.indexOf(String(n));
  const before = line.slice(0, at).trim(), after = line.slice(at + String(n).length).trim();
  const digits = String(n).length, size = [0, 280, 280, 230, 180][digits];
  const words = { fontFamily: 'Playpen Sans', fontSize: 52, lineHeight: 1.15, color: '#fdd9a4', textAlign: 'center' };
  const card = new ImageResponse(
    h('div', {
      style: {
        width: W, height: H, display: 'flex', alignItems: 'center', padding: '0 34px 0 40px',
        backgroundColor: '#17161b', backgroundImage: 'radial-gradient(circle at 60% 38%, #4d3c1f 0%, #2d2518 34%, #18171c 70%)',
      },
    },
      h('img', { src: LOGO, width: 420, height: 376 }),
      h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: 30 } },
        name ? h('div', { style: { ...words, fontSize: name.length > 14 ? 36 : 44, color: '#fff', marginBottom: 8 } }, `${name}:`) : null,
        before ? h('div', { style: words }, before) : null,
        h('div', {
          style: { fontFamily: 'Fredoka', fontSize: size, lineHeight: 1, color: '#f5c542', margin: '4px 0 10px', textShadow: '7px 8px 0 #a8641c' },
        }, String(n)),
        after ? h('div', { style: words }, after) : null,
        h('div', { style: { ...words, fontSize: 44, color: '#f5c542', marginTop: 22 } }, dare(code)),
      ),
      h('img', { src: DEVIL, width: 180, height: 213, style: { alignSelf: 'flex-end', marginBottom: 34, transform: 'rotate(-6deg)' } }),
    ),
    { width: W, height: H, fonts: [...FONTS] },
  );
  // the same score, language (and id) always make the same card: Vercel's CDN keeps it (s-maxage) until the next deploy
  card.headers.set('Cache-Control', 'public, immutable, no-transform, max-age=31536000, s-maxage=31536000');
  return card;
}
export const HEAD = GET;
