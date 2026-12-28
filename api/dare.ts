// What a link preview shows for a shared score (the results' Share!!! link: /?lang=ro&p=k7m2x9qa4c, the
// id of a score saved on the server, see lib/scores.ts; or /?lang=ro&draci=123 from offline and older links):
// the title says the score and dares whoever reads it, "Am alungat 123 de draci! Poți mai mult?", with
// the sharer's name in front when they gave one ("Ion: Am alungat..."), and the picture is that
// score's card (card.ts). Only the bots that make link previews (WhatsApp,
// Facebook, Telegram...) come here: a route in vercel.json picks them by their user agent. Players
// get the game's own page, which reads the score itself (src/game/dare.ts). Should a browser
// come here (an in-app browser that names itself like a bot), a script sends it on to the game,
// with &play, which the route lets through; bots don't run scripts.
import { LANGS, langOf, scoreOf, text, headline, dare } from './_card/texts.ts';
import { ID, LINK, findScore } from '../lib/scores.ts';

const OG_LOCALE: Record<string, string> = { ro: 'ro_RO', en: 'en_US', el: 'el_GR', bg: 'bg_BG', sr: 'sr_RS', mk: 'mk_MK', ru: 'ru_RU', uk: 'uk_UA' };
const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const wait = (ms: number) => new Promise(go => setTimeout(go, ms));

// the score in the link: an id's from the database, or the number itself
async function scoreIn(url: URL) {
  const id = url.searchParams.get(LINK);
  if (id === null) { const n = scoreOf(url.searchParams.get('draci')); return n && { n, param: `draci=${n}` }; }
  if (!ID.test(id)) return null;
  try {
    // a preview can come right after the share, while the game is still saving: one more look a moment later
    const v = (await findScore(id)) || (await wait(1500), await findScore(id));
    return v && { n: v.n, name: v.name || '', param: `${LINK}=${id}` };
  } catch (e) {
    console.error(e);
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url), code = langOf(url.searchParams.get('lang')), score = await scoreIn(url);
  const page = `${url.origin}/?lang=${code}`;
  if (!score) return Response.redirect(page, 302);   // no score the game takes: the language's own page
  const { n, name = '', param } = score;
  const title = `${name ? `${name}: ` : ''}${headline(code, n)} ${dare(code)}`, desc = text(code, 'seo.description');
  // a named card comes by the id, so the name in it is always one the database has
  const image = `${url.origin}/api/card?${name ? param : `n=${n}`}&lang=${code}`;
  const link = `${page}&${param}`, play = `/?lang=${code}&${param}&play`;
  const meta = [
    ['name', 'description', desc],
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'Busuioc Automat 3000'],
    ['property', 'og:title', title],
    ['property', 'og:description', desc],
    ['property', 'og:url', link],
    ['property', 'og:image', image],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', 1200],
    ['property', 'og:image:height', 630],
    ['property', 'og:image:alt', title],
    ['property', 'og:locale', OG_LOCALE[code]],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', desc],
    ['name', 'twitter:image', image],
  ];
  const html = `<!DOCTYPE html>
<html lang="${code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${meta.map(([attr, key, value]) => `<meta ${attr}="${key}" content="${esc(value)}">`).join('\n')}
<link rel="canonical" href="${esc(page)}">
<script>location.replace(${JSON.stringify(play)})</script>
${LANGS.map(c => `<link rel="alternate" hreflang="${c}" href="${esc(`${url.origin}/?lang=${c}`)}">`).join('\n')}
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(play)}">Busuioc Automat 3000</a></p>
</body>
</html>
`;
  return new Response(request.method === 'HEAD' ? null : html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
export const HEAD = GET;
