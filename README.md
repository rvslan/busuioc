# Busuioc (web)

The web version of [Busuioc Automat 3000 for Android](https://play.google.com/store/apps/details?id=ro.symphonyapps.busuioc&hl=en) (*Automatic Basil 3000* in the English listing), which is also on the App Store as [Busuioc for iOS](https://apps.apple.com/us/app/busuioc/id6813050251). It runs in the phone's browser, with nothing to install.

Play it at **https://busuioc.vercel.app**.

Shake your phone like a bunch of basil for 30 seconds. Every shake fills the grace bar (*har*). Each time the bar reaches 100%, a demon (*drac*) runs away. The demons you drive out raise your rank, 40 steps from Enoriaș to Super-preot: the app's 30, plus ten new joke ranks such as the sexton with a vacuum cleaner and the egg-tapping champion. While you shake, little devils crowd around the basil and go up in smoke under the holy water, and every 10th round their boss comes himself.

On a computer, or on a phone with no motion sensor, you can tap, click or press Space instead.

It plays in Romanian, English, Greek, Bulgarian, Serbian, Macedonian, Russian and Ukrainian.

## Despre joc (română)

Simți că te urmărește ghinionul? Ți s-a terminat maioneza sau ți s-a blocat calculatorul la muncă? Nu mai căuta o sticlă de plastic de 2 litri pentru agheasmă: a venit Busuioc Automat 3000!

Prima și singura aplicație din lume care aduce sfințirea tradițională direct pe ecranul telefonului, garantat cu 99% busuioc digital autentic și 100% har curat. Aceasta este versiunea web a aplicației pentru [Android](https://play.google.com/store/apps/details?id=ro.symphonyapps.busuioc&hl=ro) și [iOS](https://apps.apple.com/us/app/busuioc/id6813050251): merge direct în browser, fără instalare, la **https://busuioc.vercel.app**.

**Cum funcționează:**

1. Deschide jocul și apasă **Sfințește**.
2. Scutură telefonul cu râvnă timp de 30 de secunde.
3. Fiecare scuturătură adună har și pune necuratul pe fugă.
4. Află câți draci ai alungat din jurul tău și dacă ai fost ridicat în rang!

**Ce găsești în joc:**

- Sunetele aplicației: cântarea bisericească și clopoțeii de la fiecare scuturătură.
- 40 de ranguri canonice de deblocat, de la Enoriaș, Clopotar musculos și Paracliser cu aspirator până la Arhanghel stagiar și Super-preot.
- Drăcușori care se adună în jurul busuiocului, sfârâie sub agheasmă și se fac nevăzuți într-un nor de fum, cu ultimul lor cuvânt: „Aoleu!”
- La fiecare a 10-a rundă vine chiar Scaraoțchi, cu coroană și ochelari de soare: alungă-l înainte să expire timpul și primești 10 draci bonus.
- Bara de har și un cronometru care se înroșește în ultimele secunde.
- Dacă scuturi prea tare: „Ușor, părinte, nu e tămâietoare!” Iar dacă dai click ca apucatul: „Nu e concurs de click-uri!”
- La final, o vorbă după scor: de la „Dracii îți mulțumesc pentru ospitalitate” până la „Dracii au depus plângere la Protecția Consumatorului”.
- Când îți bați recordul, o ștampilă roșie se trântește peste dracul care plânge: „RECORD NOU!”, cu vechiul record dedesubt.
- O bară de încărcare în meniu care rămâne la 99% pentru totdeauna: „Se sfințește serverul...”, „Se caută popa...”. Atinge-o de cinci ori și ajunge la 100%... o clipă.
- Un secret în logo: atinge-l de șapte ori la rând, pe propria răspundere.
- Lasă meniul în pace și un drăcușor trage cu ochiul de după logo: „Ce aștepți, invitație?”, „Busuiocul se usucă, părinte!”
- Dracul care plânge la final se poate împunge: „Spun la mama!” A cincea oară o ia la fugă.
- De sărbători, meniul știe ce zi e: „Azi e Bobotează: agheasmă cât cuprinde!”, „Hristos a înviat! Dracii sunt în concediu.”
- Pauza are sponsori: „Pauză oferită de Agheasma Premium™: acum cu 0% zahăr și 100% har.”
- Butonul Share, ca să le trimiți prietenilor și familiei raportul de exorcizare. Linkul duce și scorul tău: cine îl deschide vede în meniu „Un prieten a alungat 15 draci. Tu câți alungi?” și află după fiecare rundă cât mai are până te întrece.
- Pe calculator sau pe un telefon fără senzor de mișcare, poți da click, atinge ecranul sau apăsa Space.
- Se poate instala pe ecranul telefonului, ca o aplicație, și merge și fără internet: „Pune busuiocul la icoane”.

Scutură cu credință și alungă toate grijile!

## Run it

You need Node 22.18 or newer, which runs TypeScript files as they are. Run `npm install` once, for TypeScript.

```sh
npm run dev         # builds, then http://localhost:3000, tap mode on phones
npm run dev:https   # the same on https, port 3443, so phones allow the motion sensor
npm run build       # compile the game into public/, write the language pages (see SEO) and the offline copy's list (see Install and offline)
npm run check       # type-check everything, compare the locale files with en.json, check that the files the build keeps in git are up to date
npm run vendor      # after an i18next update: copy its browser build to public/vendor/
```

The code is TypeScript. The game's sources are in `src/`, and `npm run build` compiles them into `public/` (`game/`, `sound.js`, `i18n.js`, `sw.js`); those compiled files aren't kept in git. The functions in `api/`, `lib/`, `server.ts` and the scripts are TypeScript too: Node runs them as they are, and Vercel compiles the functions itself.

The server prints the address to open on your phone (same Wi-Fi). **Phones only give motion-sensor data to HTTPS pages.** That's why `dev:https` makes a self-signed certificate in `.certs/`. Your phone will warn that the certificate isn't trusted. For this local test that's expected: open the advanced options and continue to the page. On iPhone, the game asks for motion access when you tap **Sfințește**.

## Deploy to Vercel

The whole game runs in the player's browser: shake detection, sound and drawing. So Vercel serves `public/` as static files; the only server code is for shared scores (`api/` and `lib/`): saving a challenge's score and name in a small database, and the link preview (see Shared scores and SEO). The game itself never waits for it. Its build step, `npm run build && npm run check` (`buildCommand` in `vercel.json`), compiles the game and writes the language pages, neither kept in git, and checks everything: a type error or a broken locale file (invalid JSON, a missing text) stops the deploy, and the last good version stays live. Vercel gives every deployment HTTPS, so shaking works on phones with no certificate warning.

Either:

- **From this folder:** run `npx vercel` and follow the prompts. `npx vercel --prod` makes the production deployment.
- **From Git:** push the project to GitHub, GitLab or Bitbucket, then import the repository at vercel.com/new. Keep the defaults: `vercel.json` already sets the output directory. Every push then deploys automatically.

Production is **https://busuioc.vercel.app** (the Vercel project is named `busuioc`, like the repository). The project's first address, busuioc-automat-3000.vercel.app, still works.

Every build gives the service worker a new version when anything in the game has changed, so installed copies update (see Install and offline). After changing the languages or their `seo.*` texts, run `npm run build` before you commit, for the files it keeps in git (the search block in `index.html`, `sitemap.xml`, the routes); `npm run check` fails until you do. The deploy runs the build too, so a text fixed straight on GitHub still goes live complete.

`server.ts` is only for local testing. Vercel doesn't run it, but it follows the `routes` in `vercel.json` the way Vercel does, so `/?lang=el` gets the Greek page locally too, and it runs the functions in `api/`: `curl -A WhatsApp/2 'http://localhost:3000/?lang=ro&draci=123'` shows what a link preview sees, and `http://localhost:3000/api/card?n=123&lang=ro` its picture. Shared scores need the database's keys in `.env` (see Shared scores); `server.ts` loads it.

## Shared scores

Share!!! on the results saves the round's score, so the link carries an id instead of the number: `/?lang=ro&p=k7m2x9qa4c`.

- **Where:** an Upstash Redis database, "busuioc", on the free plan, in Frankfurt (eu-central-1). The functions run in Frankfurt too (`regions` in `vercel.json`). Its keys, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, are environment variables of the Vercel project (Production and Preview; the token as a Secret) and, for `npm run dev`, lines in `.env` (gitignored, never commit it).
- **What:** `p:<id>` holds `{ n, lang, name }` (`lib/scores.ts`), the name only when the sharer gave one. The game makes the id up (10 letters and digits, without 0, o, 1, l and i), so the share sheet opens on the tap, and saves it in the background (`POST /api/score`). A save that fails is kept in the browser and sent on the next start. An id is saved once (`SET NX`). A friend's game reads it back (`GET /api/score?id=`), and Vercel's CDN keeps the answers. Offline, Share!!! puts the number in the link as before (`&draci=15`), and those links still work.
- **Kept for 30 days,** then Redis deletes it itself (`EX`), so no cleanup job is needed. That bounds the database: the plan's 500,000 operations a month allow at most about 100,000 saves (4 or 5 operations each), some 15 MB of its 250 MB. The number is `KEEP` in `lib/scores.ts`. A link opened later just has no challenge.
- **Names:** optional, remembered in the browser for the next share. Letters of any alphabet, digits, spaces, `-` and `'`, at most 20; anything else becomes a space, and there are no dots, so a name can't be a web address (`cleanName`, the same in `src/game/dare.ts` and `lib/scores.ts`). A name stands in front of the sharer's own headline, as a quote (*Ion: Am alungat 15 draci!*), so no language needs a he or she form. There's no word filter: a name only reaches the people its owner sends the link to.
- **Limits:** `POST /api/score` takes only the game's own pages (`Origin`) and at most 512 bytes, and 30 saves an hour from one address (`@upstash/ratelimit`, a fixed window, the cheapest in operations; the address is kept only as a hash, for that hour). Past that it answers 429 and the game tries again later.
- **Looking inside:** the Upstash console (console.upstash.com), or Claude Code with Upstash's plugin (its MCP server reads the database).

## Install and offline

The game is a PWA: it installs on the phone's home screen like an app and plays without internet.

- **The install banner:** after the first finished round, a card over the bottom of the menu says *Pune busuiocul la icoane* (keep the basil by the icons, where Orthodox homes keep it; `pwa.*` in the locale files). In Chrome and Edge, on Android and on computers, its **Instalează** button opens the browser's own install dialog. iPhone has no such dialog, so there the card shows where Safari keeps *Add to Home Screen* (the share button, under ⋯ on iOS 26). *Nu acum*, or *Am înțeles* on iPhone, puts it away for 30 days. The about sheet (i) keeps an *Instalează jocul pe telefon* button for later. Nothing shows once the game is installed, or in a browser that can't install it (Firefox, the built-in browsers of Facebook and Instagram).
- **`public/manifest.webmanifest`** gives the app's name, icons (`img/icon-192.png`, `icon-512.png`, and `icon-maskable-512.png` for Android's round and squircle masks), dark colours and portrait screen. It opens at `/`, so it starts in the language last chosen.
- **The service worker** (`src/sw/sw.ts`, built into `public/sw.js`) keeps a copy of the whole game (about 2 MB, most of it the chant), so the installed app opens at once and plays offline in every language. The build writes its list of files and `VERSION`, a hash of their contents (all but `game/build.js`, the about sheet's build line, which changes on every build: so a deploy that changes nothing in the game, like a README edit, doesn't make installed copies download it all again). Each version has its own copy: a new one is downloaded in the background and takes over when it is complete, and an open app reloads into it the next time it comes back to the menu from the background. Pages and files always come from the same copy, so they never mix versions. The fonts (`public/fonts/`) are kept as they are used, in a copy of their own: each page needs only its own alphabet's files, and all of them would add 1.3 MB.
- **Losing the connection:** a line in the bubble at the bottom says the game plays on, *Fără internet? Busuiocul merge și offline. Dracii n-au semnal.*, and when it comes back, *Internetul e înapoi. Dracii își verifică mesajele.* (`net.*` in the locale files, `src/game/pwa.ts`). Not during a round or its pause.
- **While developing** on your computer or local network (`npm run dev`), there is no service worker, so your edits show up at once. Add `?sw` to the address to try it locally; the next visit without it removes it.

## SEO

So that people find the game on Google (and Bing, DuckDuckGo, Yandex) in every language, and so shared links preview in the sharer's language:

- **One address per language:** `/?lang=ro`, `/?lang=el` and so on, and `/`, which follows the browser. Each language has its own page, `public/index.<code>.html`, served for its address by the `routes` in `vercel.json`. The pages aren't kept in git (`.gitignore`): `npm run build` writes them, Vercel on every deploy and `npm run dev` before it starts. It is `index.html` with that language's title and description and the menu, sheets and buttons already translated, so search engines and link previews (WhatsApp, Facebook, Telegram, Viber) see the right language even without running the scripts. Routes, not rewrites: Vercel applies rewrites only after looking for a file, and `/` always finds `index.html`.
- **In every page's head:** title and description (`seo.title`, `seo.description` in the locale files), the canonical address, `hreflang` links to all the languages (`x-default` is `/`), Open Graph and Twitter tags with `img/share.jpg`, and schema.org `VideoGame` data linking the Play Store and App Store apps. When the language changes in the game, the tab title and description follow.
- **A shared score's preview:** the results' Share!!! link stands for a saved score (`/?lang=ro&p=k7m2x9qa4c`, a friend's challenge, see Screens and Shared scores), and its preview says so. The title is *Ion: Am alungat 123 de draci! Poți mai mult?*, the name only when the sharer gave one (`dare.title`, `dare.ask` in the locale files), and the picture is a card drawn for that score and language: the logo, the name, the score in big gold numbers inside the headline, the dare, and the crying devil (1200×630 PNG, about 250 KB: WhatsApp is known to skip preview pictures over about 300 KB). Link previews don't run scripts, so this needs the server: two routes in `vercel.json` (one for `p=`, one for the older `draci=`) send the bots that make previews (WhatsApp, Facebook and Messenger, iMessage, Telegram, X, Slack, Discord, LinkedIn, Viber, Teams and Skype, Pinterest, Reddit, Mastodon, Bluesky, Snapchat, KakaoTalk; by user agent) to `api/dare.ts`, a small page with just the head tags, and its picture comes from `api/card.ts` (drawn by `@vercel/og`; Vercel's CDN keeps each card until the next deploy). A card with a name comes by the id (`/api/card?p=k7m2x9qa4c&lang=ro`), so it only ever shows a name saved with a score; one without comes by the number, and serves every link with that score. A preview right after the share may come before the game's save: `api/dare.ts` looks once more 1.5 seconds later. Players, search engines and in-app browsers (Instagram's, Facebook's, LINE's) get the game's own page as always, so speed and the offline copy don't change. Should a browser that names itself like a bot land on that page anyway, a script sends it on to the game with `&play`, which the route lets through. A bot not on the list gets the game's usual preview. `api/_card/` has what the two share: the texts, read from the locale files, and the card's fonts (Fredoka and Playpen Sans as TrueType, which `@vercel/og` needs instead of woff2; OFL, see `api/_card/OFL.txt`) and pictures (PNG copies of the logo and the crying devil). The `functions` entry in `vercel.json` bundles those files and the locale files with each function. To see a preview as an app would: `curl -A WhatsApp/2 'https://busuioc.vercel.app/?lang=ro&draci=123'` (or a real link's `p=`), or paste the link in Facebook's Sharing Debugger (which also refreshes Facebook's copy) or a WhatsApp chat.
- **`robots.txt` and `sitemap.xml`** list every language's address.
- **`llms.txt`** (at `/llms.txt`, the [llms.txt](https://llmstxt.org/) convention) tells AI assistants and AI search what the game is, in plain English: the web version of the Android and iOS apps, how to play, what's in it, the languages and the links. It is written by hand, so update it when a feature, a language or a link changes. It isn't part of the offline copy.
- **`npm run build`** writes all of this from `index.html` and the locale files: run it after changing either. `npm run check` fails while a file it keeps in git (the search block, `sitemap.xml`, the routes) is out of date. The site address is `SITE` at the top of `scripts/build-pages.ts`: change it there, and in `robots.txt`, if the game gets its own domain.

What only you can do:

1. **Google Search Console** (search.google.com/search-console): add the site as a URL-prefix property for `https://busuioc.vercel.app/`. To verify it, Google offers an HTML file to upload (put it in `public/`) or a meta tag (put it in `index.html` next to the other meta tags and run `npm run build`). Then submit `sitemap.xml` under Sitemaps, and ask for indexing of `/` and a few `?lang=` addresses with URL Inspection. Indexing takes days to weeks.
2. **Bing Webmaster Tools** (bing.com/webmasters) can import the site from Search Console; Bing also feeds DuckDuckGo. For Russian and Ukrainian searches, **Yandex Webmaster** works the same way.
3. **Links help most:** link the game from the Play Store and App Store listings, the GitHub repository's website field, and anywhere you post about it.
4. **A domain of your own** (like busuioc3000.ro) ranks better and is easier to share than a vercel.app address. Vercel connects one under Project, Settings, Domains; then change `SITE`.

## Screens

- **Menu:** logo (with an easter egg and, if you leave it alone, a lurking devil), a loading bar that never finishes, Sfințește, Ce e asta?!, the rank card (*Rang canonic*), the language button (RO, EN, EL...: it opens the list of languages), a share button that sends a link to the game, sound toggle (bell) and an about panel (i).
- **Play:** basil in the middle, a 30-second timer ring, a demon counter and the HAR bar. Each banished demon flies off the screen. In the last 5 seconds the timer turns red and the HAR bar pulses red.
- **A friend's challenge:** Share!!! on the results first asks your name (*Cum te cheamă?*, filled in from last time; *Fără nume* skips it), then shares a link that stands for the round's score and the name (`?lang=ro&p=k7m2x9qa4c`, saved on the server, see Shared scores; offline the number itself, `&draci=15`). The share text ends with a dare (*Poți mai mult?*). Whoever opens the link sees the menu's subtitle turn gold: *Ion: Am alungat 15 draci! Tu câți alungi?*, or without a name *Un prieten a alungat 15 draci. Tu câți alungi?* ("A friend cast out 15 devils. How many can you?"). It stays between visits until they beat it, and after each round the line under the score says where they stand: *Prietenul tău: 15. Mai ai 6 draci până îl întreci.*, then, once beaten, *Ai bătut recordul prietenului (15)! Trimite-i-l pe al tău.*, and it's gone (`dare.*` in the locale files, `src/game/dare.ts`). The score leaves the address once read, so a reload doesn't bring a beaten challenge back; a newer link replaces an older challenge. It goes over a holy day's line, and shows beside the boss's news. The menu's share button sends no score, and neither does a round of 0 (which asks no name). Only whole numbers from 1 to 9999 count. The link's preview shows the score and the name too (see SEO).
- **Holy days:** on some days the menu's subtitle is a joke about the day, in gold (`days.*` in the locale files, `src/game/days.ts`): New Year, Epiphany (*Azi e Bobotează: agheasmă cât cuprinde!*), Christmas, Orthodox Easter (*Hristos a înviat! Dracii sunt în concediu.*), April Fools' Day, Halloween, and Friday the 13th (Tuesday the 13th in Greek, the unlucky day there). Christmas and Epiphany follow each language's church: Russian, Serbian and Macedonian keep the old calendar, so theirs fall on 7 and 19 January. Whatever the day, between 3 and 4 at night it's the devils' hour instead: *Ora 3 noaptea, ora dracilor. Tu de ce nu dormi?* (`days.devilsHour`). The subtitle is worked out again whenever the game comes back into view, so a game left open overnight finds the hour. Add `?day=2027-01-06` to the address to see a given day, or `?day=2027-01-06T03:30` for a given hour.
- **The loading bar:** under the title, a striped bar fills up and sticks at 99% for good, while its line keeps promising progress (`menu.loading` in the locale files: *Se sfințește serverul...*, *Se caută popa...*, *Aproape gata. Pe bune.*). A tap shakes it and shows the next line; every fifth tap it turns green at 100% (*Gata! ...glumeam*) and drops back to 99%. It starts over each time the menu comes back and is idle while you play. Screen readers skip it; with reduced motion it starts at 99% and doesn't shake.
- **The lurking devil:** leave the menu alone for 12 seconds and the round's taunting devil peeks in at the right edge, beside the logo, with a line over it (`menu.taunts` in the locale files): *Ce aștepți, invitație?*, *Alo? E cineva acasă?*, *Busuiocul se usucă, părinte!*, *Hai, apasă pe „Sfințește”. Dacă ai curaj.*, *Ne-am făcut o cafea. Vrei și tu?* (a frappé in Greek, a kettle of tea in Russian and Ukrainian), *Bine, așteptăm. Avem toată veșnicia.* Every 6 seconds he says the next line, ruder each time, and he keeps the last one. Any touch or key sends him off and the 12 seconds start over; his next visit goes on with the next line. He doesn't come over the about sheet or the language list, or on the other screens. The fourth line names the play button in each language (`$t(menu.go)`). He stands just above the subtitle, so the holy days' jokes stay readable; on small phones he moves down so his line stays under the top buttons.
- **The logo's easter egg:** tap the logo seven times in a row (a pause of more than 1.5 s starts the count over). Each tap wobbles it a little more. The seventh brings a church lady's line from off screen, *Nu te juca cu cele sfinte!* ("Don't mess with holy things!"), and her checked slipper (*papuc*) flies in spinning, lands on the devil's head in the logo with stars, a slap and a buzz, and drops off the bottom of the screen. The logo is left crooked until the next tap or until the menu comes back. Each time brings the next line (`egg.lines` in the locale files: *Iar? Mai am un papuc.*, *Ăsta nu e buton, maică!*, *Gata, te spun la popa!*), and the slipper comes from the other side. With reduced motion nothing moves: the slipper just sits on the devil's head for a moment.
- **The rank card's office:** tap the rank card on the menu to ask for a promotion. The card shakes its head, and the church's paperwork answers in the bubble at the bottom, a different line each time (`rank.office` in the locale files, `src/game/office.ts`): *Cererea de avansare a fost înregistrată. Episcopia răspunde în 40 de ani lucrători.*, *Rangurile nu se vând. Lumânările, da, la pangar.*, *Depune cererea în trei exemplare, cu ștampila paracliserului.*, *Rangul se câștigă cu draci, nu cu degetul.* At the top rank: *Mai sus de atât? Doar cerul. Mai ai răbdare.* (`rank.officeTop`).
- **The tower of Babel:** change the language four times within 20 seconds and a line comes up in the one you end on: *Turnul Babel! Acum nici dracii nu mai înțeleg nimic.* (`lang.babel`). Choosing the language you're already in doesn't count.
- **The sound button talks back:** the bell gets a line each time you turn the sound off or on, in the bubble at the bottom (`sound.off`, `sound.on` in the locale files, taking turns): off, *Sunet oprit. Dracii îți mulțumesc pentru liniște.*, *Fără cântare? Dracii își scot dopurile din urechi.*, *Liniște în biserică! Numai dracii se bucură.*; on, *Cântarea e înapoi. Dracii își pun dopurile la loc.*, *Sunet pornit. Clopoțeii sunt gata de luptă.*
- **The tab while you're away:** switch to another tab or app and the game's tab title becomes *😈 Dracii fac chef cât lipsești!*; come back and it says *🌿 Ai revenit! Dracii s-au ascuns.* for 3 seconds, then the usual title (`away.*` in the locale files, `src/game/away.ts`). A round still pauses as before.
- **Rounds in a row:** every fifth round you play one after another (less than 2 minutes after the last one ended or was given up), the countdown has a word about your arm instead of how to play (`play.row` in the locale files, taking turns): *Runda 5 la rând. Brațul tău cere concediu medical.*, *Runda 10 la rând. Vecinii cred că bați maioneză.* (in Greek they think you're shaking a frappé), *Runda 15 la rând. Până și dracii vor pauză.* In the boss's round, his warning comes first.
- **Pause:** the button at the top left (or P, or Esc on a computer) pauses the round. Switching to another app or tab pauses it too. The timer stops, the chant fades out, and the pause screen shows a random joke (`pause.jokes` in the locale files), the seconds left and the devils so far. A pause of more than 20 seconds and the devils make themselves at home, a line further every 15 seconds (`pause.long`): *Încă în pauză? Dracii au comandat pizza.* (souvlaki in Greek, burek in Serbian and Macedonian), *Dracii s-au apucat de un joc de cărți. Câștigă ei.* (backgammon in Greek, belot in Bulgarian, durak in Russian and Ukrainian), *Dracii au despachetat și au pus perdele.*, and the last one stays, *Dracii întreabă dacă mai trăiești.* It goes by the clock, so coming back to a game left paused in the background brings the last line at once. *Continuă* picks up where you left off; *Las dracii în pace* gives up and goes back to the menu without counting the round. Under the buttons, a fake sponsor: *Pauză oferită de* a made-up brand on a gold sticker, with its slogan (`pause.sponsors`: *Agheasma Premium™, acum cu 0% zahăr și 100% har*, *Tămâie Turbo™, testat pe draci*, *Colivă Express™, livrare în 30 de minute sau e pomană*...). Each pause brings a different one. The button is off during the 3-2-1 countdown.
- **Dying imps:** little green devils with pitchforks hop in from the edges and crowd around the basil: three, up to five while you shake hard. Every shake or tap throws drops at one of them (two on a hard flick or during the miracle). A hit imp winces and steams (*tsss*); one more and it goes up in a puff of smoke with X eyes, drops its pitchfork, and sometimes shouts a last word (`play.cries` in the locale files: *Aoleu!*, *Mă topesc!*). When the round ends, the ones left all go up in smoke together. They are only for show: the HAR bar still counts the demons. With reduced motion turned on in the phone's settings they fade in and out instead of hopping and spinning.
- **The boss:** every 10th round you finish, the devils' boss comes himself: *Scaraoțchi* in Romanian, Beelzebub in English, the archdevil or the "main devil" in the other languages (`boss.*` in the locale files). The countdown warns "Runda 10: vine chiar Scaraoțchi!", and the round before, the results say he is coming next. He drops in over the basil in a crown and sunglasses, fists on his hips, with a health bar at the top of the screen. Every shake or tap throws drops up at him (one more on a hard flick, one more during the miracle); he winces, his sunglasses fly up onto his forehead, and once he is half beaten he sways faster. No imps come while he is there. Drive him out (60 splashes) and he goes up in a big puff of smoke, his crown and sunglasses fly off, and he counts for 10 demons: *Scaraoțchi a fugit! +10*. If time runs out first, he laughs and flies off, and the results say he got away. A round you give up doesn't count, so he waits for you.
- **Idle taunt:** 3 seconds without a shake or tap and a devil peeks in from the right with a speech bubble (`play.taunts` in the locale files). He tries another line every 4.5 seconds and ducks away at your next shake.
- **Too hard:** shake or tap like mad and a church lady's voice tells you to go easy, in a speech bubble under the pause button, with a soft *shhh* (`play.tooHard` in the locale files). Shaking gets *Ușor, părinte, nu e tămâietoare!* ("Easy, father, it's not a censer!"), *Ușurel, că-ți zboară telefonul în iconostas!* or *Nu e maracas, e busuioc!*; tapping or clicking gets *Nu e concurs de click-uri!* ("It's not a clicking contest!"), *Ușor, că faci bășici pe deget!* or *Mai încet, că se încinge agheasma!*. Each shake counts its strength and each tap half: when the last 1.2 seconds add up to 9 taps or about 5 very hard flicks, she speaks. At most once every 8 seconds, never during the golden-leaf miracle (where more is better), and it doesn't change the score.
- **Golden-leaf miracle:** in about 4 rounds out of 10, at a random moment, a golden leaf drifts onto the basil: *Minune! Har dublu!* For 3 seconds the basil and the HAR bar glow gold and every shake counts double. It scares off the taunting devil, too. Add `?miracle` to the address to get it 4 seconds into every round.
- **Poke the crying devil:** on the results screen, tap him. He jolts, his tears fly, he sobs and whines a line (`end.pokes`: *Au! Lasă-mă, că plec!*, *Spun la mama!*, *Bine, bine, nu mai vin!*, *Măcar un pic de milă!*). The fifth time he runs off the screen: *Gata, m-am cărat!* (`end.flee`). He is back on the next results screen. With reduced motion he doesn't move or cry, and at the fifth tap he is simply gone.
- **The RECORD stamp:** when a round beats your best, a red rubber stamp slams onto the crying devil's picture with a thump and a buzz: *RECORD NOU!*, and under it *vechiul record: 12* (`end.record`, `end.recordOld` in the locale files). The first round that scores gets none, since there is no record to beat yet, and neither does a tie. It never covers the score: when a small phone and a long score leave the devil tiny, the stamp moves up beside the home button. Poking the devil still works through it. With reduced motion it is simply there.
- **Results:** the crying demon, "Ai alungat N draci", a line about the score, and the rank card. The line comes from the score's band, two lines each (`end.verdicts` in the locale files, never the same line twice in a row): 0 demons, *Dracii îți mulțumesc pentru ospitalitate* ("The devils thank you for your hospitality"); 1 to 4, *Ai stropit ca la botez, nu ca la exorcizare*; 5 to 11, *Dracii au început să-și facă bagajele*; 12 to 19, *Bunica e mândră de tine*; 20 or more, *Dracii au depus plângere la Protecția Consumatorului*. Three scores have a line of their own (`end.numbers`): 1, *Un singur drac. S-a dus să-i anunțe pe ceilalți.* ("Just one devil. He's gone to warn the others."); 7, *Șapte draci, câte unul pentru fiecare păcat capital.* (one for each deadly sin); and 13, *Duzina dracului!* (the devil's dozen; in Greek, Serbian and Macedonian just an unlucky number). The same score twice in a row gets its band's line the second time. In the boss's round and the round before it, his news takes its place; while a friend's challenge is on, where you stand against it does. When you go up a rank the card turns green ("Ai fost ridicat în rang!"). Below are the Încă am draci and Share!!! buttons. Share uses the phone's share sheet, or copies the text where that isn't available.
- **The about sheet** (the ⓘ button) ends with when this version was built, which on Vercel is the deploy, in the reader's language and time zone, and its build id, the commit it was built from, which opens that commit on GitHub: *Actualizat pe 28 decembrie 2026 la 13:05 · versiunea 0ef510b* (`sheet.updated` and `sheet.build` in the locale files). The build writes both into `game/build.js` (`src/game/build.ts`); the commit comes from Vercel (`VERCEL_GIT_COMMIT_SHA`), or locally from git. A browser without a language's dates (Chrome has no Macedonian ones) gets the numbers instead: 28.12.2026, 13:05.

## Languages

The game speaks eight languages:

| Code | Language | Notes |
|---|---|---|
| `ro` | Română | The original; Moldovan browsers (`mo`) get it too |
| `en` | English | Wording from the store listing; the fallback for any text a language lacks |
| `el` | Ελληνικά (Greek) | |
| `bg` | Български (Bulgarian) | |
| `sr` | Српски (Serbian, Cyrillic) | Montenegrin browsers (`cnr`) get it too; `sr-Latn` browsers also get the Cyrillic text |
| `mk` | Македонски (Macedonian) | |
| `ru` | Русский (Russian) | |
| `uk` | Українська (Ukrainian) | |

The four Balkan languages were picked because priests there bless with basil too (βασιλικός, босилек, босиљак, босилок), so the joke works as it is. Their texts are adapted, not word-for-word: the priest's Dacia is a moped in Greek (*παπάς με παπάκι*), a Lada in Bulgarian and a Yugo in Serbian and Macedonian, and the ranks use each church's own titles. Russian and Ukrainian priests usually sprinkle with a brush (кропило), so there the basil is part of the joke; the priest drives Жигули in Russian and a Запорожець in Ukrainian. **They were written without a native speaker: have one read them, the jokes and rank names above all, before sharing widely.**

- **First visit:** the first of the browser's languages that the game has (`el-GR`, `sr-Latn-RS` and so on); English if none.
- **The language button** at the top left of the menu shows the current language (RO, EN, EL...) and opens a list of all eight, each in its own name. The choice is saved on the device with the progress, and from then on it wins over the browser. It also puts the language in the address, so a copied address opens in it.
- **A link with `?lang=xx`** (`?lang=mk`, `?lang=el`...) opens the game in that language for that visit, ahead of the saved choice and the browser (any case, and `mk-MK` works too; other values are ignored). It doesn't change the saved choice.
- **Both share buttons** (the menu's and Share!!! on the results) send a link with the sharer's language, like `https://busuioc.vercel.app/?lang=ro`, so friends get the game the way you play it. Share!!! adds the round's score too (`&p=k7m2x9qa4c`, the id of the saved score, or `&draci=15` offline: a friend's challenge, see Screens).

The texts are in `public/locales/<code>.json`, loaded with [i18next](https://www.i18next.com/). A page loads only English (the fallback) and its own language; the others load when picked.

- **Plurals** use i18next's endings, chosen by the browser's plural rules. English, Greek and Bulgarian have `_one` and `_other`. Macedonian has the same two, but `_one` also covers 21, 31, 101... (21 ѓавол). Romanian has `_one` (1 drac), `_few` (0, 2–19, 101–119: 2 draci) and `_other` (20 and up: 20 de draci). Serbian has `_one` (1, 21...), `_few` (2–4, 22–24...) and `_other`. Russian and Ukrainian have `_one` (1, 21...: 1 чёрт), `_few` (2–4, 22–24...: 2 чёрта) and `_many` (0, 5–20, 25–30...: 5 чертей); they need no `_other`, which is only for fractions.
- **`npm run check`** compares every locale file with `en.json`: same keys, same `{{placeholders}}`, lists of the same length (in lists of records, like the sponsors, the same fields, none empty), and every plural form the language needs.
- **In `index.html`,** `data-i18n="key"` sets an element's text, `"[aria-label]key"` an attribute and `"[html]key"` its markup. Join several with `;`.
- **`index.html` keeps the Romanian text,** so the page reads right before the files load. Each language also has its own pre-translated page (see SEO). Opened straight from disk, the game doesn't run (browsers don't load modules or locale files from `file://`): use `npm run dev`.
- **The rank names** in the other languages are translations of the Romanian stand-ins and joke ranks, adapted to each country (Greek *κόλλυβα*, Bulgarian *помени*, Serbian *даће*, Russian and Ukrainian *поминки* for the funeral-feast regular). Replace all the lists with the app's ranks.
- **Fonts:** Fredoka (titles, numbers) and Patrick Hand (the hand-lettered buttons) have no Greek or Cyrillic letters. In every language but Romanian and English, the missing letters come from Playpen Sans (titles), Neucha (Cyrillic buttons) and Mynerve (Greek buttons); Romanian and English pages never download them. All of them are served from the site, in `public/fonts/` (see Speed). Playpen Sans is a handwriting font: its д looks like g and its т like m, as in Russian italics, and in Serbian and Bulgarian it also switches to those countries' own handwritten letters (Serbian т looks like ш̄ and п like ū). To turn those Serbian and Bulgarian letters off, add `font-feature-settings: "locl" 0` to the `[lang]` rule at the top of `style.css`.

To add a language: add `public/locales/xx.json` with the same keys as `en.json`, add it with its own name to `NAMES` in `src/i18n.ts`, add it to `OG_LOCALE` in `scripts/build-pages.ts`, and run `npm run build` and `npm run check`. Greek and Cyrillic letters need nothing more. If its alphabet isn't Latin, Greek or Cyrillic, it also needs fonts. A Latin-alphabet language whose accents Fredoka lacks (as with ă, ș and ț) may look better added to the `[lang]:lang(ro), [lang]:lang(en)` rule in `style.css`.

## Files

| File | What it holds |
|---|---|
| `public/index.html` | The screens |
| `public/style.css` | Layout and look |
| `src/game/` | The game, as ES modules in TypeScript, compiled into `public/game/` (`index.html` loads `main.js`): |
| `game/main.ts` | Entry point: the menu, the language list, sharing, the sheets, the sound button, keys and taps, start-up |
| `game/config.ts` | Every tuning number (see Tuning) |
| `game/core.ts` | What the others share: page elements, texts, saved progress, the round's state, the rank card, the bubble at the bottom (`toast`) |
| `game/round.ts` | A round: motion sensor, countdown, shakes and the grace bar, the frame loop, idle taunt, the too-hard line, golden-leaf miracle, pause (with its joke and fake sponsor), results |
| `game/fx.ts` | The effects canvas: water drops, sparkles, smoke, the fleeing demon |
| `game/imps.ts` | The little devils around the basil |
| `game/boss.ts` | The boss of every 10th round |
| `game/loading.ts` | The menu's loading bar, stuck at 99% |
| `game/lurk.ts` | The devil who peeks in when the menu is left alone |
| `game/egg.ts` | The logo's easter egg: seven taps, a scolding and a flying slipper |
| `game/days.ts` | Holy days: the menu's subtitle on Christmas, Easter and the rest, and at the devils' hour |
| `game/away.ts` | The tab title while you're away |
| `game/office.ts` | The rank card's answer when you tap it on the menu |
| `game/poke.ts` | Poking the crying devil on the results screen |
| `game/dare.ts` | A friend's challenge: the shared link's id (saved with the score and name) or score, on the menu and the results until it's beaten |
| `game/pwa.ts` | The install banner and the about sheet's install button; registers the service worker; the line when the connection goes or comes back |
| `game/sprites.ts` | Helpers that draw the devils in SVG and turn each drawing into a ready-to-draw canvas |
| `game/build.ts` | When this version was built and its commit, for the about sheet; the build writes the real values into `public/game/build.js` |
| `src/globals.d.ts` | Types for what the game finds on the page without importing it: i18next, and browser features TypeScript doesn't list yet |
| `src/i18n.ts` | The list of languages; loads the locale files into i18next, picks the browser's language, fills in `data-i18n` texts |
| `public/locales/` | `ro.json`, `en.json`, `el.json`, `bg.json`, `sr.json`, `mk.json`, `ru.json`, `uk.json`: every text in the game |
| `scripts/check-locales.ts` | Part of `npm run check`: compares the locale files with `en.json` |
| `public/vendor/` | `i18next.min.js`, i18next's browser build, and its MIT license; copied by `npm run vendor` |
| `src/sound.ts` | Sound: plays the app's recordings, with a synthesized chant as a fallback |
| `public/img/` | `logo.webp` (and `logo-400.webp`, `logo-660.webp`, smaller copies for phones; see Speed), `demon-cry.webp`, `basil.webp`; `share.jpg` (the 1200×630 link-preview image) and `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (phone, search and app icons), made from the same art |
| `public/fonts/` | The fonts, one file per font and alphabet, and their license, `OFL.txt` (see Speed) |
| `public/manifest.webmanifest` | The app's name, icons and colours, for installing (see Install and offline) |
| `src/sw/sw.ts` | The service worker: the offline copy; the build writes its file list and version into `public/sw.js` |
| `public/index.<code>.html` | One page per language, written by `npm run build` and on every deploy (see SEO); not kept in git |
| `public/sitemap.xml`, `public/robots.txt`, `public/llms.txt` | For search engines and AI assistants; the sitemap is written by `npm run build`, the other two by hand |
| `scripts/build-pages.ts` | Writes the language pages, the sitemap, the search block in `index.html`, the language routes in `vercel.json`, the service worker's file list and the build line (`game/build.js`) |
| `art/` | `basil.svg`, the basil drawing, and `draw-basil.ts`, the script that draws it |
| `public/sounds/` | The app's chant loop, jingle and click (see Sound) |
| `api/dare.ts` | Vercel function: what link previews show for a shared score (only their bots come here, see SEO) |
| `api/card.ts` | Vercel function: the score's picture in that preview, `/api/card?n=123&lang=ro` |
| `api/score.ts` | Vercel function: saves a shared score with its name (`POST`) and gives them back by id (`GET /api/score?id=`), see Shared scores |
| `api/_card/` | What the two previews share: the texts (from the locale files), the card's fonts (with their OFL license) and pictures |
| `lib/redis.ts` | The Upstash Redis client for the functions (database "busuioc", free plan, in Frankfurt: eu-central-1); its keys, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, are Vercel environment variables, and locally they go in `.env` (gitignored) |
| `lib/scores.ts` | Shared scores in the database: the id, saving once, finding, the name's rules, 30 days (see Shared scores) |
| `server.ts` | Local server (HTTP or HTTPS) for testing on a computer or phone; it runs the functions in `api/` too, with the keys from `.env` |
| `package.json` | npm scripts; `@vercel/og` (MPL-2.0), which draws the preview's picture; `@upstash/redis` (MIT), the database client, and `@upstash/ratelimit` (MIT), its limit on saves; as dev dependencies, TypeScript, Node's types and i18next (for its types, the language pages and `public/vendor/`) |
| `tsconfig.json`, `src/tsconfig.json`, `src/sw/tsconfig.json` | TypeScript's settings: the Node side (the functions, `lib/`, the server and the scripts, only checked), the game (compiled into `public/`) and the service worker (a worker's scope, not a page's) |
| `vercel.json` | Vercel settings: serve `public/` after `npm run build && npm run check` (`buildCommand`); the functions' region, Frankfurt (`regions: fra1`), next to the database and nearer the players than Vercel's default, Washington; the files bundled with the functions (`functions`); the cache headers for the sounds and the fonts, the link-preview bots' routes for a shared score, and the `?lang=` routes |

**The basil is redrawn; the logo and demon are stand-ins.**

- **The basil** is a cartoon drawing with dark outlines, to match the logo and the demon. `node art/draw-basil.ts` draws it to `art/basil.svg`, and `public/img/basil.webp` is that drawing exported at 2× (696×1272). The script's header gives the export command. The game shows it at 348×636 or smaller and swings it around a point at 92% of its height, so a new drawing should keep that frame and keep the handle at the bottom.
- **The logo and demon** were cut out of the Play Store screenshots, with the background removed. For sharper art, replace them with the original PNG or WebP files from the Android project, keeping the same file names, and make the logo's two smaller copies again (see Speed). The page needs no other change.

## Speed

The menu is built to load fast on a phone on a slow connection (Google PageSpeed Insights, mobile):

- **Fonts from the site:** the fonts are Google Fonts files, copied into `public/fonts/` with their `@font-face` rules at the top of `style.css`, so the first screen waits for no other server. Each file holds one alphabet, as Google splits them, and a page downloads only the files for its letters: about 80 KB in English, 130 KB in Romanian. Only the files some text of the game needs are there. They are under the SIL Open Font License (`public/fonts/OFL.txt`). Vercel lets browsers keep them a year, so a changed font needs a new file name.
- **The logo,** the biggest thing on the first screen, has `fetchpriority="high"` and comes in three widths (`srcset`): `logo-400.webp`, `logo-660.webp` and the 760 px `logo.webp`, so a phone downloads only the size it shows (the logo is at most 380 px wide). After changing `logo.webp`, make the copies again with `cwebp` (from libwebp): `dwebp img/logo.webp -o /tmp/logo.png`, then `cwebp -resize 400 0 -q 82 -alpha_q 70 -alpha_filter best -m 6 -metadata none /tmp/logo.png -o img/logo-400.webp`, and the same with `660` for `logo-660.webp`.
- **Nothing the menu doesn't show:** the basil and the crying devil, on the play and results screens, have `loading="lazy"`, and `main.ts` fetches them once the page has loaded. The sounds (1.5 MB) start loading then too, or at the first tap if that comes sooner (`sound.ts`).

## Tuning

In `src/game/config.ts`:

- `ROUND`: seconds per round (30).
- `WARN`: the last seconds of a round (5). The timer turns red and the grace bar pulses red once a second, the store listing's "visual warning when danger is approaching".
- `IDLE`, `TAUNT_SWAP`: ms of doing nothing before the devil taunts (3000), and before he tries another line (4500).
- `MENU_IDLE`, `MENU_SWAP`: ms of nothing on the menu before the devil peeks in there (12000), and before his next line (6000).
- `ROW`, `ROW_GAP`: every how many rounds in a row the countdown talks about your arm (5), and the ms after a round before the next no longer counts as in a row (120000).
- `BABEL`, `BABEL_IN`: how many language changes, within how many ms, bring the tower of Babel (4 in 20000).
- `PAUSE_LONG`, `PAUSE_NEXT`: ms of pause before the devils make themselves at home (20000), and before each next line of it (15000).
- `FURY`, `FURY_GAP`, `FURY_LEN`: how much shaking or tapping in the last 1.2 s is too much (4.5: each shake counts its strength from 0 to 1, each tap 0.5), the ms before the church lady speaks again (8000), and how long her line stays (2600).
- `MIRACLE_CHANCE`, `MIRACLE_LEN`: share of rounds with a golden-leaf miracle (0.4) and how long its double grace lasts (3000 ms).
- `HAR_TAP`: % of the bar per tap. `HAR_SHAKE`: % per flick, from a soft flick to a hard one.
- `SHAKE_ON` / `SHAKE_OFF`: how hard a flick must be, in m/s².
- `VERDICTS`: the score bands for the results line, and the fewest demons each starts at (0, 1, 5, 12, 20). A fast tapper drives out about 14 demons a round, hard shaking about 18.
- `BOSS_EVERY`, `BOSS_HP`, `BOSS_BONUS`: the boss comes every 10th round, takes 60 splashes, and counts for 10 demons when driven out. Add `?boss` to the address to get him every round.
- `IMPS`: how many imps stand around the basil, from gentle to hard shaking (3 to 5). `IMP_HP`: splashes an imp takes (2; a quarter of them take one, and in the miracle every splash kills). `CRY_CHANCE`: share of dying imps that shout a last word (0.35).
- `RANKS`: 40. The app has 30; the web version adds ten joke ranks: 8 (Paracliser cu aspirator), 9 to 13 (the candle seller with no change, the holy-water jerrycan hauler, the egg-tapping champion, the coliva eater, the relic-queue veteran), 21 (Sfințitor de Wi-Fi), 36 (Sfânt cu aureolă LED), 37 (Arhanghel stagiar) and 39 (Busuioc Automat 3000).
- Rank names are `rank.names` in each file in `public/locales/` (see Languages). Ranks 1 (Enoriaș), 5 (Clopotar musculos), 6 (Cântăreț bisericesc afon) and the top, Super-preot (30 in the app, 40 here), come from the app. **The other names from the first 30 are stand-ins: replace them with the app's list.**
- `need(r)`: demons needed to leave rank r. It's `10 × (r + 2)`, which matches the screenshots (70 at rank 5, 80 at rank 6). Change it if the app uses a different rule.

Progress (total demons, best round, mute, the name you share with) is saved in the browser's `localStorage`, under the key `busuioc-3000-v1`. Share!!! also saves the round's score, its language and that name on the server, for 30 days (see Shared scores); nothing else about the player is kept.

## Sound

The sounds are the app's own, cut from a screen recording of the Android app:

| File | What it is | When it plays |
|---|---|---|
| `chant-loop.wav` | The chant, one seamless loop of 16.796 s | Starts 0.5 s after Sfințește is tapped and loops until the round ends, where it is cut, as in the app |
| `jingle.wav` | The jingle bells (*clopoței*, 0.47 s) | Every shake or tap; at most four overlap |
| `click.wav` | The button click (0.16 s) | Every button |

How they were made:

- The recording had the chant playing twice per round, over two rounds. Every pass carried jingles from shaking, and the second round had recorder dropouts (62 ms of silence every 1.25 s). The loop is spliced from all passes, aligned to the sample: for each 20 ms it uses a copy with no jingle, and the seam is taken from the app's own restart, so the loop point is what the app played.
- The jingle comes from the end of the recording, where it plays on its own after the chant stops. It is the same sound the app plays on each shake.
- All three files share one gain, so their balance is the app's. `VOL` at the top of `src/sound.ts` sets the overall level.
- They are mono WAV, 44.1 kHz. The source was a lossy MP3 of the recording, so for the best quality replace them with the original files from the Android project, keeping the same names. If the app's chant file is not a seamless loop, the start point of the loop may need adjusting.

The recording has no countdown ticks or other sounds during a round, so neither does this version. The sounds it adds are all synthesized in `sound.ts`: the imps' soft *tsss* when holy water hits them and the puff and squeak when one goes up in smoke (`sizzle`, `poof`), the boss's growl, his fall and his laugh (`boss`, `bossDown`, `laugh`), the miracle's chime (`miracle`), the church lady's *shhh* when you shake or tap too hard (`shush`), the crying devil's sob when you poke him (`sob`), the rubber stamp's thump on a new record (`stamp`), and the whoosh and slap of the slipper in the logo's easter egg (`whoosh`, `smack`).

If the files can't load (for example when `index.html` is opened straight from disk), a synthesized chant and a small "plip" for each shake play instead, and buttons are silent.

## License

The code is under the MIT license (see `LICENSE`). The images in `public/img/` and `art/`, the sounds in `public/sounds/`, and the Busuioc Automat 3000 name and logo are © 2026 RUSLAN, all rights reserved. They are not covered by the MIT license. The fonts in `public/fonts/` belong to their authors and are under the SIL Open Font License 1.1 (see `public/fonts/OFL.txt`), and i18next in `public/vendor/` is under its own MIT license.

## Keywords

busuioc automat 3000, automatic basil 3000, joc busuioc, joc de sfințit, sfințire, agheasmă, aghiasmă, preot, draci, alungă dracii, joc românesc, joc amuzant, joc pentru telefon, joc în browser, scutură telefonul, romanian game, βασιλικός, αγιασμός, босилек, водосвет, босиљак, освећење, босилок, осветување, базилик, освящение, базилік, освячення, parody game, web game, browser game, html5 game, mobile web game, shake game, accelerometer, devicemotion, web audio api, vanilla javascript, vercel
