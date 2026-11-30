/* Sound effects + a cheerful little music loop, all synthesised live with Web Audio (no audio files).
 * Browsers only allow sound after the player taps something, so audio starts on the first tap.
 * Settings (music on/off, sound effects on/off, volume) are remembered on this device. */
(function (AUD) {
  'use strict';
  const KEY = 'startup-clicker-audio';
  let ctx = null, master, sfxBus, musicBus, timer = null, lastTap = 0;
  const settings = (() => {
    try { return Object.assign({ sfx: true, music: true, vol: 0.7 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { sfx: true, music: true, vol: 0.7 }; }
  })();
  AUD.settings = settings;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.connect(master);
      applyLevels();
    }
    // Safari can report 'interrupted' as well as 'suspended': resume from anything that isn't running.
    if (ctx.state !== 'running' && !document.hidden) { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); }
    return true;
  }

  // ---------------------------------------------------------------- iPhone fixes
  // 1) iOS mutes Web Audio when the ring/silent switch is on silent, unless the page counts as
  //    "media playback". Newer iOS has navigator.audioSession for that; older iOS needs a (silent)
  //    <audio> element playing to switch the category.
  // 2) Safari only allows starting audio when a tap ENDS (touchend/click), and wants a sound to
  //    start inside that gesture. We do both on every unlock until audio is actually running.
  let silentEl = null;
  /** Tiny 8-bit WAV built in memory: silence, or a short beep for the sound test. */
  function wavUrl(seconds, freq) {
    const rate = 8000, n = Math.round(rate * seconds), buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) {
      const env = freq ? Math.min(1, i / 200, (n - i) / 800) : 0;
      v.setUint8(44 + i, 128 + Math.round(60 * env * Math.sin((2 * Math.PI * (freq || 0) * i) / rate) * (i < n / 2 ? 1 : 0.7)));
    }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  const IS_IOS = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  function iosPlayback() {
    // Ask nicely (newer iOS)...
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* not allowed here */ }
    // ...and also do the trick that always works on iPhone, including in Brave and inside embedded pages:
    // a playing (silent) <audio> element switches the page into "media playback", which the silent switch doesn't mute.
    if (!IS_IOS || !(settings.sfx || settings.music)) return;
    try {
      if (!silentEl) {
        silentEl = document.createElement('audio');
        silentEl.src = wavUrl(1); silentEl.loop = true; silentEl.preload = 'auto';
        silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny'); silentEl.disableRemotePlayback = true;
        silentEl.style.display = 'none'; document.body.appendChild(silentEl);
      }
      if (silentEl.paused) { const r = silentEl.play(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) { /* no media element support: sounds still work with the ringer on */ }
  }
  /** Sound test for Settings: a plain media beep (always audible if the volume is up), then a game sound. */
  let beepUrl = null;
  AUD.test = function () {
    AUD.unlock();
    try { if (!beepUrl) beepUrl = wavUrl(0.35, 660); const a = new Audio(beepUrl); a.setAttribute('playsinline', ''); const r = a.play(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ }
    setTimeout(() => { if (ctx) { const was = settings.sfx; settings.sfx = true; applyLevels(); FX.trophy(); settings.sfx = was; setTimeout(applyLevels, 1500); } }, 450);
  };
  function applyLevels() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(settings.vol, t, 0.05);
    sfxBus.gain.setTargetAtTime(settings.sfx ? 0.9 : 0, t, 0.05);
    musicBus.gain.setTargetAtTime(settings.music ? 0.32 : 0, t, 0.3);
  }

  // ---------------------------------------------------------------- tiny synth
  function tone(freq, at, dur, o) {
    o = o || {};
    const t0 = ctx.currentTime + (at || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    if (o.vibrato) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vibrato; lg.gain.value = freq * 0.03; l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    const v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = g;
    if (o.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass; g.connect(f); out = f; }
    osc.connect(g); out.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(at, dur, o) {
    o = o || {};
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t0 = ctx.currentTime + (at || 0);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; f.type = o.filter || 'highpass'; f.frequency.value = o.freq || 5000;
    g.gain.setValueAtTime(o.vol == null ? 0.15 : o.vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  const arp = (notes, gap, dur, o) => notes.forEach((n, i) => tone(n, i * gap, dur, o));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------------------------------------------------------------- silly instruments
  /** Kazoo: a buzzy sawtooth through a nasal "voice" filter with a wobbly vibrato. */
  function kazoo(freq, at, dur, o) {
    o = o || {};
    const t0 = ctx.currentTime + (at || 0), bus = o.bus || sfxBus;
    const osc = ctx.createOscillator(), buzz = ctx.createOscillator(), g = ctx.createGain(), bg = ctx.createGain();
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter();
    osc.type = 'sawtooth'; buzz.type = 'square';
    osc.frequency.setValueAtTime(freq, t0); buzz.frequency.setValueAtTime(freq * 1.005, t0);
    if (o.slide) { osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur); buzz.frequency.exponentialRampToValueAtTime(o.slide * 1.005, t0 + dur); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = o.vib || 6.5; lg.gain.value = freq * 0.025;
    lfo.connect(lg); lg.connect(osc.frequency); lg.connect(buzz.frequency);
    f1.type = 'bandpass'; f1.frequency.value = o.vowel || 1100; f1.Q.value = 3;
    f2.type = 'peaking'; f2.frequency.value = 2600; f2.gain.value = 8;
    bg.gain.value = 0.35;
    const v = (o.vol == null ? 0.16 : o.vol) * 1.9; // the nasal filter eats volume, so give it back
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.025);
    g.gain.setValueAtTime(v, t0 + Math.max(0.03, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(f1); buzz.connect(bg); bg.connect(f1); f1.connect(f2); f2.connect(g); g.connect(bus);
    [osc, buzz, lfo].forEach((n) => { n.start(t0); n.stop(t0 + dur + 0.05); });
  }
  /** Cartoon spring: pitch wobbles fast and settles. */
  function boing(at, f, o) {
    o = o || {};
    const t0 = ctx.currentTime + (at || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(f, t0); osc.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + 0.45);
    lfo.frequency.value = 22; lg.gain.setValueAtTime(f * 0.7, t0); lg.gain.exponentialRampToValueAtTime(1, t0 + 0.45);
    lfo.connect(lg); lg.connect(osc.frequency);
    g.gain.setValueAtTime(o.vol || 0.25, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    osc.connect(g); g.connect(o.bus || sfxBus);
    [osc, lfo].forEach((n) => { n.start(t0); n.stop(t0 + 0.55); });
  }
  const slide = (f0, f1, at, dur, vol, bus) => tone(f0, at, dur, { type: 'sine', vol: vol || 0.16, slide: f1, vibrato: 9, attack: 0.03, bus });
  const squeak = (at, f) => { tone(f || 1700, at, 0.06, { type: 'sine', vol: 0.14, slide: (f || 1700) * 1.5 }); tone((f || 1700) * 1.4, (at || 0) + 0.06, 0.08, { type: 'sine', vol: 0.12, slide: (f || 1700) * 0.9 }); };
  /** Clown horn: two out-of-tune squares, slightly squashed. */
  const honk = (at, f, bus) => { f = f || 330; tone(f, at, 0.16, { type: 'square', vol: 0.08, slide: f * 0.92, lowpass: 1600, bus }); tone(f * 1.26, at, 0.16, { type: 'square', vol: 0.06, slide: f * 1.16, lowpass: 1600, bus }); };
  const woodblock = (at, f, bus) => { tone(f || 820, at, 0.05, { type: 'sine', vol: 0.18, slide: (f || 820) * 0.8, bus }); };
  /** Gibberish talking, one blip per syllable (like a cartoon animal). */
  function babble(n, base) {
    base = base || 520;
    for (let i = 0; i < n; i++) {
      const f = base * (0.85 + Math.random() * 0.6), at = i * 0.075;
      tone(f, at, 0.06, { type: 'square', vol: 0.1, lowpass: 1800, slide: f * (Math.random() < 0.5 ? 1.15 : 0.9) });
    }
  }

  // ---------------------------------------------------------------- everyone's silly voice (played when you hire them)
  const VOICES = {
    sibling: () => { squeak(0, 1500); squeak(0.16, 1900); },                                          // "hehe!"
    robot: () => arp([880, 660, 990, 520], 0.07, 0.06, { type: 'square', vol: 0.07, lowpass: 3000 }), // beep-boop-bap
    granny: () => { kazoo(392, 0, 0.5, { slide: 349, vib: 9, vowel: 900, vol: 0.12 }); },              // "ooOOooh, dear"
    intern: () => { tone(110, 0, 0.35, { type: 'sawtooth', vol: 0.09, slide: 70, lowpass: 400, vibrato: 30 }); }, // a polite burp
    llama: () => kazoo(330, 0, 0.55, { slide: 262, vib: 7, vowel: 800, vol: 0.13 }),                   // "mwaaah"
    cat: () => kazoo(700, 0, 0.45, { slide: 1100, vib: 4, vowel: 1600, vol: 0.1 }),                    // "mrrROW?"
    dog: () => { kazoo(220, 0, 0.12, { slide: 180, vowel: 700, vol: 0.14 }); kazoo(240, 0.18, 0.14, { slide: 190, vowel: 700, vol: 0.14 }); }, // "boof boof"
    hype: () => { kazoo(196, 0, 0.18, { vol: 0.12 }); kazoo(262, 0.2, 0.4, { slide: 330, vol: 0.12 }); }, // "yeahh BRO"
    sheep: () => kazoo(440, 0, 0.6, { vib: 14, vowel: 1300, vol: 0.12 }),                              // "baaaa"
    rocket: () => slide(300, 1800, 0, 0.7, 0.14),                                                     // slide whistle to space
    wizard: () => { arp([523, 659, 784, 1047], 0.07, 0.2, { type: 'triangle', vol: 0.08 }); slide(1500, 2400, 0.3, 0.3, 0.06); }, // "ta-da" sparkle
    multiverse: () => { kazoo(330, 0, 0.3, { vol: 0.09 }); kazoo(415, 0.05, 0.3, { vol: 0.07 }); kazoo(262, 0.1, 0.3, { vol: 0.07 }); }, // several "hi"s at once
    babybulby: () => { squeak(0, 2200); squeak(0.12, 2500); squeak(0.24, 2000); },                     // tiny giggles
    alien: () => arp([1200, 1800, 900, 2400], 0.06, 0.09, { type: 'sine', vol: 0.08, vibrato: 30 }),        // "bleep-gloop"
    clone: () => { squeak(0, 1500); squeak(0.18, 1500); },                                               // the same "hehe", twice
    timetravel: () => { slide(1400, 300, 0, 0.35, 0.1); slide(300, 1400, 0.38, 0.35, 0.1); },           // whoosh back and forth
    dragon: () => { tone(90, 0, 0.6, { type: 'sawtooth', vol: 0.1, slide: 60, lowpass: 500, vibrato: 18 }); }, // "RAWR" (polite)
    unicorn: () => { slide(600, 1400, 0, 0.4, 0.1); arp([1568, 2093, 2637], 0.08, 0.25, { type: 'triangle', vol: 0.08 }); },
  };

  // ---------------------------------------------------------------- sound effects
  const FX = {
    tap: (lvl) => {
      if (lvl) { tone(620 + Math.random() * 300, 0, 0.05, { type: 'square', vol: 0.06, lowpass: 2500 }); if (Math.random() < 0.35) squeak(0.02, 1400 + lvl * 200); return; }
      const r = Math.random();
      if (r < 0.55) { const f = 260 + Math.random() * 120; tone(f, 0, 0.1, { type: 'sine', vol: 0.2, slide: f * 2.6 }); }  // bloop
      else if (r < 0.85) squeak(0, 1300 + Math.random() * 700);                                                              // squeaky toy
      else boing(0, 220 + Math.random() * 80, { vol: 0.18 });                                                                // boing
    },
    click: () => woodblock(0, 1000),
    boop: () => { squeak(0, 1100); },
    babble: (len) => babble(Math.max(4, Math.min(14, Math.round((len || 60) / 12))), 560),
    buy: (id) => { (VOICES[id] || VOICES.sibling)(); tone(1319, 0.02, 0.08, { type: 'square', vol: 0.04, lowpass: 3000 }); },
    kaching: () => { woodblock(0, 1300); noise(0.05, 0.08, { vol: 0.1, freq: 7000 }); arp([1568, 2093], 0.07, 0.3, { type: 'triangle', vol: 0.12 }); honk(0.25, 392); },
    boost: () => { slide(400, 1600, 0, 0.35, 0.12); boing(0.32, 330, { vol: 0.14 }); },
    unlock: () => { slide(500, 2000, 0, 0.4, 0.12); [1568, 2093, 2637].forEach((f, i) => tone(f, 0.4 + i * 0.07, 0.3, { type: 'triangle', vol: 0.1 })); },
    trophy: () => { [[523, 0, 0.12], [523, 0.14, 0.12], [523, 0.28, 0.12], [698, 0.42, 0.6]].forEach(([f, a, d]) => kazoo(f, a, d, { vol: 0.12 })); honk(1.05, 440); },
    fanfare: () => { [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39]].forEach(([f, a]) => kazoo(f, a, 0.14, { vol: 0.11 })); kazoo(1047, 0.52, 0.7, { vol: 0.12, vib: 8 }); honk(1.3, 330); honk(1.48, 330); },
    evolve: () => { slide(200, 1600, 0, 0.6, 0.14); arp([523, 784, 1047, 1568], 0.09, 0.3, { type: 'triangle', vol: 0.1 }); kazoo(784, 0.65, 0.5, { vol: 0.1, vib: 8 }); },
    shimmer: () => { tone(500, 0, 0.9, { type: 'sine', vol: 0.09, slide: 1200, vibrato: 7, attack: 0.15 }); },          // spooky "ooOOoo"
    magic: () => { boing(0, 300, { vol: 0.15 }); arp([784, 1047, 1319, 1568, 2093], 0.04, 0.2, { type: 'triangle', vol: 0.09 }); },
    uhoh: () => { kazoo(415, 0, 0.18, { vowel: 900, vol: 0.13 }); kazoo(311, 0.22, 0.38, { vowel: 800, slide: 280, vol: 0.13 }); },
    sad: () => [[392, 0], [370, 0.3], [349, 0.6], [330, 0.9]].forEach(([f, a], i) => kazoo(f, a, i === 3 ? 0.9 : 0.27, { vowel: 700, vol: 0.13, vib: i === 3 ? 5 : 3, slide: i === 3 ? 290 : null })),
    alarm: () => { for (let i = 0; i < 10; i++) tone(i % 2 ? 1568 : 1760, i * 0.05, 0.06, { type: 'triangle', vol: 0.09 }); boing(0.55, 260, { vol: 0.12 }); },
    ding: () => { honk(0, 523); tone(1760, 0.2, 0.25, { type: 'sine', vol: 0.12 }); },
    buzz: () => { for (let i = 0; i < 3; i++) tone(95, i * 0.12, 0.09, { type: 'sawtooth', vol: 0.06, lowpass: 500 }); },
    bell: () => { [0, 0.45, 0.9].forEach((a) => { tone(880, a, 1.2, { type: 'sine', vol: 0.18 }); tone(2640, a, 0.6, { type: 'sine', vol: 0.05 }); }); honk(1.5, 392); honk(1.7, 392); },
    aww: () => { kazoo(523, 0, 0.3, { vol: 0.1, vowel: 1300 }); kazoo(659, 0.3, 0.3, { vol: 0.1, vowel: 1300 }); kazoo(784, 0.6, 0.9, { vol: 0.11, vowel: 1300, vib: 5 }); },
  };

  AUD._fx = FX; AUD._voices = VOICES; AUD._master = () => master; AUD._ensure = () => ensure(); // for testing
  AUD.play = function (name, arg) {
    if (!settings.sfx || !ensure()) return;
    if (name === 'tap') { const n = performance.now(); if (n - lastTap < 35) return; lastTap = n; }
    try { (FX[name] || FX.click)(arg); } catch (e) { /* never let a sound break the game */ }
  };

  // ---------------------------------------------------------------- music: a bouncy 8-bar loop
  const BPM = 104, STEP = 60 / BPM / 2; // eighth notes
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];
  // a hummable melody (MIDI notes, 0 = rest), one per eighth note, 8 bars × 8 steps
  const MELODY = [
    72, 0, 76, 79, 0, 76, 74, 72, 69, 0, 72, 76, 0, 74, 72, 0,
    65, 0, 69, 72, 0, 74, 72, 69, 67, 0, 71, 74, 79, 0, 77, 74,
    72, 0, 76, 79, 0, 81, 79, 76, 76, 0, 74, 72, 0, 69, 72, 0,
    65, 69, 72, 77, 0, 76, 74, 72, 74, 0, 72, 71, 0, 67, 0, 0,
  ];
  let step = 0, nextTime = 0;
  function scheduleStep(i, t) {
    const bar = Math.floor(i / 8) % 8, beat = i % 8, at = t - ctx.currentTime;
    const chord = CHORDS[bar], B = musicBus;
    // oom (tuba) ... pah (squeezebox)
    if (beat === 0 || beat === 4) {
      tone(N(chord[0] - 24 + (beat === 4 ? 7 : 0)), at, STEP * 1.6, { type: 'sawtooth', vol: 0.2, lowpass: 500, bus: B });
      tone(130, at, 0.14, { type: 'sine', vol: 0.4, slide: 55, bus: B });
    }
    if (beat === 2 || beat === 6) chord.forEach((m) => tone(N(m + 12), at, 0.12, { type: 'square', vol: 0.03, lowpass: 1500, bus: B }));
    if (beat % 2) woodblock(at, beat === 3 || beat === 7 ? 700 : 900, B);
    const m = MELODY[i % 64];
    if (m) kazoo(N(m), at, STEP * 0.92, { vol: 0.07, vowel: 1300, bus: B });
    if (i % 64 === 61) slide(500, 1500, at, 0.4, 0.07, B);                     // slide whistle at the end of each loop
    if (i % 128 === 126) { honk(at, 330, B); honk(at + STEP, 330, B); }        // honk honk every other loop
  }
  function startMusic() {
    if (timer || !ensure()) return;
    nextTime = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      if (!settings.music || ctx.state !== 'running') return;
      while (nextTime < ctx.currentTime + 0.2) { scheduleStep(step++, nextTime); nextTime += STEP; }
      if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05; // tab was asleep: don't burst-play
    }, 40);
  }

  /** Call from taps and clicks: browsers only allow audio after a gesture. Cheap once audio is running. */
  AUD.unlock = function () {
    if (!(settings.sfx || settings.music) || !ensure()) return;
    if (ctx.state !== 'running') {
      try { const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch (e) { /* ignore */ }
    }
    iosPlayback();
    if (settings.music) startMusic();
  };
  AUD.state = () => (ctx ? ctx.state : 'not started');
  AUD.set = function (key, value) {
    settings[key] = value; persist();
    if (ctx) applyLevels();
    if (key === 'music' && value) AUD.unlock();
    if (!settings.sfx && !settings.music && silentEl) silentEl.pause();
  };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend(); if (silentEl) silentEl.pause(); }
    else { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); if (silentEl && (settings.sfx || settings.music)) silentEl.play().catch(() => {}); }
  });
})(globalThis.AUD = globalThis.AUD || {});
