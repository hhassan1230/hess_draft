/* ============================================================================
   RAT CITY — src/fx.js
   The few marks that aren't somebody. Each is a drawing that is there and then
   isn't: no fades, no particles, no words. Budgeted by rarity (GDD §8): a swat
   is three claw lines, a dead rat gets crossed out, the king gets crossed out big.
   ========================================================================== */

const FX = (() => {
  const S = Stage, live = [], pools = {};
  let scene = null, clock = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const P = (id, warm) => pools[id] || (pools[id] = S.pool(scene, id, warm || 0));
  function init(sc) { scene = sc; [['puff', 14], ['slash', 5], ['cross', 8], ['burst', 3], ['shadow', 10], ['rat', 3], ['rat2', 3], ['fat', 2]].forEach(p => P(p[0], p[1])); buildLife(); }

  // one mark: frames per second, how long it stays, and an optional tick
  function mark(id, x, y, o) {
    const p = P(id), s = p.get(), q = Object.assign({ s, p, x, y, life: 0.2, fps: 12, age: 0, delay: 0, size: 1, rot: 0, flip: 1, order: null, f0: 0, stay: false }, o);
    s.set(id); s.show(q.delay <= 0); live.push(q); put(q); return q;
  }
  function put(q) { const s = q.s, n = Math.floor(q.age * q.fps); s.frame = q.f0 + (q.stay ? Math.min(n, s.n - 1 - q.f0) : n % (s.n - q.f0)); s.at(q.x, q.y); s.size = q.size; s.rot = q.rot; s.flip = q.flip; s.order = q.order; if (q.tick) q.tick(q, Math.min(1, q.age / q.life)); s.commit(); }
  function step(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const q = live[i]; if (q.delay > 0) { q.delay -= dt; if (q.delay > 0) continue; q.s.show(true); q.age = -dt; }
      q.age += dt; if (q.age >= q.life) { if (q.end) q.end(q); q.p.put(q.s); live.splice(i, 1); continue; } put(q);
    }
  }

  // ------------------------------------------------------------- the kit ---
  const puff = (x, y, k, o) => mark('puff', x, y, Object.assign({ life: 0.25, size: k || 1, flip: Math.random() < 0.5 ? -1 : 1 }, o || {}));
  const slash = (x, y, dir, k) => mark('slash', x, y - 8, { life: 0.17, size: k || 1, flip: dir, stay: true, order: 1000 });
  const burst = (x, y, k) => mark('burst', x, y, { life: 0.17, size: k || 1, stay: true, order: 1000 });
  // he's had it: knocked back, eyes crossed, then crossed out like a word somebody changed their mind about
  function dead(id, x, y, rot, dx, dy) {
    const k = id === 'fat' ? 1.15 : id === 'king' ? 2.7 : 0.78, up = id === 'king', life = up ? 1.7 : 0.52, h = up ? 96 : 0;
    const q = mark(id, x, y, { life, fps: 0, f0: 6, rot, order: up ? 100 + y : 650 + y * 0.01 }), fx = dx * 26, fy = dy * 20; q.tick = (p, u) => { const e = 1 - Math.pow(1 - Math.min(1, p.age / 0.12), 2); p.s.at(x + fx * e, y + fy * e); p.s.hit = p.age < 0.07 ? 1 : 0; p.s.frame = 6; };
    mark('cross', x + fx, y + fy - h, { delay: up ? 0.25 : 0.08, life: life - (up ? 0.25 : 0.08), fps: up ? 4 : 12, stay: true, size: k, rot: R(-0.25, 0.25), order: up ? 900 : 660 + y * 0.01 });
    puff(x + fx, y + fy + (up ? -20 : 4), up ? 3.4 : k * 1.2, { delay: life, life: up ? 0.36 : 0.25, fps: up ? 8 : 12 });
  }
  // something small crosses the board in an arc: a coin to its counter, a bag to its bin
  const flyTo = (id, x, y, tx, ty, o) => { const q = mark(id, x, y, Object.assign({ life: 0.4, order: 1300, fps: 0 }, o || {})), arc = o && o.arc || 46, s0 = o && o.s0 || 1, s1 = o && o.s1 || 0.7; q.tick = (p, u) => { const e = u * u * (3 - 2 * u); p.s.at(x + (tx - x) * e, y + (ty - y) * e - Math.sin(u * Math.PI) * arc); p.s.size = s0 + (s1 - s0) * u; if (id === 'token') p.s.frame = [0, 1, 2, 1][Math.floor(p.age * 16) % 4]; else p.s.rot = u * 1.3; }; return q; };

  // ------------------------------------------------------- the block alive ---
  let birds = [], eyes = [];
  const HOME = [[310, 288], [240, 289]], SPOTS = [[318, 116], [336, 140], [352, 122], [327, 154], [345, 100], [50, 190], [66, 191], [372, 150]];
  function buildLife() {
    birds = HOME.map((h, i) => ({ s: new S.Sprite('pigeon').addTo(scene), hx: h[0], hy: h[1], x: h[0], y: h[1], st: 'peck', t: i * 1.3, dir: i ? 1 : -1, h: 0, vx: 0, vy: 0 }));
    eyes = SPOTS.map((e, i) => ({ s: new S.Sprite('eyes').addTo(scene), x: e[0], y: e[1], t: R(0, 4), on: 0 }));
  }
  function scatter(x, y, r) { birds.forEach(p => { if (p.st !== 'gone' && p.st !== 'fly' && (r === undefined || Math.hypot(p.x - x, p.y - y) < r)) { p.st = 'fly'; p.t = 0; p.vx = (x === undefined ? p.dir : Math.sign(p.x - x) || 1) * R(110, 170); p.vy = R(-150, -90); p.dir = Math.sign(p.vx); } }); }
  function life(g, dt) {
    const day = S.L.mode === 'day' && S.L.fall < S.L.rest + 20;
    for (const p of birds) { // two pigeons on the scaffolding. they leave when it gets dark, like everyone
      const s = p.s; p.t += dt; const beat = Math.floor(p.t * 11) % 2;
      if (p.st === 'gone') { if (day && p.t > 0) { p.st = 'land'; p.t = 0; p.x0 = p.hx + p.dir * -150; p.y0 = p.hy - 190; } else { s.show(false); continue; } }
      s.show(true);
      if (p.st === 'land') { const u = Math.min(1, p.t / 1.1); p.x = p.x0 + (p.hx - p.x0) * u; p.y = p.y0 + (p.hy - p.y0) * u * (2 - u); s.frame = 2 + beat; if (u >= 1) { p.st = 'peck'; p.t = 0; } }
      else if (p.st === 'fly') { p.x += p.vx * dt; p.y += p.vy * dt; s.frame = 2 + beat; if (p.t > 2.4) { p.st = 'gone'; p.t = -R(1.2, 4); } }
      else if (!day) { scatter(); continue; }
      else { const c = p.t % 3.1; if (c > 2.5) { p.x += p.dir * 14 * dt; s.frame = 0; if (Math.abs(p.x - p.hx) > 13) p.dir = Math.sign(p.hx - p.x); } else s.frame = c > 0.8 && c < 1.7 && Math.floor(c * 6) % 2 ? 1 : 0; }
      s.at(p.x, p.y); s.flip = p.dir >= 0 ? 1 : -1; s.order = p.st === 'fly' || p.st === 'land' ? 1100 : 66; s.commit();
    }
    // eyes in the alley and the grate: a few on any night, a crowd on the quiet one
    const n = g && g.night || 0, dusk = S.L.mode === 'night' && S.L.since > 1.5, crowd = n >= 9 ? 8 : n >= 5 ? 4 : 2;
    eyes.forEach((e, i) => { e.t -= dt; if (e.t <= 0) { e.on = e.on ? 0 : 1; e.t = e.on ? R(1.4, 3.8) : R(0.5, 3) * (n >= 9 ? 0.5 : 1); } const show = dusk && i < crowd && e.on; e.s.show(!!show); if (show) { e.s.at(e.x, e.y); e.s.size = 0.62; e.s.order = 20; e.s.commit(); } });
  }
  function reset() { live.forEach(q => q.p.put(q.s)); live.length = 0; birds.forEach(p => { p.st = 'gone'; p.t = -R(0.1, 0.9); }); }
  function update(g, dt, now) { clock = now; step(dt); life(g, dt); }

  return { init, reset, update, mark, puff, slash, burst, dead, flyTo, scatter, R, count: () => live.length };
})();
