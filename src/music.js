/* Footy Bridge — original soft "lobby lounge" background music (elevator-music style), played live with WebAudio:
   electric piano, vibraphone, soft bass, warm pad and brushed drums. No samples, no recordings.
   Also plays a track the player loads themselves (kept on their device in IndexedDB). */
(function (root) {
  'use strict';
  const BPM = 92, SPB = 60 / BPM, S8 = SPB / 2;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  // Original 16-bar progression in F major, gentle jazz voicings (midi notes; first = bass root).
  const PROG = [
    [41, [57, 60, 64, 67]], [38, [57, 60, 62, 65]], [43, [58, 62, 65, 69]], [36, [58, 62, 64, 67]],   // Fmaj7 Dm9 Gm9 C9
    [45, [55, 60, 64, 67]], [38, [57, 60, 62, 65]], [43, [58, 62, 65, 69]], [36, [58, 62, 64, 67]],   // Am7 Dm9 Gm9 C13
    [46, [57, 60, 62, 65]], [45, [55, 60, 64, 67]], [38, [57, 60, 62, 65]], [43, [58, 62, 65, 69]],   // Bbmaj7 Am7 Dm9 Gm9
    [46, [57, 60, 62, 65]], [44, [56, 60, 63, 67]], [43, [58, 62, 65, 69]], [36, [58, 60, 64, 67]]    // Bbmaj7 Abdim-ish Gm9 C7sus
  ];
  // Original vibraphone tune: [bar, eighth, midi, length in eighths]; a calm question-and-answer phrase.
  const TUNE = [
    [0, 2, 72, 2], [0, 4, 74, 2], [0, 6, 76, 4], [1, 4, 77, 2], [1, 6, 76, 2], [2, 0, 74, 6],
    [3, 2, 72, 2], [3, 4, 70, 2], [3, 6, 69, 4], [4, 4, 67, 2], [4, 6, 69, 2], [5, 0, 72, 6],
    [6, 2, 74, 2], [6, 4, 72, 2], [6, 6, 70, 4], [7, 4, 69, 4],
    [8, 2, 69, 2], [8, 4, 72, 2], [8, 6, 77, 4], [9, 4, 76, 2], [9, 6, 72, 2], [10, 0, 74, 6],
    [11, 2, 77, 2], [11, 4, 76, 2], [11, 6, 74, 4], [12, 4, 72, 4], [13, 2, 71, 4], [14, 0, 70, 4], [14, 4, 69, 4], [15, 0, 65, 8]
  ];

  function Music() { this.ac = null; this.on = false; this.vol = 0.42; this.level = 0.6; this.bar = 0; this.step = 0; this.next = 0; this.timer = null; this.custom = null; this.el = null; this.loop = 0; }
  Music.prototype.ctx = function (ac) {
    if (this.ac) return; this.ac = ac;
    this.out = ac.createGain(); this.out.gain.value = 0;
    const warm = ac.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 3; comp.knee.value = 12;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 20; lim.attack.value = 0.002;
    this.out.connect(warm); warm.connect(comp); comp.connect(lim); lim.connect(ac.destination);
    const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = ac.createConvolver(); this.rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = 0.35; this.rev.connect(rg); rg.connect(this.out);
    // gentle stereo tremolo for the electric piano
    this.epBus = ac.createGain(); const pan = ac.createStereoPanner ? ac.createStereoPanner() : null; const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 3.2; lg.gain.value = 0.35; lfo.connect(lg); if (pan) { lg.connect(pan.pan); this.epBus.connect(pan); pan.connect(this.out); pan.connect(this.rev); } else { this.epBus.connect(this.out); this.epBus.connect(this.rev); } lfo.start();
    this.noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  };
  // Electric piano (FM, soft tines)
  Music.prototype.ep = function (t, note, dur, v) { const a = this.ac, f = N(note), c = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain();
    c.frequency.value = f; m.frequency.value = f * 7; mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.6); m.connect(mg); mg.connect(c.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.8);
    c.connect(g); g.connect(this.epBus); [c, m].forEach(o => { o.start(t); o.stop(t + dur + 0.9); }); };
  // Vibraphone: sine bars with a slow motor vibrato
  Music.prototype.vibe = function (t, note, dur, v) { const a = this.ac, f = N(note), g = a.createGain(), trem = a.createOscillator(), tg = a.createGain();
    trem.frequency.value = 5; tg.gain.value = v * 0.25; trem.connect(tg); tg.connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(v * 0.4, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.4);
    for (const [mul, amp] of [[1, 1], [4, 0.12], [10, 0.03]]) { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = f * mul; og.gain.value = amp; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 1.5); }
    g.connect(this.out); g.connect(this.rev); trem.start(t); trem.stop(t + dur + 1.5); };
  // Soft round bass
  Music.prototype.bass = function (t, note, dur, v) { const a = this.ac, o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'triangle'; o.frequency.value = N(note); o2.frequency.value = N(note); f.type = 'lowpass'; f.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.out); [o, o2].forEach(x => { x.start(t); x.stop(t + dur + 0.2); }); };
  // Warm string pad underneath
  Music.prototype.pad = function (t, notes, dur, v) { const a = this.ac, f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 1.2); g.gain.setValueAtTime(v, t + dur - 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.8);
    f.connect(g); g.connect(this.out); g.connect(this.rev);
    notes.forEach((n, i) => [-7, 6].forEach(dt => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = dt + i; o.connect(f); o.start(t); o.stop(t + dur + 0.9); })); };
  // Brushed drums: swishy snare brush, soft felt kick, light ride
  Music.prototype.noise = function (t, dur, v, type, f, q, attack) { const a = this.ac, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noiseBuf;
    fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); };
  Music.prototype.kick = function (t, v) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.1);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.3); };

  Music.prototype.schedule = function () {
    const a = this.ac; if (!a) return; const ahead = a.currentTime + 0.25;
    while (this.next < ahead) {
      const t = this.next, st = this.step, bar = this.bar % 16; const [root, voic] = PROG[bar]; const lv = 0.7 + this.level * 0.3;
      const swing = st % 2 ? S8 * 0.12 : 0; const tt = t + swing;
      // drums: brush swirl on every beat, brush tap on 2 & 4, felt kick on 1 & 3, ride on swung eighths
      if (st % 2 === 0) this.noise(t, SPB * 0.95, 0.018 * lv, 'bandpass', 3000, 0.5, SPB * 0.4);
      if (st === 2 || st === 6) this.noise(t, 0.16, 0.06 * lv, 'bandpass', 2400, 0.9);
      if (st === 0 || st === 4) this.kick(t, 0.32 * lv);
      this.noise(tt, 0.09, (st % 2 ? 0.012 : 0.02) * lv, 'highpass', 7500, 0.6);
      // bass: gentle two-feel (root then fifth)
      if (st === 0) this.bass(t, root, SPB * 1.7, 0.3 * lv); if (st === 4) this.bass(t, root + 7, SPB * 1.6, 0.24 * lv);
      // electric piano comping: chord on the "and" of 1 and on 3
      if (st === 1 || st === 4) voic.forEach((n, k) => this.ep(tt + k * 0.012, n, SPB * (st === 4 ? 1.6 : 1.2), 0.035 * lv));
      // pad every 2 bars
      if (st === 0 && bar % 2 === 0) this.pad(t, voic, SPB * 8, 0.012 * lv);
      // vibraphone tune on alternate passes (gives the loop some breathing room)
      if (this.loop % 2 === 0) { for (const [b, e, n, l] of TUNE) if (b === bar && e === st) this.vibe(tt, n, S8 * l, 0.08 * lv); }
      else if (st === 6 && bar % 4 === 3) this.vibe(tt, voic[3] + 12, S8 * 2, 0.05 * lv);
      this.next += S8; this.step++; if (this.step >= 8) { this.step = 0; this.bar++; if (this.bar % 16 === 0) this.loop++; }
    }
  };
  Music.prototype.start = function (ac) {
    if (this.custom) return this.playCustom();
    this.ctx(ac); if (this.on) return; this.on = true; if (this.ac.state === 'suspended') this.ac.resume();
    this.next = this.ac.currentTime + 0.1; this.step = 0; this.bar = 0; this.loop = 0;
    this.out.gain.cancelScheduledValues(this.ac.currentTime); this.out.gain.setTargetAtTime(this.vol, this.ac.currentTime, 0.8);
    clearInterval(this.timer); this.timer = setInterval(() => this.schedule(), 60);
  };
  Music.prototype.stop = function () { this.on = false; clearInterval(this.timer); this.timer = null; if (this.ac) this.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.2); if (this.el) this.el.pause(); };
  Music.prototype.setLevel = function (x) { this.level = x; if (this.el) this.el.volume = Math.min(1, this.vol * 1.6 * (0.7 + x * 0.3)); };
  // ---- the player's own track (stays on their device) ----
  const DBN = 'footybridge-music';
  function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  Music.prototype.loadSaved = async function () { try { const db = await idb(); const blob = await new Promise(r => { const q = db.transaction('t').objectStore('t').get('track'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
    if (blob) { this.custom = blob; this.customName = blob.name || 'Your track'; } } catch (e) { } return !!this.custom; };
  Music.prototype.setCustom = async function (file) { this.stop(); this.custom = file; this.customName = file.name; if (this.el) { URL.revokeObjectURL(this.el.src); this.el = null; }
    try { const db = await idb(); db.transaction('t', 'readwrite').objectStore('t').put(file, 'track'); } catch (e) { } };
  Music.prototype.clearCustom = async function () { this.stop(); this.custom = null; if (this.el) { URL.revokeObjectURL(this.el.src); this.el = null; } try { const db = await idb(); db.transaction('t', 'readwrite').objectStore('t').delete('track'); } catch (e) { } };
  Music.prototype.playCustom = function () { if (!this.el) { this.el = new Audio(URL.createObjectURL(this.custom)); this.el.loop = true; } this.el.volume = Math.min(1, this.vol * 1.6); this.on = true; const p = this.el.play(); if (p && p.catch) p.catch(() => { this.on = false; }); };
  root.FBMusic = new Music();
})(window);
