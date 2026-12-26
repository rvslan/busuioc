// Busuioc Automat 3000: game logic.
// Shake the phone (or tap) for 30 seconds. Every shake fills the grace (har) bar;
// each full bar drives out one demon (drac). Demons driven out raise your rank, 30 steps.
{
  const $ = id => document.getElementById(id);

  /* ---------- tuning ---------- */
  const ROUND = 30;            // seconds per round
  const SHAKE_ON = 12;         // m/s² of acceleration that counts as a flick
  const SHAKE_OFF = 6;         // must drop below this before the next flick counts
  const MIN_GAP = 110;         // ms between two flicks from the sensor
  const HAR_TAP = 7;           // % of the bar per tap or click
  const HAR_SHAKE = [6, 11];   // % per flick: soft flick .. hard flick
  const ZEAL_WINDOW = 1200;    // ms window for the shaking rhythm (makes the chant swell)
  const ZEAL_FULL = 6;
  const STEP = 650, GO = 500;  // countdown: ms per number, ms on "Sfințește!"
  const KEY = 'busuioc-3000-v1';

  // 30 ranks. Known from the app: 1, 5, 6 and 30. The others are stand-ins: replace them with the app's list.
  const RANKS = [
    'Enoriaș', 'Enoriaș cu lumânare', 'Babă din strană', 'Aprinzător de lumânări', 'Clopotar musculos',
    'Cântăreț bisericesc afon', 'Paracliser somnoros', 'Purtător de prapur', 'Ipodiacon', 'Diacon cu voce de tunet',
    'Preot de țară', 'Preot cu Logan', 'Duhovnic de bloc', 'Sfințitor de mașini', 'Protopop',
    'Iconom stavrofor', 'Exorcist de weekend', 'Ieromonah', 'Egumen', 'Arhimandrit',
    'Starețul muntelui', 'Episcop vicar', 'Episcop', 'Arhiepiscop', 'Mitropolit',
    'Patriarh în probă', 'Patriarh', 'Sfânt în devenire', 'Mega-preot', 'Super-preot',
  ];
  // Demons needed to leave rank r (1-based): rank 5 needs 70, rank 6 needs 80, as in the app.
  const need = r => 10 * (r + 2);

  /* ---------- saved progress ---------- */
  const save = { draci: 0, best: 0, games: 0, mute: false };
  function load(d) {
    try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ }
    if (d && d.save) Object.assign(save, d.save);
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  function rankOf(total) {
    let r = 1, left = total;
    while (r < RANKS.length && left >= need(r)) { left -= need(r); r++; }
    return { r, name: RANKS[r - 1], have: left, need: r < RANKS.length ? need(r) : 0 };
  }
  const draci = n => (n === 1 ? '1 drac' : `${n} ${n >= 20 ? 'de ' : ''}draci`);
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

  /* ---------- elements ---------- */
  const el = {
    menu: $('menu'), play: $('play'), end: $('end'), sheet: $('sheet'),
    basil: $('basil'), count: $('count'), hint: $('hint'), har: $('har'), pct: $('pct'),
    ring: $('ring'), arc: $('arc'), time: $('time'), count3: $('count3'), c3: $('c3'), c3hint: $('c3hint'),
    fx: $('fx'), toast: $('toast'),
  };
  function show(screen) {
    for (const s of [el.menu, el.play, el.end]) s.classList.toggle('on', s === screen);
  }

  /* ---------- rank card ---------- */
  function card(p, total, { label, up = false, prefix }) {
    const k = rankOf(total);
    $(p + '-card').classList.toggle('up', up);
    $(p + '-label').textContent = label;
    $(p + '-badge').textContent = `${k.r} / ${RANKS.length}`;
    $(p + '-name').textContent = k.name;
    $(p + '-bar').style.width = k.need ? (k.have / k.need * 100).toFixed(1) + '%' : '100%';
    $(p + '-left').textContent = k.need ? `${prefix} ${draci(k.need - k.have)} până la următorul rang` : 'Mai sus de atât nu se poate.';
    $(p + '-frac').textContent = k.need ? `${k.have}/${k.need}` : '';
  }
  const menuCard = () => card('m', save.draci, { label: 'Rang canonic', prefix: 'Încă' });

  /* ---------- game state ---------- */
  const G = { on: false, busy: false, token: 0, t0: 0, sec: -1, n: 0, har: 0, hits: [], zeal: 0, zs: 0, mode: 'tap' };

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
        el.ring.classList.toggle('low', sec <= 5);
      }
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
    el.count.textContent = G.n === 1 ? '1 drac alungat' : `${draci(G.n)} alungați`;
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
    G.hits.push(performance.now());
    G.har += G.mode === 'motion' ? HAR_SHAKE[0] + (HAR_SHAKE[1] - HAR_SHAKE[0]) * p : HAR_TAP;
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
    Object.assign(G, { n: 0, har: 0, hits: [], zeal: 0, zs: 0, sec: -1 });
    show(el.play);
    drawHar(); drawCount();
    el.time.textContent = ':' + ROUND;
    el.arc.style.strokeDashoffset = '0';
    el.ring.classList.remove('low');
    el.hint.textContent = '';
    el.c3.textContent = '';
    el.c3hint.textContent = '';
    el.count3.hidden = false;
    loop();
    const motionOk = await motion;
    if (token !== G.token) return;
    const touch = matchMedia('(pointer: coarse)').matches;
    G.mode = motionOk ? 'motion' : 'tap';
    const hintFor = mode => (mode === 'motion' ? 'Scutură telefonul cu râvnă!'
      : touch ? (window.isSecureContext ? 'Atinge ecranul cât de repede poți!' : 'Atinge rapid! Scuturatul cere HTTPS.')
      : 'Dă click sau apasă Space, repede!');
    el.c3hint.textContent = hintFor(G.mode);
    S.chantStart((3 * STEP + GO) / 1000, ROUND);   // the chant starts half a second after the tap, as in the app
    for (const n of ['3', '2', '1']) {
      showCount(n);
      await sleep(STEP);
      if (token !== G.token) return;
    }
    if (G.mode === 'motion' && !M.got) G.mode = 'tap';   // no sensor data arrived: fall back to taps
    el.c3hint.textContent = hintFor(G.mode);
    showCount('Sfințește!', true);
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
    loop();
  }

  function quit() {
    G.token += 1;
    G.on = false;
    G.busy = false;
    S.chantStop(.15);
    el.count3.hidden = true;
    show(el.menu);
    menuCard();
  }

  function end() {
    G.on = false;
    S.chantStop(.08);                // the app cuts the chant when the round ends
    buzz([80, 50, 80]);
    const before = rankOf(save.draci).r;
    save.draci += G.n;
    save.games += 1;
    if (G.n > save.best) save.best = G.n;
    store();
    const up = rankOf(save.draci).r > before;
    $('won').textContent = `Ai alungat ${draci(G.n)}`;
    card('e', save.draci, up ? { label: 'Ai fost ridicat în rang!', up: true, prefix: 'Mai ai' } : { label: 'Rangul tău', prefix: 'Mai ai' });
    setTimeout(() => { if (!G.on && !G.busy) { show(el.end); $('again').focus({ preventScroll: true }); } }, 600);
  }

  /* ---------- share ---------- */
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('on'), 2200);
  }
  async function share() {
    const k = rankOf(save.draci);
    const url = location.href.split('#')[0];
    const text = `Am alungat ${draci(G.n)} cu Busuioc Automat 3000! Rangul meu: ${k.name} (${k.r}/${RANKS.length}).`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Busuioc Automat 3000', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Copiat! Lipește-l unde vrei.'); } catch (e) { toast(text); }
  }

  /* ---------- sheets ---------- */
  let sheetFrom = null;
  function openSheet(kind, from) {
    sheetFrom = from;
    $('sh-h').textContent = kind === 'what' ? 'Ce e asta?!' : 'Despre';
    $('sh-what').hidden = kind !== 'what';
    $('sh-about').hidden = kind === 'what';
    el.sheet.hidden = false;
    $('sh-ok').focus();
  }
  function closeSheet() { el.sheet.hidden = true; if (sheetFrom) sheetFrom.focus(); }

  /* ---------- controls ---------- */
  function paintMute() {
    S.setMuted(save.mute);
    const b = $('snd1');
    b.classList.toggle('muted', save.mute);
    b.setAttribute('aria-pressed', String(save.mute));
    b.setAttribute('aria-label', save.mute ? 'Pornește sunetul' : 'Oprește sunetul');
  }
  $('snd1').addEventListener('click', () => { save.mute = !save.mute; store(); S.init(); paintMute(); });
  // every button clicks, like the app (this runs after the button's own handler)
  document.addEventListener('click', e => { if (e.target.closest('button')) { S.init(); S.click(); } });
  $('info').addEventListener('click', e => openSheet('about', e.currentTarget));
  $('what').addEventListener('click', e => openSheet('what', e.currentTarget));
  $('sh-ok').addEventListener('click', closeSheet);
  $('go').addEventListener('click', begin);
  $('again').addEventListener('click', begin);
  $('quit').addEventListener('click', quit);
  $('home').addEventListener('click', () => { show(el.menu); menuCard(); });
  $('share').addEventListener('click', share);
  el.play.addEventListener('pointerdown', e => {
    if (!G.on || e.target.closest('button')) return;
    e.preventDefault();
    sprinkle(.5);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !el.sheet.hidden) { closeSheet(); return; }
    if (G.on && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      if (!e.repeat) sprinkle(.5);
    }
  });

  /* ---------- boot ---------- */
  function start(d) {
    load(d);
    paintMute();
    menuCard();
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ save }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data || {} : {});
}
