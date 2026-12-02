/* ---------- the cartoon's sound effects ----------
   The old shorts' kit, built from oscillators and the noise buffer audio.js already keeps: a horn for a take,
   woodblock feet, a slide whistle for every fall, a very small bonk from very far down. Everything goes through one
   gain per cartoon, so a skip hushes all of it at once. */
import { AU } from '../core/audio.js';

export function makeSfx() {
  if (!AU.ready || !AU.ctx || !AU.bus) return null;
  const c = AU.ctx, out = c.createGain(); out.gain.value = 1; out.connect(AU.bus);
  const nodes = [];
  const keep = (n) => { nodes.push(n); if (nodes.length > 80) nodes.shift(); return n; };
  /* a tone: type, start and end frequency (exponential glide), length, level, vibrato [rate, depth] */
  const tone = (type, f0, f1, dur, vol, at, vib) => {
    const t = c.currentTime + (at || 0), o = keep(c.createOscillator()), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vib) { const l = keep(c.createOscillator()), lg = c.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2));
    g.gain.setValueAtTime(vol, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03);
  };
  /* filtered noise: filter type and frequency (with an optional sweep to f1), q, length, level */
  const hiss = (type, f0, f1, q, dur, vol, at, rate) => {
    if (!AU.noise) return;
    const t = c.currentTime + (at || 0), s = keep(c.createBufferSource()), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = AU.noise; s.playbackRate.value = rate || 1; f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * Math.max(0, 2.1 - dur)); s.stop(t + dur + 0.03);
  };
  const knock = (f, vol, at) => { hiss('bandpass', f, f, 7, 0.05, vol, at, 1.2); tone('sine', f * 0.5, f * 0.45, 0.05, vol * 0.5, at); };
  return {
    kill() {
      const t = c.currentTime;
      try { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); } catch (e) {}
      setTimeout(() => { for (const n of nodes) { try { n.stop(); } catch (e) {} } try { out.disconnect(); } catch (e) {} }, 120);
    },
    /* a recorded sound (a rendered clip's, clip.js), from offset seconds into it */
    play(buf, offset) {
      if (!buf) return null;
      try { const s = keep(c.createBufferSource()); s.buffer = buf; s.connect(out); s.start(c.currentTime, Math.max(0, Math.min(buf.duration - 0.01, offset || 0))); return s; } catch (e) { return null; }
    },
    /* the ball on its way: a low roll that grows */
    rumble(d) { const t = c.currentTime, s = keep(c.createBufferSource()), f = c.createBiquadFilter(), g = c.createGain(); if (!AU.noise) return; s.buffer = AU.noise; s.loop = true; s.playbackRate.value = 0.55; f.type = 'lowpass'; f.frequency.value = 170; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + d * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.1); tone('sine', 42, 60, d, 0.08); },
    /* the take: a horn, up and back down */
    take() { tone('sawtooth', 250, 400, 0.13, 0.05); tone('square', 252, 398, 0.13, 0.025); tone('sawtooth', 400, 230, 0.24, 0.05, 0.15); tone('square', 398, 232, 0.24, 0.025, 0.15); hiss('bandpass', 1400, 2600, 2, 0.1, 0.03); },
    /* the hit: a crack, the wood, the floor */
    crash() { hiss('lowpass', 5000, 900, 0.7, 0.55, 0.32); tone('sine', 110, 38, 0.32, 0.3); for (let i = 0; i < 9; i++) knock(700 + Math.random() * 1300, 0.07 + Math.random() * 0.05, 0.02 + i * 0.03 + Math.random() * 0.03); },
    whoosh() { hiss('bandpass', 500, 2600, 1.1, 0.32, 0.12); },
    /* feet running on air, on a woodblock */
    legs(d) { const n = Math.floor(d * 16); for (let i = 0; i < n; i++) knock(i % 2 ? 1500 : 1900, 0.05 * (1 - i / (n + 2)), i / 16); },
    blink() { tone('sine', 2500, 2400, 0.04, 0.03); },
    /* a sign out of nowhere */
    fwip() { hiss('bandpass', 700, 3800, 1.3, 0.13, 0.09); tone('triangle', 420, 1250, 0.1, 0.035); },
    gulp() { tone('sine', 250, 105, 0.13, 0.13); tone('sine', 120, 240, 0.08, 0.08, 0.13); },
    /* the fall */
    slide(d) { tone('sine', 1500, 240, d, 0.085, 0, [7, 22]); tone('triangle', 3000, 480, d, 0.012, 0, [7, 40]); hiss('highpass', 3500, 3500, 0.5, d, 0.006); },
    /* a very long way down: small */
    bonk() { tone('sine', 560, 390, 0.1, 0.05); knock(900, 0.03, 0.005); },
    poof() { hiss('highpass', 1600, 1600, 0.6, 0.2, 0.025); },
    /* paper on the way back up */
    flutter(d) { if (!AU.noise) return; const t = c.currentTime, s = keep(c.createBufferSource()), f = c.createBiquadFilter(), g = c.createGain(), l = keep(c.createOscillator()), lg = c.createGain(); s.buffer = AU.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2900; f.Q.value = 1.3; g.gain.value = 0.02; l.type = 'square'; l.frequency.value = 13; lg.gain.value = 0.02; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(out); s.start(t); l.start(t); s.stop(t + d); l.stop(t + d); },
    /* the title card: four notes on a xylophone */
    sting() { [784, 988, 1175].forEach((f, i) => { tone('triangle', f, f, 0.16, 0.06, i * 0.075); tone('sine', f * 2, f * 2, 0.08, 0.02, i * 0.075); }); tone('triangle', 1568, 1568, 0.42, 0.07, 0.26); tone('sine', 784, 784, 0.42, 0.03, 0.26); },
    /* into a pipe */
    bloop() { tone('sine', 520, 110, 0.18, 0.12); tone('sine', 900, 300, 0.07, 0.03, 0.12); hiss('lowpass', 900, 300, 1, 0.2, 0.05, 0.05); },
    /* something in the dark, not happy */
    growl(d) { tone('sawtooth', 62, 50, d, 0.06, 0, [11, 6]); hiss('lowpass', 260, 180, 1, d, 0.08, 0, 0.5); },
    /* the comic bonk: wood, then a spring */
    bonkBig() { knock(620, 0.16); knock(420, 0.1, 0.012); tone('sine', 330, 300, 0.55, 0.09, 0.02, [19, 60]); tone('triangle', 660, 600, 0.3, 0.025, 0.02, [19, 90]); },
    /* stars going round a head */
    twinkle(d) { const n = Math.floor(d * 7); for (let i = 0; i < n; i++) tone('sine', i % 2 ? 2350 : 1980, null, 0.09, 0.03, i / 7); },
    /* a pin popping into place */
    pip(i) { tone('triangle', 700 + (i || 0) * 140, 900 + (i || 0) * 140, 0.06, 0.04); },
    /* brakes */
    screech() { hiss('bandpass', 3100, 2400, 7, 0.42, 0.07); tone('sawtooth', 1500, 1150, 0.42, 0.018, 0, [28, 40]); },
    squeak() { tone('sine', 1300, 1900, 0.09, 0.05); tone('sine', 1900, 1500, 0.08, 0.04, 0.09); },
    /* a rubber stamp on a counter */
    stamp() { tone('sine', 120, 50, 0.16, 0.25); hiss('lowpass', 1600, 400, 0.7, 0.12, 0.2); knock(260, 0.12, 0.005); },
    ding() { tone('sine', 1760, 1760, 0.5, 0.06); tone('sine', 3520, 3520, 0.3, 0.015); },
    /* the sea: a swell that comes and goes */
    surf(d) { if (!AU.noise) return; const t = c.currentTime, s = keep(c.createBufferSource()), f = c.createBiquadFilter(), g = c.createGain(), l = keep(c.createOscillator()), lg = c.createGain(); s.buffer = AU.noise; s.loop = true; s.playbackRate.value = 0.7; f.type = 'lowpass'; f.frequency.value = 650; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.4); g.gain.setValueAtTime(0.05, t + d - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d); l.frequency.value = 0.35; lg.gain.value = 0.035; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(out); s.start(t); l.start(t); s.stop(t + d + 0.05); l.stop(t + d + 0.05); },
    /* a cork */
    pop() { tone('sine', 900, 380, 0.07, 0.1); hiss('bandpass', 2500, 1200, 2, 0.05, 0.05); },
    /* a gull, somewhere, laughing */
    gull() { [0, 0.16, 0.3].forEach((a, i) => tone('sawtooth', 1500 - i * 80, 1050 - i * 60, 0.13, 0.018, a, [30, 40])); },
    /* a raspberry, right at the glass */
    raspberry(d) { tone('sawtooth', 118, 104, d, 0.07, 0, [31, 26]); tone('sawtooth', 236, 200, d, 0.025, 0, [29, 40]); hiss('bandpass', 1100, 800, 1.4, d, 0.05, 0, 0.8); },
    /* nyah nyah nyah-nyah nyah, on a kazoo */
    nyah() { [[784, 0, 0.17], [659, 0.19, 0.17], [880, 0.38, 0.11], [784, 0.5, 0.15], [659, 0.67, 0.26]].forEach(([f, a, d]) => { tone('sawtooth', f, f * 0.99, d, 0.022, a, [6, 9]); tone('square', f * 1.004, f, d, 0.01, a); }); },
    /* the Machine: a steel clunk, then its motor */
    clank() { knock(300, 0.2); knock(190, 0.14, 0.02); tone('square', 170, 110, 0.14, 0.05); hiss('bandpass', 2600, 1700, 5, 0.22, 0.07); },
    winch(d) { tone('sawtooth', 70, 140, d, 0.04, 0, [24, 6]); hiss('lowpass', 600, 1200, 1, d, 0.04); },
    /* from the pit: a groan */
    groan(d) { tone('sawtooth', 150, 96, d, 0.05, 0, [5, 7]); tone('triangle', 300, 190, d, 0.025, 0, [5, 9]); hiss('lowpass', 500, 300, 1, d, 0.025); },
    /* a pencil, going at it */
    scribble(d) { const n = Math.floor(d * 16); for (let i = 0; i < n; i++) hiss('bandpass', 2800 + (i % 3) * 500, 3400, 2.5, 0.05, 0.035, i / 16); },
    /* one bite out of a pin, like an apple */
    crunch() { hiss('lowpass', 5200, 1300, 0.7, 0.2, 0.3); for (let i = 0; i < 6; i++) knock(900 + Math.random() * 1400, 0.06, i * 0.018); tone('sine', 180, 90, 0.1, 0.12); },
    chew(d) { const n = Math.floor(d * 7); for (let i = 0; i < n; i++) { hiss('bandpass', 1300, 800, 1.6, 0.08, 0.06, i / 7); tone('sine', 150, 115, 0.06, 0.05, i / 7); } },
    /* a ghost going by: oooOOOooo */
    oooo(d) { tone('sine', 400, 660, d * 0.5, 0.05, 0, [5, 16]); tone('sine', 660, 340, d * 0.5, 0.05, d * 0.5, [5, 16]); tone('triangle', 800, 1300, d * 0.5, 0.012, 0, [5, 30]); },
    /* teeth, chattering, all of them */
    chatter(d) { const n = Math.floor(d * 18); for (let i = 0; i < n; i++) knock(2300 + (i % 3) * 260, 0.022 * (1 - i / (n + 4)), i / 18); },
    /* the machine's own fanfare: a MIDI arpeggio, a synth-brass chord, a cymbal swelling backwards */
    factory() {
      [523, 659, 784, 1047].forEach((f, i) => { tone('square', f, f, 0.08, 0.028, i * 0.055); tone('sawtooth', f / 2, f / 2, 0.08, 0.018, i * 0.055); });
      [523, 659, 784, 1047].forEach((f) => { tone('sawtooth', f, f * 1.003, 0.6, 0.022, 0.24, [5.5, 5]); tone('square', f / 2, f / 2, 0.6, 0.012, 0.24); });
      hiss('highpass', 1500, 9000, 0.6, 0.3, 0.03, 0);
    },
    /* the film jumping the gate */
    slip() { hiss('bandpass', 2600, 500, 1.4, 0.16, 0.08); knock(180, 0.12, 0.05); knock(140, 0.09, 0.11); },
    /* a slate, snapped */
    clap() { hiss('highpass', 2500, 2500, 0.8, 0.06, 0.25); knock(900, 0.14); tone('sine', 220, 90, 0.08, 0.1); },
    /* an express coming through: a roar that grows and goes, the wheels on the joints, a horn */
    train(d) {
      if (!AU.noise) return; const t = c.currentTime, s = keep(c.createBufferSource()), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = AU.noise; s.loop = true; s.playbackRate.value = 0.8; f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2200, t + d * 0.55); f.frequency.linearRampToValueAtTime(500, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.05);
      for (let i = 0; i < 10; i++) knock(260 + (i % 2) * 40, 0.09, d * 0.3 + i * 0.045);
      tone('sawtooth', 311, 300, 0.42, 0.04, d * 0.18); tone('sawtooth', 370, 356, 0.42, 0.035, d * 0.18);
    },
    /* newspapers */
    rustle(d) { const n = Math.floor((d || 0.3) * 14); for (let i = 0; i < n; i++) hiss('bandpass', 2200 + (i % 3) * 700, 1600, 1.2, 0.05, 0.045, i / 14); },
    /* the platform's loudspeaker: something about a train, nobody knows what */
    pa(d) {
      const n = Math.floor(d * 7);
      for (let i = 0; i < n; i++) { const f = 160 + ((i * 37) % 90); tone('sawtooth', f, f * (0.85 + (i % 3) * 0.1), 0.11, 0.035, i / 7, [9, 14]); hiss('bandpass', 1400, 1100, 3, 0.12, 0.03, i / 7); }
      hiss('highpass', 4000, 4000, 0.5, d, 0.012);
    },
    /* a studio audience, canned */
    laugh(d) {
      const n = Math.floor(d * 16);
      for (let i = 0; i < n; i++) { const a = i / 16, k = 1 - a / (d + 0.3); hiss('bandpass', 700 + ((i * 53) % 500), 500 + ((i * 31) % 300), 3.5, 0.09, 0.05 * k, a); tone('triangle', 240 + ((i * 41) % 160), 200, 0.08, 0.008 * k, a + 0.01); }
    },
    applause(d) { const n = Math.floor(d * 40); for (let i = 0; i < n; i++) knock(1600 + ((i * 97) % 1800), 0.02 * (1 - i / (n + 6)), i / 40 + ((i * 13) % 7) / 300); },
    /* a VHS tape: the hiss and the wobble when it changes */
    tape(d) { hiss('bandpass', 3000, 3000, 0.6, d, 0.05); tone('sine', 60, 60, d, 0.02, 0, [4, 6]); },
    boing() { tone('sine', 180, 420, 0.32, 0.12, 0, [24, 70]); knock(300, 0.08); },
    /* a 90s phone, ringing and ringing */
    ring(d) { const n = Math.floor(d / 0.5); for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) tone('square', j % 2 ? 1300 : 1050, null, 0.024, 0.016, i * 0.5 + j * 0.026); },
    /* something heavy, iron */
    clang() { tone('triangle', 1250, 1180, 0.5, 0.06); tone('sine', 2130, 2050, 0.4, 0.03); knock(400, 0.18); tone('sine', 90, 50, 0.18, 0.2); },
    roller(d) { tone('sawtooth', 48, 52, d, 0.06, 0, [7, 3]); hiss('lowpass', 300, 300, 1, d, 0.06, 0, 0.6); },
    /* flattened */
    flatten() { tone('sine', 140, 40, 0.18, 0.3); hiss('lowpass', 2000, 300, 0.7, 0.2, 0.18); tone('sine', 1500, 600, 0.12, 0.03, 0.12); },
    /* a flashbulb: pop and whine */
    flashbulb() { hiss('highpass', 3000, 3000, 0.5, 0.04, 0.12); tone('sine', 3200, 5200, 0.45, 0.012, 0.04); },
    /* a psychic's crystal ball: a glass harmonica, wobbling */
    mystic(d) { [880, 1109, 1319].forEach((f, i) => tone('sine', f, f, d, 0.02, i * 0.12, [5, 9])); tone('triangle', 440, 452, d, 0.012, 0, [3, 6]); },
    kaching() { knock(2100, 0.08); tone('sine', 2637, 2637, 0.4, 0.05, 0.05); tone('sine', 3520, 3520, 0.35, 0.035, 0.07); },
    /* ruffles and flourishes on a civic brass band, for the podium */
    fanfare() {
      [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36]].forEach(([f, a]) => { tone('sawtooth', f, f, 0.12, 0.035, a); tone('square', f / 2, f / 2, 0.12, 0.015, a); });
      [523, 659, 784].forEach((f) => { tone('sawtooth', f, f * 1.002, 0.55, 0.026, 0.5, [5, 4]); tone('triangle', f * 2, f * 2, 0.5, 0.008, 0.5); });
      tone('sine', 98, 70, 0.3, 0.12, 0.5);
    },
    /* a turkey, pleased with itself */
    gobble() { for (let i = 0; i < 2; i++) { tone('sawtooth', 640, 430, 0.24, 0.03, i * 0.3, [26, 140]); tone('square', 320, 220, 0.24, 0.014, i * 0.3, [26, 70]); } },
    /* a club's bass through a closed door: a kick on every beat, muffled */
    club(d) { const n = Math.floor(d / 0.25); for (let i = 0; i < n; i++) { tone('sine', 70, 42, 0.16, i % 2 ? 0.09 : 0.13, i * 0.25); if (i % 2) hiss('lowpass', 420, 260, 1, 0.1, 0.03, i * 0.25); } },
    meow() { tone('sawtooth', 520, 820, 0.16, 0.02, 0, [7, 30]); tone('sawtooth', 820, 470, 0.3, 0.02, 0.16, [7, 30]); tone('sine', 1040, 940, 0.4, 0.012, 0.05); },
    /* everyone going up at once, one at a time */
    popcorn(d) { const n = Math.floor(d * 18); for (let i = 0; i < n; i++) { const a = (i / 18) + ((i * 37) % 11) / 260; tone('sine', 820 + ((i * 53) % 300), 360, 0.06, 0.07, a); hiss('bandpass', 2400, 1300, 2, 0.04, 0.04, a); } },
    pat() { knock(240, 0.12); knock(220, 0.1, 0.16); },
    /* the local news coming back from a break: synth brass stabs and a timpani */
    news() {
      [[587, 0], [740, 0.1], [880, 0.2], [1175, 0.32]].forEach(([f, a]) => { tone('sawtooth', f, f, 0.14, 0.03, a); tone('square', f / 2, f / 2, 0.14, 0.016, a); });
      tone('sine', 110, 70, 0.5, 0.16, 0.32); hiss('highpass', 2000, 8000, 0.7, 0.4, 0.025, 0.3);
    },
    /* a lone kazoo, playing it straight */
    sad(d) {
      const notes = [392, 392, 523, 466, 392, 349], step = (d || 1.6) / notes.length;
      notes.forEach((f, i) => { tone('sawtooth', f, f, step * 0.92, 0.03, i * step, [6, 9]); hiss('bandpass', f * 2, f * 2, 6, step * 0.9, 0.012, i * step); });
    },
    /* a nose, blown, in a quiet room */
    honk() { tone('sawtooth', 310, 250, 0.32, 0.05, 0, [18, 30]); hiss('bandpass', 900, 600, 2, 0.3, 0.06); },
    /* the ball's horn: beep beep */
    horn() { for (let i = 0; i < 2; i++) { tone('square', 415, 415, 0.11, 0.028, i * 0.17); tone('square', 523, 523, 0.11, 0.022, i * 0.17); } },
    /* a polite round: few hands, no enthusiasm */
    golfclap(d) { const n = Math.floor(d * 7); for (let i = 0; i < n; i++) knock(1500 + ((i * 131) % 900), 0.05, i / 7 + ((i * 7) % 5) / 90); },
    snip() { knock(2600, 0.09); knock(2300, 0.08, 0.07); hiss('highpass', 5000, 5000, 1, 0.05, 0.04); },
    /* a drive-in's projector: the gate clicking, the motor's hum */
    projector(d) { const n = Math.floor(d * 24); for (let i = 0; i < n; i++) knock(900 + (i % 2) * 200, 0.025, i / 24); tone('sawtooth', 60, 60, d, 0.012); },
    /* the subway's two notes before the doors */
    chime() { tone('sine', 784, 784, 0.42, 0.07); tone('sine', 622, 622, 0.6, 0.07, 0.36); },
    buzz() { tone('square', 120, 120, 0.45, 0.025, 0, [30, 20]); hiss('bandpass', 800, 800, 3, 0.45, 0.02); },
    /* an accordion, squeezed flat and let go */
    wheeze() { tone('sawtooth', 220, 330, 0.25, 0.03, 0, [8, 30]); tone('sawtooth', 330, 220, 0.4, 0.03, 0.3, [8, 30]); hiss('bandpass', 1200, 600, 2, 0.6, 0.04); },
    /* one old floorboard */
    creak() { tone('sawtooth', 180, 120, 0.5, 0.04, 0, [11, 60]); tone('square', 92, 70, 0.5, 0.012, 0.02, [11, 40]); },
    shh(d) { hiss('highpass', 2600, 3400, 0.7, d || 0.4, 0.07); hiss('bandpass', 4200, 3600, 1.2, d || 0.4, 0.04); },
    /* take three: a fire bell, the fire, water, the test tone, a remote, snow, a pigeon, an organ */
    bell(d) { const n = Math.max(2, Math.floor((d || 0.6) * 16)); for (let i = 0; i < n; i++) { knock(1900, 0.05, i / 16); tone('triangle', 1250, 1230, 0.07, 0.025, i / 16); } },
    whoomp() { hiss('lowpass', 300, 1400, 0.7, 0.45, 0.16); tone('sine', 85, 40, 0.4, 0.12); },
    sizzle(d) { hiss('highpass', 3200, 5200, 0.5, d || 0.6, 0.05); hiss('bandpass', 1800, 900, 1, (d || 0.6) * 0.7, 0.03); },
    splash() { hiss('lowpass', 2200, 400, 0.8, 0.38, 0.13); tone('sine', 320, 120, 0.2, 0.06); knock(600, 0.06, 0.05); },
    bars(d) { tone('sine', 1000, 1000, d || 1, 0.045); },
    sag() { tone('sine', 1000, 260, 0.7, 0.045); },
    click() { knock(3200, 0.06); },
    tap() { knock(190, 0.13); tone('sine', 110, 70, 0.14, 0.08); hiss('lowpass', 900, 500, 0.8, 0.12, 0.03); },
    snow(d) { hiss('bandpass', 3400, 3400, 0.25, d || 0.1, 0.05); },
    coo() { tone('sine', 360, 300, 0.22, 0.05, 0, [8, 25]); tone('sine', 330, 280, 0.3, 0.045, 0.26, [8, 25]); },
    organ(d) { const L = d || 1.4; for (const [f, v] of [[131, 0.05], [262, 0.05], [330, 0.04], [392, 0.04], [523, 0.03]]) { tone('square', f, f, L, v * 0.35); tone('sine', f, f, L, v); } },
    /* take four */
    cuckoo() { tone('sine', 784, 784, 0.12, 0.07); tone('sine', 622, 622, 0.22, 0.07, 0.14); },
    /* a xylophone's bar: degree n of a major scale from C5, one octave and a bit */
    note(n) { const f = 523.25 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][Math.max(0, Math.min(9, n | 0))] / 12); tone('triangle', f, f, 0.4, 0.07); tone('sine', f * 4, f * 4, 0.08, 0.02); knock(f * 2, 0.025); },
    kazoo(d) { const L = d || 0.6; tone('sawtooth', 330, 296, L, 0.055, 0, [6, 16]); tone('square', 660, 590, L, 0.02, 0, [6, 24]); hiss('bandpass', 1900, 1700, 5, L, 0.035); },
    splat() { tone('sine', 230, 55, 0.18, 0.26); hiss('lowpass', 3200, 380, 0.8, 0.24, 0.26); hiss('bandpass', 1300, 480, 2, 0.14, 0.09, 0.02); },
    erase(d) { const n = Math.max(2, Math.floor((d || 0.4) * 15)); for (let i = 0; i < n; i++) hiss('bandpass', i % 2 ? 3400 : 2500, 2300, 3, 0.055, 0.04, i / 15); },
    jingle() { for (let i = 0; i < 6; i++) tone('sine', 3100 + (i % 3) * 420, 2900 + (i % 3) * 380, 0.1, 0.022, i * 0.05); },
    tink() { tone('sine', 2960, 2960, 0.45, 0.035); tone('sine', 4440, 4440, 0.25, 0.012); },
    squeal(d) { const L = d || 0.5; tone('sine', 1900, 950, L, 0.05, 0, [26, 70]); tone('sine', 3800, 1900, L, 0.012, 0, [26, 120]); },
    grunt() { tone('sawtooth', 170, 120, 0.16, 0.045); hiss('lowpass', 900, 500, 1, 0.12, 0.03); },
    /* take five: the gopher's drill and its dig, a whistle (innocent or lonesome), the wind, the clock, a twang, a comb,
       a snore, an old man's mumble, the drums, the drum major's whistle, a kettle, a tuba */
    drill(d) { tone('sawtooth', 260, 900, d, 0.035, 0, [30, 25]); hiss('bandpass', 1800, 3200, 2, d, 0.06); const n = Math.floor(d * 20); for (let i = 0; i < n; i++) knock(1100 + (i % 4) * 180, 0.04, i / 20); },
    dig(d) { const n = Math.floor(d * 9); for (let i = 0; i < n; i++) { hiss('bandpass', 1400 + (i % 3) * 300, 700, 1.4, 0.09, 0.07, i / 9); knock(420 + (i % 2) * 90, 0.06, i / 9 + 0.02); } },
    whistle(k) {
      const seq = k ? [[784, 1175, 0.5], [1175, 1047, 0.42], [1047, 784, 0.75]] : [[988, 988, 0.12], [1175, 1175, 0.12], [1319, 1319, 0.2], [1175, 1175, 0.12], [988, 988, 0.12], [880, 880, 0.26]];
      let at = 0; for (const [f0, f1, d] of seq) { tone('sine', f0, f1, d, 0.05, at, [6, 12]); tone('sine', f0 * 2, f1 * 2, d, 0.005, at); at += d * 0.95; }
    },
    wind(d) { hiss('bandpass', 380, 900, 3, d * 0.5, 0.05); hiss('bandpass', 900, 420, 3, d * 0.5, 0.05, d * 0.5); },
    bong() { tone('sine', 196, 194, 1.6, 0.12); tone('sine', 392, 388, 1.1, 0.04); tone('sine', 523, 519, 0.8, 0.025); tone('triangle', 98, 97, 1.2, 0.05); knock(300, 0.08); },
    twang() { tone('sawtooth', 330, 300, 0.5, 0.05, 0, [6, 8]); tone('triangle', 165, 150, 0.6, 0.06); knock(1500, 0.03); },
    comb() { for (let i = 0; i < 12; i++) knock(2600 + (i % 3) * 200, 0.025, i * 0.018); hiss('highpass', 3000, 3000, 0.8, 0.22, 0.03); },
    snore() { hiss('bandpass', 500, 900, 2, 0.5, 0.04); tone('sawtooth', 70, 62, 0.45, 0.035, 0.55, [22, 6]); hiss('bandpass', 1200, 700, 1.5, 0.4, 0.02, 0.55); },
    mumble(d) { const n = Math.floor(d * 6); for (let i = 0; i < n; i++) { const f = 140 + ((i * 53) % 60); tone('triangle', f, f * 0.9, 0.13, 0.05, i / 6, [5, 6]); tone('square', f, f * 0.9, 0.13, 0.008, i / 6); } },
    drums(d) { const n = Math.floor(d * 8); for (let i = 0; i < n; i++) { hiss('bandpass', 2200, 1800, 1.5, 0.06, i % 4 === 0 ? 0.11 : 0.06, i / 8); if (i % 2 === 0) tone('sine', 80, 50, 0.14, i % 4 === 0 ? 0.16 : 0.08, i / 8); } },
    tweet() { tone('sine', 2800, 2700, 0.32, 0.05, 0, [40, 90]); hiss('bandpass', 2800, 2800, 6, 0.3, 0.02); },
    steam(d) { tone('sine', 900, 2600, d, 0.04, 0, [9, 30]); hiss('highpass', 3000, 5000, 0.7, d, 0.04); },
    tuba() { tone('sawtooth', 92, 70, 0.55, 0.06, 0, [5, 3]); tone('sawtooth', 70, 52, 0.7, 0.06, 0.5, [5, 3]); },
    sniff() { hiss('bandpass', 2400, 2600, 4, 0.12, 0.05); hiss('bandpass', 2600, 2800, 4, 0.14, 0.05, 0.16); },
    /* the ball's trip home: a ticket printer that does not stop, a pneumatic tube, a steam whistle, coffee through a
       straw, a wall clock hurrying, somebody asleep on the job, a harp from bottom to top, a train's horn leaned on,
       coffee into a mug */
    ratchet(d) { const n = Math.max(3, Math.floor((d || 0.5) * 26)); for (let i = 0; i < n; i++) { knock(2400 + (i % 2) * 500, 0.045, i / 26); hiss('bandpass', 4200, 3600, 3, 0.03, 0.03, i / 26); } },
    thwoop() { hiss('bandpass', 320, 2600, 1.6, 0.26, 0.16); tone('sine', 190, 760, 0.24, 0.07); tone('sine', 900, 380, 0.07, 0.09, 0.26); hiss('bandpass', 2500, 1200, 2, 0.05, 0.05, 0.26); },
    /* the trip's own whistle and snore were added under take five's names (whistle, snore), and the later of two keys
       wins: Standoff's lonesome whistle and War Stories' snores had been playing these since v0.2.43. Their own names now */
    shift(d) { const L = d || 0.7; tone('sawtooth', 1120, 1180, L, 0.035, 0, [9, 14]); tone('sawtooth', 1490, 1570, L, 0.03, 0, [9, 18]); tone('square', 560, 590, L, 0.012); hiss('highpass', 3800, 5200, 0.6, L, 0.05); },
    slurp(d) { const L = d || 0.5, n = Math.max(2, Math.floor(L * 22)); for (let i = 0; i < n; i++) hiss('bandpass', 900 + (i % 3) * 260, 1700, 3.5, 0.045, 0.05, i / 22); tone('sine', 210, 150, L, 0.03, 0, [22, 30]); },
    tick(n) { const k = Math.max(1, Math.min(12, (n | 0) || 4)); for (let i = 0; i < k; i++) knock(i % 2 ? 1700 : 2100, 0.05, i * 0.11); },
    snooze() { tone('sawtooth', 92, 70, 0.5, 0.045, 0, [17, 9]); hiss('lowpass', 420, 260, 1, 0.5, 0.04); tone('sine', 880, 660, 0.34, 0.022, 0.56, [6, 20]); },
    gliss() { [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568].forEach((f, i) => { tone('triangle', f, f, 0.22, 0.04, i * 0.035); tone('sine', f * 2, f * 2, 0.1, 0.012, i * 0.035); }); },
    blare() { tone('sawtooth', 277, 272, 0.62, 0.06); tone('sawtooth', 349, 343, 0.62, 0.055); tone('square', 139, 137, 0.62, 0.03); hiss('bandpass', 900, 700, 1.5, 0.6, 0.03); },
    pour(d) { const L = d || 0.4; hiss('bandpass', 1900, 900, 4, L, 0.07); tone('sine', 340, 620, L, 0.025); },
    tvOn() { tone('sine', 95, 58, 0.2, 0.08); hiss('highpass', 4200, 4200, 0.5, 0.16, 0.035); },
    tvOff() { tone('sine', 1300, 85, 0.2, 0.04); hiss('highpass', 3000, 3000, 0.5, 0.03, 0.05); },
  };
}
