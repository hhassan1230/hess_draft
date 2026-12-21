/* ---------- audio ----------
   AU: a Web Audio context that starts on the first press, a master that eases in, ducks for a hitstop and mutes with the
   Sound switch; short tonal blips and filtered-noise hits for everything the alley does (Place of Sands' AU).
   BEAT: the house score, a lo-fi boom-bap the page plays itself (88 to the minute, swung sixteenths, a Rhodes-ish chord
   loop through a dull lowpass, vinyl crackle) so the alley always has a record on. It is royalty-free by construction.
   MUSIC: the slot for real records: drop files in music/ and list them in music/tracks.js; the page asks the browser
   which it can play, streams it through the same bus, and reads the beat off it for the string lights. */
import { state } from './state.js';

export const AU = {
  ctx: null, master: null, bus: null, musicBus: null, noise: null, ready: false, duckG: 1, duckT: 0, roll: null, crowdG: null,
  start() {
    if (this.ready) { if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} } return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { this.ctx = new C(); } catch (e) { return; }
    const c = this.ctx;
    /* a context made outside a tap (Bowl now tapped while the page loaded, say) starts suspended. It is resumed from the
       events that count as a tap (a touch's pointerdown does not, on iOS: its touchend and pointerup do), until it runs.
       The same for a context the phone takes away later: a call, Siri, another app's audio leave it 'interrupted' (or
       suspended) on iOS, and the sound used to stay off for the rest of the evening */
    if (c.state !== 'running') this.armWake();
    try { c.addEventListener('statechange', () => { if (c.state !== 'running' && !document.hidden) this.armWake(); }); } catch (e) {}
    this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
    const t0 = c.currentTime; this.master.gain.setValueAtTime(0.0001, t0); this.master.gain.exponentialRampToValueAtTime(state.sound ? 0.9 : 0.0001, t0 + 1.2);
    this.bus = c.createGain(); this.bus.gain.value = 1; this.bus.connect(this.master);          /* sfx */
    this.musicBus = c.createGain(); this.musicBus.gain.value = state.music ? 1 : 0; this.musicBus.connect(this.master);
    this.noise = this.buildNoise(2.2);
    /* the room: a low hum of fans and fridges, and the far rumble of other lanes */
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 0.035; s.connect(lp); lp.connect(g); g.connect(this.bus); s.start();
    /* the ball rolling: a rumble whose gain follows its speed, throbbing once a turn (the finger holes on the boards) */
    const r = c.createBufferSource(); r.buffer = this.noise; r.loop = true; r.playbackRate.value = 0.6;
    const rlp = c.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 320; rlp.Q.value = 1.2;
    const am = c.createGain(); am.gain.value = 0.75;
    const lfo = c.createOscillator(); lfo.frequency.value = 10; const lg = c.createGain(); lg.gain.value = 0.25; lfo.connect(lg); lg.connect(am.gain); lfo.start(); this.rollLFO = lfo;
    this.roll = c.createGain(); this.roll.gain.value = 0.0001; r.connect(rlp); rlp.connect(am); am.connect(this.roll); this.roll.connect(this.bus); r.start();
    this.rollSrc = r; this.rollLp = rlp;
    /* the crowd: filtered noise that swells */
    const w = c.createBufferSource(); w.buffer = this.noise; w.loop = true; w.playbackRate.value = 1.4;
    const wbp = c.createBiquadFilter(); wbp.type = 'bandpass'; wbp.frequency.value = 900; wbp.Q.value = 0.8;
    this.crowdG = c.createGain(); this.crowdG.gain.value = 0.0001; w.connect(wbp); wbp.connect(this.crowdG); this.crowdG.connect(this.bus); w.start();
    this.ready = true;
  },
  /* resume the context from the next event that counts as a tap, and keep trying until it runs */
  armWake() {
    const c = this.ctx; if (!c || this._wake) return;
    const kinds = ['touchend', 'pointerup', 'click', 'keydown'];
    const off = () => { kinds.forEach(t => window.removeEventListener(t, wake, true)); this._wake = null; };
    const wake = () => {
      if (c.state === 'running') { off(); return; }
      if (document.hidden) return;
      try { const p = c.resume(); if (p && p.then) p.then(() => { if (c.state === 'running') off(); }, () => {}); } catch (e) {}
    };
    this._wake = wake; kinds.forEach(t => window.addEventListener(t, wake, true));
  },
  buildNoise(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; d[i] = last * 3.2; }
    return b;
  },
  mute(on) { state.sound = on; if (this.master) { const g = this.master.gain; g.cancelScheduledValues(this.ctx.currentTime); g.value = on ? 0.9 : 0; } },
  setMusic(on) { state.music = on; if (this.musicBus) this.musicBus.gain.value = on ? 1 : 0; },
  duck(sec) { this.duckT = Math.max(this.duckT, sec || 0.1); },
  /* once a frame (main.js). It was called tick, and the board's tick further down has the same name in this same
     object, so the board's won: every frame played a 1.5 kHz blip (sixty a second, a faint whine under everything,
     and sixty oscillators a second for the phone to make and throw away) and the duck never ran (v0.2.46). Renamed,
     and the duck now dips the music, not the sound effects: a hit-stop's duck (FX.hitstop) had been meant for the
     room, and on the effects' bus it would have taken the crash down with it */
  frame(dt) {
    if (!this.ready) return;
    this.duckT = Math.max(0, this.duckT - dt);
    const want = this.duckT > 0 ? 0.35 : 1; let g = this.duckG + (want - this.duckG) * Math.min(1, dt * 10);
    if (Math.abs(want - g) < 1e-3) g = want;
    const moved = g !== this.duckG; this.duckG = g;
    if (this.musicBus && moved) this.musicBus.gain.value = (state.music ? 1 : 0) * g;      /* steady, it writes nothing: setMusic's own setting stands */
  },
  blip(freq, dur, type, vol, slide, at) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime + (at || 0);
    const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
  },
  hit(freq, dur, vol, type, q, rate, at) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime + (at || 0);
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rate || (0.7 + Math.random() * 0.6);
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t); s.stop(t + dur + 0.02);
  },
  /* ---- the alley's sounds ---- */
  step(speed, surf) {
    const k = Math.min(1, speed / 5);
    if (surf === 'carpet') this.hit(380 + 220 * k, 0.09, 0.028 + 0.025 * k, 'lowpass', 1.0);                     /* a thud through the pile */
    else if (surf === 'concrete' || surf === 'stone') this.hit(1300 + 600 * k, 0.05, 0.03 + 0.03 * k, 'bandpass', 2.2);   /* a slap off the slab */
    else if (surf === 'metal') { this.hit(1700, 0.08, 0.03 + 0.03 * k, 'bandpass', 3); this.blip(880, 0.09, 'triangle', 0.02, 0.8); }   /* the ball return rings */
    else this.hit(500 + 300 * k, 0.07, 0.035 + 0.03 * k, 'bandpass', 1.6);                                             /* the boards */
  },
  jump() { this.hit(1400, 0.12, 0.05, 'bandpass', 1.2); this.blip(240, 0.14, 'triangle', 0.05, 1.6); },
  land() { this.hit(220, 0.1, 0.09, 'lowpass', 1.1); },
  whoosh(k) { this.hit(900 * (k || 1), 0.22, 0.07, 'bandpass', 0.7, 1.6); },
  pop() { this.blip(660, 0.08, 'square', 0.05, 1.5); },
  select() { this.blip(880, 0.06, 'triangle', 0.05, 1.2); },
  /* the pins: maple, hollow at the neck. A tock is three modes of a wooden bar (1 : 2.76 : 5.4), each pin a little
     different, with a click on top; louder and longer with the hit. `at` schedules it a moment ahead */
  pinHit(k, at) {
    if (!this.ready) return; k = Math.min(1, k || 0.5);
    const c = this.ctx, t = c.currentTime + (at || 0), f = 540 + Math.random() * 380, v = 0.05 + 0.12 * k;
    for (const [r, a, d] of [[1, 1, 0.12], [2.76, 0.5, 0.065], [5.4, 0.28, 0.035]]) {
      const o = c.createOscillator(); o.frequency.value = f * r * (1 + (Math.random() - 0.5) * 0.05);
      const e = c.createGain(), dur = d * (0.7 + k * 0.7);
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v * a, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(e); e.connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
    }
    this.hit(2400 + 1800 * k, 0.02 + 0.025 * k, 0.05 + 0.12 * k, 'bandpass', 0.9, 1.2, at);
  },
  /* the ball into the rack: a thump, a wash of wood, and a spray of tocks over the next quarter second */
  crash(k) {
    if (!this.ready) return; k = Math.max(0.2, Math.min(1, k));
    this.hit(230, 0.18, 0.14 + 0.14 * k, 'lowpass', 1, 0.6);
    this.hit(1800, 0.3 + 0.3 * k, 0.1 + 0.16 * k, 'bandpass', 0.5, 0.9);
    const n = 4 + Math.round(7 * k);
    for (let i = 0; i < n; i++) this.pinHit(0.3 + Math.random() * 0.7 * k, 0.012 + Math.random() * (0.07 + 0.2 * k));
  },
  /* a pin landing on the deck (or dropping in the pit): wood on wood, low */
  pinThud(k, pit) { this.hit(pit ? 170 : 430, pit ? 0.13 : 0.07, (pit ? 0.05 : 0.075) * (0.4 + k), 'bandpass', 1.3, 0.7); this.blip(pit ? 85 : 180 + Math.random() * 50, 0.08, 'sine', (pit ? 0.04 : 0.05) * (0.4 + k), 0.8); },
  /* the ball meets the lane: a thud, with the boards ringing */
  ballDown(k) { this.hit(180, 0.18, 0.12 + 0.1 * (k || 0), 'lowpass', 1.2); this.blip(70, 0.2, 'sine', 0.08, 0.7); },
  gutter() { this.hit(140, 0.3, 0.14, 'lowpass', 0.8, 0.5); this.blip(55, 0.35, 'sine', 0.07, 0.8); },
  pit() { this.hit(110, 0.3, 0.1, 'lowpass', 0.9, 0.45); },
  /* into the cushion behind the deck: the ball a deep, dead thump with the rubber's slap on top; a pin a pat */
  cushion(k, isBall) {
    k = Math.max(0, Math.min(1, k || 0));
    if (isBall) { this.hit(90, 0.22, 0.1 + 0.12 * k, 'lowpass', 0.8, 0.5); this.blip(52, 0.26, 'sine', 0.07 + 0.08 * k, 0.7); this.hit(900, 0.035, 0.03 + 0.04 * k, 'bandpass', 1.1, 1.2); }
    else this.hit(260, 0.07, 0.03 + 0.05 * k, 'lowpass', 0.9, 0.8);
  },
  /* the ball coming home under the lane: a low rumble that swells and climbs as it nears the approach. One graph, kept,
     so leaving the lane (or the next ball beginning) can stop it (returnHush) */
  returnRumble(dur) {
    if (!this.ready) return; this.returnHush(); const c = this.ctx, t = c.currentTime; dur = dur || 1.2;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.45;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(70, t); f.frequency.linearRampToValueAtTime(150, t + dur);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(44, t); o.frequency.linearRampToValueAtTime(64, t + dur); const og = c.createGain(); og.gain.value = 0.5;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.11, t + dur * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    s.connect(f); f.connect(g); o.connect(og); og.connect(g); g.connect(this.bus); s.start(t); o.start(t); s.stop(t + dur + 0.1); o.stop(t + dur + 0.1);
    this._ret = { s, o, g, end: t + dur + 0.1 };
  },
  returnHush() {
    const r = this._ret; if (!r || !this.ready) return; this._ret = null;
    const t = this.ctx.currentTime; if (t >= r.end) return;
    try { r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(Math.max(0.0001, r.g.gain.value), t); r.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); r.s.stop(t + 0.1); r.o.stop(t + 0.1); } catch (e) { /* already stopped */ }
  },
  /* and up out of the hood onto the rack: the lift's clunk, the ball's knock on the rail */
  returnPop() { this.hit(210, 0.12, 0.12, 'lowpass', 1.2, 0.75); this.blip(92, 0.16, 'sine', 0.09, 0.7); this.hit(1900, 0.03, 0.035, 'bandpass', 2.2, 1.2, 0.05); this.blip(660, 0.05, 'triangle', 0.018, 0.9, 0.05); },
  /* the rumble: louder, brighter and higher as the ball goes faster */
  rollLevel(speed, dt) {
    if (!this.roll) return; const want = Math.min(0.26, speed * 0.028); const g = this.roll.gain; g.value += (want - g.value) * Math.min(1, dt * 8);
    if (speed > 0.2) { this.rollSrc.playbackRate.value = 0.42 + Math.min(1, speed / 10) * 0.42; this.rollLp.frequency.value = 180 + Math.min(1, speed / 10) * 300; this.rollLFO.frequency.value = speed / 0.68; }   /* the throb: once a turn (2πR is 0.68 m) */
  },
  /* a board: a soft wooden tick, a touch higher toward the left */
  tick(b) { this.blip(1500 + (b || 20) * 12, 0.035, 'triangle', 0.035, 0.85); },
  /* the wind-up: a low pad that rises with the pull, under a hush */
  windStart() {
    if (!this.ready || this.wind) return; const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = 110; o2.frequency.value = 165; lp.type = 'lowpass'; lp.frequency.value = 500;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.25);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.bus); o.start(t); o2.start(t);
    this.wind = { o, o2, g, lp };
  },
  windSet(power, k) { const w = this.wind; if (!w) return; const f = 110 * Math.pow(2, power * 1.0); w.o.frequency.value = f; w.o2.frequency.value = f * 1.5; w.lp.frequency.value = 400 + power * 900; w.g.gain.value = 0.02 + power * 0.035; },
  windStop() { const w = this.wind; if (!w) return; this.wind = null; const t = this.ctx.currentTime; try { w.g.gain.cancelScheduledValues(t); w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); w.o.stop(t + 0.15); w.o2.stop(t + 0.15); } catch (e) {} },
  /* the slide at the line: rental shoes squeak, sneakers scuff */
  slide(shoes) { if (shoes) { this.blip(1650, 0.08, 'sine', 0.035, 1.35); this.blip(2350, 0.06, 'sine', 0.025, 1.15, 0.045); } else this.hit(650, 0.17, 0.05, 'bandpass', 0.8, 0.5); },
  /* the pinsetter: a motor under the floor, a clunk when the bar lands, a clatter as the pins go down */
  machine(dur) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime, d = dur || 1.2;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 57;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 210;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.12); g.gain.setValueAtTime(0.045, t + d - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp); lp.connect(g); g.connect(this.bus); o.start(t); o.stop(t + d + 0.05);
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.8;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.7;
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.028, t + 0.15); g2.gain.setValueAtTime(0.028, t + d - 0.2); g2.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(bp); bp.connect(g2); g2.connect(this.bus); s.start(t); s.stop(t + d + 0.05);
  },
  clunk() { this.hit(170, 0.13, 0.12, 'lowpass', 1.2, 0.7); this.blip(68, 0.12, 'sine', 0.06, 0.8); },
  setDown() { for (let i = 0; i < 4; i++) this.pinHit(0.15 + Math.random() * 0.15, i * 0.025 + Math.random() * 0.02); },
  /* the release: the ball leaves the hand and lands on the boards */
  thunk(power) { const k = Math.min(1, power || 0.7); this.blip(62, 0.22, 'sine', 0.16 + k * 0.08, 0.6); this.hit(260, 0.12, 0.12 + k * 0.06, 'lowpass', 1.4, 0.8); this.hit(2400, 0.02, 0.03, 'highpass', 1, 1.2); },
  crowd(level, dt) { if (!this.crowdG) return; const g = this.crowdG; g.value += (Math.max(0.0001, level * 0.12) - g.value) * Math.min(1, dt * 3); },
  /* stings */
  /* placed on the audio clock (`at`), not on timers: a busy frame used to stretch an arpeggio */
  strike() { [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.22, 'triangle', 0.09, 1.0, i * 0.07)); this.blip(1318, 0.5, 'triangle', 0.1, 1.0, 0.3); },
  spare() { [587, 740, 880].forEach((f, i) => this.blip(f, 0.2, 'triangle', 0.08, 1.0, i * 0.09)); },
  sad() { [392, 370, 349, 330].forEach((f, i) => this.blip(f, 0.32, 'sawtooth', 0.045, 0.97, i * 0.26)); },
  shrug() { this.blip(300, 0.18, 'triangle', 0.06, 0.9); this.blip(260, 0.26, 'triangle', 0.05, 0.9, 0.16); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.18, 'square', 0.06, 1.0, i * 0.11)); },
  bell() { this.blip(2200, 0.5, 'sine', 0.06, 0.98); this.blip(3300, 0.35, 'sine', 0.03, 0.98); },
  /* the balls' tricks (v0.2.57): a sting when focus is spent on one, and the sound of its moment on the lane */
  trick(id) {
    if (id === 'opinions') { this.blip(196, 0.36, 'triangle', 0.07, 0.9); this.blip(185, 0.32, 'triangle', 0.05, 1.06, 0.13); }
    else if (id === 'sidepocket') { this.hit(3200, 0.07, 0.05, 'bandpass', 2, 1.5); this.blip(1900, 0.05, 'square', 0.05, 1.0, 0.12); this.blip(2150, 0.05, 'square', 0.05, 1.0, 0.18); }
    else if (id === 'swat') { this.blip(700, 0.12, 'sawtooth', 0.04, 1.5); this.blip(1050, 0.2, 'triangle', 0.05, 0.7, 0.1); }
    else if (id === 'bumpers') { this.blip(1320, 0.12, 'square', 0.05, 1.0); this.blip(1760, 0.18, 'square', 0.05, 1.0, 0.1); }
    else if (id === 'express') this.chime();
    else if (id === 'astral') { this.blip(523, 0.7, 'sine', 0.05, 2.0); this.blip(784, 0.7, 'sine', 0.04, 2.0, 0.06); }
  },
  boing() { this.blip(220, 0.28, 'sine', 0.1, 2.2); this.hit(900, 0.06, 0.05, 'bandpass', 1.5, 1.2); },
  swat() { this.hit(2400, 0.13, 0.07, 'bandpass', 1.0, 0.5); this.blip(900, 0.1, 'triangle', 0.05, 1.6, 0.02); },
  clack() { this.hit(2600, 0.04, 0.13, 'bandpass', 2.5, 1.0); this.blip(1500, 0.03, 'square', 0.04, 1.0); },
  steer() { this.blip(330, 0.42, 'triangle', 0.05, 1.3); },
  horn() { this.blip(277, 0.5, 'sawtooth', 0.045, 1.0); this.blip(349, 0.5, 'sawtooth', 0.035, 1.0); },
  shimmer() { [1046, 1318, 1568].forEach((f, i) => this.blip(f, 0.7, 'sine', 0.035, 0.6, i * 0.06)); },
  /* a ball set down on the rack and another picked up */
  ballSwap() { this.hit(260, 0.09, 0.09, 'lowpass', 1.1, 0.8); this.blip(120, 0.12, 'sine', 0.06, 0.8, 0.07); this.blip(880, 0.05, 'triangle', 0.035, 1.2, 0.1); },
  /* the first touch of the deck: a wood thump under the clack */
  thump(k) { k = Math.min(1, k || 0.6); this.hit(150, 0.16, 0.16 + 0.12 * k, 'lowpass', 1.1, 0.6); this.blip(48, 0.22, 'sine', 0.1 + 0.08 * k, 0.7); },
  /* the room, disappointed: a crowd 'aww' that falls */
  groan() {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1.1;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(320, t + 1.1);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    s.connect(bp); bp.connect(g); g.connect(this.bus); s.start(t); s.stop(t + 1.3);
  },
  /* the pinsetter: a bar coming down, a rack set on the deck */
  sweep() { this.hit(420, 0.35, 0.06, 'bandpass', 0.9, 0.7); },
  /* a short rewind whirr for the replay */
  rewind() { this.blip(300, 0.35, 'sawtooth', 0.03, 3.2); this.hit(2600, 0.3, 0.04, 'bandpass', 1.5, 2.2); },
  coin() { this.blip(1200, 0.08, 'square', 0.06, 1.0); this.blip(1600, 0.2, 'square', 0.06, 1.0, 0.07); },
  /* ---- the room is never empty: now and then, far off ---- */
  /* another lane's crash, muffled by the room: a low thump and a few tocks through a wall */
  farCrash(k) {
    if (!this.ready) return; k = 0.5 + 0.5 * (k == null ? Math.random() : k);
    this.hit(240, 0.32, 0.045 * k, 'lowpass', 0.8, 0.5);
    const n = 2 + Math.round(3 * k); for (let i = 0; i < n; i++) this.hit(700 + Math.random() * 500, 0.05, 0.014 * k, 'bandpass', 1.4, 1.1, 0.04 + i * 0.07 + Math.random() * 0.05);
  },
  /* a car going by on the street: a wash of road noise that comes from one side, swells and goes off to the other */
  carBy(dir, d) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime; dir = dir || (Math.random() < 0.5 ? -1 : 1); d = d || 2.6 + Math.random() * 1.4;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.9;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.6; bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(900, t + d * 0.45); bp.frequency.exponentialRampToValueAtTime(260, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.055, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let pan = null; try { if (c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.setValueAtTime(-dir, t); pan.pan.linearRampToValueAtTime(dir, t + d); } } catch (e) { pan = null; }
    s.connect(bp); bp.connect(g); if (pan) { g.connect(pan); pan.connect(this.bus); } else g.connect(this.bus);
    s.start(t); s.stop(t + d + 0.1);
  },
  /* ---- the A train (ride/ride.js) ---- */
  /* shoes on steel stairs: a run of quick metallic clicks */
  steelSteps(n, at) { for (let i = 0; i < (n || 3); i++) { const t = (at || 0) + i * 0.19 + Math.random() * 0.03; this.hit(1900 + Math.random() * 600, 0.05, 0.045, 'bandpass', 2.4, 1.3, t); this.blip(620 + Math.random() * 80, 0.06, 'triangle', 0.018, 0.9, t); } },
  /* a MetroCard through the reader: a short rising hiss, and the reader's note */
  swipe() { this.hit(2600, 0.16, 0.05, 'bandpass', 1.2, 2.4); this.blip(1800, 0.09, 'sine', 0.035, 1.25, 0.14); },
  /* the turnstile: GO, then the clack of the arms going round */
  turnstile() { this.blip(1560, 0.07, 'square', 0.04, 1.0); this.hit(900, 0.08, 0.12, 'lowpass', 1.2, 0.8, 0.06); this.hit(3000, 0.03, 0.06, 'bandpass', 1.5, 1.2, 0.07); this.blip(210, 0.1, 'sine', 0.06, 0.8, 0.07); },
  /* the two-note chime before the doors */
  chime(at) { at = at || 0; this.blip(740, 0.42, 'sine', 0.055, 1.0, at); this.blip(1480, 0.42, 'sine', 0.012, 1.0, at); this.blip(587, 0.6, 'sine', 0.055, 1.0, at + 0.34); this.blip(1174, 0.6, 'sine', 0.01, 1.0, at + 0.34); },
  /* the doors moving: a slide of air; shut: a soft thump and the lock */
  doorsMove() { this.hit(700, 1.5, 0.028, 'bandpass', 0.6, 0.6); },
  doorsShut() { this.hit(240, 0.14, 0.1, 'lowpass', 1.1, 0.7); this.hit(2200, 0.04, 0.05, 'bandpass', 2, 1.2, 0.08); },
  /* the conductor through the PA: syllables nobody can make out */
  conductor(at) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime + (at || 0);
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1.0;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6; for (let i = 0; i < 7; i++) bp.frequency.setValueAtTime(700 + ((i * 37) % 5) * 140, t + i * 0.17);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.06, t + 0.01); g.gain.setValueAtTime(0.06, t + 1.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 5.5; const lg = c.createGain(); lg.gain.value = 0.05; lfo.connect(lg); lg.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(this.bus); s.start(t); s.stop(t + 1.4); lfo.start(t); lfo.stop(t + 1.4);
  },
  /* a platform: the hum of a train waiting; out in the open, gulls */
  platform(under) { this.hit(140, 2.2, 0.03, 'lowpass', 0.8, 0.5); if (!under) this.gulls(); },
  gulls() { for (let i = 0; i < 3; i++) { const t = i * 0.45 + Math.random() * 0.3; this.blip(1500 + Math.random() * 500, 0.22, 'sawtooth', 0.012, 0.72, t); this.blip(1900, 0.12, 'sine', 0.008, 0.8, t + 0.1); } },
  /* a train leaving: a wind that rises and goes off to one side, the wheels picking up */
  trainOut(dir) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime, d = 2.6;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.8;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(1400, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let pan = null; try { if (c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.setValueAtTime(0, t); pan.pan.linearRampToValueAtTime(dir || 1, t + d); } } catch (e) { pan = null; }
    s.connect(bp); bp.connect(g); if (pan) { g.connect(pan); pan.connect(this.bus); } else g.connect(this.bus); s.start(t); s.stop(t + d + 0.1);
    for (let i = 0; i < 6; i++) this.hit(400, 0.08, 0.05, 'lowpass', 1, 0.7, 0.3 + i * i * 0.08);
  },
  /* arriving: a long squeal of brakes that drops, a thump as it stops */
  brakes() {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(900, t + 1.4);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 8; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(1000, t + 1.4);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(f); f.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 1.6);
    this.hit(300, 1.2, 0.05, 'lowpass', 0.8, 0.6); this.hit(180, 0.2, 0.08, 'lowpass', 1, 0.5, 1.3);
  },
  /* the rails under a running car: a rumble at the level the ride sets, and a clack a tie */
  rails(v) {
    if (!this.ready) return;
    if (!this.railG) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.5; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; this.railG = c.createGain(); this.railG.gain.value = 0.0001; s.connect(lp); lp.connect(this.railG); this.railG.connect(this.bus); s.start(); }
    const g = this.railG.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(Math.max(0.0001, v * 0.06), t + 0.6);
  },
  railClack(k) { k = k || 0.5; this.hit(1100 + Math.random() * 300, 0.04, 0.05 * k, 'bandpass', 1.6, 1.1); this.hit(1300, 0.04, 0.04 * k, 'bandpass', 1.6, 1.1, 0.09); this.blip(90, 0.06, 'sine', 0.03 * k, 0.8); },
  /* a pigeon landing: three flaps */
  pigeon(at) { for (let i = 0; i < 3; i++) this.hit(900, 0.06, 0.03, 'bandpass', 1.0, 0.9, (at || 0) + i * 0.11); },
  sadBlip() { this.blip(330, 0.3, 'triangle', 0.05, 0.85); this.blip(262, 0.4, 'triangle', 0.05, 0.9, 0.28); },
  /* the map's dots: a click each, two notes on the last */
  mapTick(last) { this.blip(last ? 1320 : 1760, last ? 0.18 : 0.04, 'square', last ? 0.05 : 0.035, 1.0); if (last) this.blip(1980, 0.22, 'square', 0.035, 1.0, 0.06); },
  /* a cut: a breath of air, so a hard cut lands on something */
  cut() { this.hit(1800, 0.05, 0.03, 'highpass', 1, 1.4); },
  /* up on the street at the Junction: a horn far off */
  streetArrive() { this.blip(392, 0.35, 'sawtooth', 0.012, 1.0, 0.8); this.blip(494, 0.35, 'sawtooth', 0.01, 1.0, 0.8); },
  /* the J going over on the el: a rumble that comes from one side with a clatter on it and goes off to the other */
  elTrain(dir, d) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime; dir = dir || 1; d = d || 10;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.45;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + d * 0.4); g.gain.setValueAtTime(0.07, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let pan = null; try { if (c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.setValueAtTime(-dir, t); pan.pan.linearRampToValueAtTime(dir, t + d); } } catch (e) { pan = null; }
    s.connect(lp); lp.connect(g); if (pan) { g.connect(pan); pan.connect(this.bus); } else g.connect(this.bus); s.start(t); s.stop(t + d + 0.1);
    const n = Math.floor(d / 0.55); for (let i = 0; i < n; i++) { const k = Math.sin(Math.PI * (i / n)); this.hit(1000 + Math.random() * 300, 0.04, 0.035 * k, 'bandpass', 1.6, 1.1, i * 0.55 + Math.random() * 0.03); }
  },
  rideStop() { if (this.railG) { const g = this.railG.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(0.0001, t + 0.3); } },
};

/* ---------- BEAT: the house score ----------
   A scheduler with a lookahead (notes are placed a hundred milliseconds ahead on the audio clock, from a timer that
   survives a busy frame), so the groove never stutters with the picture. */
export const BEAT = {
  on: false, bpm: 88, swing: 0.1, step: 0, nextT: 0, timer: 0, bus: null, bar: 0, lastSt: -1, startT: 0, held: false, ride: false,
  CHORDS: [[65.41, 'maj7'], [82.41, 'min7'], [73.42, 'min7'], [98.0, '7']],      /* F∆7  Em7  Dm7  G7 : two bars each, a lo-fi staple */
  start() {
    if (this.on || !AU.ready) return;
    const c = AU.ctx; this.bus = c.createGain(); this.bus.gain.value = 0.55; this.bus.connect(AU.musicBus);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 2600; this.lp.Q.value = 0.6; this.lp.connect(this.bus);
    /* vinyl crackle, always under it */
    const s = c.createBufferSource(); s.buffer = AU.noise; s.loop = true; s.playbackRate.value = 2.2;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    this.crackle = c.createGain(); this.crackle.gain.value = 0.012; s.connect(hp); hp.connect(this.crackle); this.crackle.connect(this.bus); s.start();
    this.on = true; this.step = 0; this.nextT = c.currentTime + 0.1; this.startT = this.nextT;
    this.timer = setInterval(() => this.pump(), 25);
  },
  stop() { if (this.timer) clearInterval(this.timer); this.timer = 0; this.on = false; },
  hold(h) { this.held = h; if (this.bus) this.bus.gain.value = h ? 0.0001 : 0.55; },
  pump() {
    if (!this.on || this.held) { if (this.on) this.nextT = AU.ctx.currentTime + 0.1; return; }
    const c = AU.ctx, s16 = 60 / this.bpm / 4;
    while (this.nextT < c.currentTime + 0.14) {
      const st = this.step % 16, bar = Math.floor(this.step / 16);
      const t = this.nextT + ((st % 2) ? s16 * this.swing : 0);
      this.play(st, bar, t);
      this.step++; this.nextT += s16;
    }
  },
  play(st, bar, t) {
    const c = AU.ctx;
    /* drums: kick on the one, the and-of-two and the four-and; snare on two and four, laid back */
    if (st === 0 || st === 6 || st === 10 || (st === 14 && bar % 2 === 1)) this.kick(t);
    if (st === 4 || st === 12) this.snare(t + 0.012);
    if (st % 2 === 0) this.hat(t, st % 4 === 2 ? 0.5 : 0.9);
    if (st === 7 || st === 15) this.hat(t, 0.35, true);
    /* on the A: the wheels over the track joints, two to a bar, in the groove (the ride's own cue, until a record is cut) */
    if (this.ride && (st === 0 || st === 1 || st === 8 || st === 9)) this.clack(t, st % 8 ? 0.6 : 1);
    /* chords: a stab on the one and the and-of-three, two bars a chord */
    const ch = this.CHORDS[Math.floor(bar / 2) % this.CHORDS.length];
    if (st === 0 || st === 10) this.chord(t, ch[0], ch[1], st === 0 ? 0.9 : 0.6);
    /* bass: the root on the one, the fifth on the and-of-three */
    if (st === 0) this.bass(t, ch[0] / 2, 0.42); if (st === 8) this.bass(t, ch[0] / 2 * 1.5, 0.3); if (st === 11 && bar % 2 === 1) this.bass(t, ch[0] / 2 * 1.335, 0.25);
    if (st === 0) this.beatAt(bar, t);
  },
  beatAt(bar, t) { this.bar = bar; this.barT = t; },
  kick(t) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g); g.connect(this.lp); o.start(t); o.stop(t + 0.3);
  },
  snare(t) {
    const c = AU.ctx, s = c.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = 1.9;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.9;
    const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    s.connect(bp); bp.connect(g); g.connect(this.lp); s.start(t); s.stop(t + 0.2);
    const o = c.createOscillator(), g2 = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(196, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(g2); g2.connect(this.lp); o.start(t); o.stop(t + 0.12);
  },
  clack(t, v) {
    const c = AU.ctx, s = c.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = 1.1;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 1.4;
    const g = c.createGain(); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(bp); bp.connect(g); g.connect(this.lp); s.start(t); s.stop(t + 0.08);
  },
  hat(t, v, open) {
    const c = AU.ctx, s = c.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = 3.4;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
    const g = c.createGain(); g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.18 : 0.045));
    s.connect(hp); hp.connect(g); g.connect(this.lp); s.start(t); s.stop(t + 0.2);
  },
  chord(t, root, kind, v) {
    const c = AU.ctx, iv = kind === 'maj7' ? [0, 4, 7, 11] : kind === 'min7' ? [0, 3, 7, 10] : [0, 4, 7, 10];
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.Q.value = 0.8; lp.connect(this.lp);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.03 * v, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); g.connect(lp);
    const wow = c.createOscillator(); wow.frequency.value = 0.6; const wg = c.createGain(); wg.gain.value = 2.2; wow.connect(wg); wow.start(t); wow.stop(t + 1.6);
    for (const i of iv) {
      const f = root * 2 * Math.pow(2, i / 12);
      for (const det of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; wg.connect(o.detune); o.connect(g); o.start(t); o.stop(t + 1.6); }
    }
  },
  bass(t, f, dur) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.lp); o.start(t); o.stop(t + dur + 0.02);
  },
  /* where the groove is, in eighths of a four-bar phrase (0..32), for the lights */
  phase() { if (!this.on || this.held) return -1; const c = AU.ctx; const e8 = 60 / this.bpm / 2; return (((c.currentTime - this.startT) / e8) % 32 + 32) % 32; },
  setLevel(v) { if (this.bus && !this.held) this.bus.gain.value = v; },
  /* the beat's top end: the front door's menu closes it down to a thump through the doors and opens it as they open */
  tone(f) { if (!this.lp || Math.abs(f - (this.toneF || 2600)) < 20) return; this.toneF = f; try { this.lp.frequency.setTargetAtTime(f, AU.ctx.currentTime, 0.08); } catch (e) { this.lp.frequency.value = f; } },
};

/* ---------- MUSIC: the slot for real records ---------- */
export const MUSIC = {
  el: null, node: null, gain: null, lp: null, list: [], i: 0, live: false, failed: false, duck: 1, lpf: 20000, LEVEL: 0.7, _wg: null, hold: false,
  tracks() { const t = (window.BK_TRACKS || []).filter(x => x && (x.file || x.files)); return t; },
  order(files) {
    let ogg = ''; try { ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) {}
    const f = [].concat(files); if (!ogg) f.sort((a, b) => (/\.ogg$/i.test(a) ? 1 : 0) - (/\.ogg$/i.test(b) ? 1 : 0)); return f;
  },
  start() {
    if (this.el || this.failed || !AU.ready) return;
    this.list = this.tracks(); if (!this.list.length) { this.failed = true; return; }
    const c = AU.ctx; let el;
    try {
      el = new Audio(); el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', '');
      this.node = c.createMediaElementSource(el);
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000;
      this.gain = c.createGain(); this.gain.gain.value = this.LEVEL;
      this.node.connect(this.lp); this.lp.connect(this.gain); this.gain.connect(AU.musicBus);
    } catch (e) { this.failed = true; return; }
    this.el = el; this.i = 0; this.live = true; BEAT.hold(true);
    el.addEventListener('error', () => { this.tried++; if (this.tried >= this.files.length) this.next(true); else this.load(); });
    this.play(0);
  },
  play(i) {
    const tr = this.list[i % this.list.length]; this.i = i % this.list.length; this.cur = tr;
    this.files = this.order(tr.files || tr.file); this.tried = 0; this.load();
  },
  load() { if (!this.el) return; this.el.src = this.files[this.tried]; this.sync(); },
  next(auto) { if (!this.list.length) return; if (auto && this.i + 1 >= this.list.length && this.tried >= this.files.length) { this.fail(); return; } this.play(this.i + 1); },
  fail() { this.failed = true; this.live = false; const el = this.el; this.el = null; if (el) { try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) {} } BEAT.hold(false); },
  want() { return !!(this.el && !this.failed && state.music && state.sound && !document.hidden && !this.hold); },   /* hold: parked behind a host's curtain */
  sync() {
    const el = this.el; if (!el || this.failed) return;
    if (this.want()) { if (el.paused) { let p = null; try { p = el.play(); } catch (e) {} if (p && p.catch) p.catch((err) => { if (err && err.name === 'NotAllowedError') this.waitGesture(); }); } }
    else if (!el.paused) { try { el.pause(); } catch (e) {} }
  },
  waitGesture() {
    if (this._wg) return; const kinds = ['pointerdown', 'keydown', 'touchend'];
    this._wg = () => { kinds.forEach(t => window.removeEventListener(t, this._wg, true)); this._wg = null; this.sync(); };
    kinds.forEach(t => window.addEventListener(t, this._wg, true));
  },
  tick(dt, d, f) {
    if (!this.gain || this.failed) return;
    const k = Math.min(1, dt * 2.4); this.duck += ((d || 1) - this.duck) * k;
    this.lpf = Math.exp(Math.log(this.lpf) + (Math.log(f || 20000) - Math.log(this.lpf)) * k);
    this.gain.gain.value = this.LEVEL * this.duck; this.lp.frequency.value = this.lpf;
  },
  phase() { const e = this.el; if (!e || this.failed || e.paused || e.readyState < 2 || !this.cur) return -1; const bpm = this.cur.bpm || 90, off = this.cur.beat0 || 0; return (((e.currentTime - off) / (30 / bpm)) % 32 + 32) % 32; },
  title() { return this.cur ? (this.cur.title + (this.cur.by ? ' · ' + this.cur.by : '')) : 'House beat'; },
};
