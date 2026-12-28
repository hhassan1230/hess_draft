/* ============================================================================
   RAT CITY — src/art.js
   Every picture in the game. assets/art.js (packed by build.js from
   assets/art/*.webp + assets/manifest.json) defines window.RAT_ART as
   id -> { src, w, h, ax, ay, n }: size of one frame on the 390x844 stage, anchor
   point, number of frames. Frames sit side by side; the top row is inked for
   daylight, the bottom row for dark. To swap a drawing: replace
   assets/art/<id>.webp, run `node build.js`. If the pack is missing entirely,
   flat stand-ins are drawn so the game still plays.
   ========================================================================== */

const Art = (() => {
  const src = (typeof window !== 'undefined' && window.RAT_ART) || {};
  const tex = {}, meta = {};
  const BLANK = { w: 40, h: 40, ax: 0.5, ay: 0.9, n: 1 };
  const MASK = /^(facade|windows|ground|skyline|lights)$/;      // shapes the shaders color in: opaque, tiling
  const canCanvas = () => typeof document !== 'undefined' && !!document.createElement('canvas').getContext;

  function wrap(image, o) {
    const t = new THREE.Texture(image);
    t.flipY = false;                                   // v = 0 is the top row everywhere in this game
    t.premultiplyAlpha = !(o && o.opaque);
    if (o && o.one) t.format = THREE.LuminanceFormat;  // a shape needs one number per pixel, not four: a quarter of the memory
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;   // line work stays a line
    if (o && o.repeat) t.wrapS = THREE.RepeatWrapping;
    if (o && o.repeatBoth) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.needsUpdate = true;
    return t;
  }
  function canvas(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }

  function load(done) {
    const ids = Object.keys(src);
    ids.forEach(id => { meta[id] = src[id]; });
    if (!ids.length || typeof Image === 'undefined') { done(); return; }
    let left = ids.length; const tick = () => { if (--left === 0) done(); };
    ids.forEach(id => {
      if (/^(ui_|icon$)/.test(id)) { tick(); return; }  // the page's own pictures: CSS loads those
      const im = new Image();
      im.onload = () => { const shape = MASK.test(id), two = id === 'lights'; tex[id] = wrap(im, { opaque: shape, repeat: shape && !two, one: shape && !two }); tick(); };
      im.onerror = tick;
      im.src = src[id].src;
    });
  }

  // stand-ins: palette-true blobs, only ever seen if assets/art.js didn't load
  const TONE = [[/^(rat|fat)/, '#6B4E71'], [/^king/, '#4A3350'], [/^(cat|bin|paw|leap|trap|slot)/, '#2A9D8F'], [/^(bag|truck|slice|arrow)/, '#F2C14E'], [/^(tag|marked|ring|under)/, '#E63946']];
  function standIn(id) {
    if (!canCanvas()) return null;
    if (MASK.test(id)) return wrap(canvas(4, 4, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 4, 4); }), { opaque: true, repeat: true });
    const hit = TONE.find(t => t[0].test(id));
    return wrap(canvas(64, 128, c => { [0, 64].forEach(y => { c.fillStyle = hit ? hit[1] : '#F4F1EA'; c.beginPath(); c.ellipse(32, y + 32, 24, 27, 0, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = y ? '#F4F1EA' : '#000'; c.stroke(); }); }));
  }
  const get = id => tex[id] || (tex[id] = standIn(id));
  const info = id => meta[id] || BLANK;
  const board = () => Object.keys(tex);                 // everything the canvas draws

  // a little tooth for the edges the shaders cut themselves: tiling noise
  function grain() {
    if (!canCanvas()) return null;
    const N = 128, a = new Float32Array(N * N); let s = 90210; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const add = (cell, amp) => { const n = N / cell, g = []; for (let i = 0; i < n * n; i++) g.push(r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), G = (i, j) => g[(j % n) * n + (i % n)]; a[y * N + x] += amp * ((G(x0, y0) * (1 - u) + G(x0 + 1, y0) * u) * (1 - v) + (G(x0, y0 + 1) * (1 - u) + G(x0 + 1, y0 + 1) * u) * v); } };
    add(2, 0.4); add(8, 0.35); add(16, 0.25);
    return wrap(canvas(N, N, c => { const d = c.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, (a[i] - 0.5) * 1.9 * 255 + 128)); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); }), { opaque: true, repeatBoth: true });
  }

  // hand the interface its pictures as --art-* variables.
  // Blob URLs keep the style engine from re-reading 100 KB strings; data URLs are the fallback.
  function toCSS() {
    const root = typeof document !== 'undefined' && document.documentElement; if (!root || !root.style.setProperty) return;
    const put = (id, url) => root.style.setProperty('--art-' + id.replace(/^ui_/, '').replace(/_/g, '-'), 'url("' + url + '")');
    const ids = Object.keys(src).filter(id => /^ui_/.test(id)); ids.forEach(id => put(id, src[id].src));
    try {
      const blob = id => { const p = src[id].src.split(','), bin = atob(p[1]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: p[0].slice(5).split(';')[0] })); };
      const probe = new Image(), first = blob('ui_bag'); probe.onload = () => ids.forEach(id => put(id, blob(id))); probe.src = first;
    } catch (e) { /* data URLs already in place */ }
  }

  return { load, get, info, board, grain, toCSS, has: id => !!src[id] };
})();
