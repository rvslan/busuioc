// Busuioc Automat 3000: game logic.
// Shake the phone (or tap) for 30 seconds. Every shake fills the grace (har) bar;
// each full bar drives out one demon (drac). Demons driven out raise your rank, 30 steps.
{
  const $ = id => document.getElementById(id);

  /* ---------- tuning ---------- */
  const ROUND = 30;            // seconds per round
  const WARN = 5;              // last seconds: the timer turns red and the grace bar pulses red
  const IDLE = 3000;           // ms without a shake or tap before a devil peeks in to taunt you
  const TAUNT_SWAP = 4500;     // ms before the devil tries another line, if you still do nothing
  const MIRACLE_CHANCE = .4;   // share of rounds with a golden-leaf miracle
  const MIRACLE_LEN = 3000;    // ms of double grace
  const FORCE_MIRACLE = /[?&]miracle\b/.test(location.search);   // add ?miracle to the address to see it every round
  const SHAKE_ON = 12;         // m/s² of acceleration that counts as a flick
  const SHAKE_OFF = 6;         // must drop below this before the next flick counts
  const MIN_GAP = 110;         // ms between two flicks from the sensor
  const HAR_TAP = 7;           // % of the bar per tap or click
  const HAR_SHAKE = [6, 11];   // % per flick: soft flick .. hard flick
  const ZEAL_WINDOW = 1200;    // ms window for the shaking rhythm (makes the chant swell)
  const ZEAL_FULL = 6;
  const STEP = 650, GO = 500;  // countdown: ms per number, ms on "Sfințește!"
  const KEY = 'busuioc-3000-v1';

  // 30 ranks; their names are rank.names in locales/*.json.
  const RANKS = 30;
  // Demons needed to leave rank r (1-based): rank 5 needs 70, rank 6 needs 80, as in the app.
  const need = r => 10 * (r + 2);

  /* ---------- saved progress ---------- */
  const save = { draci: 0, best: 0, games: 0, mute: false, lang: null };   // lang: null follows the browser
  function load(d) {
    try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ }
    if (d && d.save) Object.assign(save, d.save);
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  function rankOf(total) {
    let r = 1, left = total;
    while (r < RANKS && left >= need(r)) { left -= need(r); r++; }
    return { r, name: t('rank.names', { returnObjects: true })[r - 1], have: left, need: r < RANKS ? need(r) : 0 };
  }
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

  /* ---------- elements ---------- */
  const el = {
    menu: $('menu'), play: $('play'), end: $('end'), sheet: $('sheet'), langs: $('langs'),
    basil: $('basil'), count: $('count'), hint: $('hint'), har: $('har'), pct: $('pct'),
    ring: $('ring'), arc: $('arc'), time: $('time'), count3: $('count3'), c3: $('c3'), c3hint: $('c3hint'),
    harBox: document.querySelector('.har'), fx: $('fx'), toast: $('toast'),
    pauseBtn: $('pause'), paused: $('paused'), pzJoke: $('pz-joke'), pzState: $('pz-state'),
    peek: $('peek'), taunt: $('taunt'), gleaf: $('gleaf'), miracle: $('miracle'),
  };
  function show(screen) {
    for (const s of [el.menu, el.play, el.end]) s.classList.toggle('on', s === screen);
  }

  /* ---------- language (i18next, see i18n.js) ---------- */
  const t = (key, opts) => i18next.t(key, opts);
  // The browser picks the language on the first visit; a choice from the language list is saved and wins.
  function setLang(code) {
    return I18N.use(code).then(() => {
      const now = i18next.language;
      document.documentElement.lang = now;
      $('lang').textContent = now.toUpperCase();
      // the tab title and description follow too (each language's page also has them in its HTML, see build-pages.js)
      document.title = t('seo.title');
      const desc = document.querySelector('meta[name="description"]');
      if (desc) desc.content = t('seo.description');
      I18N.localize();
      paintLangs();
      paintMute();
      menuCard();
    });
  }

  /* ---------- rank card ---------- */
  function card(p, total, { label, up = false, end = false }) {
    const k = rankOf(total);
    $(p + '-card').classList.toggle('up', up);
    $(p + '-label').textContent = label;
    $(p + '-badge').textContent = `${k.r} / ${RANKS}`;
    $(p + '-name').textContent = k.name;
    $(p + '-bar').style.width = k.need ? (k.have / k.need * 100).toFixed(1) + '%' : '100%';
    $(p + '-left').textContent = k.need ? t(end ? 'rank.leftEnd' : 'rank.leftMenu', { count: k.need - k.have }) : t('rank.top');
    $(p + '-frac').textContent = k.need ? `${k.have}/${k.need}` : '';
  }
  const menuCard = () => card('m', save.draci, { label: t('rank.canon') });

  /* ---------- game state ---------- */
  const G = {
    on: false, busy: false, paused: false, pausedAt: 0, joke: -1, token: 0, t0: 0, sec: -1, n: 0, har: 0, hits: [], zeal: 0, zs: 0, mode: 'tap',
    // round time in ms (it stops while paused): last shake or tap, the taunt, the miracle
    lastHit: 0, taunting: false, tauntAt: 0, tauntIdx: -1, miracleAt: Infinity, miracleEnd: 0,
  };

  /* ---------- motion sensor ---------- */
  const M = { listening: false, got: false, armed: true, last: 0, gx: 0, gy: 0, gz: 0 };
  function onMotion(e) {
    let m;
    const a = e.acceleration;
    if (a && a.x != null) {
      m = Math.hypot(a.x, a.y, a.z);
    } else {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      M.gx += (g.x - M.gx) * .1; M.gy += (g.y - M.gy) * .1; M.gz += (g.z - M.gz) * .1;   // gravity estimate
      m = Math.hypot(g.x - M.gx, g.y - M.gy, g.z - M.gz);
    }
    M.got = true;
    if (!G.on) return;
    const now = performance.now();
    if (m < SHAKE_OFF) M.armed = true;
    else if (M.armed && m > SHAKE_ON && now - M.last > MIN_GAP) {
      M.armed = false;
      M.last = now;
      sprinkle(Math.min(1, (m - SHAKE_ON) / 20));
    }
  }
  // Must be called straight from a tap: iPhones ask for permission here.
  function askMotion() {
    if (!window.isSecureContext || !('DeviceMotionEvent' in window)) return Promise.resolve(false);
    const listen = () => {
      if (!M.listening) { addEventListener('devicemotion', onMotion); M.listening = true; }
      return true;
    };
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        return DeviceMotionEvent.requestPermission().then(r => (r === 'granted' ? listen() : false), () => false);
      } catch (e) { return Promise.resolve(false); }
    }
    return Promise.resolve(listen());
  }

  /* ---------- effects canvas: water flicked off the basil, sparkles ---------- */
  const cx = el.fx.getContext('2d');
  let W = 0, H = 0, parts = [];
  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = el.fx.clientWidth; H = el.fx.clientHeight;
    el.fx.width = Math.round(W * dpr); el.fx.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const fxObserver = new ResizeObserver(size);
  fxObserver.observe(el.fx);
  function rel(node) {
    const a = node.getBoundingClientRect(), b = el.fx.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }
  function spray(n) {
    const b = rel(el.basil);
    for (let i = 0; i < n; i++) {
      const x = b.x + b.w * (.15 + Math.random() * .7), y = b.y + b.h * (.05 + Math.random() * .4);
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 160 + Math.random() * 260;
      parts.push({ k: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .55 + Math.random() * .3, r: 1.8 + Math.random() * 2.2 });
    }
  }
  function burst() {
    const b = rel(el.basil), x = b.x + b.w / 2, y = b.y + b.h * .3;
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, v = 100 + Math.random() * 220;
      parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: .6 + Math.random() * .4, r: 3 + Math.random() * 4 });
    }
  }
  function star(x, y, r) {
    cx.beginPath();
    cx.moveTo(x, y - r); cx.quadraticCurveTo(x, y, x + r, y); cx.quadraticCurveTo(x, y, x, y + r);
    cx.quadraticCurveTo(x, y, x - r, y); cx.quadraticCurveTo(x, y, x, y - r);
    cx.fill();
  }
  function step(dt) {
    cx.clearRect(0, 0, W, H);
    parts = parts.filter(p => (p.t += dt) < p.d);
    for (const p of parts) {
      const u = p.t / p.d, x = p.x + p.vx * p.t, y = p.y + p.vy * p.t + 420 * p.t * p.t;
      cx.globalAlpha = 1 - u * u;
      if (p.k === 'drop') {
        cx.fillStyle = '#d8eeff';
        cx.beginPath(); cx.arc(x, y, p.r, 0, 7); cx.fill();
      } else {
        cx.fillStyle = '#f5c542';
        star(x, y, p.r);
      }
    }
    cx.globalAlpha = 1;
  }

  /* ---------- frame loop (runs only while something moves) ---------- */
  const CIRC = 2 * Math.PI * 44;
  let raf = 0, lastT = 0;
  function loop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function frame(t) {
    const dt = lastT ? Math.min(.05, (t - lastT) / 1000) : 0;
    lastT = t;
    if (G.on) {
      const left = Math.max(0, ROUND - (t - G.t0) / 1000), sec = Math.ceil(left);
      el.arc.style.strokeDashoffset = (CIRC * (1 - left / ROUND)).toFixed(1);
      if (sec !== G.sec) {
        G.sec = sec;
        el.time.textContent = ':' + String(sec).padStart(2, '0');
        // the warning starts as the second ticks over, so each pulse lands on a second
        el.ring.classList.toggle('low', sec <= WARN);
        el.harBox.classList.toggle('low', sec <= WARN);
      }
      const ms = t - G.t0;
      if (!G.taunting ? ms - G.lastHit > IDLE : ms - G.tauntAt > TAUNT_SWAP) taunt(ms);
      if (ms >= G.miracleAt) miracle(ms);
      if (G.miracleEnd && ms >= G.miracleEnd) endMiracle();
      while (G.hits.length && t - G.hits[0] > ZEAL_WINDOW) G.hits.shift();
      G.zeal += (Math.min(1, G.hits.length / ZEAL_FULL) - G.zeal) * Math.min(1, dt * 8);
      if (Math.abs(G.zeal - G.zs) > .03) { G.zs = G.zeal; S.chantZeal(G.zeal); }
      if (left <= 0) end();
    }
    step(dt);
    raf = (G.on || G.busy || parts.length) ? requestAnimationFrame(frame) : 0;
  }

  /* ---------- playing ---------- */
  let swingDir = 1, swingT = 0, toastT = 0;
  function swing(p) {
    swingDir = -swingDir;
    el.basil.style.transform = `rotate(${swingDir * (10 + p * 16)}deg)`;
    clearTimeout(swingT);
    swingT = setTimeout(() => { el.basil.style.transform = ''; }, 140);
  }
  function drawHar() {
    el.har.style.width = G.har.toFixed(1) + '%';
    el.pct.textContent = Math.floor(G.har) + '%';
  }
  function drawCount() {
    el.count.textContent = t('play.count', { count: G.n });
  }
  function flee() {
    const b = rel(el.basil), img = document.createElement('img');
    img.src = 'img/demon-cry.webp';
    img.alt = '';
    img.className = 'flee';
    img.style.left = (b.x + b.w / 2 - 37) + 'px';
    img.style.top = (b.y + b.h * .25) + 'px';
    const side = Math.random() < .5 ? -1 : 1;
    img.style.setProperty('--dx', side * (90 + Math.random() * 90) + 'px');
    img.style.setProperty('--rot', side * (20 + Math.random() * 40) + 'deg');
    el.play.appendChild(img);
    setTimeout(() => img.remove(), 1000);
  }
  function sprinkle(p) {
    if (!G.on) return;
    const now = performance.now();
    G.hits.push(now);
    G.lastHit = now - G.t0;
    if (G.taunting) untaunt();
    G.har += (G.mode === 'motion' ? HAR_SHAKE[0] + (HAR_SHAKE[1] - HAR_SHAKE[0]) * p : HAR_TAP) * (G.miracleEnd ? 2 : 1);
    swing(p);
    S.jingle();
    spray(5);
    while (G.har >= 100) {
      G.har -= 100;
      G.n += 1;
      buzz(35);
      flee(); burst();
      drawCount();
    }
    drawHar();
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function showCount(text, word) {
    el.c3.textContent = text;
    el.c3.className = word ? 'word' : '';
    void el.c3.offsetWidth;
    el.c3.classList.add('pop');
  }

  async function begin() {
    if (G.busy || G.on) return;
    S.init();
    const motion = askMotion();          // called inside the tap, before any await
    const token = ++G.token;
    G.busy = true;
    Object.assign(G, { n: 0, har: 0, hits: [], zeal: 0, zs: 0, sec: -1, paused: false });
    el.paused.hidden = true;
    el.pauseBtn.disabled = true;        // nothing to pause during the countdown
    untaunt();
    endMiracle();
    G.lastHit = 0;
    G.miracleAt = FORCE_MIRACLE ? 4000 : Math.random() < MIRACLE_CHANCE ? 6000 + Math.random() * 14000 : Infinity;
    show(el.play);
    drawHar(); drawCount();
    el.time.textContent = ':' + ROUND;
    el.arc.style.strokeDashoffset = '0';
    el.ring.classList.remove('low');
    el.harBox.classList.remove('low');
    el.hint.textContent = '';
    el.c3.textContent = '';
    el.c3hint.textContent = '';
    el.count3.hidden = false;
    loop();
    const motionOk = await motion;
    if (token !== G.token) return;
    const touch = matchMedia('(pointer: coarse)').matches;
    G.mode = motionOk ? 'motion' : 'tap';
    const hintFor = mode => t('play.hint.' + (mode === 'motion' ? 'motion'
      : touch ? (window.isSecureContext ? 'touch' : 'touchHttp')
      : 'desk'));
    el.c3hint.textContent = hintFor(G.mode);
    S.chantStart((3 * STEP + GO) / 1000, ROUND);   // the chant starts half a second after the tap, as in the app
    for (const n of ['3', '2', '1']) {
      showCount(n);
      await sleep(STEP);
      if (token !== G.token) return;
    }
    if (G.mode === 'motion' && !M.got) G.mode = 'tap';   // no sensor data arrived: fall back to taps
    el.c3hint.textContent = hintFor(G.mode);
    showCount(t('play.go'), true);
    await sleep(GO);
    if (token !== G.token) return;
    el.count3.hidden = true;
    el.hint.textContent = hintFor(G.mode);
    el.hint.classList.remove('gone');
    setTimeout(() => el.hint.classList.add('gone'), 2500);
    G.busy = false;
    G.on = true;
    G.t0 = performance.now();
    M.armed = true;
    el.pauseBtn.disabled = false;
    loop();
  }

  /* ---------- idle taunt: a devil peeks in when nobody shakes ---------- */
  function taunt(ms) {
    const lines = t('play.taunts', { returnObjects: true });
    let i;
    do { i = Math.floor(Math.random() * lines.length); } while (lines.length > 1 && i === G.tauntIdx);
    G.tauntIdx = i;
    el.taunt.textContent = lines[i];
    el.peek.classList.add('on');
    G.taunting = true;
    G.tauntAt = ms;
  }
  function untaunt() {
    el.peek.classList.remove('on');
    G.taunting = false;
  }

  /* ---------- golden-leaf miracle: a few seconds of double grace ---------- */
  function miracle(ms) {
    G.miracleAt = Infinity;
    G.miracleEnd = ms + MIRACLE_LEN;
    untaunt();                         // the golden leaf scares the devil off
    G.lastHit = ms;                    // and he stays away while it shines
    S.miracle();
    buzz([30, 40, 30]);
    el.gleaf.classList.remove('go');
    void el.gleaf.offsetWidth;
    el.gleaf.classList.add('go');
    el.miracle.textContent = t('play.miracle');
    el.miracle.classList.remove('pop');
    void el.miracle.offsetWidth;
    el.miracle.classList.add('pop');
    el.basil.classList.add('gold');
    el.harBox.classList.add('gold');
    burst(); burst();
  }
  function endMiracle() {
    G.miracleEnd = 0;
    el.miracle.textContent = '';
    el.basil.classList.remove('gold');
    el.harBox.classList.remove('gold');
  }

  /* ---------- pause: the clock stops, the chant fades, a joke ---------- */
  function pause() {
    if (!G.on) return;
    G.on = false;
    G.paused = true;
    G.pausedAt = performance.now();
    S.chantHold(true);
    untaunt();
    const jokes = t('pause.jokes', { returnObjects: true });
    let j;
    do { j = Math.floor(Math.random() * jokes.length); } while (jokes.length > 1 && j === G.joke);
    G.joke = j;
    el.pzJoke.textContent = jokes[j];
    el.pzState.textContent = `${t('pause.left', { count: Math.max(1, G.sec) })} · ${t('play.count', { count: G.n })}`;
    el.paused.hidden = false;
    $('resume').focus();
  }
  function resume() {
    if (!G.paused) return;
    G.paused = false;
    el.paused.hidden = true;
    if (document.activeElement) document.activeElement.blur();   // so Space sprinkles instead of pressing a button
    G.t0 += performance.now() - G.pausedAt;
    G.lastHit = performance.now() - G.t0;   // the idle clock starts again after a pause
    G.hits = [];
    M.armed = true;
    S.chantHold(false);
    G.on = true;
    loop();
  }

  function quit() {
    G.token += 1;
    G.on = false;
    G.busy = false;
    G.paused = false;
    el.paused.hidden = true;
    untaunt();
    endMiracle();
    S.chantStop(.15);
    el.count3.hidden = true;
    show(el.menu);
    menuCard();
  }

  function end() {
    G.on = false;
    S.chantStop(.08);                // the app cuts the chant when the round ends
    untaunt();
    endMiracle();
    buzz([80, 50, 80]);
    const before = rankOf(save.draci).r;
    save.draci += G.n;
    save.games += 1;
    if (G.n > save.best) save.best = G.n;
    store();
    const up = rankOf(save.draci).r > before;
    $('won').textContent = t('end.won', { count: G.n });
    card('e', save.draci, { label: t(up ? 'rank.promoted' : 'rank.yours'), up, end: true });
    setTimeout(() => { if (!G.on && !G.busy) { show(el.end); $('again').focus({ preventScroll: true }); } }, 600);
  }

  /* ---------- share ---------- */
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('on'), 2200);
  }
  // Shared links carry the sharer's language (?lang=ro), so friends get the game in it.
  const shareUrl = () => `${location.origin}${location.pathname}?lang=${i18next.language}`;
  async function shareOut(text, copied) {
    const url = shareUrl();
    if (navigator.share) {
      try { await navigator.share({ title: 'Busuioc Automat 3000', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast(copied); } catch (e) { toast(`${text} ${url}`); }
  }
  // results: your score and rank
  function share() {
    const k = rankOf(save.draci);
    shareOut(t('share.text', { count: G.n, rank: k.name, r: k.r, of: RANKS }), t('share.copied'));
  }
  // menu: an invitation to the game
  const shareGame = () => shareOut(t('share.invite'), t('share.linkCopied'));

  /* ---------- sheets ---------- */
  let sheetFrom = null;
  function openSheet(kind, from) {
    sheetFrom = from;
    $('sh-h').textContent = t(kind === 'what' ? 'sheet.whatTitle' : 'sheet.aboutTitle');
    $('sh-what').hidden = kind !== 'what';
    $('sh-about').hidden = kind === 'what';
    el.sheet.hidden = false;
    $('sh-ok').focus();
  }
  function closeSheet() { el.sheet.hidden = true; if (sheetFrom) sheetFrom.focus(); }

  // The language list: every language under its own name, the current one marked.
  const langList = $('lang-list');
  for (const code of I18N.LANGS) {
    const b = document.createElement('button'), name = document.createElement('span'), tag = document.createElement('b');
    b.type = 'button';
    b.lang = code;
    b.dataset.lang = code;
    name.textContent = I18N.NAMES[code];
    tag.textContent = code.toUpperCase();
    b.append(name, tag);
    langList.appendChild(document.createElement('li')).appendChild(b);
  }
  const langButtons = [...langList.querySelectorAll('button')];
  function paintLangs() {
    for (const b of langButtons) b.setAttribute('aria-current', String(b.dataset.lang === i18next.language));
  }
  function openLangs() {
    el.langs.hidden = false;
    (langButtons.find(b => b.dataset.lang === i18next.language) || langButtons[0]).focus();
  }
  function closeLangs() { el.langs.hidden = true; $('lang').focus(); }
  function chooseLang(code) {
    closeLangs();
    save.lang = code;
    store();
    setLang(code).catch(err => console.error('Translations did not load:', err));
    // keep the address in step, so a copied address opens in this language too
    try { const u = new URL(location.href); u.searchParams.set('lang', code); history.replaceState(history.state, '', u); } catch (e) { /* ignore */ }
  }

  /* ---------- controls ---------- */
  function paintMute() {
    S.setMuted(save.mute);
    const b = $('snd1');
    b.classList.toggle('muted', save.mute);
    b.setAttribute('aria-pressed', String(save.mute));
    if (i18next.isInitialized) b.setAttribute('aria-label', t(save.mute ? 'menu.soundOn' : 'menu.soundOff'));
  }
  $('snd1').addEventListener('click', () => { save.mute = !save.mute; store(); S.init(); paintMute(); });
  $('lang').addEventListener('click', openLangs);
  langList.addEventListener('click', e => { const b = e.target.closest('button'); if (b) chooseLang(b.dataset.lang); });
  // a tap on the dark backdrop closes the list
  el.langs.addEventListener('click', e => { if (e.target === el.langs) closeLangs(); });
  // every button clicks, like the app (this runs after the button's own handler)
  document.addEventListener('click', e => { if (e.target.closest('button')) { S.init(); S.click(); } });
  $('info').addEventListener('click', e => openSheet('about', e.currentTarget));
  $('what').addEventListener('click', e => openSheet('what', e.currentTarget));
  $('sh-ok').addEventListener('click', closeSheet);
  $('go').addEventListener('click', begin);
  $('again').addEventListener('click', begin);
  $('pause').addEventListener('click', pause);
  $('resume').addEventListener('click', resume);
  $('giveup').addEventListener('click', quit);
  // switching apps or tabs mid-round pauses it
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  $('home').addEventListener('click', () => { show(el.menu); menuCard(); });
  $('share').addEventListener('click', share);
  $('share-game').addEventListener('click', shareGame);
  el.play.addEventListener('pointerdown', e => {
    if (!G.on || e.target.closest('button')) return;
    e.preventDefault();
    sprinkle(.5);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !el.sheet.hidden) { closeSheet(); return; }
    if (e.key === 'Escape' && !el.langs.hidden) { closeLangs(); return; }
    const pauseKey = e.key === 'Escape' || e.key === 'p' || e.key === 'P';
    if (pauseKey && G.paused) { e.preventDefault(); resume(); return; }
    if (pauseKey && G.on) { e.preventDefault(); pause(); return; }
    if (G.on && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      if (!e.repeat) sprinkle(.5);
    }
  });

  /* ---------- boot ---------- */
  function start(d) {
    load(d);
    paintMute();
    // setLang also fills in the rank card. Without the locale files the menu keeps its Romanian text.
    // ?lang=mk in the address wins for this visit; then the saved choice, then the browser
    setLang(I18N.fromUrl() || save.lang || I18N.detect()).catch(err => console.error('Translations did not load:', err));
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ save }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data || {} : {});
}
