/* Holiday Special: falling snow that settles on a few chosen surfaces.
   One fixed, viewport-sized canvas (safe on long pages and phones). Each collider keeps
   its own height map in element space, so piles travel with sticky headers, scrolling
   and reflow, and are rebuilt whenever an element changes width. */
(function () {
  "use strict";
  var canvas = document.createElement("canvas");
  if (!canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  canvas.className = "snow-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  var COL = 2;                 // px per height-map column
  var rm = matchMedia("(prefers-reduced-motion: reduce)");
  var SNOW = getComputedStyle(document.documentElement).getPropertyValue("--snow").trim() || "#f8f6ef";

  // Surfaces that catch snow. top/left/right are fractions of the element box (for the TV body).
  var SURFACES = [
    { sel: ".tape-btn", cap: 7 },
    { sel: ".cover-art .tv", cap: 14, top: 30 / 340, left: 36 / 420, right: 384 / 420 },
    { sel: ".cover-art .vhs", cap: 9 },
    { sel: ".countdown", cap: 9 },
    { sel: ".channel-btn", cap: 8 },
    { sel: ".shared", cap: 10 },
    { sel: ".egg", cap: 7 },
    { sel: ".static-tv", cap: 10 },
    { sel: "#results .year-head", cap: 9 },
    { sel: ".colophon", cap: 16 }
  ];

  var W = 0, H = 0, dpr = 1, flakes = [], piles = new WeakMap(), colliders = [], visible = new Set();
  var masthead = document.querySelector(".masthead");
  var darkEls = [].slice.call(document.querySelectorAll(".masthead, .cover, .colophon"));
  var sprite = document.createElement("canvas");

  function makeSprite() {
    var R = 6 * dpr, s = sprite;
    s.width = s.height = Math.ceil(R * 2 + 2);
    var c = s.getContext("2d");
    c.clearRect(0, 0, s.width, s.height);
    c.beginPath(); c.arc(s.width / 2, s.height / 2, R, 0, Math.PI * 2);
    c.fillStyle = SNOW; c.fill();
    // A faint rim keeps flakes visible over the cream paper.
    c.lineWidth = Math.max(1, dpr * .8); c.strokeStyle = "rgba(40,48,44,.22)"; c.stroke();
  }

  function flakeCount() { return W < 640 ? 80 : 180; }
  function newFlake(f, anywhere) {
    f = f || {};
    f.r = 1 + Math.random() * 3.2;
    f.x = Math.random() * W;
    f.y = anywhere ? Math.random() * H : -8 - Math.random() * 40;
    f.vy = .45 + f.r * .22 + Math.random() * .3;
    f.vx = (Math.random() - .5) * .3;
    f.ph = Math.random() * 6.28;
    return f;
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var de = document.documentElement;
    W = de.clientWidth || innerWidth; H = de.clientHeight || innerHeight;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    makeSprite();
    var n = rm.matches ? 0 : flakeCount();
    flakes.length = Math.min(flakes.length, n);
    while (flakes.length < n) flakes.push(newFlake(null, true));
    flakes.forEach(function (f) { if (f.x > W) f.x = Math.random() * W; });
  }

  // Track which colliders exist and which are on screen.
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
  }, { rootMargin: "60px 0px" });
  var ro = new ResizeObserver(function (es) { es.forEach(function (e) { var p = piles.get(e.target); if (p) p.stale = true; }); });

  function collect() {
    io.disconnect(); ro.disconnect(); visible.clear();
    colliders = [];
    SURFACES.forEach(function (s) {
      document.querySelectorAll(s.sel).forEach(function (el) { colliders.push(el); el._snow = s; io.observe(el); ro.observe(el); });
    });
  }

  // Colliders may be tilted (the TV and cassette), so each one gets its own local frame:
  // centre, rotation and the unrotated top edge. Flakes are tested and piles drawn in that frame.
  function box(el) {
    var r = el.getBoundingClientRect(), s = el._snow;
    if (!r.width || !r.height) return null;
    var w = el.offsetWidth || el.clientWidth || r.width, h = el.offsetHeight || el.clientHeight || r.height;
    var ang = 0, tf = getComputedStyle(el).transform;
    if (tf && tf !== "none") { var m = new DOMMatrixReadOnly(tf); ang = Math.atan2(m.b, m.a); }
    return {
      cx: r.left + r.width / 2, cy: r.top + r.height / 2, ang: ang,
      cos: Math.cos(ang), sin: Math.sin(ang),
      x: -w / 2 + w * (s.left || 0), w: w * ((s.right || 1) - (s.left || 0)),
      y: -h / 2 + h * (s.top || 0), top: r.top, bottom: r.bottom
    };
  }

  function pileFor(el, b) {
    var p = piles.get(el), n = Math.max(1, Math.round(b.w / COL));
    if (!p || p.stale || p.h.length !== n) {
      var cap = el._snow.cap * (W < 640 ? .8 : 1), max = new Float32Array(n), h = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        // Piles round off towards the edges instead of overhanging them.
        var edge = Math.min(i, n - 1 - i) * COL;
        max[i] = cap * Math.min(1, Math.sqrt(edge / (cap * 1.6)));
        if (rm.matches) h[i] = max[i] * (.32 + .12 * Math.sin(i * .37) * Math.sin(i * .11));
      }
      p = { h: h, max: max, stale: false };
      piles.set(el, p);
    }
    return p;
  }

  function settle(p, col, r) {
    var k = Math.max(1, Math.ceil(r * 1.7 / COL)), n = p.h.length, added = false;
    for (var j = -k; j <= k; j++) {
      var i = col + j;
      if (i < 0 || i >= n || p.h[i] >= p.max[i]) continue;
      p.h[i] = Math.min(p.max[i], p.h[i] + r * 1.1 * (Math.cos(Math.PI * j / k) + 1) / 2);
      added = true;
    }
    // Let steep steps slump so drifts stay soft.
    for (var a = Math.max(1, col - k - 2); a < Math.min(n, col + k + 3); a++) {
      var d = p.h[a] - p.h[a - 1];
      if (d > 1.6) { p.h[a] -= d / 3; p.h[a - 1] += d / 3; }
      else if (d < -1.6) { p.h[a] -= d / 3; p.h[a - 1] += d / 3; }
    }
    return added;
  }

  var boxes = [];
  function measure() {
    boxes.length = 0;
    visible.forEach(function (el) {
      if (!el.isConnected) { visible.delete(el); return; }
      var b = box(el);
      if (!b || b.top > H + 20 || b.bottom < -40) return;
      b.el = el; b.p = pileFor(el, b);
      b.fixed = masthead && masthead.contains(el);
      boxes.push(b);
    });
    return masthead ? masthead.getBoundingClientRect().bottom : 0;
  }

  function step(dt) {
    var t = performance.now() / 1000;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t * .9 + f.ph) * .35) * dt;
      if (f.y > H + 8 || f.x < -10 || f.x > W + 10) { newFlake(f); continue; }
      for (var k = 0; k < boxes.length; k++) {
        var b = boxes[k], dx = f.x - b.cx, dy = f.y - b.cy;
        var lx = b.cos * dx + b.sin * dy, ly = -b.sin * dx + b.cos * dy;
        if (lx < b.x || lx >= b.x + b.w) continue;
        var col = Math.min(b.p.h.length - 1, Math.floor((lx - b.x) / COL));
        var surface = b.y - b.p.h[col];
        // Only catch flakes arriving from above, not ones a scroll jumped past the edge.
        if (ly + f.r >= surface && ly + f.r <= surface + 6 + f.vy * dt) {
          settle(b.p, col, f.r);
          newFlake(f);
          break;
        }
      }
    }
  }

  function draw(clipTop) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = SNOW; ctx.strokeStyle = "rgba(40,48,44,.2)"; ctx.lineWidth = 1;
    boxes.forEach(function (b) {
      var h = b.p.h, n = h.length, any = false;
      for (var i = 0; i < n; i++) if (h[i] > .3) { any = true; break; }
      if (!any) return;
      ctx.save();
      // Snow on scrolling content tucks under the sticky masthead instead of drawing over it.
      if (!b.fixed) { ctx.beginPath(); ctx.rect(0, clipTop, W, H - clipTop); ctx.clip(); }
      ctx.translate(b.cx, b.cy); ctx.rotate(b.ang);
      ctx.beginPath(); ctx.moveTo(b.x, b.y + .5);
      for (i = 0; i < n; i++) ctx.lineTo(b.x + i * COL + COL / 2, b.y + .5 - h[i]);
      ctx.lineTo(b.x + b.w, b.y + .5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b.x, b.y);
      for (i = 0; i < n; i++) ctx.lineTo(b.x + i * COL + COL / 2, b.y - h[i]);
      ctx.lineTo(b.x + b.w, b.y); ctx.stroke();
      ctx.restore();
    });
    if (!flakes.length) return;
    // Flakes read clearly over the pine bands; over the cream listings they stay faint so text stays legible.
    var dark = [];
    darkEls.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) dark.push(r); });
    var s = sprite.width / dpr / 2;
    function flakesIn(alpha) {
      ctx.globalAlpha = alpha;
      for (var i = 0; i < flakes.length; i++) { var f = flakes[i], d = f.r / 6 * s * 2; ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d); }
    }
    ctx.save(); ctx.beginPath();
    dark.forEach(function (r) { ctx.rect(r.left, r.top, r.width, r.height); });
    ctx.clip(); flakesIn(.9); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
    dark.forEach(function (r) { ctx.rect(r.left, r.top, r.width, r.height); });
    ctx.clip("evenodd"); flakesIn(.4); ctx.restore();
    ctx.globalAlpha = 1;
  }

  var raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(3, (now - last) / 16.67) : 1;
    last = now;
    var clipTop = measure();
    step(dt);
    draw(clipTop);
    if (!rm.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  var t1, t2;
  function onResize() { clearTimeout(t1); t1 = setTimeout(function () { size(); kick(); }, 150); }
  function onMutate() { clearTimeout(t2); t2 = setTimeout(function () { collect(); kick(); }, 150); }

  size(); collect(); kick();
  addEventListener("resize", onResize);
  // Reduced motion draws a still dusting, so it only needs repainting when things move.
  addEventListener("scroll", function () { if (rm.matches) kick(); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  new MutationObserver(onMutate).observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  new ResizeObserver(function () { if (rm.matches) kick(); }).observe(document.body);
  (rm.addEventListener ? rm.addEventListener.bind(rm, "change") : rm.addListener.bind(rm))(function () {
    colliders.forEach(function (el) { var p = piles.get(el); if (p) p.stale = true; });
    size(); kick();
  });
})();
