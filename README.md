# Busuioc Automat 3000 (web)

The web version of [Busuioc Automat 3000 for Android](https://play.google.com/store/apps/details?id=ro.symphonyapps.busuioc&hl=en) (*Automatic Basil 3000* in the English listing). It runs in the phone's browser, with nothing to install.

Shake your phone like a bunch of basil for 30 seconds. Every shake fills the grace bar (*har*). Each time the bar reaches 100%, a demon (*drac*) runs away. The demons you drive out raise your rank, 30 steps from Enoriaș to Super-preot.

On a computer, or on a phone with no motion sensor, you can tap, click or press Space instead.

## Despre joc (română)

Simți că te urmărește ghinionul? Ți s-a terminat maioneza sau ți s-a blocat calculatorul la muncă? Nu mai căuta o sticlă de plastic de 2 litri pentru agheasmă: a venit Busuioc Automat 3000!

Prima și singura aplicație din lume care aduce sfințirea tradițională direct pe ecranul telefonului, garantat cu 99% busuioc digital autentic și 100% har curat. Aceasta este versiunea web a [aplicației pentru Android](https://play.google.com/store/apps/details?id=ro.symphonyapps.busuioc&hl=ro): merge direct în browser, fără instalare.

**Cum funcționează:**

1. Deschide jocul și apasă **Sfințește**.
2. Scutură telefonul cu râvnă timp de 30 de secunde.
3. Fiecare scuturătură adună har și pune necuratul pe fugă.
4. Află câți draci ai alungat din jurul tău și dacă ai fost ridicat în rang!

**Ce găsești în joc:**

- Sunetele aplicației: cântarea bisericească și clopoțeii de la fiecare scuturătură.
- 30 de ranguri canonice de deblocat, de la Enoriaș și Clopotar musculos până la Super-preot.
- Bara de har și un cronometru care se înroșește în ultimele secunde.
- Butonul Share, ca să le trimiți prietenilor și familiei raportul de exorcizare.
- Pe calculator sau pe un telefon fără senzor de mișcare, poți da click, atinge ecranul sau apăsa Space.

Scutură cu credință și alungă toate grijile!

## Run it

It's a Node.js project with no dependencies, so there's nothing to install. You need Node 18 or newer.

```sh
npm run dev         # http://localhost:3000, tap mode on phones
npm run dev:https   # https on port 3443, so phones allow the motion sensor
npm run check       # syntax-check all scripts
```

The server prints the address to open on your phone (same Wi-Fi). **Phones only give motion-sensor data to HTTPS pages.** That's why `dev:https` makes a self-signed certificate in `.certs/`. Your phone will warn that the certificate isn't trusted. For this local test that's expected: open the advanced options and continue to the page. On iPhone, the game asks for motion access when you tap **Sfințește**.

## Deploy to Vercel

The whole game runs in the player's browser: shake detection, sound and drawing. So Vercel serves `public/` as static files, with no build step and no server code. `vercel.json` tells it so. Vercel gives every deployment HTTPS, so shaking works on phones with no certificate warning.

Either:

- **From this folder:** run `npx vercel` and follow the prompts. `npx vercel --prod` makes the production deployment.
- **From Git:** push the project to GitHub, GitLab or Bitbucket, then import the repository at vercel.com/new. Keep the defaults: `vercel.json` already sets the output directory. Every push then deploys automatically.

`server.js` is only for local testing. Vercel doesn't run it.

## Screens

- **Menu:** logo, Sfințește, Ce e asta?!, the rank card (*Rang canonic*), sound toggle (bell) and an about panel (i).
- **Play:** basil in the middle, a 30-second timer ring, a demon counter and the HAR bar. Each banished demon flies off the screen.
- **Results:** the crying demon, "Ai alungat N draci", and the rank card. When you go up a rank the card turns green ("Ai fost ridicat în rang!"). Below are the Încă am draci and Share!!! buttons. Share uses the phone's share sheet, or copies the text where that isn't available.

## Files

| File | What it holds |
|---|---|
| `public/index.html` | The screens |
| `public/style.css` | Layout and look |
| `public/game.js` | Game logic: shake detection, har, demons, ranks, sharing, saving progress |
| `public/sound.js` | Sound: plays the app's recordings, with a synthesized chant as a fallback |
| `public/img/` | `logo.webp`, `demon-cry.webp`, `basil.webp` |
| `public/sounds/` | The app's chant loop, jingle and click (see Sound) |
| `server.js` | Local server (HTTP or HTTPS) for testing on a computer or phone |
| `package.json` | npm scripts; no dependencies |
| `vercel.json` | Vercel settings: serve `public/`, no build |

**The images are stand-ins.** They were cut out of the Play Store screenshots, with the background removed. For sharper art, replace them with the original PNG or WebP files from the Android project, keeping the same file names. The page needs no other change.

## Tuning

At the top of `public/game.js`:

- `ROUND`: seconds per round (30).
- `HAR_TAP`: % of the bar per tap. `HAR_SHAKE`: % per flick, from a soft flick to a hard one.
- `SHAKE_ON` / `SHAKE_OFF`: how hard a flick must be, in m/s².
- `RANKS`: the 30 rank names. Only ranks 1 (Enoriaș), 5 (Clopotar musculos), 6 (Cântăreț bisericesc afon) and 30 (Super-preot) come from the app. **The others are stand-ins: replace them with the app's list.**
- `need(r)`: demons needed to leave rank r. It's `10 × (r + 2)`, which matches the screenshots (70 at rank 5, 80 at rank 6). Change it if the app uses a different rule.

Progress (total demons, best round, mute) is saved in the browser's `localStorage`, under the key `busuioc-3000-v1`.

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
- All three files share one gain, so their balance is the app's. `VOL` at the top of `public/sound.js` sets the overall level.
- They are mono WAV, 44.1 kHz. The source was a lossy MP3 of the recording, so for the best quality replace them with the original files from the Android project, keeping the same names. If the app's chant file is not a seamless loop, the start point of the loop may need adjusting.

The recording has no countdown ticks or other sounds during a round, so neither does this version.

If the files can't load (for example when `index.html` is opened straight from disk), a synthesized chant and a small "plip" for each shake play instead, and buttons are silent.

## License

The code is under the MIT license (see `LICENSE`). The images in `public/img/`, the sounds in `public/sounds/`, and the Busuioc Automat 3000 name and logo are © 2026 RUSLAN, all rights reserved. They are not covered by the MIT license.

## Keywords

busuioc automat 3000, automatic basil 3000, joc busuioc, joc de sfințit, sfințire, agheasmă, aghiasmă, preot, draci, alungă dracii, joc românesc, joc amuzant, joc pentru telefon, joc în browser, scutură telefonul, romanian game, parody game, web game, browser game, html5 game, mobile web game, shake game, accelerometer, devicemotion, web audio api, vanilla javascript, vercel
