/* ---------- Red Hook Ink & Paint: the pens, the paint and the timing ----------
   What every lane cartoon is drawn with, on a 640 × 480 card: ink lines that boil a little from one drawing to the
   next (each drawing held for two frames, the way the old shorts were shot), the pins with faces and rubber-hose limbs,
   the ball, signs, puffs, speed lines, and the eases the gags are timed on. Nothing in here knows about the game. */

export const W = 640, H = 480;
export const INK = '#1A1410';
export const COL = {
  pin: '#F8F2E6', pinShade: '#D8CCB6', stripe: '#B8262F', glove: '#FFFFFF', shoe: '#221A16',
  eye: '#FFFFFF', tongue: '#D9505A', mouth: '#3A1A1E', cap: '#4C5260', capDk: '#323743',
  ball: '#3B2350', ball2: '#6A2A3A', maple: '#D3A45F', mapleDk: '#9C6E38', mapleLt: '#E6BE7E',
  cream: '#F6EEDB', paper: '#F2E6CF', ember: '#FF7A1A', honey: '#FFB347', plum: '#2B1B33', navy: '#0F1A2C',
  teal: '#1F7F8C', mint: '#57E6C9', board: '#F4E8CF', stake: '#8A5A2B', penBlue: '#22305A',
};
export const FONT = { hand: '"Caveat","Bradley Hand",cursive', cond: '"Barlow Condensed","Arial Narrow",Arial,sans-serif', display: 'Fraunces,Georgia,serif' };

/* ---- time ---- */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const lerp = (a, b, k) => a + (b - a) * k;
export const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;              /* a drawing held for two frames at 24 */
export const ones = (t) => Math.floor(t * 24 + 1e-6) / 24;
export const E = {
  in2: (k) => k * k, in3: (k) => k * k * k,
  out2: (k) => 1 - (1 - k) * (1 - k), out3: (k) => 1 - Math.pow(1 - k, 3),
  io: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
  back: (k) => { const s = 1.70158; k -= 1; return k * k * ((s + 1) * k + s) + 1; },
  elastic: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  bounce: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) { k -= 1.5 / d; return n * k * k + 0.75; } if (k < 2.5 / d) { k -= 2.25 / d; return n * k * k + 0.9375; } k -= 2.625 / d; return n * k * k + 0.984375; },
};

/* ---- reduce motion ----
   The player sets MOTION.calm from the game's Reduce motion before each frame. Then a cartoon's shakes go and its
   flashes go; a push of the lens becomes a cut at the middle of the move (cut), or, when the push is too small to read
   as a cut, the shot holds where it started (stay); and the ink stops boiling. */
export const MOTION = { calm: false };
/* the ball a cartoon is about: the outcome from outcomes.js (its type, tags, how many went down, the pins a split
   left, the corner a nine left ringing), or null when it is watched from the menu. The player sets it */
export const PLAY = { o: null };
export const shake = (v) => (MOTION.calm ? 0 : v);
export const flash = (a) => (MOTION.calm ? 0 : a);
export const cut = (k) => (MOTION.calm ? (k < 0.5 ? 0 : 1) : k);
export const stay = (k) => (MOTION.calm ? 0 : k);

/* ---- the boil: a seeded wobble that changes once a drawing ---- */
let BOILD = 0, BOILA = 0.8;
export function boil(drawing, amt) { BOILD = MOTION.calm ? 0 : drawing | 0; BOILA = amt == null ? 0.8 : amt; }
export function hash(a, b, c) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1013, 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967295 * 2 - 1;
}
export const rnd = (a, b, c) => (hash(a, b, c) + 1) / 2;          /* 0..1, the same every time for the same numbers */
/* two hex colours mixed */
export function mix(a, b, k) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const ch = (i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0');
  return '#' + ch(0) + ch(1) + ch(2);
}

/* a path whose points boil */
export class Pen {
  constructor(c, id) { this.c = c; this.id = id | 0; this.i = 0; c.beginPath(); }
  j() { const i = this.i++; return [hash(BOILD, this.id, i * 2) * BOILA, hash(BOILD, this.id, i * 2 + 1) * BOILA]; }
  m(x, y) { const [a, b] = this.j(); this.c.moveTo(x + a, y + b); return this; }
  l(x, y) { const [a, b] = this.j(); this.c.lineTo(x + a, y + b); return this; }
  q(x1, y1, x, y) { const [a, b] = this.j(), [d, e] = this.j(); this.c.quadraticCurveTo(x1 + a, y1 + b, x + d, y + e); return this; }
  b(x1, y1, x2, y2, x, y) { const [a, b] = this.j(), [d, e] = this.j(), [f, g] = this.j(); this.c.bezierCurveTo(x1 + a, y1 + b, x2 + d, y2 + e, x + f, y + g); return this; }
  z() { this.c.closePath(); return this; }
  fill(col) { this.c.fillStyle = col; this.c.fill(); return this; }
  ink(w, col) { const c = this.c; c.lineWidth = w; c.strokeStyle = col || INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); return this; }
}
/* an oval drawn with four boiling curves */
export function oval(c, x, y, rx, ry, id) {
  const k = 0.5523, p = new Pen(c, id);
  p.m(x, y - ry).b(x + rx * k, y - ry, x + rx, y - ry * k, x + rx, y).b(x + rx, y + ry * k, x + rx * k, y + ry, x, y + ry)
    .b(x - rx * k, y + ry, x - rx, y + ry * k, x - rx, y).b(x - rx, y - ry * k, x - rx * k, y - ry, x, y - ry).z();
  return p;
}
export function line(c, x1, y1, x2, y2, w, id, col) { new Pen(c, id).m(x1, y1).l(x2, y2).ink(w, col); }
export function curve(c, x1, y1, cx, cy, x2, y2, w, id, col) { new Pen(c, id).m(x1, y1).q(cx, cy, x2, y2).ink(w, col); }

/* lettering */
export function text(c, s, x, y, size, o) {
  o = o || {};
  c.save();
  c.font = (o.weight || 700) + ' ' + size + 'px ' + (o.font || FONT.hand);
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.rot) { c.translate(x, y); c.rotate(o.rot); x = 0; y = 0; }
  if (o.outline) { c.lineWidth = o.outline; c.strokeStyle = o.outlineCol || INK; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = o.col || INK; c.fillText(s, x, y);
  c.restore();
}

/* ---- the pin: the house's leading man ----
   Stands on (x, y) (its feet, or its base when it has no legs); h is the body's height in px. o:
   id, rot, sx, sy (squash and stretch), legs (length in h) and run (a running phase), arms {l, r} as [elbowX, elbowY,
   handX, handY] in h from the shoulder, look [x, y] (-1..1), open (lids, 0 shut .. 1 open), take (0..1: eyes out on
   stalks, the jaw on the floor), mouth ('smile' 'flat' 'o' 'open' 'frown' 'gulp' 'grit'), talk (0..1 open), brows ('up'
   'worried' 'angry' 'flat' 'sad'), cap, lashes, sling, tag, hold {l, r} (functions that draw a prop at the hand),
   dress (a function (c, h, id, lw) that draws clothes on the body, in the pin's own coords, over the body and under
   the face and the arms in front: pinBody(c, 0, 0, h) is the shape to cut them to), alpha. */
const PIN = [[-0.12, 0], [-0.175, -0.055, -0.215, -0.18, -0.205, -0.31], [-0.195, -0.43, -0.105, -0.5, -0.092, -0.6],
  [-0.085, -0.66, -0.178, -0.68, -0.174, -0.8], [-0.17, -0.94, -0.085, -1.0, 0, -1.0]];
function pinPath(c, h, id) {
  const p = new Pen(c, id), s = h;
  p.m(PIN[0][0] * s, PIN[0][1] * s);
  for (let i = 1; i < PIN.length; i++) { const q = PIN[i]; p.b(q[0] * s, q[1] * s, q[2] * s, q[3] * s, q[4] * s, q[5] * s); }
  for (let i = PIN.length - 1; i >= 1; i--) {
    const q = PIN[i], prev = PIN[i - 1], end = prev.length === 2 ? prev : [prev[4], prev[5]];
    p.b(-q[2] * s, q[3] * s, -q[0] * s, q[1] * s, -end[0] * s, end[1] * s);
  }
  p.z();
  return p;
}
const SHOULDER = [0.17, -0.43], HIP = 0.06;
export function pin(c, x, y, h, o) {
  o = o || {};
  const id = (o.id || 1) * 97, lw = Math.max(1.4, h * 0.022);
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  const legs = (o.legs || 0) * h;
  /* the legs first, under the body */
  if (legs > 0) {
    const run = o.run;
    for (const s of [-1, 1]) {
      let fx = s * HIP * h * 1.4, fy = 0;
      if (run != null) { const ph = run + (s > 0 ? Math.PI : 0); fx = s * HIP * h + Math.cos(ph) * h * 0.11; fy = -Math.max(0, Math.sin(ph)) * h * 0.08; }
      else if (o.dangle) { fx = s * HIP * h * 0.9 + (o.dangle * s) * h * 0.02; }
      const hx = s * HIP * h, hy = -legs;
      curve(c, hx, hy, (hx + fx) / 2 + s * h * 0.025, (hy + fy) / 2, fx, fy - h * 0.02, h * 0.045, id + 11 + s, INK);
      oval(c, fx + s * h * 0.035, fy - h * 0.02, h * 0.065, h * 0.032, id + 13 + s).fill(COL.shoe).ink(lw * 0.8);
    }
    if (run != null && o.blur) { c.save(); c.globalAlpha *= 0.35; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * HIP * h, -h * 0.03, h * 0.13, h * 0.06, 0, 0, Math.PI * 2); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } c.restore(); }
  }
  c.translate(0, -legs);
  const sx = o.sx || 1, sy = o.sy || 1;
  c.scale(sx, sy);
  /* arms behind the body when they hang back */
  const arm = (side, a, front) => {
    if (!a || (!!a[4]) !== front) return;
    const s = side === 'l' ? -1 : 1, shx = s * SHOULDER[0] * h, shy = SHOULDER[1] * h;
    const ex = shx + a[0] * h * s, ey = shy + a[1] * h, hx = shx + a[2] * h * s, hy = shy + a[3] * h;
    curve(c, shx, shy, ex, ey, hx, hy, h * 0.042, id + 21 + (s > 0 ? 1 : 0));
    const held = o.hold && o.hold[side];
    if (held) held(c, hx, hy, h);
    glove(c, hx, hy, h * 0.058, s, id + 23 + (s > 0 ? 1 : 0), lw);
  };
  arm('l', o.arms && o.arms.l, false); arm('r', o.arms && o.arms.r, false);
  /* the body: paint, a cel shade down the right, the stripes, the ink */
  pinPath(c, h, id).fill(COL.pin);
  c.save(); pinPath(c, h, id); c.clip();
  c.save(); c.translate(h * 0.05, 0); c.scale(0.92, 1.0); c.globalAlpha *= 0.55; pinPath(c, h, id + 5).fill(COL.pinShade); c.restore();
  c.save(); c.translate(-h * 0.03, 0); c.scale(0.9, 1.0); pinPath(c, h, id + 6).fill(COL.pin); c.restore();
  c.fillStyle = COL.stripe; c.fillRect(-h * 0.3, -h * 0.648, h * 0.6, h * 0.032); c.fillRect(-h * 0.3, -h * 0.598, h * 0.6, h * 0.032);
  if (o.sling) { c.fillStyle = '#FFFFFF'; new Pen(c, id + 7).m(-h * 0.2, -h * 0.5).l(h * 0.2, -h * 0.2).l(h * 0.2, -h * 0.1).l(-h * 0.2, -h * 0.4).z().fill('#FFFFFF').ink(lw * 0.7); }
  c.restore();
  pinPath(c, h, id).ink(lw);
  /* the gloss on the left */
  c.save(); c.globalAlpha *= 0.85; curve(c, -h * 0.15, -h * 0.36, -h * 0.17, -h * 0.25, -h * 0.13, -h * 0.13, h * 0.018, id + 8, '#FFFFFF'); c.restore();
  if (o.dress) o.dress(c, h, id, lw);
  if (o.cap) flatCap(c, h, id, lw);
  face(c, h, o, id, lw);
  if (o.tag) priceTag(c, h, id, lw, o.tag);
  arm('l', o.arms && o.arms.l, true); arm('r', o.arms && o.arms.r, true);
  c.restore();
}
function glove(c, x, y, r, s, id, lw) {
  oval(c, x - s * r * 0.15, y + r * 0.55, r * 0.7, r * 0.35, id + 3).fill(COL.glove).ink(lw * 0.8);        /* the cuff */
  oval(c, x, y, r, r * 0.92, id).fill(COL.glove).ink(lw * 0.85);
  oval(c, x + s * r * 0.85, y - r * 0.15, r * 0.36, r * 0.24, id + 1).fill(COL.glove).ink(lw * 0.75);     /* a thumb */
  line(c, x - r * 0.25, y - r * 0.6, x - r * 0.2, y - r * 0.1, lw * 0.5, id + 2);
  line(c, x + r * 0.1, y - r * 0.62, x + r * 0.08, y - r * 0.12, lw * 0.5, id + 4);
}
function face(c, h, o, id, lw) {
  const take = o.take || 0, look = o.look || [0, 0], open = o.open == null ? 1 : o.open;
  const ey = -0.8 * h, exs = 0.064 * h, rx = 0.048 * h, ry = 0.064 * h;
  /* brows */
  const br = o.brows;
  if (br && take < 0.5) {
    for (const s of [-1, 1]) {
      const x0 = s * exs, y0 = ey - ry * 1.45;
      let inner = 0, outer = 0;
      if (br === 'worried' || br === 'sad') { inner = -ry * 0.45; outer = ry * 0.15; }
      else if (br === 'angry') { inner = ry * 0.35; outer = -ry * 0.2; }
      else if (br === 'up') { inner = -ry * 0.5; outer = -ry * 0.5; }
      line(c, x0 - s * rx * 0.9, y0 + inner, x0 + s * rx * 0.9, y0 + outer, h * 0.016, id + 31 + (s > 0 ? 1 : 0));
    }
  }
  /* eyes: in their sockets, or out on stalks for a take */
  for (const s of [-1, 1]) {
    const bx = s * exs, by = ey;
    let x = bx, y = by, k = 1;
    if (take > 0) { x = bx + s * take * 0.2 * h + look[0] * take * 0.16 * h; y = by - take * 0.2 * h; k = 1 + take * 0.85; }
    if (take > 0.05) { line(c, bx, by, x, y + ry * k * 0.6, h * 0.016, id + 41 + (s > 0 ? 1 : 0)); }
    const erx = rx * k, ery = ry * k;
    if (open <= 0.08 && take < 0.3) { curve(c, x - erx, y, x, y + ery * 0.55, x + erx, y, h * 0.016, id + 43 + (s > 0 ? 1 : 0)); continue; }
    oval(c, x, y, erx, ery, id + 45 + (s > 0 ? 1 : 0)).fill(COL.eye);
    const lx = o.cross ? -s * 0.85 : look[0];                 /* cross-eyed: each pupil toward the nose */
    const px = x + lx * erx * 0.42, py = y + look[1] * ery * 0.4, pr = erx * (o.tiny ? 0.24 : 0.46);
    c.save(); oval(c, x, y, erx, ery, id + 45 + (s > 0 ? 1 : 0)); c.clip();
    oval(c, px, py, pr, pr * 1.18, id + 47 + (s > 0 ? 1 : 0)).fill(INK);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(px - pr * 0.35, py - pr * 0.45, pr * 0.3, 0, Math.PI * 2); c.fill();
    if (open < 1) { c.fillStyle = COL.pin; c.fillRect(x - erx * 1.2, y - ery * 1.2, erx * 2.4, ery * 2.4 * (1 - open) * 0.95); }
    c.restore();
    oval(c, x, y, erx, ery, id + 45 + (s > 0 ? 1 : 0)).ink(lw * 0.85);
    if (open < 1) line(c, x - erx * 0.95, y - ery + ery * 2 * (1 - open) * 0.95, x + erx * 0.95, y - ery + ery * 2 * (1 - open) * 0.95, lw * 0.8, id + 49 + (s > 0 ? 1 : 0));
    if (o.lashes) for (let i = -1; i <= 1; i++) line(c, x + s * erx * 0.6 + i * erx * 0.3, y - ery * 0.95, x + s * erx * 0.9 + i * erx * 0.45, y - ery * 1.35, h * 0.01, id + 51 + i + (s > 0 ? 4 : 0));
  }
  /* the mouth */
  const my = -0.697 * h, mw = 0.062 * h;
  let m = o.mouth || 'smile';
  if (o.talk != null) m = o.talk > 0.5 ? 'open' : 'flat';
  if (take > 0.15) {
    const jl = take * 0.3 * h;             /* the jaw hits the floor */
    oval(c, 0, my + jl * 0.45, mw * (0.9 + take * 0.3), jl * 0.55 + 0.02 * h, id + 61).fill(COL.mouth).ink(lw);
    c.save(); oval(c, 0, my + jl * 0.45, mw * (0.9 + take * 0.3), jl * 0.55 + 0.02 * h, id + 61); c.clip();
    oval(c, 0, my + jl * 0.85, mw * 0.8, jl * 0.3 + 0.01 * h, id + 62).fill(COL.tongue); c.restore();
    return;
  }
  if (m === 'smile') curve(c, -mw, my - 0.01 * h, 0, my + 0.035 * h, mw, my - 0.01 * h, h * 0.018, id + 63);
  else if (m === 'frown') curve(c, -mw * 0.8, my + 0.02 * h, 0, my - 0.02 * h, mw * 0.8, my + 0.02 * h, h * 0.018, id + 63);
  else if (m === 'flat') line(c, -mw * 0.7, my, mw * 0.7, my, h * 0.018, id + 63);
  else if (m === 'gulp') { new Pen(c, id + 63).m(-mw * 0.8, my).q(-mw * 0.4, my - 0.02 * h, 0, my).q(mw * 0.4, my + 0.02 * h, mw * 0.8, my).ink(h * 0.018); }
  else if (m === 'grit') { new Pen(c, id + 64).m(-mw, my - 0.015 * h).l(mw, my - 0.015 * h).l(mw * 0.9, my + 0.02 * h).l(-mw * 0.9, my + 0.02 * h).z().fill('#FFFFFF').ink(lw * 0.9); line(c, 0, my - 0.015 * h, 0, my + 0.02 * h, lw * 0.6, id + 65); }
  else if (m === 'o') oval(c, 0, my + 0.008 * h, 0.022 * h, 0.03 * h, id + 66).fill(COL.mouth).ink(lw * 0.8);
  else if (m === 'open') {
    oval(c, 0, my + 0.012 * h, mw * 0.85, 0.042 * h, id + 67).fill(COL.mouth).ink(lw * 0.9);
    c.save(); oval(c, 0, my + 0.012 * h, mw * 0.85, 0.042 * h, id + 67); c.clip(); oval(c, 0, my + 0.045 * h, mw * 0.6, 0.02 * h, id + 68).fill(COL.tongue); c.restore();
  }
}
function flatCap(c, h, id, lw) {
  const y = -1.0 * h;
  new Pen(c, id + 71).m(-0.15 * h, y + 0.06 * h).b(-0.16 * h, y - 0.06 * h, 0.12 * h, y - 0.09 * h, 0.16 * h, y + 0.02 * h).b(0.13 * h, y + 0.06 * h, -0.05 * h, y + 0.08 * h, -0.15 * h, y + 0.06 * h).z().fill(COL.cap).ink(lw);
  new Pen(c, id + 72).m(-0.17 * h, y + 0.06 * h).b(-0.12 * h, y + 0.115 * h, 0.06 * h, y + 0.11 * h, 0.12 * h, y + 0.05 * h).b(0.04 * h, y + 0.075 * h, -0.08 * h, y + 0.08 * h, -0.17 * h, y + 0.06 * h).z().fill(COL.capDk).ink(lw * 0.9);
  c.fillStyle = COL.ember; c.beginPath(); c.arc(0.02 * h, y - 0.015 * h, 0.018 * h, 0, Math.PI * 2); c.fill();     /* the Local 10 pin */
}
function priceTag(c, h, id, lw, label) {
  const x = 0.1 * h, y = -0.56 * h;
  curve(c, 0.07 * h, -0.62 * h, 0.1 * h, -0.6 * h, x + 0.02 * h, y, lw * 0.5, id + 81);
  c.save(); c.translate(x + 0.02 * h, y + 0.04 * h); c.rotate(0.25);
  new Pen(c, id + 82).m(-0.035 * h, -0.02 * h).l(0.035 * h, -0.035 * h).l(0.05 * h, 0.05 * h).l(-0.02 * h, 0.065 * h).z().fill('#E9D7A8').ink(lw * 0.6);
  text(c, label, 0.008 * h, 0.017 * h, Math.max(5, h * 0.034), { font: FONT.cond, weight: 800, col: INK });
  c.restore();
}

/* ---- the ball ---- */
const BODY = [[-0.12, 0], [-0.175, -0.055, -0.215, -0.18, -0.205, -0.31], [-0.195, -0.43, -0.105, -0.5, -0.092, -0.6]];
export function pinBody(c, x, y, h, id) {
  const p = new Pen(c, id);
  p.m(x + BODY[0][0] * h, y);
  for (let i = 1; i < 3; i++) { const q = BODY[i]; p.b(x + q[0] * h, y + q[1] * h, x + q[2] * h, y + q[3] * h, x + q[4] * h, y + q[5] * h); }
  p.l(x + 0.092 * h, y - 0.6 * h);
  p.b(x + 0.105 * h, y - 0.5 * h, x + 0.195 * h, y - 0.43 * h, x + 0.205 * h, y - 0.31 * h).b(x + 0.215 * h, y - 0.18 * h, x + 0.175 * h, y - 0.055 * h, x + 0.12 * h, y).z();
  return p;
}
export function ball(c, x, y, r, ang, id) {
  c.save(); c.translate(x, y);
  oval(c, 0, 0, r, r, id).fill(COL.ball);
  c.save(); oval(c, 0, 0, r, r, id); c.clip();
  c.rotate(ang);
  c.fillStyle = COL.ball2; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(Math.cos(i * 1.7) * r * 0.5, Math.sin(i * 2.3) * r * 0.45, r * 0.32, r * 0.13, i, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#120A16'; for (const [hx, hy, hr] of [[-0.16, -0.12, 0.11], [0.16, -0.12, 0.11], [0, 0.18, 0.13]]) { c.beginPath(); c.arc(hx * r * 1.6, hy * r * 1.6, hr * r, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2); c.fill();
  oval(c, 0, 0, r, r, id).ink(Math.max(1.6, r * 0.06));
  c.restore();
}

/* ---- props and effects ---- */
/* a sign on a stake: the board centred on (x, y), the stake down to (hx, hy) */
export function sign(c, x, y, w, h, lines, o) {
  o = o || {};
  const id = o.id || 900, lw = Math.max(1.6, h * 0.04);
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  if (o.hx != null) { new Pen(c, id + 1).m(x - w * 0.02, y + h * 0.3).l(o.hx, o.hy).ink(h * 0.11, INK); new Pen(c, id + 2).m(x - w * 0.02, y + h * 0.3).l(o.hx, o.hy).ink(h * 0.07, COL.stake); }
  c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.scale != null) c.scale(o.scale, o.scale);
  new Pen(c, id + 3).m(-w / 2, -h / 2 + 2).l(w / 2 - 3, -h / 2).l(w / 2, h / 2 - 2).l(-w / 2 + 2, h / 2).z().fill(COL.board).ink(lw);
  c.save(); c.globalAlpha *= 0.25; line(c, -w / 2 + 6, -h * 0.18, w / 2 - 8, -h * 0.2, 1, id + 4, COL.stake); line(c, -w / 2 + 8, h * 0.22, w / 2 - 6, h * 0.24, 1, id + 5, COL.stake); c.restore();
  const n = lines.length; let size = o.size || h * 0.36;
  c.font = '700 ' + size + 'px ' + FONT.hand;
  const widest = Math.max(...lines.map(s => c.measureText(s).width));
  if (widest > w * 0.88) size *= (w * 0.88) / widest;                       /* the lettering fits the board */
  lines.forEach((s, i) => text(c, s, 0, (i - (n - 1) / 2) * size * 1.02 + size * 0.05, size, { font: FONT.hand, weight: 700, col: INK }));
  c.restore();
}
/* a cloud of dust that blooms and goes: k 0..1 */
export function puff(c, x, y, r, k, id, n, col) {
  if (k <= 0 || k >= 1) return;
  n = n || 7;
  c.save(); c.globalAlpha *= 1 - E.in2(k);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(id, i, 1) * 0.8, d = r * (0.35 + 0.65 * E.out2(k)) * (0.6 + rnd(id, i, 2) * 0.6);
    const rr = r * (0.28 + 0.3 * rnd(id, i, 3)) * (0.6 + 0.6 * E.out2(k));
    oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, rr, rr * 0.86, id + i).fill(col || COL.cream).ink(Math.max(1.2, r * 0.05));
  }
  c.restore();
}
/* speed lines trailing whatever is moving at (x, y), going dir (1 right, -1 left) */
export function speed(c, x, y, len, spread, n, id, dir, alpha) {
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha;
  for (let i = 0; i < n; i++) {
    const yy = y + (rnd(id, i, 1) - 0.5) * spread, l = len * (0.5 + rnd(id, i, 2) * 0.7), x0 = x - dir * (10 + rnd(id, i, 3) * 20);
    line(c, x0, yy, x0 - dir * l, yy, 2.2, id + i);
  }
  c.restore();
}
/* the impact star */
export function bang(c, x, y, r, id, col) {
  const p = new Pen(c, id), n = 14;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * (0.42 + rnd(id, i, 1) * 0.12) : r * (0.85 + rnd(id, i, 2) * 0.3);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.82;
    if (i === 0) p.m(px, py); else p.l(px, py);
  }
  p.z().fill(col || '#FFF6D6').ink(3);
}
/* a hand-lettered Z, for the Sleeper */
export function zee(c, x, y, s, a, id) {
  c.save(); c.globalAlpha *= a; text(c, 'Z', x, y, s, { font: FONT.display, weight: 800, col: COL.cream, outline: Math.max(2, s * 0.14) }); c.restore();
}
/* the pin's outline left hanging in the air when it goes, in dust */
export function ghost(c, x, y, h, k, id, legs) {
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha *= (1 - k) * 0.85; c.translate(x, y - (legs || 0) * h);
  pinPath(c, h, id).fill('rgba(246,238,219,0.55)');
  c.setLineDash([2, 5]); pinPath(c, h, id).ink(2.4, 'rgba(246,238,219,0.9)'); c.setLineDash([]);
  c.restore();
}

/* a speech bubble, its tail to (tx, ty); a groan's is grey and wobbles. pop 0..1 grows it in */
export function bubble(c, x, y, s, tx, ty, size, id, groan, pop) {
  c.save();
  if (pop != null && pop < 1) { const k = MOTION.calm ? 1 : E.back(Math.max(0, pop)); c.translate(tx, ty); c.scale(k, k); c.translate(-tx, -ty); }
  c.font = '700 ' + size + 'px ' + FONT.hand;
  const w = c.measureText(s).width + 30, h = size * 1.55, r = h * 0.45, l = x - w / 2, rr = x + w / 2, tp = y - h / 2, bt = y + h / 2;
  const bx = Math.max(l + r + 8, Math.min(rr - r - 8, tx));
  const p = new Pen(c, id).m(l + r, tp).l(rr - r, tp).q(rr, tp, rr, tp + r).l(rr, bt - r).q(rr, bt, rr - r, bt)
    .l(bx + 9, bt).l(tx, ty).l(bx - 9, bt).l(l + r, bt).q(l, bt, l, bt - r).l(l, tp + r).q(l, tp, l + r, tp).z();
  p.fill(groan ? '#D9D2C6' : '#FFFDF6').ink(2.2);
  text(c, s, x, y + 2, size, { font: FONT.hand, weight: 700, col: groan ? '#5A5048' : INK, rot: groan ? Math.sin(twos(0) + id) * 0.04 : 0 });
  c.restore();
}

/* a star, for a head that has been bonked */
/* ---- the craft: what makes a hit read ----
   squash(k): k from -1 (stretched tall: a fall, a launch) through 0 to 1 (flattened: a landing), as [sx, sy] whose
   product stays 1, so nothing gains or loses weight. land(t, t0, d): the squash of a landing at t0, which swings
   through a stretch and settles in d seconds. antic(t, t0, t1): 0 to 1 to 0 across t0..t1, the small move back before
   a big move forward. smear(c, n, a, draw): draw(k) n times for k from 0 to 1 behind a fast thing, fading in, so it
   never jumps from place to place. */
export const squash = (k) => { const sy = 1 - 0.3 * clamp(k, -1, 1); return [1 / sy, sy]; };
export const land = (t, t0, d) => { if (t < t0) return 0; const k = (t - t0) / (d || 0.32); return k >= 1 ? 0 : Math.exp(-k * 4) * Math.cos(k * Math.PI * 2.5); };
export const antic = (t, t0, t1) => Math.sin(seg(t, t0, t1) * Math.PI);
export function smear(c, n, a, draw) {
  for (let i = 0; i < n; i++) { c.save(); c.globalAlpha *= a * (i + 1) / (n + 1); draw(i / n); c.restore(); }
}

export function star(c, x, y, r, rot, id, col) {
  const p = new Pen(c, id);
  for (let i = 0; i <= 10; i++) { const a = rot + (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i === 0) p.m(px, py); else p.l(px, py); }
  p.z().fill(col || '#FFD84A').ink(Math.max(1.4, r * 0.16));
}
