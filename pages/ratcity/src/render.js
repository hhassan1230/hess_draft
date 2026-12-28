/* ============================================================================
   RAT CITY — src/render.js
   The board. Reads the sim, picks the drawings, answers events. It never decides
   anything: every rule lives in sim.js, every number in config.js, paper and lens
   in stage.js, marks in fx.js.
   State reads as shape first (GDD §9): level = size, a thief is circled in red, a
   sprung trap is visibly sprung, binned bags sit in the mouth of the bin, every
   lost bag is one more rat scrawled on the wall.
   Living things move, in drawn frames. Nothing else does.
   ========================================================================== */

const Render = (() => {
  const C = CONFIG, S = Stage, W = S.W, H = S.H, Sprite = S.Sprite, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  let renderer, scene, camera, ground, facade, ringA, ringB, shake = 0, clock = 0, sceneOn = false, covered = false, view = { l: 0, r: W, t: 0, b: H };
  const slotViews = {}, ratViews = new Map(), tokenViews = new Map(), flyViews = new Map(), pileViews = [], tags = [], storm = [], props = [];
  let handBags = [], pickup = [], truck = null, truckT = -1, hatch = null, slice = null, tagN = 0, bagPool, tokenPool, ratPools, king, ringPool, shadePool, handDown = null;
  const beat = (fps, off) => Math.floor(S.calm ? 0 : clock * fps + (off || 0));          // which drawing, this instant

  // where bags sit in a heap, in the order they arrive; drawn back to front: [x, y, tilt, lift]
  const HEAP = [[0, 6, 0], [-24, 1, -0.05], [23, 2, 0.05], [-12, -13, 0.03], [13, -12, -0.04], [1, -6, 0, 25]];
  // each lost bag goes on the wall here, in this order: [x, y, size, tilt]
  const WALL = [[54, 112, 0.86, -0.06], [148, 80, 0.74, -0.03], [338, 80, 0.86, 0.08], [250, 81, 0.74, 0.04], [50, 146, 0.8, 0.05], [198, 82, 0.8, -0.08], [28, 80, 0.7, 0.1], [86, 84, 0.66, -0.04], [350, 116, 0.6, 0.02]];

  // ----------------------------------------------------------------- init ---
  function init(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    pr = Math.min(window.devicePixelRatio || 1, 3); renderer.setPixelRatio(pr); if (renderer.setClearColor) renderer.setClearColor(0x000000, 1);
    scene = new THREE.Scene(); camera = new THREE.OrthographicCamera(0, W, 0, H, -10, 10); camera.position.z = 5; S.G.uGrain.value = Art.grain();
    const N = v => ({ value: v }); facade = S.slab(S.FACADE_FS, { map: N(null), uPanes: N(null), uWin: S.G.uWin }, 0); ground = S.slab(S.GROUND_FS, { map: N(null) }, 1); scene.add(facade); scene.add(ground);
    [ringA, ringB] = [0, 1].map(i => { const m = S.slab(S.RING_FS, { uC: { value: S.V2(0, 0) }, uR: N(0), uDash: N(i), uA: N(0) }, 72); m.visible = false; scene.add(m); return m; });
    resize(W, H, 1);
  }
  // called once the pictures are decoded
  function ready() {
    facade.material.uniforms.map.value = Art.get('facade'); facade.material.uniforms.uPanes.value = Art.get('windows'); ground.material.uniforms.map.value = Art.get('ground'); S.G.uSky.value = Art.get('skyline'); S.G.uLights.value = Art.get('lights'); S.setMode('day', true);
    build(); FX.init(scene); sceneOn = true;
    // put every picture and every shader on the GPU now, behind the title, so nothing hitches the first time it appears
    if (renderer.initTexture) Art.board().forEach(id => renderer.initTexture(Art.get(id))); if (renderer.compile) renderer.compile(scene, camera);
  }
  // the block fills the whole window; the 390x844 stage sits in the middle of it
  let pr = 1, size = [390, 844], avg = 16, settle = 1.5, trial = null;
  // Slow phone? Trade pixels for frames. If fewer pixels don't buy any speed (a browser capped at 30fps), give them back and stop asking.
  function pace(real) {
    if (!sceneOn || real <= 0 || real >= 0.1) return; if (settle > 0) { settle -= real; avg = 0; return; }
    const ms = real * 1000; avg = avg ? avg + (ms - avg) * 0.04 : ms; pace.t = (pace.t || 0) + real; if (pace.t < 1.4) return; pace.t = 0;
    if (trial) { if (avg > trial.was * 0.87) { setRatio(trial.from); settle = Infinity; } trial = null; return; }
    if (avg > 23 && pr > 1) { trial = { from: pr, was: avg }; setRatio(Math.max(1, pr * 0.72)); settle = 0.7; }
  }
  function setRatio(r) { pr = r; renderer.setPixelRatio(pr); renderer.setSize(size[0], size[1], false); }
  function resize(vw, vh, scale, dy) {
    size = [vw, vh]; if (!renderer) return; renderer.setSize(vw, vh, false);
    const hw = vw / scale / 2, hh = vh / scale / 2; view = { l: W / 2 - hw, r: W / 2 + hw, t: H / 2 - hh - (dy || 0) / scale, b: H / 2 + hh - (dy || 0) / scale };
    camera.left = view.l; camera.right = view.r; camera.top = view.t; camera.bottom = view.b; if (camera.updateProjectionMatrix) camera.updateProjectionMatrix();
    facade.setRect(view.l - 30, view.t - 30, view.r + 30, S.WALL); ground.setRect(view.l - 30, S.WALL, view.r + 30, view.b + 30);
  }

  function build() {
    const prop = (id, x, y, order) => { const s = new Sprite(id).addTo(scene).at(x, y); s.order = order; props.push(s); return s; };
    prop('grate', 59, 184, 30); hatch = prop('hatch', S.sx(0), S.sy(-7.9), 31); prop('lamppost', 68, 386, 64); prop('shed', 270, 400, 63); prop('stoop', -32, 520, 65); prop('hydrant', 372, 522, 65);   // scenery stays under the cast: nothing on this street gets to hide a rat
    C.PILES.forEach((p, i) => { const x = S.sx(p.x), y = S.sy(p.z), arrow = new Sprite('arrow').addTo(scene).show(false), under = new Sprite('under').addTo(scene).show(false); arrow.order = 1100; under.at(x, y + 14); under.order = 60; pileViews.push({ x, y, bags: [], arrow, under, shakeT: 0 }); });
    C.SLOTS.forEach(s => { const c = new Sprite('slot').addTo(scene).show(false); c.at(S.sx(s.x), S.sy(s.z)); c.order = 62; slotViews[s.id] = { x: S.sx(s.x), y: S.sy(s.z), mark: c, tower: null, key: null }; });
    bagPool = S.pool(scene, 'bag', 26); tokenPool = S.pool(scene, 'token', 14); ratPools = { rat: S.pool(scene, 'rat', 14), rat2: S.pool(scene, 'rat2', 14), fat: S.pool(scene, 'fat', 9) }; ringPool = S.pool(scene, 'ring', 6); shadePool = S.pool(scene, 'shadow', 14);
    king = new Sprite('king').addTo(scene).show(false); truck = new Sprite('truck').addTo(scene).show(false); handDown = new Sprite('arrow').addTo(scene).show(false); handDown.order = 1400;
  }

  function reset() {
    if (!sceneOn) return; reach(null);
    for (const [, v] of ratViews) dropRat(v); ratViews.clear(); for (const [, s] of tokenViews) tokenPool.put(s); tokenViews.clear(); for (const [, s] of flyViews) dropFly(s); flyViews.clear();
    pileViews.forEach(p => { p.bags.forEach(b => bagPool.put(b)); p.bags = []; }); handBags.forEach(b => bagPool.put(b)); handBags = []; pickup.forEach(p => bagPool.put(p.s)); pickup = [];
    for (const id in slotViews) { const v = slotViews[id]; if (v.tower) v.tower.gone(); v.tower = null; v.key = null; }
    tags.forEach(t => t.removeFrom(scene)); tags.length = 0; tagN = 0; storm.forEach(q => { if (q.s) { ratPools[q.id].put(q.s); q.s = null; } }); if (slice) { slice.s.removeFrom(scene); slice = null; }
    king.show(false); truck.show(false); truckT = -1; shake = 0; FX.reset(); S.setMode('day', true, { rest: 0 }); S.L.rage = 0;
  }

  // --------------------------------------------------------------- towers ---
  // frames of a cat: look left/center/right, inked twice · blink · mad x2 · asleep x2 · the pencil sketch he starts as
  const BLINK = 6, MAD = 7, NAP = 9, SKETCH = 11;
  class CatView {
    constructor(v, t) {
      this.v = v; this.big = t.level === 2; this.id = this.big ? 'cat2' : 'cat'; this.s = new Sprite(this.id).addTo(scene); this.jump = new Sprite(this.big ? 'leap2' : 'leap').addTo(scene).show(false); this.paw = new Sprite(this.big ? 'paw2' : 'paw').addTo(scene).show(false);
      this.t = 0; this.swat = 0; this.blinkT = FX.R(1, 4); this.flip = v.x > W / 2 ? -1 : 1; this.look = 0; this.lookT = 2; this.nap = false; this.off = FX.R(0, 2);
    }
    hit(x, y) { this.swat = 0.25; this.tx = x; this.ty = y; }
    sync(t, g, dt) {
      const s = this.s, v = this.v; this.t += dt; let kx = 1, ky = 1, lift = 0, frame;
      if (!this.landed && this.t > 0.12) { this.landed = true; FX.puff(v.x - 26, v.y + 4, 0.9); FX.puff(v.x + 26, v.y + 4, 0.9); }
      if (this.landed && this.t < 0.24) { ky = 0.9; kx = 1.07; }
      // his eyes follow the nearest rat; by day, whatever
      let tgt = null, bd = 300; for (const r of g.rats) { const dx = S.sx(r.x) - v.x, d = Math.hypot(dx, S.sy(r.z) - v.y); if (d < bd) { bd = d; tgt = dx; } }
      this.lookT -= dt; if (tgt !== null) this.look = tgt < -22 ? -1 : tgt > 22 ? 1 : 0; else if (this.lookT <= 0) { this.lookT = FX.R(1.6, 4.5); this.look = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]; }
      // the night-1 lesson: he sleeps through the first thief and wakes up to the alarm
      const sly = g.rats.find(r => r.sly && r.state !== 'flee'), nap = !!sly && (sly.state === 'walk' || sly.state === 'grab'); if (this.nap && !nap) this.startle = 0.35; this.nap = nap; if (this.startle > 0) { this.startle -= dt; lift = this.startle > 0.2 ? 9 : 0; }
      this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = FX.R(2, 6);
      if (this.swat > 0) this.swat -= dt;
      frame = !this.landed ? SKETCH : nap ? NAP + beat(1.2) % 2 : this.swat > 0 || this.startle > 0 ? MAD + beat(8) % 2 : this.blinkT < 0 ? BLINK : 1 + this.look * this.flip + 3 * (beat(2.4, this.off) % 2);
      // one arm, straight at him
      const arm = this.swat > 0 && !t.lunge; this.paw.show(arm);
      if (arm) { const hy = this.big ? 36 : 27, dir = this.tx >= v.x ? 1 : -1, px = v.x + dir * (this.big ? 26 : 17), py = v.y - hy, a = Math.atan2(this.ty - 4 - py, this.tx - px), k = 1 - this.swat / 0.25, far = Math.min(1.7, Math.max(0.75, Math.hypot(this.tx - px, this.ty - py) / (this.w0 || (this.w0 = this.paw.w * 0.92)))), p = this.paw; p.at(px, py); p.flip = 1; p.rot = a + (k < 0.2 ? -0.9 * dir : k > 0.8 ? 0.4 * dir : 0); p.kx = far * (k < 0.2 ? 0.7 : k > 0.8 ? 0.8 : 1); p.ky = dir; p.order = 100 + v.y + (this.ty < py - 14 ? -1 : 1); p.commit(); }
      // the pounce: off the stoop, over, and back
      const L = t.lunge; this.jump.show(!!L); s.show(!L);
      if (L) { const k = L.t / L.dur, a = k < 0.4 ? k / 0.4 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4, e = ease(a), px = S.sx(L.x), py = S.sy(L.z), dir = (px >= v.x ? 1 : -1) * (k < 0.6 ? 1 : -1), j = this.jump, x = lerp(v.x, px - (px >= v.x ? 26 : -26), e), y = lerp(v.y - 30, py - 12, e) - Math.sin(a * Math.PI) * 46; j.at(x, y); j.flip = dir; j.rot = dir * (k < 0.4 ? -0.4 + 0.75 * a : k > 0.6 ? -0.2 : 0.15); j.frame = beat(10); j.order = 700; j.commit(); if (k > 0.38 && !this.struck) { this.struck = true; FX.slash(px, py, px >= v.x ? 1 : -1, 1.2); } } else this.struck = false;
      s.at(v.x, v.y); s.lift = lift; s.flip = this.flip; s.kx = kx; s.ky = ky; s.frame = frame; s.commit();
    }
    gone() { [this.s, this.paw, this.jump].forEach(s => s.removeFrom(scene)); }
  }
  class TrapView {
    constructor(v, t) { this.v = v; this.id = t.level === 2 ? 'trap2' : 'trap'; this.s = new Sprite(this.id).addTo(scene); this.fee = new Sprite('bag').addTo(scene).show(false); this.t = 0; this.kick = 0; this.got = 0; this.deny = 0; this.r0 = v.x < W / 2 ? -0.13 : 0.11; }
    hit() { this.kick = 0.2; this.got = 0; }
    sync(t, g, dt) {
      const s = this.s, v = this.v; this.t += dt; if (!this.landed && this.t > 0.12) { this.landed = true; FX.puff(v.x, v.y + 26, 0.9); } this.kick = Math.max(0, this.kick - dt); this.got = Math.max(0, this.got - dt); this.deny = Math.max(0, this.deny - dt);
      s.frame = !this.landed ? 3 : t.armed ? 0 : this.got > 0 ? 2 : 1; s.at(v.x + (this.deny > 0 ? (beat(18) % 2 ? 3 : -3) : 0), v.y); s.lift = this.kick > 0.1 ? 9 : 0; s.rot = this.r0 + (this.kick > 0.1 ? 0.12 : 0); s.order = 80 + v.y * 0.02 + (this.kick > 0 ? 40 : 0); s.commit();
      // sprung, and you could pay to reset it: the price sits on it
      const c = this.fee, pay = !t.armed && this.got <= 0 && g.phase === 'night' && t.cooldown > 1 && Sim.canAfford(g, C.TOWERS.trap.rearmCost); c.show(pay); if (pay) { c.at(v.x + 26, v.y - 8); c.size = 0.5; c.lift = beat(3) % 2 ? 4 : 0; c.order = 720; c.commit(); }
    }
    gone() { this.s.removeFrom(scene); this.fee.removeFrom(scene); }
  }
  class BinView {
    constructor(v, t) { this.v = v; this.big = t.level === 2; const id = this.big ? 'bin2' : 'bin'; this.back = new Sprite(id + '_back').addTo(scene); this.front = new Sprite(id + '_front').addTo(scene); this.bags = []; for (let i = 0; i < 7; i++) { const b = new Sprite('bag').addTo(scene).show(false); b.frame = i % 3; this.bags.push(b); } this.t = 0; this.bump = 0; this.inbound = 0; }
    hit() { this.bump = 0.14; }
    sync(t, g, dt) {
      const v = this.v, y = v.y + 5; this.t += dt; if (!this.landed && this.t > 0.12) { this.landed = true; this.bump = 0.12; FX.puff(v.x - 26, y, 0.9); FX.puff(v.x + 26, y, 0.9); } this.bump = Math.max(0, this.bump - dt);
      const k = this.big ? 1.17 : 1, ky = this.bump > 0 ? 0.93 : 1, kx = this.bump > 0 ? 1.05 : 1, mouth = 57 * k * ky, set = (s, o) => { s.frame = this.landed ? 0 : 1; s.at(v.x, y); s.kx = kx; s.ky = ky; s.order = 100 + v.y + o; s.commit(); }; set(this.back, 0); set(this.front, 0.9);
      const P = [[-10, 8], [10, 9], [0, 4], [-12, -1], [12, -2], [0, -7], [1, -13]]; this.bags.forEach((b, i) => { const on = this.landed && i < t.bags - this.inbound; b.show(on); if (!on) return; const p = P[i]; b.at(v.x + p[0] * k * kx, y - mouth + p[1] * k + 5); b.size = 0.52 * k; b.rot = (i % 3 - 1) * 0.14; b.order = 100 + v.y + 0.1 + (p[1] + 14) * 0.02; b.commit(); });
    }
    gone() { [this.back, this.front].concat(this.bags).forEach(s => s.removeFrom(scene)); }
  }
  function syncTowers(g, dt) {
    for (const s of g.slots) {
      const v = slotViews[s.id], key = s.tower ? s.tower.type + s.tower.level : null;
      if (key !== v.key) { if (v.tower) v.tower.gone(); v.tower = null; v.key = key; if (s.tower) v.tower = s.tower.type === 'cat' ? new CatView(v, s.tower) : s.tower.type === 'trap' ? new TrapView(v, s.tower) : new BinView(v, s.tower); }
      if (v.tower) v.tower.sync(s.tower, g, dt);
      // an empty place to build: a pencil circle; teal with a plus once your trash is down and you can afford something
      const day = g.phase === 'day' && !s.tower, can = day && !g.hand && !g.flying.length && Sim.slotOptions(g, s).some(o => o.ok), m = v.mark; m.show(day); if (day) { m.frame = can ? beat(3, v.x) % 2 : 2; m.commit(); }
    }
  }

  // ----------------------------------------------------------------- bags ---
  function syncPiles(g, dt) {
    const hot = g.phase === 'day' && g.hand > 0;
    g.piles.forEach((p, i) => {
      const v = pileViews[i];
      while (v.bags.length < p.bags) { const b = bagPool.get(), n = v.bags.length; b.land = 0.13; b.frame = (n * 2 + i) % 3; b.flip = (n + i) % 2 ? -1 : 1; v.bags.push(b); }
      while (v.bags.length > p.bags) bagPool.put(v.bags.pop());
      const tug = g.rats.some(r => r.target === i && r.state === 'grab');
      v.bags.forEach((b, k) => { const h = HEAP[k % HEAP.length], row = Math.floor(k / HEAP.length); b.land = Math.max(0, (b.land || 0) - dt); b.at(v.x + h[0], v.y + h[1]); b.lift = (h[3] || 0) + row * 20; b.size = 1; b.rot = h[2] + (tug ? (beat(12, k) % 2 ? 0.07 : -0.07) : 0); b.kx = b.land > 0 ? 1.12 : 1; b.ky = b.land > 0 ? 0.86 : 1; b.order = 100 + v.y + h[1] + (h[3] ? 7 : 0) + k * 0.01; b.commit(); });
      const n = p.bags + g.flying.filter(f => f.to === 'pile' && f.pile === i).length, tgt = hot && n < C.PILE_CAP, a = v.arrow, hop = beat(2.6, i) % 2; a.show(tgt); a.to = p; if (tgt) { a.frame = 0; if (n) { a.size = 0.62; a.ky = -1; a.order = 130 + v.y; a.at(v.x, v.y + 7 + hop * 4); } else { a.size = 1; a.ky = 1; a.order = 1100; a.at(v.x, v.y + 16 - hop * 7); } a.commit(); }   // an empty spot: the arrow stands on it. bags there already: it pushes up from your hand
      const marked = g.phase === 'night' && g.rats.some(r => r.type !== 'scout' && r.target === i && (r.state === 'walk' || r.state === 'stalk')); v.under.show(marked); if (marked) { v.under.frame = beat(5) % 2; v.under.commit(); }
    });
  }
  function syncHand(g, dt) {
    while (handBags.length < g.hand) { const b = bagPool.get(); b.hx = undefined; b.land = 0.13; b.frame = handBags.length % 3; b.flip = handBags.length % 2 ? -1 : 1; handBags.push(b); }
    while (handBags.length > g.hand) bagPool.put(handBags.pop());
    const n = handBags.length, gap = Math.min(42, 250 / Math.max(1, n)); handBags.forEach((b, k) => { b.land = Math.max(0, b.land - dt); const x = S.sx(C.HAND.x) + (k - (n - 1) / 2) * gap; b.hx = b.hx === undefined ? x : lerp(b.hx, x, Math.min(1, dt * 16)); b.at(b.hx, S.sy(C.HAND.z) + 16); b.kx = b.land > 0 ? 1.12 : 1; b.ky = b.land > 0 ? 0.86 : 1; b.rot = (k % 2 ? 1 : -1) * 0.04; b.order = 100 + b.y; b.commit(); });
  }
  let sub = 0;   // seconds past the last sim tick: coins and flying bags are drawn where they are, not where they were
  const dropFly = b => { if (b.shade) { shadePool.put(b.shade); b.shade = null; } bagPool.put(b); };
  function syncFlying(g, dt) {
    const seen = new Set();
    for (const f of g.flying) {
      seen.add(f.id); let b = flyViews.get(f.id); if (!b) { b = bagPool.get(); b.spin = FX.R(-1, 1); b.frame = f.id % 3; b.shade = shadePool.get(); flyViews.set(f.id, b); }
      const T = f.to === 'hand' ? C.HAND : C.PILES[f.pile], tx = S.sx(f.tx !== undefined ? f.tx : T.x), ty = S.sy(f.tz !== undefined ? f.tz : T.z) + (f.to === 'hand' ? 16 : 5), u = S.clamp01((f.t + sub) / f.dur), x0 = S.sx(f.x0), y0 = S.sy(f.z0) + (f.kind === 'drop' ? 0 : 14 * (1 - u)); b.show(f.t >= 0); b.shade.show(f.t >= 0); if (f.t < 0) continue;
      b.at(lerp(x0, tx, u), lerp(y0, ty, u));
      if (f.kind === 'drop') { b.lift = f.y0 * (1 - u * u) * 62; b.rot = b.spin * (1 - u) * 1.4; } else { b.lift = Math.sin(u * Math.PI) * (f.to === 'hand' ? 52 : 74); b.rot = (tx >= x0 ? 1 : -1) * Math.sin(u * Math.PI) * 0.7; }
      b.order = 660; b.commit(); const h = b.shade; h.at(b.x, b.y); h.size = 0.85 - Math.min(0.5, b.lift / 260); h.order = 61; h.commit();
    }
    for (const [id, b] of flyViews) if (!seen.has(id)) { dropFly(b); flyViews.delete(id); }
  }

  // ----------------------------------------------------------------- rats ---
  // frames of a rat: running x4 · pulling x2 · dead
  let packN = 0;
  const doors = { leftGrate: 182, rightAlley: 164, manhole: 214 };                     // he isn't there until he's past this line
  function makeRat(r) {
    const boss = r.type === 'boss', id = boss ? 'king' : r.type === 'fat' ? 'fat' : Math.random() < 0.5 ? 'rat' : 'rat2', s = boss ? king.fresh() : ratPools[id].get();
    return { type: r.type, id, s, lane: boss ? 0 : ((packN++ % 3) - 1) * 19 + FX.R(-4, 4), off: null, px: 0, py: 0, x: S.sx(r.x), y: S.sy(r.z), rot: null, ph: Math.random() * 4, hitT: 0, tug: 0, bags: [], ring: null, born: 0, vx: 0, vy: 1, door: doors[r.spawnId] || (Math.abs(S.sx(r.x) - 195) < 60 ? 214 : S.sx(r.x) < 195 ? 182 : 164), from: S.sy(r.z) };
  }
  function dropRat(v) { if (v.type === 'boss') v.s.show(false); else ratPools[v.id].put(v.s); v.bags.forEach(b => bagPool.put(b.s)); if (v.ring) ringPool.put(v.ring); }
  function syncRats(g, dt) {
    const seen = new Set(); let rage = 0;
    for (const r of g.rats) {
      seen.add(r.id); let v = ratViews.get(r.id); if (!v) { v = makeRat(r); ratViews.set(r.id, v); }
      const s = v.s, boss = r.type === 'boss', tx = S.sx(r.x), ty = S.sy(r.z), f = Math.min(1, dt * 26), ox = v.x, oy = v.y; v.x += (tx - v.x) * f; v.y += (ty - v.y) * f; v.born += dt;
      const sp = dt > 0 ? Math.hypot(v.x - ox, v.y - oy) / dt : 0, moving = r.state === 'walk' || r.state === 'drag' || r.state === 'flee' || r.state === 'stalk'; if (sp > 6) { v.vx = lerp(v.vx, (v.x - ox) / dt / sp, Math.min(1, dt * 14)); v.vy = lerp(v.vy, (v.y - oy) / dt / sp, Math.min(1, dt * 14)); }
      let x = v.x, y = v.y; s.kx = s.ky = 1; s.lift = 0;
      if (v.lane) { const pv = r.target >= 0 ? pileViews[r.target] : null, near = r.state === 'walk' && pv ? S.clamp01((Math.hypot(pv.x - x, pv.y - y) - 26) / 90) : r.state === 'flee' ? 0.7 : 0, want = v.lane * near; v.off = v.off === null ? want : v.off + (want - v.off) * Math.min(1, dt * 9); x += -v.vy * v.off; y += v.vx * v.off; }
      v.px = x; v.py = y; v.hitT = Math.max(0, v.hitT - dt); s.hit = !boss && v.hitT > 0 ? 1 : 0;
      if (boss) {
        rage = r.enraged ? 1 : 0; s.set(r.enraged ? 'king_rage' : 'king'); const pull = r.state === 'grab' || v.tug > 0; v.ph += dt * (r.enraged ? 6.5 : 3.6) * (moving ? 1 : 0); s.frame = pull ? 4 + beat(9) % 2 : moving ? Math.floor(v.ph) % 4 : 0;
        const st = Math.floor(v.ph / 2); if (moving && st !== v.step) { v.step = st; FX.puff(x + (st % 2 ? 44 : -44), y + 2, 1); }
        const up = v.born < 0.95 && v.from < 260 ? 1 - ease(S.clamp01(v.born / 0.95)) : 0; s.clip(-1e4, up > 0 ? v.from + (Math.abs(v.x - 195) < 60 ? 24 : 6) : 1e4);          // he comes up out of the ground
        if (v.tug > 0) { v.tug -= dt; x -= Math.sign(v.vx || 1) * 8; } else if (v.hitT > 0) x += beat(24) % 2 ? 3 : -3;
        s.at(x, y); s.lift = -up * 190; s.order = 100 + y; s.commit();
      } else {
        const want = r.state === 'grab' && r.target >= 0 ? Math.atan2(pileViews[r.target].x - x, -(pileViews[r.target].y - 8 - y)) : Math.atan2(v.vx, -v.vy); if (v.rot === null) v.rot = want; let d = want - v.rot; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; v.rot += d * Math.min(1, dt * 12);
        const pull = r.state === 'grab' || r.state === 'drag' || r.state === 'caught'; v.ph += moving ? sp * dt / (r.type === 'fat' ? 9 : 10) : 0; s.frame = pull ? 4 + beat(r.state === 'drag' ? 7 : 12, v.lane) % 2 : Math.floor(v.ph) % 4;
        s.clip(v.y < v.door + 46 && v.born < 1.4 ? v.door : -1e4, 1e4); s.at(x, y); s.rot = v.rot; s.order = 90 + y; s.commit();
      }
      // what he took drags behind him
      while (v.bags.length < r.carry) { const b = bagPool.get(); b.frame = v.bags.length % 3; v.bags.push({ s: b, x, y }); } while (v.bags.length > r.carry) bagPool.put(v.bags.pop().s);
      v.bags.forEach((b, i) => { const back = boss ? 62 + i * 16 : (r.type === 'fat' ? 46 : 36) + i * 20, side = (i - (v.bags.length - 1) / 2) * (boss ? 34 : 20), bx = x - v.vx * back - v.vy * side, by = y - v.vy * back * 0.8 + v.vx * side * 0.7 + (boss ? 6 : 12), e = Math.min(1, dt * 11); b.x += (bx - b.x) * e; b.y += (by - b.y) * e; const o = b.s; o.at(b.x, b.y); o.size = 0.92; o.rot = -v.vx * 0.24 + (beat(7, i) % 2 ? 0.07 : -0.05); o.order = 100 + b.y; o.commit(); });
      const steal = !boss && r.state === 'drag' && r.carry > 0; if (steal && !v.ring) v.ring = ringPool.get(); if (!steal && v.ring) { ringPool.put(v.ring); v.ring = null; }
      if (v.ring) { const o = v.ring; o.at(x - v.vx * 16, y - v.vy * 10 - 4); o.frame = beat(7) % 3; o.size = r.type === 'fat' ? 1.02 : 0.84; o.order = 640; o.commit(); }
    }
    S.L.rage = rage;
    for (const [id, v] of ratViews) if (!seen.has(id)) { dropRat(v); ratViews.delete(id); }
  }

  function syncTokens(g, dt) {
    const seen = new Set();
    for (const k of g.tokens) {
      seen.add(k.id); let s = tokenViews.get(k.id); if (!s) { s = tokenPool.get(); s.roll = 0; tokenViews.set(k.id, s); }
      const v = Math.abs(k.vz) + Math.abs(k.vx); s.roll += v * dt * 7; const left = C.TOKENS.life - k.age, q = Math.floor(s.roll) % 4; s.frame = [0, 1, 2, 1][q]; s.flip = q === 3 ? -1 : 1; s.at(S.sx(k.x + k.vx * sub), S.sy(k.z + (k.z < C.BOARD.gutterZ ? k.vz * sub : 0)) + 6); s.lift = Math.max(0, k.y + (k.y > 0 ? k.vy * sub : 0)) * S.PY; s.size = 1.06; s.mesh.visible = left > 1.2 || Math.floor(left * 5) % 2 === 0; s.commit();
    }
    for (const [id, s] of tokenViews) if (!seen.has(id)) { tokenPool.put(s); tokenViews.delete(id); }
  }

  // ------------------------------------------------- the truck, 5:40 a.m. ---
  function syncTruck(dt) {
    if (truckT < 0) return; truckT += dt; const u = Math.min(1, truckT / C.TIMING.truckDur), q = u * 2 - 1, half = Math.max(365, (view.r - view.l) / 2 + 175), x = 205 + 365 * q + (half - 365) * q * q * q, y = 712; truck.show(true); truck.at(x, y); truck.frame = beat(9) % 2; truck.order = 100 + y; truck.commit();
    for (const p of pickup) { if (!p.go && x - 96 > p.x - 30) { p.go = true; p.x0 = p.s.x; p.y0 = p.s.y; p.l0 = p.s.lift; p.t = 0; p.wait = p.d; } if (p.go) { if (p.wait > 0) { p.wait -= dt; p.s.commit(); continue; } p.t += dt; const k = Math.min(1, p.t / 0.34); p.s.at(lerp(p.x0, x - 102, k), lerp(p.y0, y, k)); p.s.lift = lerp(p.l0, 34, k) + Math.sin(k * Math.PI) * 66; p.s.rot = k * 1.6; p.s.size = 1 - 0.45 * k; p.s.order = 100 + y - 1 + (k < 0.8 ? 3 : 0); } p.s.commit(); }
    pickup = pickup.filter(p => { if (p.go && p.t >= 0.34) { bagPool.put(p.s); return false; } return true; }); if (u >= 1) { truck.show(false); truckT = -1; pickup.forEach(p => bagPool.put(p.s)); pickup = []; }
  }

  function syncHatch(g) { // shut until night 6. something tries it on night 5
    const cfg = C.NIGHTS[g.night], open = g.night >= 6 && g.phase !== 'title', push = !open && g.phase === 'night' && cfg && cfg.rattle && Math.sin(clock * 1.4) > 0.35; hatch.frame = open ? 2 : push && beat(9) % 2 ? 1 : 0; hatch.x = S.sx(0);
  }

  function addTag(n) { for (let i = 0; i < n && tagN < WALL.length; i++) { const t = WALL[tagN], s = new Sprite('tag').addTo(scene); s.frame = tagN % 4; s.at(t[0], t[1]); s.size0 = t[2]; s.rot = t[3]; s.order = 2 + tagN * 0.01; s.age = -i * 0.16; s.show(false); tags.push(s); tagN++; } }
  function syncTags(dt) { tags.forEach(s => { s.age += dt; s.show(s.age > 0); if (s.age <= 0) return; s.size = s.size0 * (s.age < 0.07 ? 1.35 : 1); s.commit(); }); }

  function syncStorm(dt) {
    storm.forEach(q => { if (!q.s) return; q.delay -= dt; if (q.delay > 0) { q.s.show(false); return; } q.s.show(true); q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > view.b + 60) { q.y = 90; q.x = FX.R(Math.min(-20, view.l), Math.max(410, view.r)); } const s = q.s; s.at(q.x, q.y); s.rot = Math.atan2(q.vx, -q.vy); s.frame = beat(13, q.off) % 4; s.order = 100 + q.y; s.commit(); });
  }
  function startStorm() { const n = Math.min(170, Math.round(64 * Math.max(1, (view.r - view.l) / 430))); while (storm.length < n) storm.push({ s: null }); storm.forEach((q, i) => { if (i >= n) return; q.id = i % 6 === 0 ? 'fat' : i % 2 ? 'rat' : 'rat2'; q.s = ratPools[q.id].get(); q.x = FX.R(Math.min(-20, view.l), Math.max(410, view.r)); q.y = FX.R(60, 190); q.vx = FX.R(-60, 60); q.vy = FX.R(190, 360) * (q.id === 'fat' ? 0.75 : 1); q.delay = 0.3 + Math.random() * 1.5; q.off = FX.R(0, 4); q.s.show(false); }); }

  // --------------------------------------------------------------- events ---
  const at = ev => [S.sx(ev.x), S.sy(ev.z)];
  function handleEvent(ev, g) {
    if (!sceneOn) return; const sv = ev.slotId && slotViews[ev.slotId], rv = ev.ratId && ratViews.get(ev.ratId); let p = ev.x !== undefined ? at(ev) : null; if (rv && rv.px && (ev.type === 'hit' || ev.type === 'swat' || ev.type === 'death')) p = [rv.px, rv.py];
    switch (ev.type) {
      case 'run': reset(); break;
      case 'day': S.setMode('day', false, { rest: (ev.night - 1) * 4 }); break;                      // the days are getting shorter
      case 'nightfall': S.setMode('night', false, { quiet: ev.quiet }); FX.scatter(); break;
      case 'nightClear': S.setMode('day', false, { rest: S.L.rest }); break;
      case 'storm': S.setMode('storm'); startStorm(); shake = 14; break;
      case 'swat': if (sv && sv.tower) sv.tower.hit(p[0], p[1]); FX.slash(p[0], p[1] - (ev.rat === 'boss' ? 60 : 0), p[0] >= sv.x ? 1 : -1, sv.tower && sv.tower.big ? 1.15 : 0.9); break;
      case 'hit': if (rv) rv.hitT = 0.07; break;
      case 'snap': if (sv && sv.tower) sv.tower.hit(); FX.burst(p[0], p[1] + 14, 0.95); break;
      case 'death': { const boss = ev.rat === 'boss'; if (ev.src === 'trap' && ev.rat !== 'fat' && !boss) { for (const id in slotViews) { const t = slotViews[id].tower; if (t instanceof TrapView && t.kick > 0) t.got = 1.1; } break; }   // he's still in it
        const src = nearestCat(p); let dx = 0, dy = 0.3; if (src && !boss) { const m = Math.hypot(p[0] - src[0], p[1] - src[1]) || 1; dx = (p[0] - src[0]) / m; dy = (p[1] - src[1]) / m; } FX.dead(boss ? 'king' : rv ? rv.id : 'rat', p[0], p[1], rv && !boss && rv.rot || 0, boss ? 0 : dx, boss ? 0 : dy); break; }
      case 'grab': shake = Math.max(shake, 7); break;
      case 'escape': if (view.r > 430) getaway(ev, p, rv); shake = Math.max(shake, 8); addTag(ev.bags); break;
      case 'marked': shake = 16; { const s = new Sprite('marked').addTo(scene); s.at(243, 131); s.size0 = 1; s.rot = -0.015; s.order = 3; s.age = 0; tags.push(s); } break;
      case 'place': case 'upgrade': FX.scatter(p[0], p[1], 90); break;
      case 'sell': FX.puff(p[0], p[1], 1.6); break;
      case 'stash': if (sv && sv.tower) { const t = sv.tower; t.inbound = (t.inbound || 0) + 1; FX.flyTo('bag', S.sx(ev.fx), S.sy(ev.fz), sv.x, sv.y - 58, { life: 0.36, s0: 0.95, s1: 0.55, arc: 70, end: () => { t.inbound = Math.max(0, t.inbound - 1); t.hit(); } }); } break;
      case 'unload': if (sv && sv.tower) sv.tower.hit(); break;
      case 'tug': if (rv) { rv.tug = 0.12; FX.slash(rv.x, rv.y - 40, 1, 0.9); shake = Math.max(shake, 3); } break;
      case 'sunup': S.setMode('day', false, { rest: S.L.rest }); break;
      case 'rearm': if (sv && sv.tower && !ev.free) sv.tower.kick = 0.16; break;
      case 'denied': if (sv && sv.tower) sv.tower.deny = 0.3; break;
      case 'tokenGrab': FX.flyTo('token', p[0], p[1], g.slots.some(s => s.tower && s.tower.type === 'bin') ? 200 : 122, 822); break;   // to its counter, which moves over once there's a bin to count
      case 'nearMiss': FX.burst(p[0], p[1], 1); shake = Math.max(shake, 4); break;
      case 'recover': FX.burst(p[0], p[1] - (ev.rat === 'boss' ? 60 : 0), ev.rat === 'boss' ? 1.7 : 0.8); shake = Math.max(shake, ev.rat === 'boss' ? 8 : 0); break;
      case 'bagLand': if (ev.to === 'pile') { const v = pileViews[ev.pile]; FX.puff(v.x + (Math.random() < 0.5 ? -26 : 26), v.y + 6, 0.8); } break;
      case 'bank': pileViews.forEach(v => { v.bags.forEach((b, k) => pickup.push({ s: b, x: v.x, t: -1, d: k * 0.07 })); v.bags = []; }); truckT = 0; break;
      case 'bossEnter': shake = Math.max(shake, 18); FX.puff(p[0] - 60, p[1] + 22, 2, { delay: 0.7 }); FX.puff(p[0] + 60, p[1] + 22, 2, { delay: 0.78 }); break;
      case 'bossEnrage': shake = 20; FX.burst(p[0], p[1] - 90, 2.4); break;
      case 'bossDeath': shake = 24; slice = { s: new Sprite('slice').addTo(scene), x: p[0], y: p[1], t: 0 }; break;
    }
  }
  // on a wide window a thief can be seen all the way off it
  function getaway(ev, p, rv) {
    const boss = ev.rat === 'boss', d = p[0] < W / 2 ? -1 : 1, v = boss ? 90 : 150, far = (d < 0 ? p[0] - view.l : view.r - p[0]) + 110, id = boss ? (rv && rv.s.id) || 'king' : rv ? rv.id : 'rat', life = far / v;
    FX.mark(id, p[0], p[1], { life, fps: 0, order: 100 + p[1], rot: boss ? 0 : d * Math.PI / 2, tick: q => { q.s.frame = Math.floor(q.age * (boss ? 5 : 13)) % 4; q.s.at(p[0] + d * v * q.age, p[1]); } });
    for (let i = 0; i < ev.bags; i++) FX.mark('bag', p[0], p[1], { life, fps: 0, f0: i % 3, size: 0.92, order: 101 + p[1], tick: q => { q.s.frame = i % 3; q.s.at(p[0] + d * v * q.age - d * ((boss ? 62 : 40) + i * 20), p[1] + 10); q.s.rot = -d * 0.24 + (Math.floor(q.age * 7 + i) % 2 ? 0.07 : -0.05); } });
  }
  function nearestCat(p) { let b = null, bd = 1e9; for (const id in slotViews) { const v = slotViews[id]; if (!v.tower || !(v.tower instanceof CatView)) continue; const d = Math.hypot(v.x - p[0], v.y - p[1]); if (d < bd) { bd = d; b = [v.x, v.y]; } } return b; }

  // One arrow, only ever in three places: the first cat, a thief you have never stopped, the king with your bags. Bins with room ask for bags in hand.
  let binArrows = null, reachOpen = false;
  function syncPointers(g) {
    if (!binArrows) { binArrows = {}; C.SLOTS.forEach(s => { const a = new Sprite('arrow').addTo(scene).show(false); a.order = 1100; binArrows[s.id] = a; }); }
    let to = null;
    if (g.phase === 'day' && g.night === 1 && !g.hand && !g.flying.length && !g.slots.some(s => s.tower) && !reachOpen) { const best = g.piles.reduce((a, b) => b.bags > a.bags ? b : a), v = slotViews[best.idx === 2 ? 'hydrant' : 'stoopRail']; to = { x: v.x, y: v.y - 36, f: 2, fps: 2.6, at: C.SLOTS.find(s => s.id === (best.idx === 2 ? 'hydrant' : 'stoopRail')) }; }
    else if (g.phase === 'night') {
      const k = g.rats.find(r => r.type === 'boss' && r.state === 'drag' && r.carry > 0), kv = k && ratViews.get(k.id);
      if (kv) to = { x: kv.x + 6, y: kv.y - 196, f: 1, fps: 7, at: k };
      else if (!g.stats.recovers && g.night <= 4) { const r = g.rats.find(r => r.state === 'drag' && r.carry > 0 && r.type !== 'boss'), v = r && ratViews.get(r.id); if (v) to = { x: v.x - v.vx * 16, y: v.y - 54, f: 1, fps: 7, at: r }; }
    }
    handDown.show(!!to); if (to) { handDown.to = to.at; handDown.frame = to.f; handDown.at(to.x, to.y - (beat(to.fps) % 2 ? 9 : 0)); handDown.commit(); }
    for (const s of g.slots) { const a = binArrows[s.id], t = s.tower, on = g.phase === 'day' && g.hand > 0 && t && t.type === 'bin' && t.bags < t.cap && !C.TRUCK_NIGHTS.includes(g.night) && g.night < 10;   // not on pickup eve: hiding it then is a mistake we shouldn't suggest
      a.show(!!on); a.to = s; if (on) { a.frame = 0; a.size = 0.8; a.at(S.sx(s.x), S.sy(s.z) - (t.level === 2 ? 128 : 110) - (beat(2.6, 1) % 2 ? 7 : 0)); a.commit(); } }
  }

  // An arrow is a button for whatever it points at. Returns that spot on the street, or null.
  const arrows = () => [...pileViews.map(v => v.arrow), handDown, ...Object.values(binArrows || {})].filter(a => a && a.visible && a.to);
  function arrowAt(sx, sy) {
    let best = null, bd = 1e9;
    for (const a of arrows()) {
      const up = a.ky < 0 ? 1 : -1, t = (sy - a.y) * up / (a.h * a.size), dx = Math.abs(sx - a.x) / a.size;     // t: 0 at the tip, 1 at the tail
      if (t < -0.12 || t > 1.1 || dx > (t < 0.55 ? 31 : 17)) continue;                                          // wide at the head, narrow at the tail
      const d = Math.hypot(sx - a.x, sy - a.y - up * a.h * a.size / 2); if (d < bd) { bd = d; best = a.to; }
    }
    return best && { x: best.x, z: best.z };
  }

  // how far he reaches, drawn on the ground while a slot menu is open; dashed is what the upgrade would add
  function reach(slot, r, r2) {
    reachOpen = !!slot; if (!sceneOn) return; const set = (m, v) => { m.visible = !!(slot && v); if (!m.visible) return; const x = S.sx(slot.x), y = S.sy(slot.z), R = v * S.PX, u = m.material.uniforms; u.uC.value.set(x, y); u.uR.value = R; u.uA.value = 1; m.setRect(x - R - 8, y - R * S.PZ / S.PX - 8, x + R + 8, y + R * S.PZ / S.PX + 8); }; set(ringA, r); set(ringB, r2);
  }

  // ----------------------------------------------------------------- loop ---
  function sync(g, dt, now, ahead) {
    clock = now; sub = Math.min(ahead || 0, 1 / 30); if (!sceneOn || covered) return; S.updateLight(dt);
    syncHatch(g); props.forEach(p => p.commit()); syncTowers(g, dt); syncPiles(g, dt); syncHand(g, dt); syncFlying(g, dt); syncRats(g, dt); syncTokens(g, dt); syncTruck(dt); syncTags(dt); if (g.phase === 'storm' || g.phase === 'over') syncStorm(dt);
    if (slice) { slice.t += dt; const k = Math.min(1, slice.t / 1.25), s = slice.s; s.at(lerp(slice.x, 59, k), lerp(slice.y, 184, k)); s.lift = Math.sin(k * Math.PI) * 170 + 20 * (1 - k); s.rot = Math.floor(slice.t * 12) * 0.7; s.size = 1.3 * (1 - k * 0.7); s.order = 1250; s.commit(); if (k >= 1) { s.removeFrom(scene); slice = null; FX.puff(59, 188, 1); } }
    syncPointers(g); FX.update(g, dt, now);
    if (S.calm) shake = 0;
    if (shake > 0.4) { camera.position.x = (Math.random() - 0.5) * shake; camera.position.y = (Math.random() - 0.5) * shake; shake *= Math.pow(0.006, dt); } else { camera.position.x = 0; camera.position.y = 0; shake = 0; }
  }
  function draw() { if (sceneOn && !covered) renderer.render(scene, camera); }
  const cover = v => { covered = v; };                                                    // the gate is down: nobody can see the street, so don't draw it
  const stats = () => { const r = renderer.info.render; return { calls: r.calls, triangles: r.triangles }; };

  return { init, ready, resize, pace, reach, arrows, arrowAt, reset, sync, draw, cover, handleEvent, project: S.project, unproject: S.unproject, setMode: S.setMode, stats };
})();
