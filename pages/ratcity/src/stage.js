/* ============================================================================
   RAT CITY — src/stage.js
   The lens and the paper.

   LENS   The sim thinks in (x, z) on a sidewalk; the picture is a 390x844 stage.
          project/unproject are the only bridge between the two.
   PAPER  The block is black and white. By day it is ink on bone; in the dark the
          same drawing is bone on ink. There is no other lighting. One function,
          dark(p), answers "is it dark here?" for any point of the stage, and the
          street, the storefronts and every drawing ask it per pixel, so a rat
          crossing the edge of the lamplight flips as he crosses.
          Night is the buildings' shadow, coming down the block.
   ========================================================================== */

const Stage = (() => {
  const W = CONFIG.VIEW.W, H = CONFIG.VIEW.H;

  // ----------------------------------------------------------------- lens ---
  const PX = 195 / 4.3, PZ = 36, Y0 = 514.6, PY = 42;   // stage px per world unit: across, down the block, up
  const WALL = 164, CURB = 632;                         // stage y where buildings meet sidewalk, and sidewalk meets street
  const sx = x => 195 + x * PX, sy = (z, y) => Y0 + z * PZ - (y || 0) * PY;
  const project = (x, y, z) => ({ sx: sx(x), sy: sy(z, y) });
  const unproject = (px, py) => ({ x: (px - 195) / PX, z: (py - Y0) / PZ });

  // ---------------------------------------------------------------- paper ---
  const FALL = 480;                                     // how far the shadow has to come down to cover everything
  const G = { uFall: { value: 0 }, uLamp: { value: [0, 0] }, uWin: { value: 0 }, uRage: { value: 0 }, uSky: { value: null }, uLights: { value: null }, uGrain: { value: null } };
  const L = { mode: 'day', fall: 0, rest: 0, since: 99, rage: 0, quiet: false };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const calm = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setMode(mode, instant, o) {
    if (mode !== L.mode) L.since = 0;
    L.mode = mode; L.quiet = !!(o && o.quiet); if (o && o.rest !== undefined) L.rest = o.rest;
    if (instant) { L.since = 99; L.fall = mode === 'day' ? L.rest : FALL; L.rage = 0; }
  }
  // a tube warming up: on, off, on. Twice, never a strobe.
  const strike = (t, at) => { const u = t - at; return u < 0 ? 0 : u < 0.08 ? 1 : u < 0.24 ? 0 : 1; };
  function updateLight(dt) {
    L.since += dt; const night = L.mode !== 'day';
    if (night) L.fall = Math.min(FALL, L.fall + dt * (90 + L.fall * 1.7));             // creeps, then rushes
    else L.fall += (L.rest - L.fall) * Math.min(1, dt * 3.4);
    G.uFall.value = L.fall; const on = L.mode === 'night';
    G.uLamp.value[0] = on ? strike(L.since, 1.15) : 0; G.uLamp.value[1] = on ? strike(L.since, 1.6) * (L.quiet ? 0 : 1) : 0;
    if (L.mode === 'storm') { G.uLamp.value[0] = L.since < 0.5 ? 1 : 0; G.uLamp.value[1] = L.since < 0.16 ? 1 : 0; }   // out, one by one
    G.uWin.value = on ? clamp01((L.since - 0.4) / 2.2) : L.mode === 'storm' ? (L.since < 0.5 ? 1 : 0) : 0;
    G.uRage.value = L.rage ? 1 : 0;
  }

  // -------------------------------------------------------------- shaders ---
  const f = n => { const s = String(Math.round(n * 1000) / 1000); return /\./.test(s) ? s : s + '.0'; };
  const hex = h => `vec3(${[1, 3, 5].map(i => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(',')})`;
  const COMMON = `
    precision highp float; varying vec2 vP; uniform sampler2D uSky, uLights, uGrain; uniform float uFall, uRage; uniform vec2 uLamp;
    const vec3 INK = vec3(0.0), BONE = ${hex(PALETTE.boneWhite)}, RED = ${hex(PALETTE.dangerRed)}, TEAL = ${hex(PALETTE.towerTeal)};
    float dark(vec2 p) {
      float d = p.y - ${f(WALL)} - uFall, s = d <= 0.5 ? 1.0 : d > 188.0 ? 0.0 : texture2D(uSky, vec2((p.x + 320.0) / 1030.0, d / 190.0)).r;
      s = max(s, step(${f(CURB)}, p.y + (texture2D(uGrain, p / 97.0).r - 0.5) * 3.0));
      vec2 q = vec2(p.x / 390.0, (p.y - ${f(WALL)}) / 316.0), l = q.x > 0.002 && q.x < 0.998 && q.y > 0.0 && q.y < 0.998 ? texture2D(uLights, q).rg * uLamp : vec2(0.0);
      return smoothstep(0.38, 0.62, s) * (1.0 - smoothstep(0.38, 0.62, max(l.r, l.g)));
    }`;
  const FLATVS = `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const GROUND_FS = `${COMMON} uniform sampler2D map;
    void main() {
      float k = dark(vP), ink = texture2D(map, vec2((vP.x + 65.0) / 520.0, (vP.y - ${f(WALL)}) / 480.0)).r * step(vP.y, ${f(WALL + 479)});
      gl_FragColor = vec4(mix(mix(BONE, INK, k), mix(INK, mix(BONE, RED, uRage), k), ink), 1.0);
    }`;
  const FACADE_FS = `${COMMON} uniform sampler2D map, uPanes; uniform float uWin;
    void main() {
      vec2 uv = vec2((vP.x + 320.0) / 1030.0, (vP.y - 50.0) / 118.0); float in_ = step(0.0, uv.y), ink = texture2D(map, uv).r * in_, w = texture2D(uPanes, uv).r * in_;
      float lit = step(0.03, w) * step(1.02 - w, uWin);                           // glass: the brighter the pane in the file, the sooner it comes on
      vec3 c = mix(INK, mix(BONE, RED, uRage), ink); gl_FragColor = vec4(mix(c, mix(BONE, INK, ink), lit), 1.0);
    }`;
  // how far a cat reaches: one chalk line in his color
  const RING_FS = `${COMMON} uniform vec2 uC; uniform float uR, uDash, uA;
    void main() {
      vec2 q = vec2(vP.x - uC.x, (vP.y - uC.y) * ${f(PX / PZ)}); float a = atan(q.y, q.x), n = texture2D(uGrain, vec2(a * 0.9, uR * 0.013)).r, g = texture2D(uGrain, vP / 60.0).r;
      float e = abs(length(q) - uR - (n - 0.5) * 4.0) - 1.2 - n * 0.8; float k = (1.0 - smoothstep(-0.7, 0.7, e)) * smoothstep(0.16, 0.30, g) * uA; if (uDash > 0.5) k *= step(0.42, fract(a * uR / 26.0));
      gl_FragColor = vec4(TEAL * k, k);
    }`;
  const SPRITE_VS = `uniform vec2 uSize, uAnchor, uPos, uScale; uniform float uRot; varying vec2 vUv, vP;
    void main() { vUv = uv; vec2 p = (uv - uAnchor) * uSize * uScale; float c = cos(uRot), n = sin(uRot); vP = uPos + vec2(c * p.x - n * p.y, n * p.x + c * p.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 0.0, 1.0); }`;
  const SPRITE_FS = `${COMMON} varying vec2 vUv; uniform sampler2D map; uniform float uN, uF, uHit, uAlpha; uniform vec2 uClip;
    void main() {
      if (vP.y < uClip.x || vP.y > uClip.y) discard;                              // still inside the hole he's climbing out of
      float k = dark(vP), u = (vUv.x + uF) / uN, v = vUv.y * 0.5;
      vec4 t = mix(texture2D(map, vec2(u, v)), texture2D(map, vec2(u, v + 0.5)), k);   // top row: black line. bottom row: white line
      t.rgb = mix(t.rgb, mix(INK, BONE, k) * t.a, uHit); gl_FragColor = t * uAlpha;    // struck: for a moment he is only a shape
    }`;

  // ------------------------------------------------------------- geometry ---
  let sheet = null;
  function quad(x0, y0, x1, y1) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); return g;
  }
  const PM = () => ({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  function slab(fs, uniforms, order) { // full-width painted planes (street, storefronts, reach)
    const m = new THREE.Mesh(quad(0, 0, 1, 1), new THREE.ShaderMaterial(Object.assign(PM(), { uniforms: Object.assign({}, G, uniforms), vertexShader: FLATVS, fragmentShader: fs })));
    m.frustumCulled = false; m.renderOrder = order; m.setRect = (a, b, c, d) => { m.geometry.dispose && m.geometry.dispose(); m.geometry = quad(a, b, c, d); }; return m;
  }

  // ------------------------------------------------------------- drawings ---
  // One drawing at a time from a file of frames. Nothing is bent, tinted or faded: to move, it gets another drawing.
  class Sprite {
    constructor(id) {
      if (!sheet) sheet = quad(0, 0, 1, 1); const V2 = (x, y) => ({ value: new THREE.Vector2(x, y) }), N = v => ({ value: v });
      this.u = Object.assign({}, G, { map: N(null), uSize: V2(1, 1), uAnchor: V2(0.5, 1), uPos: V2(0, 0), uScale: V2(1, 1), uClip: V2(-1e4, 1e4), uRot: N(0), uN: N(1), uF: N(0), uHit: N(0), uAlpha: N(1) });
      this.mesh = new THREE.Mesh(sheet, new THREE.ShaderMaterial(Object.assign(PM(), { uniforms: this.u, vertexShader: SPRITE_VS, fragmentShader: SPRITE_FS }))); this.mesh.frustumCulled = false; this.id = null; this.fresh(); this.set(id);
    }
    fresh() { this.x = 0; this.y = 0; this.lift = 0; this.rot = 0; this.kx = 1; this.ky = 1; this.size = 1; this.flip = 1; this.alpha = 1; this.hit = 0; this.order = null; this.frame = 0; this.visible = true; this.mesh.visible = true; this.u.uClip.value.set(-1e4, 1e4); return this; }
    set(id) { if (id === this.id) return this; this.id = id; const m = Art.info(id); this.u.map.value = Art.get(id); this.u.uSize.value.set(m.w, m.h); this.u.uAnchor.value.set(m.ax, m.ay); this.u.uN.value = this.n = m.n || 1; this.w = m.w; this.h = m.h; return this; }
    addTo(scene) { scene.add(this.mesh); return this; }
    removeFrom(scene) { scene.remove(this.mesh); }
    show(v) { this.visible = v; this.mesh.visible = v; return this; }
    at(x, y) { this.x = x; this.y = y; return this; }
    clip(a, b) { this.u.uClip.value.set(a, b); return this; }
    commit() { // y is where the feet are; lift raises the drawing off the ground
      if (!this.visible) return; const u = this.u; u.uPos.value.set(this.x, this.y - this.lift); u.uRot.value = this.rot; u.uScale.value.set(this.size * this.kx * this.flip, this.size * this.ky); u.uF.value = this.frame % this.n; u.uHit.value = this.hit; u.uAlpha.value = this.alpha; this.mesh.renderOrder = this.order !== null ? this.order : 100 + this.y;
    }
  }
  // same drawing, many copies
  function pool(scene, id, warm) {
    const free = [], make = () => new Sprite(id).addTo(scene).show(false); for (let i = 0; i < (warm || 0); i++) free.push(make());
    return { get() { return (free.pop() || make()).fresh(); }, put(s) { s.show(false); free.push(s); } };
  }

  return { calm, W, H, PX, PZ, PY, WALL, CURB, FALL, sx, sy, project, unproject, G, L, setMode, updateLight, clamp01, Sprite, pool, slab, GROUND_FS, FACADE_FS, RING_FS, V2: (x, y) => new THREE.Vector2(x, y) };
})();
