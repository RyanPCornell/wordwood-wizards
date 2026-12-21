/* Sound: shared Web Audio context, sound effects, procedural music, speech */
(function () {
  const set = () => (window.Save ? Save.settings : { sfx: true, music: 60, voice: '', rate: .85 });
  const rand = n => Math.floor(Math.random() * n);

  /* ================= context ================= */
  let ctx = null, sfxGain = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      sfxGain = ctx.createGain(); sfxGain.gain.value = .5; sfxGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const unlock = () => {
    const c = audio();
    if (c) { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); }
    window.removeEventListener('pointerdown', unlock);
  };
  window.addEventListener('pointerdown', unlock);

  let noiseBuf = null;
  function nbuf() {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return noiseBuf;
  }

  /* ================= sound effects ================= */
  function tone(freq, dur, type = 'sine', vol = .3, when = 0, slideTo) {
    const c = audio(); if (!c || !set().sfx) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + .05);
  }
  function hiss(dur, vol, f0, f1, type = 'bandpass', when = 0, q = 1.5) {
    const c = audio(); if (!c || !set().sfx) return;
    const t = c.currentTime + when;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nbuf(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t, Math.random() * .4); s.stop(t + dur + .05);
  }
  const SFX = {
    tap() { tone(660 + rand(120), .08, 'triangle', .22); },
    key() { tone(900 + rand(300), .04, 'square', .05); },
    back() { tone(500, .1, 'triangle', .2, 0, 320); },
    coin() { tone(988, .08, 'square', .1); tone(1319, .25, 'square', .1, .07); },
    correct() { tone(784, .12, 'triangle', .3); tone(1047, .14, 'triangle', .28, .09); tone(1568, .35, 'sine', .2, .18); },
    wrong() { tone(330, .16, 'square', .1, 0, 260); tone(247, .3, 'square', .1, .14, 200); },
    perfect() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .25, 'triangle', .2, i * .06)); },
    whoosh() { hiss(.45, .35, 300, 3000); },
    swirl() { hiss(1.1, .3, 200, 2400, 'bandpass', 0, 3); tone(300, 1, 'sine', .15, 0, 1200); },
    fire() { hiss(.7, .5, 1800, 300, 'lowpass', 0, .7); tone(160, .5, 'sawtooth', .12, 0, 60); },
    water() { hiss(.6, .4, 2500, 400, 'bandpass', 0, 4); [0, .08, .16].forEach(w => tone(900 - w * 2000, .12, 'sine', .15, w, 400)); },
    leaf() { for (let i = 0; i < 6; i++) hiss(.12, .25, 3000 + rand(2000), 1500, 'bandpass', i * .06, 6); tone(520, .3, 'triangle', .12, 0, 880); },
    storm() { tone(1200, .3, 'square', .12, 0, 80); hiss(.5, .5, 5000, 800, 'highpass', .02, .5); tone(60, .6, 'sawtooth', .2, .05, 40); },
    hit() { tone(140, .18, 'square', .22, 0, 60); hiss(.15, .4, 1200, 300, 'lowpass'); },
    bigHit() { tone(110, .35, 'sawtooth', .3, 0, 40); hiss(.35, .55, 2000, 200, 'lowpass'); },
    hurt() { tone(300, .2, 'sawtooth', .15, 0, 150); },
    heal() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, 'sine', .18, i * .07)); },
    shield() { tone(400, .5, 'sine', .18, 0, 900); tone(600, .5, 'sine', .12, .05, 1300); },
    faint() { tone(500, .7, 'triangle', .2, 0, 100); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .25, i * .1)); tone(1568, .9, 'sine', .16, .42); },
    levelUp() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .28, 'square', .09, i * .09)); tone(1568, 1, 'triangle', .2, .55); },
    lose() { [523, 466, 415, 349].forEach((f, i) => tone(f, .4, 'triangle', .2, i * .22)); },
    chest() { tone(220, .1, 'square', .1); [784, 988, 1175, 1568].forEach((f, i) => tone(f, .2, 'triangle', .18, .1 + i * .07)); },
    befriend() { [659, 784, 988, 784, 1319].forEach((f, i) => tone(f, .25, 'sine', .2, i * .11)); },
    boing() { tone(180, .35, 'sine', .35, 0, 520); },
    alert() { tone(880, .08, 'square', .12); tone(1320, .12, 'square', .12, .09); }
  };

  /* ================= music ================= */
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const STYLES = {
    village: { bpm: 96, key: 62, seed: 5, swing: .12, prog: [[0, [0, 4, 7]], [5, [0, 4, 7]], [9, [0, 3, 7]], [7, [0, 4, 7]]], scale: [0, 2, 4, 7, 9],
      lead: 'triangle', leadVol: .11, pad: 'triangle', bass: 'sine', drums: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' }, bassPat: 'x.....x.x.......', arp: 'marimba', sparse: true },
    meadow: { bpm: 120, key: 64, seed: 31, prog: [[0, [0, 4, 7]], [7, [0, 4, 7]], [9, [0, 3, 7]], [5, [0, 4, 7]]], scale: [0, 2, 4, 7, 9],
      lead: 'square', leadVol: .06, pad: null, bass: 'triangle', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, bassPat: 'x.x.x.x.x.x.x.x.', arp: 'triangle' },
    hollow: { bpm: 100, key: 57, seed: 77, swing: .15, prog: [[0, [0, 3, 7]], [5, [0, 3, 7]], [8, [0, 4, 7]], [7, [0, 4, 7]]], scale: [0, 2, 3, 7, 8],
      lead: 'marimba', leadVol: .2, pad: 'sine', bass: 'sine', drums: { k: 'x.....x...x.....', s: '', h: '..x...x...x...x.', b: '....x..x....x.x.' }, bassPat: 'x.....x...x.....', arp: 'marimba' },
    bay: { bpm: 108, key: 65, seed: 12, swing: .2, prog: [[0, [0, 4, 7, 11]], [5, [0, 4, 7, 11]], [2, [0, 3, 7, 10]], [7, [0, 4, 7, 10]]], scale: [0, 2, 4, 7, 9],
      lead: 'sine', leadVol: .13, pad: 'triangle', bass: 'triangle', drums: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.xx.xx.x.xx.xx.' }, bassPat: 'x.....x.x...x...', arp: 'marimba' },
    caverns: { bpm: 84, key: 59, seed: 404, prog: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [3, [0, 4, 7]], [10, [0, 4, 7]]], scale: [0, 2, 3, 7, 10],
      lead: 'sine', leadVol: .12, pad: 'sawtooth', bass: 'sine', drums: { k: 'x.......x.......', s: '', h: '....x.......x...' }, bassPat: 'x...............', arp: 'sine', sparse: true },
    peaks: { bpm: 126, key: 62, seed: 88, prog: [[0, [0, 3, 7]], [10, [0, 4, 7]], [8, [0, 4, 7]], [7, [0, 4, 7]]], scale: [0, 2, 3, 5, 7, 10],
      lead: 'sawtooth', leadVol: .045, pad: 'sawtooth', bass: 'triangle', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' }, bassPat: 'x.xx.xx.x.xx.xx.', arp: 'square' },
    volcano: { bpm: 112, key: 55, seed: 666, prog: [[0, [0, 3, 7]], [1, [0, 4, 7]], [0, [0, 3, 7]], [10, [0, 4, 7]]], scale: [0, 1, 3, 5, 7, 8],
      lead: 'square', leadVol: .055, pad: 'sawtooth', bass: 'sawtooth', drums: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: '..x...x...x...x.', b: 'x.x...x.x.x...x.' }, bassPat: 'x..x..x.x..x..x.', arp: 'square' },
    reef: { bpm: 92, key: 63, seed: 808, swing: .18, prog: [[0, [0, 4, 7, 11]], [9, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [7, [0, 4, 7]]], scale: [0, 2, 4, 7, 9, 11],
      lead: 'sine', leadVol: .12, pad: 'triangle', bass: 'sine', drums: { k: 'x.......x.......', s: '', h: '..x...x...x...x.', b: '......x.......x.' }, bassPat: 'x.....x...x.....', arp: 'marimba', sparse: true },
    sky: { bpm: 132, key: 65, seed: 1234, prog: [[0, [0, 4, 7, 11]], [2, [0, 4, 7]], [9, [0, 3, 7]], [7, [0, 4, 7]]], scale: [0, 2, 4, 6, 7, 9, 11],
      lead: 'triangle', leadVol: .1, pad: 'sine', bass: 'triangle', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, bassPat: 'x.x...x.x.x...x.', arp: 'marimba' },
    summit: { bpm: 116, key: 58, seed: 4242, prog: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [5, [0, 3, 7]], [10, [0, 4, 7]]], scale: [0, 2, 3, 5, 7, 9, 10],
      lead: 'sine', leadVol: .13, pad: 'sawtooth', bass: 'triangle', drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.xx.x.xx.xx.x.x' }, bassPat: 'x.....x...x...x.', arp: 'triangle' },
    battle: { bpm: 150, key: 60, seed: 2027, prog: [[0, [0, 3, 7]], [8, [0, 4, 7]], [10, [0, 4, 7]], [7, [0, 4, 7]]], scale: [0, 2, 3, 5, 7, 8, 10],
      lead: 'square', leadVol: .06, pad: 'sawtooth', bass: 'square', drums: { k: 'x...x...x...x..x', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' }, bassPat: 'x.xxx.xxx.xxx.xx', arp: 'square', chip: true },
    boss: { bpm: 164, key: 57, seed: 1313, prog: [[0, [0, 3, 7]], [1, [0, 4, 7]], [8, [0, 4, 7]], [7, [0, 4, 7, 10]]], scale: [0, 1, 3, 5, 7, 8, 11],
      lead: 'sawtooth', leadVol: .05, pad: 'sawtooth', bass: 'sawtooth', drums: { k: 'x.x.x.x.x.x.x.xx', s: '....x.......x.x.', h: 'xxxxxxxxxxxxxxxx' }, bassPat: 'xxxxxxxxxxxxxxxx', arp: 'square', chip: true }
  };
  function compose(st) {
    const r = rng(st.seed);
    const phrase = () => Array.from({ length: 4 }, () => {
      const steps = []; let deg = Math.floor(r() * st.scale.length);
      const density = st.sparse ? .35 : .58;
      for (let i = 0; i < 16; i++) {
        if (r() < (i % 4 === 0 ? density + .25 : density * .7)) {
          deg = Math.max(0, Math.min(st.scale.length * 2 - 1, deg + Math.round((r() - .5) * 3.2)));
          steps.push({ i, deg, len: r() < .3 ? 2 : 1 });
        }
      }
      return steps;
    });
    const A = phrase(), B = phrase();
    return [A, A, B, A];
  }
  Object.values(STYLES).forEach(s => { s.song = compose(s); });

  let master, comp, reverb, revGain, playing = null, last = null, timer = null, nextTime = 0, step = 0;
  function setupMusic() {
    if (!audio()) return false;
    if (master) return true;
    master = ctx.createGain(); master.gain.value = 0;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 1.8, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    reverb.buffer = b; revGain = ctx.createGain(); revGain.gain.value = .22;
    master.connect(comp); comp.connect(ctx.destination); master.connect(reverb); reverb.connect(revGain); revGain.connect(comp);
    return true;
  }
  function osc(type, freq, t, dur, v, opts = {}) {
    const g = ctx.createGain(); let src;
    if (type === 'marimba') {
      src = ctx.createOscillator(); src.type = 'sine'; src.frequency.value = freq;
      const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'sine'; o2.frequency.value = freq * 4;
      g2.gain.setValueAtTime(v * .3, t); g2.gain.exponentialRampToValueAtTime(.001, t + .08); o2.connect(g2); g2.connect(master); o2.start(t); o2.stop(t + .1);
      dur = Math.min(dur, .5); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur + .3);
    } else {
      src = ctx.createOscillator(); src.type = type; src.frequency.value = freq;
      if (opts.detune) src.detune.value = opts.detune;
      const a = opts.attack || .008, rel = opts.release || .08;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
      g.gain.setValueAtTime(v * (opts.sustain || .7), t + Math.max(a, dur - rel));
      g.gain.exponentialRampToValueAtTime(.001, t + dur + rel);
    }
    let node = src;
    if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; src.connect(f); node = f; }
    node.connect(g); g.connect(master); src.start(t); src.stop(t + dur + .5);
  }
  function mnoise(t, dur, v, freq, type = 'highpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nbuf(); f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  function kick(t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(master); o.start(t); o.stop(t + .32); }
  function bongo(t, hi) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hi ? 420 : 300, t); o.frequency.exponentialRampToValueAtTime(hi ? 330 : 220, t + .1); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); g.connect(master); o.start(t); o.stop(t + .2); }

  function scheduleStep(st, s, t) {
    const spb = 60 / st.bpm / 4, barIdx = Math.floor(s / 16) % 16, i = s % 16;
    const chord = st.prog[barIdx % st.prog.length], root = st.key + chord[0];
    t += (i % 2 === 1) ? (st.swing || 0) * spb : 0;
    const Dr = st.drums;
    if (Dr.k && Dr.k[i] === 'x') kick(t, st.chip ? .6 : .8);
    if (Dr.s && Dr.s[i] === 'x') { mnoise(t, st.chip ? .08 : .15, st.chip ? .22 : .28, st.chip ? 3000 : 1800, 'bandpass'); }
    if (Dr.h && Dr.h[i] === 'x') mnoise(t, .04, st.chip ? .04 : .07, 8000);
    if (Dr.b && Dr.b[i] === 'x') bongo(t, (i + barIdx) % 3 === 0);
    if (st.bassPat[i] === 'x') osc(st.bass, midi(root - 24), t, spb * 1.8, st.chip ? .1 : (st.bass === 'sawtooth' ? .12 : .3), { lp: 900 });
    if (st.pad && i === 0) chord[1].forEach((iv, k) => osc(st.pad, midi(root + iv), t, spb * 15, st.pad === 'sawtooth' ? .022 : .045, { attack: .3, release: .6, lp: st.pad === 'sawtooth' ? 1600 : 1200, detune: k % 2 ? 7 : -7, sustain: .8 }));
    if (st.arp && i % 2 === 0) { const n = chord[1][(i / 2) % chord[1].length]; osc(st.arp, midi(root + n + 12), t, spb * .9, st.arp === 'marimba' ? .1 : st.arp === 'square' ? .025 : .045, { lp: 4000 }); }
    const bar = st.song[Math.floor(barIdx / 4) % 4][barIdx % 4];
    for (const nt of bar) {
      if (nt.i !== i) continue;
      const oct = Math.floor(nt.deg / st.scale.length);
      let m = st.key + 12 + oct * 12 + st.scale[nt.deg % st.scale.length];
      if (i % 4 === 0) { const ct = chord[1].map(iv => (root + iv) % 12); if (!ct.includes(m % 12)) m += (ct.includes((m + 1) % 12) ? 1 : -1); }
      osc(st.lead, midi(m), t, spb * nt.len * 1.6, st.leadVol, { lp: st.lead === 'sine' ? 0 : 3200, attack: st.lead === 'sine' ? .02 : .006, release: st.lead === 'sine' ? .3 : .06 });
    }
  }
  function tick() {
    if (!playing) return;
    const st = STYLES[playing], spb = 60 / st.bpm / 4;
    while (nextTime < ctx.currentTime + .15) { scheduleStep(st, step, nextTime); nextTime += spb; step++; }
  }
  const vol = () => (set().music || 0) / 100 * .8;
  const Music = {
    play(style) {
      if (!STYLES[style] || !vol()) { if (!vol()) Music.stop(); return; }
      if (!setupMusic()) return;
      if (playing === style) return;
      Music.stop(true);
      playing = style; last = style; step = 0; nextTime = ctx.currentTime + .08;
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(0, ctx.currentTime); master.gain.linearRampToValueAtTime(vol(), ctx.currentTime + .8);
      timer = setInterval(tick, 25); tick();
    },
    stop(immediate) {
      if (timer) clearInterval(timer); timer = null;
      if (master && ctx) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + (immediate ? .05 : .4)); }
      playing = null;
    },
    get playing() { return playing; },
    resume() { if (!playing && last) Music.play(last); },
    refresh() { if (!master) return; if (!vol()) Music.stop(); else if (playing) master.gain.setTargetAtTime(vol(), ctx.currentTime, .1); },
    duck(on) { if (master && playing) master.gain.setTargetAtTime(on ? vol() * .3 : vol(), ctx.currentTime, .08); }
  };

  /* ================= speech ================= */
  const Speech = (() => {
    const synth = window.speechSynthesis;
    let voices = [];
    const load = () => { if (synth) voices = synth.getVoices().filter(v => /^en/i.test(v.lang)); };
    if (synth) { load(); synth.onvoiceschanged = () => { load(); document.dispatchEvent(new Event('voices')); }; }
    function best() {
      const want = set().voice;
      if (want) { const v = voices.find(v => v.name === want); if (v) return v; }
      for (const p of ['Samantha', 'Ava', 'Allison', 'Google US English', 'Karen', 'Daniel', 'Moira']) { const v = voices.find(v => v.name.indexOf(p) === 0); if (v) return v; }
      return voices.find(v => /en-US/i.test(v.lang)) || voices[0] || null;
    }
    function say(text, opts = {}) {
      if (!synth) return Promise.resolve();
      if (opts.cancel !== false) synth.cancel();
      Music.duck(true);
      return new Promise(res => {
        const u = new SpeechSynthesisUtterance(text);
        const v = best(); if (v) { u.voice = v; u.lang = v.lang; }
        u.rate = opts.rate || set().rate || .85; u.pitch = opts.pitch || 1.02;
        let done = false; const fin = () => { if (!done) { done = true; Music.duck(false); res(); } };
        u.onend = fin; u.onerror = fin; setTimeout(fin, 1200 + text.length * 180);
        synth.speak(u);
      });
    }
    // lowercase letters only: iOS says "capital" for uppercase and misreads phonetic spellings
    const letterName = ch => ({ ' ': 'space', '-': 'hyphen', "'": 'apostrophe' }[ch] || ch.toLowerCase());
    async function spell(word) {
      for (const ch of word) { if (/[a-z]/i.test(ch) || ch === '-' || ch === "'") await say(letterName(ch), { cancel: false, rate: 1 }); }
    }
    return { say, spell, stop: () => synth && synth.cancel(), voices: () => voices, best };
  })();

  window.Sound = { audio, SFX, Music, Speech };
})();
