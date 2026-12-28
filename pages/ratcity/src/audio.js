/* ============================================================================
   RAT CITY — src/audio.js
   All procedural Web Audio. Zero audio files (GDD §10). The context unlocks on
   the first user tap (mobile autoplay rule). One signature sound per rarity
   tier: if everything dings, nothing dings.
   ========================================================================== */

const Audio = (() => {
  const C = CONFIG;
  let ctx = null, master = null, humGain = null, purrGain = null, skitGain = null, noiseBuf = null, cityTimer = 9, skit = 0;
  let muted = false, ready = false, mode = 'day', bossTimer = 0, bossNote = 0, pigeonTimer = 6;
  const SEMI = 1.059463094359, LEVEL = 2.1, HUM = 0.42;   // mixed for a phone speaker at arm's length; the limiter catches the king

  function ensure() {
    if (ready) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : LEVEL;
    if (ctx.createDynamicsCompressor) { const c = ctx.createDynamicsCompressor(), out = ctx.createGain(); c.threshold.value = -13; c.knee.value = 8; c.ratio.value = 12; c.attack.value = 0.003; c.release.value = 0.14; out.gain.value = 0.62; master.connect(c); c.connect(out); out.connect(ctx.destination); } else master.connect(ctx.destination);   // twenty rats at once must not crackle
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startHum();
    ready = true;
    return true;
  }
  function resume() { if (ctx && ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } }

  // --- ambient beds ----------------------------------------------------------
  function startHum() {
    // city hum: bandpassed noise + a 55Hz "traffic" sine with a slow wobble
    humGain = ctx.createGain(); humGain.gain.value = 0.0; humGain.connect(master);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 190; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = 0.06;
    n.connect(bp); bp.connect(ng); ng.connect(humGain); n.start();
    const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = 55;
    const sg = ctx.createGain(); sg.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = 0.025;
    lfo.connect(lg); lg.connect(sg.gain); lfo.start();
    s.connect(sg); sg.connect(humGain); s.start();
    // night-9 purr: low sawtooth with a 24Hz tremolo, normally silent
    purrGain = ctx.createGain(); purrGain.gain.value = 0; purrGain.connect(master);
    const p = ctx.createOscillator(); p.type = 'sawtooth'; p.frequency.value = 42;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const trem = ctx.createOscillator(); trem.frequency.value = 24; const tg = ctx.createGain(); tg.gain.value = 0.5;
    const pg = ctx.createGain(); pg.gain.value = 0.5;
    trem.connect(tg); tg.connect(pg.gain); trem.start();
    p.connect(lp); lp.connect(pg); pg.connect(purrGain); p.start();
    humGain.gain.setTargetAtTime(HUM, ctx.currentTime, 1.5);
    // claws on concrete: noise chopped fast, as loud as the pack is big
    skitGain = ctx.createGain(); skitGain.gain.value = 0; skitGain.connect(master);
    const k = ctx.createBufferSource(); k.buffer = noiseBuf; k.loop = true; k.playbackRate.value = 0.8;
    const kb = ctx.createBiquadFilter(); kb.type = 'bandpass'; kb.frequency.value = 3400; kb.Q.value = 1.4;
    const chop = ctx.createGain(); chop.gain.value = 0.5; [23, 31].forEach(f => { const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = f; const lg2 = ctx.createGain(); lg2.gain.value = 0.25; l.connect(lg2); lg2.connect(chop.gain); l.start(); });
    k.connect(kb); kb.connect(chop); chop.connect(skitGain); k.start();
  }

  function setMode(m, opts) {
    mode = m;
    if (!ready) return;
    const t = ctx.currentTime;
    if (m === 'day') { humGain.gain.setTargetAtTime(HUM, t, 0.8); purrGain.gain.setTargetAtTime(0, t, 0.5); }
    else if (m === 'night') {
      // hum ducks -8dB into 3s of near-silence, then the wave (GDD §10)
      humGain.gain.cancelScheduledValues(t); humGain.gain.setTargetAtTime(HUM * (opts && opts.quiet ? 0.12 : 0.4), t, 0.25);
      purrGain.gain.setTargetAtTime(opts && opts.quiet ? 0.06 : 0, t, 1.0);
    } else if (m === 'storm') { humGain.gain.setTargetAtTime(0, t, 0.4); purrGain.gain.setTargetAtTime(0, t, 0.2); }
  }

  // --- one-shot voices -------------------------------------------------------
  function tone(type, f0, f1, dur, gain, opts) {
    if (!ready || muted) return;
    const t = ctx.currentTime + (opts && opts.delay || 0);
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + (opts && opts.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opts && opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
    node.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, gain, filt, freq, opts) {
    if (!ready || muted) return;
    const t = ctx.currentTime + (opts && opts.delay || 0);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filt || 'highpass'; f.frequency.value = freq || 2000; f.Q.value = opts && opts.q || 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur + 0.02);
  }

  const wob = () => 1 + (Math.random() - 0.5) * 0.12;   // sixty identical swats a night is a drone; ladders stay exact
  // a voice that bends through a few pitches, for anything alive or far away
  function voice(type, pts, dur, gain, o) {
    if (!ready || muted) return; o = o || {};
    const t = ctx.currentTime + (o.delay || 0), v = ctx.createOscillator(); v.type = type; pts.forEach((f, i) => i ? v.frequency.exponentialRampToValueAtTime(f, t + dur * i / (pts.length - 1)) : v.frequency.setValueAtTime(f, t));
    const b = ctx.createBiquadFilter(); b.type = o.filter || 'bandpass'; b.Q.value = o.q || 1.2; const F = o.f || [1200, 1200]; F.forEach((f, i) => i ? b.frequency.linearRampToValueAtTime(f, t + dur * i / (F.length - 1)) : b.frequency.setValueAtTime(f, t));
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + dur * (o.a || 0.15)); g.gain.setValueAtTime(gain, t + dur * (o.s || 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    v.connect(b); b.connect(g); g.connect(master); v.start(t); v.stop(t + dur + 0.05);
  }
  // the rest of Brooklyn, three blocks over
  const city = [
    () => { for (let i = 0; i < 4; i++) voice('sine', [560, 820, 560], 0.9, 0.012, { delay: i * 0.9, f: [900, 900], filter: 'lowpass', a: 0.3, s: 0.7 }); },                       // siren
    () => { noise(3.6, 0.10, 'lowpass', 130); for (let i = 0; i < 9; i++) { noise(0.05, 0.03, 'lowpass', 420, { delay: 0.3 + i * 0.34 }); noise(0.05, 0.022, 'lowpass', 360, { delay: 0.42 + i * 0.34 }); } },   // the train
    () => { tone('sawtooth', 392, 390, 0.16, 0.012, { lp: 700 }); tone('sawtooth', 392, 390, 0.42, 0.013, { lp: 700, delay: 0.26 }); },                                          // somebody double-parked
    () => { [0, 0.24].forEach(d => voice('sawtooth', [210, 330, 170], 0.13, 0.016, { delay: d, f: [700, 500], q: 1.6 })); },                                                    // a dog
  ];

  const sfx = {
    tick() { tone('square', 1800, 1200, 0.03, 0.05); },
    gate(down) { const n = 13; for (let i = 0; i < n; i++) { const d = 0.6 * (down ? 1 - Math.pow(1 - i / n, 1.7) : Math.pow(i / n, 0.6)) * (down ? 0.7 : 1); noise(0.035, 0.22 + 0.08 * Math.random(), 'bandpass', 1500 + 900 * Math.random(), { delay: d, q: 1.2 }); tone('square', 190 + 40 * Math.random(), 150, 0.03, 0.09, { delay: d, lp: 1200 }); } if (down) { noise(0.12, 0.5, 'lowpass', 700, { delay: 0.43 }); tone('sine', 95, 45, 0.18, 0.5, { delay: 0.43 }); noise(0.05, 0.25, 'highpass', 2400, { delay: 0.45 }); } },   // the deli's roll-down
    swat() { const w = wob(); tone('sine', 320 * w, 70 * w, 0.11, 0.5); tone('sine', 95, 42, 0.13, 0.4); tone('triangle', 190 * w, 88, 0.07, 0.16); noise(0.05, 0.16, 'bandpass', 900 * w); },
    snap() { const w = wob(); noise(0.06, 0.5, 'highpass', 1500 * w); tone('square', 1300 * w, 300, 0.05, 0.25, { delay: 0.01 }); tone('sine', 120, 50, 0.16, 0.4, { delay: 0.02 }); },
    squeak() { tone('sawtooth', 2400 + Math.random() * 900, 3400 + Math.random() * 600, 0.07, 0.05, { lp: 5000 }); },
    grab() { tone('square', 660, 660, 0.08, 0.16); tone('square', 880, 880, 0.08, 0.16, { delay: 0.09 }); tone('square', 660, 660, 0.08, 0.16, { delay: 0.18 }); },
    alarm() { for (let i = 0; i < 3; i++) { tone('square', i % 2 ? 880 : 660, 0, 0.09, 0.3, { delay: i * 0.1 }); } noise(0.3, 0.16, 'bandpass', 1400, { delay: 0.05 }); },
    ding(step) {
      const semis = C.TOKENS.scale[Math.min(step, C.TOKENS.scale.length - 1)] + (step >= C.TOKENS.scale.length ? 12 * Math.floor(step / C.TOKENS.scale.length) : 0);
      const f = 523.25 * Math.pow(SEMI, semis);
      tone('sine', f, f, 0.28, 0.32, { attack: 0.004 }); tone('sine', f * 2, f * 2, 0.16, 0.12); tone('triangle', f * 3.01, f * 3, 0.1, 0.06);
    },
    lost() { tone('sine', 300, 180, 0.12, 0.05); voice('square', [392, 330, 262], 0.42, 0.07, { filter: 'lowpass', f: [1400, 700], a: 0.05 }); },
    horn() { tone('sawtooth', 110, 108, 0.7, 0.28, { lp: 900, attack: 0.03 }); tone('sawtooth', 165, 162, 0.7, 0.2, { lp: 900, attack: 0.03 }); },
    tally(step) { const f = 1250 * Math.pow(1.03, Math.min(step || 0, 26)); tone('square', f, f, 0.025, 0.07); },
    tallyDone() { tone('sine', 660, 660, 0.16, 0.2); tone('sine', 990, 990, 0.24, 0.16, { delay: 0.07 }); },
    place() { tone('sine', 240, 400, 0.12, 0.25); tone('triangle', 480, 800, 0.11, 0.16); noise(0.08, 0.15, 'lowpass', 600); },
    upgrade() { tone('sine', 400, 600, 0.12, 0.2); tone('sine', 600, 900, 0.16, 0.2, { delay: 0.1 }); },
    sell() { tone('sine', 500, 250, 0.14, 0.18); },
    stash() { noise(0.08, 0.25, 'lowpass', 900); tone('sine', 180, 90, 0.12, 0.3); },
    unload() { tone('sine', 140, 260, 0.1, 0.22); },
    rearm() { noise(0.04, 0.3, 'highpass', 3000); tone('square', 900, 1400, 0.05, 0.15); },
    denied() { tone('square', 200, 160, 0.12, 0.12); },
    marked() { tone('sine', 90, 35, 0.5, 0.7); tone('sawtooth', 146, 70, 0.45, 0.22, { lp: 700 }); noise(0.9, 0.10, 'highpass', 4200, { delay: 0.16 }); noise(0.45, 0.35, 'lowpass', 500); noise(0.2, 0.25, 'highpass', 2500, { delay: 0.05 }); },
    nightfall() { tone('sine', 220, 82, 1.7, 0.14, { attack: 0.3 }); noise(1.6, 0.10, 'lowpass', 260); [1.15, 1.6].forEach(d => { [0, 0.24].forEach(k => noise(0.025, 0.09, 'highpass', 2600, { delay: d + k })); tone('sawtooth', 120, 119, 0.6, 0.02, { lp: 900, delay: d + 0.26 }); }); },   // the shadow comes down; the deli, then the lamppost, tick on
    dawn() { tone('sine', 330, 330, 0.5, 0.06, { attack: 0.2 }); tone('sine', 495, 495, 0.6, 0.05, { attack: 0.3, delay: 0.15 }); },
    recover() { noise(0.05, 0.35, 'highpass', 2500); tone('sine', 700, 220, 0.14, 0.32, { delay: 0.02 }); tone('sine', 110, 55, 0.12, 0.35, { delay: 0.05 }); },
    dropBag() { tone('sine', 150 * wob(), 65, 0.1, 0.28); tone('triangle', 390 * wob(), 170, 0.09, 0.26); noise(0.06, 0.26, 'bandpass', 1000); },
    catch() { tone('sine', 500, 900, 0.18, 0.3); tone('sine', 900, 1200, 0.2, 0.2, { delay: 0.12 }); },
    bossEnter() { for (let i = 0; i < 4; i++) { tone('sine', 55, 40, 0.28, 0.9, { delay: i * 0.3 }); tone('triangle', 165, 82, 0.2, 0.34, { delay: i * 0.3 }); } voice('sawtooth', [92, 128, 74], 1.0, 0.16, { delay: 1.1, f: [420, 900, 300], q: 1.0 }); noise(1.2, 0.2, 'lowpass', 300); },
    bossThump(hi) { tone('sine', hi ? 65 : 49, 30, 0.2, 0.8); tone('sawtooth', hi ? 196 : 147, hi ? 131 : 98, 0.26, 0.34, { lp: 1300 }); noise(0.06, 0.15, 'lowpass', 400); },   // the upper note is the one a phone speaker can actually play
    bossEnrage() { tone('sawtooth', 120, 400, 0.5, 0.3, { lp: 1200 }); noise(0.5, 0.3, 'bandpass', 900); },
    bossDeath() { for (let i = 0; i < 10; i++) tone('sine', 523 * Math.pow(SEMI, C.TOKENS.scale[i % 10]), 0, 0.2, 0.18, { delay: i * 0.06 }); noise(0.8, 0.4, 'lowpass', 700); },
    storm() { noise(2.4, 0.45, 'bandpass', 500, { q: 0.4 }); tone('sawtooth', 60, 25, 2.2, 0.5, { lp: 200, attack: 0.5 }); },
    victory() { [0, 4, 7, 12, 16].forEach((s, i) => tone('sine', 392 * Math.pow(SEMI, s), 0, 0.5, 0.22, { delay: i * 0.14 })); },
    tug(left, of) { const u = 1 - left / of, f = 262 * Math.pow(2, u * 1.1); tone('triangle', f, f * 0.74, 0.12, 0.42); tone('sawtooth', f, f * 0.74, 0.08, 0.10, { lp: 1800 }); tone('sine', 110, 60, 0.08, 0.35); noise(0.05, 0.3, 'bandpass', 900 + 1200 * u); },
    letgo() { noise(0.05, 0.4, 'highpass', 2200); tone('sine', 392, 784, 0.14, 0.3); tone('sine', 784, 1176, 0.18, 0.2, { delay: 0.07 }); voice('sawtooth', [150, 190, 90], 0.5, 0.18, { delay: 0.04, f: [500, 1000, 350] }); },
    pounce() { voice('sawtooth', [300, 700, 380], 0.34, 0.10, { f: [900, 2300, 1200], q: 1.0, a: 0.2 }); noise(0.22, 0.16, 'bandpass', 1500, { q: 0.7 }); },
    mrrp() { const w = wob(); voice('sawtooth', [430 * w, 560 * w, 720 * w, 610 * w], 0.30, 0.13, { f: [900, 1500, 2100, 1300], q: 1.5, a: 0.18, s: 0.5 }); },
    meow() { const w = wob(); voice('sawtooth', [520 * w, 760 * w, 640 * w, 400 * w], 0.52, 0.15, { f: [800, 2000, 1500, 700], q: 1.6, a: 0.22, s: 0.55 }); },
    pigeon() { tone('sine', 420, 300, 0.16, 0.05, { attack: 0.03 }); tone('sine', 400, 280, 0.2, 0.05, { attack: 0.03, delay: 0.19 }); },
  };

  function handleEvent(ev, g) {
    switch (ev.type) {
      case 'nightfall': setMode('night', { quiet: ev.quiet }); sfx.nightfall(); break;
      case 'nightClear': setMode('day'); sfx.dawn(); break;
      case 'spawn': if (ev.rat !== 'boss' && Math.random() < 0.35) sfx.squeak(); break;
      case 'swat': sfx.swat(); break;
      case 'snap': sfx.snap(); break;
      case 'grab': sfx.alarm(); break;
      case 'escape': sfx.lost(); break;
      case 'death': if (ev.rat === 'fat') { tone('sine', 82, 34, 0.22, 0.5); noise(0.07, 0.2, 'lowpass', 400); } break;
      case 'tokenGrab': sfx.ding(ev.step); break;
      case 'place': sfx.place(); if (ev.tower === 'cat') setTimeout(() => sfx.mrrp(), 330); break;
      case 'upgrade': sfx.upgrade(); if (ev.tower === 'cat') setTimeout(() => sfx.meow(), 260); break;
      case 'sell': sfx.sell(); break;
      case 'stash': sfx.stash(); break;
      case 'unload': sfx.unload(); break;
      case 'rearm': if (!ev.free) sfx.rearm(); else sfx.tick(); break;
      case 'denied': sfx.denied(); break;
      case 'marked': sfx.marked(); break;
      case 'bank': sfx.horn(); break;
      case 'nearMiss': sfx.catch(); break;
      case 'recover': if (ev.rat === 'boss') sfx.letgo(); else sfx.recover(); break;
      case 'tug': sfx.tug(ev.left, ev.of); break;
      case 'lunge': sfx.pounce(); break;
      case 'sunup': sfx.dawn(); break;
      case 'placeBag': sfx.dropBag(); break;
      case 'bossEnter': sfx.bossEnter(); bossTimer = 1.0; break;
      case 'bossEnrage': sfx.bossEnrage(); break;
      case 'bossDeath': sfx.bossDeath(); break;
      case 'storm': setMode('storm'); sfx.storm(); break;
      case 'over': if (ev.result === 'victory') sfx.victory(); break;
    }
  }

  // called every frame: boss bass pulse tempo tied to boss HP; occasional day pigeon
  function update(dt, g) {
    if (!ready || muted) return;
    // the pack: more claws, more noise; never on the quiet part of the quiet night
    const feet = g.phase === 'storm' ? 40 : g.phase === 'night' ? g.rats.reduce((n, r) => n + (r.type === 'boss' ? 0 : r.state === 'drag' ? 0.5 : 1), 0) : 0, want = Math.min(0.16, feet * 0.011); if (Math.abs(want - skit) > 0.01) { skit = want; skitGain.gain.setTargetAtTime(want, ctx.currentTime, 0.12); }
    if (g.phase === 'day' || g.phase === 'title' || (g.phase === 'night' && g.night < 9 && g.t > 9)) { cityTimer -= dt; if (cityTimer <= 0) { city[Math.floor(Math.random() * city.length)](); cityTimer = 13 + Math.random() * 16; } }
    if (g.phase === 'night' && g.boss && g.boss.alive) {
      const b = g.rats.find(r => r.type === 'boss');
      const hp = b ? b.hp / b.maxHp : 1;
      bossTimer -= dt;
      if (bossTimer <= 0) { bossNote ^= 1; sfx.bossThump(bossNote === 1); bossTimer = 0.32 + 0.9 * hp; }
    }
    if (g.phase === 'day') { pigeonTimer -= dt; if (pigeonTimer <= 0) { sfx.pigeon(); pigeonTimer = 7 + Math.random() * 9; } }
  }

  // paused: the block holds its breath
  function hush(p) { if (!ready) return; const t = ctx.currentTime; skitGain.gain.setTargetAtTime(p ? 0 : skit, t, 0.06); humGain.gain.setTargetAtTime(HUM * (p ? 0.2 : mode === 'day' ? 1 : 0.4), t, 0.2); }
  function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : LEVEL, ctx.currentTime, 0.05); }
  function isMuted() { return muted; }

  return { ensure, resume, handleEvent, update, setMode, hush, setMuted, isMuted, sfx, isReady: () => ready, state: () => ctx ? ctx.state : 'none' };
})();
