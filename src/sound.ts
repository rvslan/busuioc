// Sound: the app's own audio, cut from a gameplay recording (public/sounds):
//   chant-loop.wav  the chant that plays during a round, one seamless 16.796 s loop
//   jingle.wav      the jingle bells (clopoței) played on every shake
//   click.wav       the button click
// The imps' sizzle and poof and the boss's growl, defeat and laugh are synthesized here.
// The three files keep the app's balance between them, so they all play at one volume (VOL).
// Files are decoded as soon as the page loads; an AudioContext can only start from a tap,
// so init() is called from a button. If the files can't load (for example when index.html
// is opened straight from disk), a synthesized chant and a small "plip" play instead.

const VOL = .8;
const CHANT_DELAY = .5;   // the app starts the chant about half a second after the tap

type Vowel = 'a' | 'o' | 'e' | 'i' | 'u';
type SoundKey = 'loop' | 'jingle' | 'click';
// one sung voice of the fallback chant (voice() below)
type Voice = { oscs: OscillatorNode[]; lfo: OscillatorNode; filters: BiquadFilterNode[]; art: GainNode; g: GainNode };
// the chant that is playing: the recording, or the synthesized one with its melody voices
type Chant = { out: GainNode; level: number; stop(end: number): void }
  & ({ mel?: undefined } | { mel: Voice; hi: Voice; t1: number });

// Vowel formants for a male voice: [frequency Hz, filter Q, level]
const FORMANTS: Record<Vowel, [number, number, number][]> = {
  a: [[730, 8, 1], [1090, 10, .5], [2440, 14, .22]],
  o: [[570, 8, 1], [840, 10, .45], [2410, 14, .18]],
  e: [[530, 8, 1], [1840, 11, .38], [2480, 14, .2]],
  i: [[300, 7, 1], [2200, 11, .34], [3000, 14, .2]],
  u: [[320, 7, 1], [800, 9, .3], [2240, 14, .1]],
};

// Fallback chant melody, in the chromatic plagal-second mode of Byzantine chant
// (D, E♭, F♯, G, A). [semitones above D3, length in seconds, vowel], roughly "Doam-ne mi-lu-ieș-te".
const PHRASES: [number, number, Vowel][][] = [
  [[7, 1, 'o'], [8, .5, 'a'], [7, .5, 'a'], [5, .5, 'e'], [4, .5, 'i'], [5, 1, 'u'], [4, .5, 'e'], [1, .5, 'e'], [0, 2, 'e']],
  [[0, .5, 'o'], [1, .5, 'a'], [4, 1, 'a'], [5, .5, 'e'], [7, 1.5, 'i'], [5, .5, 'u'], [4, .5, 'e'], [1, .5, 'e'], [0, 1.5, 'e']],
];
const D2 = 73.42, D3 = 146.83;

const S = {
  ctx: null as AudioContext | null,
  master: null as GainNode | null,   // made with ctx, in init()
  muted: false,
  buf: {} as Partial<Record<SoundKey, AudioBuffer | 'failed'>>,   // missing while still loading
  ready: {} as Record<SoundKey, Promise<AudioBuffer>>,
  chant: null as Chant | null,
  jingles: [] as AudioBufferSourceNode[],
  files: { loop: 'sounds/chant-loop.wav', jingle: 'sounds/jingle.wav', click: 'sounds/click.wav' } as Record<SoundKey, string>,
  ctxReady: null as Promise<BaseAudioContext> | null,   // resolves with ctx once init() has made it
  giveCtx: (_c: BaseAudioContext) => {},
  noiseBuf: null as AudioBuffer | null,
  rev: null as ConvolverNode | null,

  // Fetch and decode, once: when the page has loaded (see the end of this file), so the 1.5 MB of
  // sound doesn't hold up the first screen, or at the first tap (init) if that comes sooner. An
  // OfflineAudioContext can decode before any tap; its buffers play in the live context later.
  // Without one, decoding waits for init().
  preload() {
    if (this.ctxReady) return;
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    let off: OfflineAudioContext | null = null;
    try { off = Off ? new Off(1, 1, 44100) : null; } catch (e) { off = null; }
    const ctxReady = this.ctxReady = new Promise<BaseAudioContext>(r => { this.giveCtx = r; });
    for (const [k, url] of Object.entries(this.files) as [SoundKey, string][]) {
      const bytes = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); });
      const decode = (c: BaseAudioContext) => (b: ArrayBuffer) => new Promise<AudioBuffer>((res, rej) => {
        const p = c.decodeAudioData(b, res, rej);
        if (p && p.catch) p.catch(rej);
      });
      this.ready[k] = bytes
        .then(b => off ? decode(off)(b) : ctxReady.then(c => decode(c)(b)))
        .then(d => (this.buf[k] = d), e => { this.buf[k] = 'failed'; throw e; });
      this.ready[k].catch(() => {});
    }
  },

  init(ctx?: AudioContext) {
    this.preload();
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume(); return; }
    try { this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx, comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4;
    comp.attack.value = .005; comp.release.value = .25;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(comp).connect(c.destination);
    this.giveCtx(c);
  },

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .05);
  },

  // Play a loaded recording once. Returns the source, null while it is still loading,
  // or false if it failed to load (so the caller can use a synthesized stand-in).
  sample(k: SoundKey, vol = VOL): AudioBufferSourceNode | null | false {
    const c = this.ctx, b = this.buf[k];
    if (b === 'failed') return false;
    if (!c || !b || this.muted) return null;
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b;
    g.gain.value = vol;
    s.connect(g).connect(this.master!);
    s.start();
    return s;
  },

  // One enveloped oscillator note. `to` slides the pitch.
  note(freq: number, dur: number, { type = 'sine', vol = .2, at = 0, to = 0, attack = .005 }: { type?: OscillatorType; vol?: number; at?: number; to?: number; attack?: number } = {}) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + .03);
  },

  /* ---------- effects ---------- */

  // every shake: the app's jingle. At most four overlap, the oldest gives way.
  jingle() {
    const s = this.sample('jingle');
    if (s === false) { const f = 650 + Math.random() * 650; this.note(f, .09, { vol: .1, to: f * 1.9 }); return; }
    if (!s) return;
    this.jingles.push(s);
    s.onended = () => { const i = this.jingles.indexOf(s); if (i >= 0) this.jingles.splice(i, 1); };
    if (this.jingles.length > 4) { const old = this.jingles.shift(); try { old?.stop(); } catch (e) { /* already ended */ } }
  },

  click() { this.sample('click'); },

  // the golden-leaf miracle: the jingle bells under a bright rising arpeggio
  miracle() {
    this.jingle();
    [1047, 1319, 1568, 2093].forEach((f, i) => this.note(f, .55, { type: 'triangle', vol: .09, at: .04 + i * .075 }));
  },

  // A burst of filtered white noise; `to` slides the filter. The noise is made once and reused.
  hiss(dur: number, { vol, type = 'highpass', freq, to = 0, q = .7 }: { vol: number; type?: BiquadFilterType; freq: number; to?: number; q?: number }) {
    const c = this.ctx;
    if (!c || this.muted) return;
    if (!this.noiseBuf) {
      const n = Math.floor(c.sampleRate * 1.5), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    }
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(t, Math.random() * Math.max(0, 1.5 - dur - .03));
    s.stop(t + dur + .02);
  },
  // holy water on an imp: tsss
  sizzle() { this.hiss(.26, { vol: .06, freq: 3800 }); },
  // an imp goes up in smoke: a soft puff and a little squeak
  poof() {
    this.hiss(.24, { vol: .14, type: 'bandpass', freq: 1100, to: 260, q: 1.1 });
    const f = 1000 + Math.random() * 500;
    this.note(f, .17, { type: 'triangle', vol: .05, to: f * .35 });
  },
  // the boss arrives: a low growl over a rumble
  boss() {
    this.note(65, 1.1, { type: 'sawtooth', vol: .07, to: 48, attack: .08 });
    this.note(69.5, 1.1, { type: 'sawtooth', vol: .07, to: 51, attack: .08 });
    this.hiss(.9, { vol: .12, type: 'lowpass', freq: 420, to: 120, q: .9 });
  },
  // the boss is driven out: a big puff, a falling wail, then a little fanfare
  bossDown() {
    this.hiss(.5, { vol: .2, type: 'bandpass', freq: 900, to: 150, q: 1 });
    this.note(700, .6, { type: 'triangle', vol: .07, to: 120 });
    [784, 988, 1175, 1568].forEach((f, i) => this.note(f, .4, { type: 'triangle', vol: .07, at: .35 + i * .08 }));
  },
  // the round ends with the boss still there: ha, ha, ha
  laugh() {
    [0, 1, 2].forEach(i => { const f = 150 - i * 12; this.note(f, .13, { type: 'sawtooth', vol: .06, at: i * .17, to: f * .8, attack: .01 }); });
  },

  // poking the crying devil: a sob
  sob() { [0, 1].forEach(i => { const f = 620 - i * 90; this.note(f, .2, { type: 'triangle', vol: .06, at: i * .17, to: f * .72 }); }); },
  // shaking or tapping too hard: a church lady's shhh
  shush() { this.hiss(.5, { vol: .1, type: 'bandpass', freq: 3200, to: 2300, q: .8 }); },
  // the logo's easter egg: the slipper flies through the air...
  whoosh() { this.hiss(.34, { vol: .08, type: 'bandpass', freq: 450, to: 2400, q: 1.3 }); },
  // ...and lands: a leathery slap with a thump under it
  smack() {
    this.hiss(.12, { vol: .34, type: 'lowpass', freq: 3600, to: 450, q: .7 });
    this.note(150, .18, { vol: .3, to: 52 });
  },
  // a new record: the rubber stamp's dull thump on the results
  stamp() {
    this.note(95, .16, { vol: .42, to: 45 });
    this.hiss(.06, { vol: .22, type: 'lowpass', freq: 1400, to: 300, q: .6 });
  },

  /* ---------- chant ---------- */

  // Starts the chant loop CHANT_DELAY s from now. If the file is still loading, it joins
  // as soon as it is ready, at the point it would have reached. If it can't load, the
  // synthesized chant plays instead (`lead` and `dur` are only used by that fallback).
  chantStart(lead = 2.4, dur = 15) {
    const c = this.ctx;
    if (!c) return;
    this.chantStop(0);
    const out = c.createGain(), t0 = c.currentTime + CHANT_DELAY;
    out.gain.value = VOL;
    out.connect(this.master!);
    const srcs: AudioBufferSourceNode[] = [];
    const n: Chant = this.chant = { out, level: VOL, stop: end => { srcs.forEach(s => { try { s.stop(end); } catch (e) { /* not started */ } }); } };
    this.ready.loop.then(buf => {
      if (this.chant !== n) return;
      const s = c.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.connect(out);
      const now = c.currentTime;
      s.start(Math.max(t0, now), Math.max(0, now - t0) % buf.duration);
      srcs.push(s);
    }, () => {
      if (this.chant !== n) return;
      out.disconnect();
      this.synthChant(Math.max(0, lead - CHANT_DELAY), dur);
    });
  },

  // Zeal 0..1 from the shaking rhythm. The recorded chant keeps one level, like the app;
  // only the synthesized fallback swells with it.
  chantZeal(z: number) {
    const n = this.chant;
    if (!n || !n.mel || !this.ctx) return;
    const t = Math.max(this.ctx.currentTime, n.t1);
    n.mel.g.gain.setTargetAtTime(.45 + z * .75, t, .15);
    n.hi.g.gain.setTargetAtTime(z >= .85 ? .55 : 0, t, .25);
  },

  // Pause: fade the chant out, and back in on resume. The loop runs on silently; a looped chant hides that.
  chantHold(on: boolean) {
    const n = this.chant, c = this.ctx;
    if (!n || !c) return;
    const t = c.currentTime, g = n.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(.0001, g.value), t);
    g.exponentialRampToValueAtTime(on ? .0001 : n.level, t + (on ? .12 : .3));
  },

  chantStop(fade = .08) {
    const n = this.chant, c = this.ctx;
    if (!n || !c) return;
    this.chant = null;
    const t = c.currentTime, end = t + Math.max(.02, fade);
    n.out.gain.cancelScheduledValues(t);
    n.out.gain.setValueAtTime(Math.max(.0001, n.out.gain.value), t);
    n.out.gain.exponentialRampToValueAtTime(.0001, end);
    n.stop(end + .02);
    setTimeout(() => n.out.disconnect(), (Math.max(.02, fade) + .3) * 1000);
  },

  /* ---------- synthesized fallback chant ---------- */

  // A church-sized echo: decaying noise as the impulse response.
  reverb(): ConvolverNode {
    if (this.rev) return this.rev;
    const c = this.ctx!, len = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
    }
    const conv = c.createConvolver(), wet = c.createGain();
    conv.buffer = ir;
    wet.gain.value = .45;
    conv.connect(wet).connect(this.master!);
    return (this.rev = conv);
  },

  // One sung voice: two detuned sawtooth waves with vibrato, shaped into a vowel by formant filters.
  // Chain: oscillators -> formant filters -> art (syllable accents) -> g (level) -> out
  voice(out: AudioNode, freq: number, vowel: Vowel, t: number): Voice {
    const c = this.ctx!, mix = c.createGain(), art = c.createGain(), g = c.createGain();
    g.gain.value = 0;
    const oscs = [-6, 6].map(cents => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(mix);
      return o;
    });
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = 4.6 + Math.random() * .8;
    depth.gain.value = 10;
    lfo.connect(depth);
    oscs.forEach(o => depth.connect(o.detune));
    const filters = FORMANTS[vowel].map(([f, q, a]) => {
      const bp = c.createBiquadFilter(), fg = c.createGain();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = q;
      fg.gain.value = a;
      mix.connect(bp).connect(fg).connect(art);
      return bp;
    });
    art.connect(g).connect(out);
    [...oscs, lfo].forEach(o => o.start(t));
    return { oscs, lfo, filters, art, g };
  },

  // Drone now (fading in), melody `lead` seconds later, phrases repeated to cover `dur`.
  synthChant(lead: number, dur: number) {
    const c = this.ctx!, t = c.currentTime, t1 = t + lead;
    const out = c.createGain(), dry = c.createGain();
    out.gain.setValueAtTime(.0001, t);
    out.gain.exponentialRampToValueAtTime(.35, t + 1.4);
    dry.gain.value = .8;
    out.connect(dry).connect(this.master!);
    out.connect(this.reverb());
    const ison = this.voice(out, D2, 'o', t), ison2 = this.voice(out, D3, 'o', t);
    ison.g.gain.value = .9;
    ison2.g.gain.value = .35;
    const mel = this.voice(out, D3, 'a', t1), hi = this.voice(out, D3 * 2, 'a', t1);
    let at = t1;
    const seq: [number, number, Vowel][] = [];
    for (let k = 0, len = 0; len < dur + 1; k++) { seq.push(...PHRASES[k % 2]); len += PHRASES[k % 2].reduce((s, n) => s + n[1], 0); }
    for (const [semi, len, vowel] of seq) {
      const f = D3 * 2 ** (semi / 12);
      for (const [v, m] of [[mel, 1], [hi, 2]] as [Voice, number][]) {
        v.oscs.forEach(o => o.frequency.setTargetAtTime(f * m, at, .035));
        v.filters.forEach((bp, i) => bp.frequency.setTargetAtTime(FORMANTS[vowel][i][0], at, .05));
        v.art.gain.setValueAtTime(.55, at);
        v.art.gain.setTargetAtTime(1, at, .07);
      }
      at += len;
    }
    const voices = [ison, ison2, mel, hi];
    this.chant = { out, mel, hi, t1, level: .35, stop: end => voices.forEach(v => { v.oscs.forEach(o => o.stop(end)); v.lfo.stop(end); }) };
    this.chantZeal(0);
  },
};
if (document.readyState === 'complete') S.preload(); else addEventListener('load', () => S.preload(), { once: true });
