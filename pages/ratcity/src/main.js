/* ============================================================================
   RAT CITY — src/main.js
   Boot, portrait letterbox, taps-only input, fixed-timestep loop. The sim runs
   at 60Hz decoupled from render; render draws whatever state exists. Events
   fan out to Render / Audio / UI after each batch of sim steps.
   ========================================================================== */

const Main = (() => {
  const C = CONFIG;
  const W = C.VIEW.W, H = C.VIEW.H, STEP = 1 / C.SIM_HZ;
  let g, stage, scale = 1, last = 0, acc = 0, paused = false, freezeFrames = 0, started = false, nudged = false, handNudgeNight = -1, booted = false, slowT = 0, slowK = 1;

  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const safe = document.getElementById('safe'), cs = safe && window.getComputedStyle ? window.getComputedStyle(safe) : null, px = k => cs ? parseFloat(cs[k]) || 0 : 0;
    const top = px('paddingTop'), bottom = px('paddingBottom'), side = px('paddingLeft') + px('paddingRight'), dy = (top - bottom) / 2;   // stay out from under the notch and the home bar
    scale = Math.min((vw - side) / W, (vh - top - bottom) / H);
    stage.style.transform = `translate(-50%, calc(-50% + ${dy}px)) scale(${scale})`;
    Render.resize(vw, vh, scale, dy);           // the block fills the window; the stage floats on it
  }

  // ---- diagnostics: errors print on the stage (phones have no console); ?debug adds a readout ----
  function showErr(msg) {
    let e = document.getElementById('err');
    if (!e) { e = document.createElement('div'); e.id = 'err'; (stage || document.body).appendChild(e); }
    e.textContent = msg;
  }
  window.addEventListener('error', e => showErr('ERR: ' + e.message + (e.lineno ? ' @' + e.lineno : '')));
  window.addEventListener('unhandledrejection', e => showErr('ERR: ' + String(e.reason)));
  const DEBUG = typeof location !== 'undefined' && /debug/.test(location.search);
  let dbgEl = null, fpsAcc = 0, fpsN = 0, fps = 0;
  function debugReadout(dt) {
    if (!DEBUG) return;
    if (!dbgEl) { dbgEl = document.createElement('div'); dbgEl.id = 'dbg'; stage.appendChild(dbgEl); }
    fpsAcc += dt; fpsN++; if (fpsAcc >= 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    const st = Render.stats();
    dbgEl.textContent = `build ${document.documentElement.dataset.build} ${g.phase} n${g.night} t${(g.t || 0).toFixed(1)} rats${g.rats.length} tok${g.tokens.length} q${g.queue ? g.queue.length : 0} liq${Sim.liquidBags(g)} calls${st.calls} tri${st.triangles} ${fps}fps`;
  }

  function boot() {
    stage = document.getElementById('stage');
    // half-uploaded? say which file, in words, instead of a blank page
    const lost = typeof THREE === 'undefined' ? 'vendor/three.min.js' : !window.RAT_ART ? 'assets/art.js' : '';
    if (lost) showErr(lost + ' did not load. index.html needs the vendor and assets folders next to it.');
    if (typeof THREE === 'undefined') return;
    try { Render.init(document.getElementById('gl')); }
    catch (e) { UI.init({}); UI.showLoading("This browser can't draw the game. Try Chrome or Safari."); showErr(e.message); return; }   // no WebGL: say so, don't load forever
    fit(); window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', () => { fit(); setTimeout(fit, 350); });
    UI.init({ onAction, onNightfall, onPause });
    g = Sim.createGame();
    UI.showLoading();
    Art.load(() => { Art.toCSS(); Render.ready(); UI.showTitle(); booted = true; });
    stage.addEventListener('pointerdown', onPointer, { passive: false });
    stage.addEventListener('contextmenu', e => e.preventDefault());
    // iOS only lets sound start when a finger comes UP (a finger going down might be a scroll), and it can take the
    // speaker away again (a call, Siri). So every way a tap can end gets a chance to wake it.
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => window.addEventListener(t, () => { Audio.ensure(); Audio.resume(); }, { passive: true }));
    document.addEventListener('visibilitychange', () => { if (document.hidden && started && g.phase === 'night' && !paused) setPaused(true); else if (!document.hidden) Audio.resume(); });
    requestAnimationFrame(loop);
  }

  function startRun() {
    Sim.startRun(g);
    paused = false; freezeFrames = 0; slowT = 0; acc = 0; nudged = false; handNudgeNight = -1;
    started = true; heroSeen = false;
  }

  // ---------------------------------------------------------------- input ---
  function stageXY(e) {
    const r = stage.getBoundingClientRect();
    return { sx: (e.clientX - r.left) / scale, sy: (e.clientY - r.top) / scale };
  }

  function onPointer(e) {
    e.preventDefault();
    Audio.ensure(); Audio.resume();
    const { sx, sy } = stageXY(e);
    const ui = e.target.closest && e.target.closest('[data-ui]');
    // overlay cards
    if (g.phase === 'title') { if (!booted) return; Audio.sfx.gate(); UI.leaveTitle(); startRun(); return; }
    if (paused) { const act = e.target.closest && e.target.closest('[data-act]'); if (act) onOverlayAct(act.getAttribute('data-act')); return; }
    if (g.phase === 'over') { const act = e.target.closest && e.target.closest('[data-act]'); if (act) onOverlayAct(act.getAttribute('data-act')); return; }
    if (ui) return; // HUD buttons and radial handle themselves
    UI.ripple(sx, sy); Audio.sfx.tick();
    const here = Render.unproject(sx, sy); if (!here) return;
    const coin = g.phase !== 'day' && Sim.hitToken(g, here.x, here.z), w = !coin && Render.arrowAt(sx, sy) || here;   // tap the arrow or tap the thing: same tap. A coin under your finger is still a coin
    if (g.phase === 'day') {
      const r = Sim.tapDay(g, w.x, w.z);
      if (r && r.kind === 'slot') UI.openRadial(g, r.slot);
      else UI.closeRadial();
    } else if (g.phase === 'night') Sim.tapNight(g, w.x, w.z);
    else if (g.phase === 'dawn') Sim.tapToken(g, w.x, w.z);      // coins still on the ground are still yours
    dispatch();
  }

  function onAction(action, slotId, type) {
    if (action === 'place') Sim.place(g, slotId, type);
    else if (action === 'upgrade') Sim.upgrade(g, slotId);
    else if (action === 'sell') Sim.sell(g, slotId);
    else if (action === 'unload') Sim.unload(g, slotId);
    dispatch();
  }
  function onNightfall() {
    if (g.phase !== 'day') return;
    UI.closeRadial();
    // bags still in hand: one nudge per day, then the second press scatters them and starts the night
    const held = g.hand + g.flying.filter(f => f.to === 'hand').length; if (held > 0 && handNudgeNight !== g.night) { handNudgeNight = g.night; UI.teach(COPY.teachDropFirst); Audio.sfx.denied(); return; }
    // night-1 nudge, once: an empty board with a cat in the budget gets one hint, then we respect the player
    if (g.night === 1 && !nudged && !g.slots.some(s => s.tower) && Sim.canAfford(g, C.TOWERS.cat.cost)) { nudged = true; UI.teach(COPY.teachCat); Audio.sfx.denied(); return; }
    Sim.nightfall(g); dispatch();
  }
  function onPause() { if (!started || g.phase === 'over' || g.phase === 'title') return; setPaused(!paused); }
  function setPaused(p) { paused = p; Audio.hush(p); if (p) UI.showPause(Audio.isMuted()); else UI.hideOverlay(); }
  function onOverlayAct(act) {
    if (act === 'resume') setPaused(false);
    else if (act === 'mute') { Audio.setMuted(!Audio.isMuted()); UI.showPause(Audio.isMuted()); }
    else if (act === 'restart') { Audio.sfx.gate(); startRun(); }
  }

  // ----------------------------------------------------------------- loop ---
  let heroSeen = false;
  function dispatch() {
    if (!g.events.length) return;
    const evs = g.events.splice(0);
    for (const ev of evs) {
      Render.handleEvent(ev, g); Audio.handleEvent(ev, g); UI.handleEvent(ev, g);
      if (ev.type === 'snap') freezeFrames = 2;                                  // 2-frame freeze on SNAP (GDD §8)
      if (ev.type === 'marked') freezeFrames = 5;                                // the wall gets hit
      if (ev.type === 'lunge' && !heroSeen) { heroSeen = true; slowT = 0.75; slowK = 0.38; }   // the first save, once a run
      if (ev.type === 'bossDeath') { freezeFrames = 4; slowT = 1.15; slowK = 0.26; }           // the king falls slowly
      if (ev.type === 'grab' && navigator.vibrate) navigator.vibrate(50);       // theft
      if (ev.type === 'recover' && navigator.vibrate) navigator.vibrate(30);    // snatched it back
      if (ev.type === 'tug' && navigator.vibrate) navigator.vibrate(15);        // he's holding on
      if (ev.type === 'marked' && navigator.vibrate) navigator.vibrate(100);    // MARKED
      if (ev.type === 'bossEnter' && navigator.vibrate) navigator.vibrate([60, 40, 60]);
      if (ev.type === 'over') paused = false;
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const real = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (!paused && slowT > 0) slowT -= real;
    const dt = slowT > 0 && !paused ? real * slowK : real;
    if (!paused) {
      if (freezeFrames > 0) { freezeFrames--; acc = 0; }
      else {
        acc += dt;
        let n = 0;
        while (acc >= STEP && n < 6) {
          try { Sim.update(g, STEP); } catch (err) { showErr('SIM ERR: ' + (err && err.message)); acc = 0; break; }
          acc -= STEP; n++;
        }
        dispatch();
      }
      Audio.update(dt, g);
    }
    try { Render.sync(g, paused ? 0 : dt, now / 1000, paused || freezeFrames > 0 ? 0 : acc); Render.draw(); } catch (err) { showErr('RENDER ERR: ' + (err && err.message)); }
    UI.sync(g, paused ? 0 : dt); Render.pace(real);
    debugReadout(real);
  }

  return { boot, startRun };
})();

window.addEventListener('DOMContentLoaded', Main.boot);
