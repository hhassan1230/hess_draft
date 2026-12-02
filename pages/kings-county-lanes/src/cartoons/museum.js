/* ---------- No. 24 · The Whole Museum (a 300) ----------
   Lane five's masking unit swings open and the four realms pour out to applaud. Darkness, all eyes, brings a
   flashlight; the Astral floats, some of it upside down; the Lost pause their argument (it was a 7-10; no, a 10-7) to
   clap; and the Light glows so hard that everyone else puts on sunglasses. The pins stand up in the pit for an ovation.
   The Curator hangs the scorecard in a gold frame: twelve X's, 300, GIFT OF THE BOWLER.
   Card: PERFECT. NOBODY HAS EVER DONE THAT HERE. (The room's: the sunglasses and the scorecard in the frame.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, bubble, shake, stay, MOTION } from './kit.js';
import { DY, PIN_H, VIC_H, CAST, deckSet, intertitle } from './sets.js';

const RATTLE = 0.25, OPEN = 0.7, POUR = 1.1, S2 = 1.5, CLICK = 1.78, S3 = 2.45, S4 = 3.35, HUSH = 3.85, S5 = 4.35, WHITE = 4.85,
  S6 = 5.0, SHADES = 5.08, RISE = 5.22, S7 = 5.95, HANG = 6.15, SETTLE = 6.45, CARD = 7.0;
const DARK = { body: '#24142C', edge: '#07030A' }, ASTRAL = { body: '#6FD6C8', edge: '#1E5E58', alpha: 0.72 },
  LOST = { body: '#E07A3A', edge: '#4A1E0C' }, LIGHT = { body: '#FFE7A0', edge: '#B8801A' };
export const MUSEUM = {
  id: 'museum', no: 24, title: 'The Whole Museum', pool: 'perfect', len: 8.6,
  cues: [[RATTLE, 'rumble', 0.45], [OPEN, 'creak'], [OPEN + 0.22, 'organ', 1.7], [POUR, 'mystic', 0.8],
    [S2, 'applause', 0.9], [CLICK, 'click'], [S3, 'twinkle', 0.8], [S3 + 0.1, 'applause', 0.8],
    [S4, 'chatter', 0.45], [S4 + 0.26, 'chatter', 0.25], [HUSH, 'pop'], [HUSH + 0.2, 'golfclap', 0.5], [S5, 'mystic', 0.5], [S5 + 0.3, 'sting'],
    [SHADES, 'click'], [SHADES + 0.035, 'click'], [RISE, 'fanfare'], [RISE + 0.05, 'applause', 1.6],
    [S7 + 0.05, 'twinkle', 0.4], [HANG, 'clank'], [SETTLE, 'tap'], [SETTLE + 0.22, 'golfclap', 0.4], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { card(c, t); return; }
    const ta = twos(t);
    c.save();
    if (t < S2) door(c, t, ta);
    else if (t < S3) darkness(c, t, ta);
    else if (t < S4) astral(c, t, ta);
    else if (t < S5) lost(c, t, ta);
    else if (t < S6) light(c, t, ta);
    else if (t < S7) pit(c, t, ta);
    else frame(c, t, ta);
    c.restore();
  },
};
/* the card: PERFECT., and under it the line, fitted */
function card(c, t) {
  intertitle(c, t, CARD, 'PERFECT.', ' ', 99);
  const at = CARD + 0.5; if (t < at) return;
  const p = MOTION.calm ? 1 : E.back(seg(t, at, at + 0.15));
  c.save(); if (MOTION.calm) c.globalAlpha = seg(t, at, at + 0.15);
  c.font = '700 30px ' + FONT.display; const w = c.measureText('NOBODY HAS EVER DONE THAT HERE.').width, size = w > 500 ? 30 * 500 / w : 30;
  c.translate(W / 2, H / 2 - 26 + 66); c.scale(p, p);
  text(c, 'NOBODY HAS EVER DONE THAT HERE.', 0, 0, size, { font: FONT.display, weight: 700, col: '#C9B999' });
  c.restore();
}

/* ---- the realms are pins too: the same shape, their own colours ---- */
const PIN = [[-0.12, 0], [-0.175, -0.055, -0.215, -0.18, -0.205, -0.31], [-0.195, -0.43, -0.105, -0.5, -0.092, -0.6],
  [-0.085, -0.66, -0.178, -0.68, -0.174, -0.8], [-0.17, -0.94, -0.085, -1.0, 0, -1.0]];
function shape(c, h, id) {
  const p = new Pen(c, id);
  p.m(PIN[0][0] * h, PIN[0][1] * h);
  for (let i = 1; i < PIN.length; i++) { const q = PIN[i]; p.b(q[0] * h, q[1] * h, q[2] * h, q[3] * h, q[4] * h, q[5] * h); }
  for (let i = PIN.length - 1; i >= 1; i--) { const q = PIN[i], prev = PIN[i - 1], end = prev.length === 2 ? prev : [prev[4], prev[5]]; p.b(-q[2] * h, q[3] * h, -q[0] * h, q[1] * h, -end[0] * h, end[1] * h); }
  return p.z();
}
function realm(c, x, y, h, o, R, num) {
  o.dress = (cc, hh, id, lw) => {
    shape(cc, hh, id + 50).fill(R.body).ink(lw, R.edge); oval(cc, -0.07 * hh, -0.86 * hh, 0.035 * hh, 0.06 * hh, id + 51).fill('rgba(255,255,255,0.3)');
    if (num) text(cc, num, 0, -0.24 * hh, 0.24 * hh, { font: FONT.display, weight: 900, col: '#FFE9C8', outline: Math.max(2, hh * 0.02), outlineCol: R.edge });
  };
  if (R.alpha) o.alpha = R.alpha;
  pin(c, x, y, h, o);
}
const clap = (ta, n, hi) => { const k = Math.abs(Math.sin(ta * 15 + n * 1.3)), a = 0.03 - k * 0.13, y = hi ? -0.3 : -0.16; return { l: [0.06, -0.08, a, y, true], r: [0.06, -0.08, a, y, true] }; };
/* sunglasses on a pin, in its own frame; k brings them down from the forehead */
function shades(c, x, y, h, o, k, id) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.translate(0, -(o.legs || 0) * h); c.scale(o.sx || 1, o.sy || 1);
  if (k < 1) c.globalAlpha *= k;
  const ey = -0.8 * h - (1 - k) * 0.3 * h, lw = Math.max(1.2, h * 0.02);
  for (const s of [-1, 1]) oval(c, s * 0.07 * h, ey, 0.072 * h, 0.066 * h, id + (s > 0 ? 1 : 0)).fill('#14101A').ink(lw);
  line(c, -0.016 * h, ey - 0.024 * h, 0.016 * h, ey - 0.024 * h, lw, id + 2);
  for (const s of [-1, 1]) line(c, s * 0.14 * h, ey - 0.01 * h, s * 0.175 * h, ey - 0.03 * h, lw, id + 3 + s);
  c.fillStyle = 'rgba(255,255,255,0.75)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.07 * h - 0.026 * h, ey - 0.026 * h, 0.012 * h, 0.024 * h, -0.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

/* ---- the end of the lanes: four, five, six; five's masking unit opens on the light ---- */
const VPX = 320, VPY = 130, out = (x, y) => VPX + (x - VPX) * (y - VPY) / (300 - VPY);
function door(c, t, ta) {
  const sw = E.out2(seg(t, OPEN, OPEN + 0.35)), lit = seg(t, OPEN + 0.05, OPEN + 0.4);
  const rk = t >= RATTLE && t < OPEN ? 1 : 0, jit = rk ? shake(Math.sin(t * 70) * 3) : 0;
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1E1226'); g.addColorStop(0.6, '#3C2240'); g.addColorStop(1, '#22132A');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* the lanes, coming at us from the decks */
  c.fillStyle = COL.maple; c.fillRect(0, 300, W, 180);
  c.fillStyle = 'rgba(156,110,56,0.5)'; for (let i = -12; i <= 12; i++) { const x = 320 + i * 22; line(c, x, 300, out(x, 480), 480, 1, 9500 + i + 12, 'rgba(156,110,56,0.5)'); }
  for (const [a, b] of [[-35, -15], [195, 215], [425, 445], [655, 675]]) new Pen(c, 9530 + a).m(a, 300).l(b, 300).l(out(b, 480), 480).l(out(a, 480), 480).z().fill('#1A0F14');
  for (const cx of [90, 320, 550]) for (let i = 0; i < 5; i++) { const x = cx + (i - 2) * 20, y = 410; const xx = out(x, y); new Pen(c, 9540 + cx + i).m(xx, y - 10).l(xx + 6, y + 4).l(xx - 6, y + 4).z().fill('#6A3A1A'); }
  /* the decks under the masking units: four and six still racked; five, the door */
  for (const [x0, x1, n] of [[-55, 195, 4], [195, 445, 5], [445, 695, 6]]) {
    c.fillStyle = '#0B0608'; c.fillRect(x0, 210, x1 - x0, 64);
    new Pen(c, 9560 + n).m(x0 + 12, 274).l(x1 - 12, 274).l(x1 - 4, 300).l(x0 + 4, 300).z().fill(COL.maple).ink(2);
    if (n !== 5) rack(c, (x0 + x1) / 2, 9570 + n * 20);
  }
  /* the light behind five */
  if (sw > 0) {
    const r = c.createRadialGradient(320, 180, 10, 320, 180, 170); r.addColorStop(0, '#FFFBEA'); r.addColorStop(0.45, '#FFD27A'); r.addColorStop(1, '#E08A3A');
    c.fillStyle = r; c.fillRect(195, 70, 250, 204);
    c.save(); c.globalAlpha = 0.11 * lit; c.fillStyle = '#FFE9B0';
    for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.3 + stay(Math.sin(t * 0.8 + i) * 0.04); c.beginPath(); c.moveTo(320, 180); c.lineTo(320 + Math.cos(a - 0.07) * 700, 180 + Math.sin(a - 0.07) * 700); c.lineTo(320 + Math.cos(a + 0.07) * 700, 180 + Math.sin(a + 0.07) * 700); c.closePath(); c.fill(); }
    c.restore();
  }
  /* the masking units: dark wood, the lane's number in a ring */
  for (const [x0, x1, n] of [[-55, 195, 4], [195, 445, 5], [445, 695, 6]]) {
    if (n === 5) continue;
    unit(c, x0, x1, 70, 140, n, 9600 + n * 10);
  }
  if (sw < 1) {
    const ch = 140 * Math.cos(sw * Math.PI / 2), wide = 30 * Math.sin(sw * Math.PI / 2);
    c.save(); c.translate(jit, 0);
    if (ch > 2) unit(c, 195 - wide, 445 + wide, 70, ch, 5, 9650);
    if (rk) { c.save(); c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 40)); new Pen(c, 9660).m(196, 210).l(444, 210).ink(4, '#FFE7A0'); line(c, 196, 74, 196, 210, 3, 9661, '#FFE7A0'); line(c, 444, 74, 444, 210, 3, 9662, '#FFE7A0'); c.restore(); }
    c.restore();
  } else new Pen(c, 9663).m(165, 66).l(475, 66).l(470, 76).l(170, 76).z().fill('#4A2E1C').ink(2);
  c.fillStyle = '#2E1B12'; c.fillRect(0, 0, W, 66); new Pen(c, 9664).m(0, 66).l(W, 66).ink(2.4);
  boil(Math.floor(ta * 12));
  /* fog over the deck, and the first of them out of the light */
  if (lit > 0) for (let i = 0; i < 9; i++) { const k = ((t - OPEN) * 0.5 + i / 9) % 1; c.save(); c.globalAlpha = 0.32 * lit * (1 - k); oval(c, 320 + (i - 4) * 34 * (1 + k * 2), 280 + k * 120, 40 + k * 70, 12 + k * 22, 9670 + i).fill('#FFF4E0'); c.restore(); }
  const crowd = [[DARK, -60], [ASTRAL, 40], [LOST, -20], [LIGHT, 70], [DARK, 110], [LOST, -110], [ASTRAL, -150], [LIGHT, 150]];
  crowd.forEach(([R, dx], j) => {
    const k = seg(t, POUR + j * 0.04, S2 + 0.1); if (k <= 0) return;
    const e = E.out2(k), h = lerp(26, 92, e), x = 320 + dx * lerp(0.3, 1.6, e), y = lerp(270, 400 + (j % 3) * 22, e);
    realm(c, x, y, h, { id: 9680 + j, legs: 0.12, run: ta * 18 + j, look: [0, 0.2], brows: 'up', mouth: 'smile', arms: k > 0.6 ? clap(ta, j, true) : null }, R);
  });
}
function unit(c, x0, x1, y0, h, n, id) {
  new Pen(c, id).m(x0, y0).l(x1, y0).l(x1, y0 + h).l(x0, y0 + h).z().fill('#3A2416').ink(2.4);
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, h); c.clip();
  const cx = (x0 + x1) / 2, sy = h / 140;
  c.fillStyle = '#5A3A22'; c.fillRect(x0, y0 + h - 10 * sy, x1 - x0, 10 * sy);
  for (const s of [-1, 1]) { c.save(); c.translate(cx + s * 70, y0 + 120 * sy); c.scale(1, sy); shape(c, 70, id + 3 + s).fill('#C9A46A').ink(1.6); c.restore(); }
  oval(c, cx, y0 + 64 * sy, 38, 38 * sy, id + 1).fill(COL.ember).ink(2.4);
  if (sy > 0.3) { c.save(); c.translate(cx, y0 + 66 * sy); c.scale(1, sy); text(c, String(n), 0, 0, 46, { font: FONT.display, weight: 900, col: COL.cream }); c.restore(); }
  c.restore();
}
function rack(c, cx, id) {
  for (let r = 0; r < 4; r++) { const n = 4 - r; for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * 17, y = 284 + r * 4, h = 34 + r * 2; c.save(); c.translate(x, y); shape(c, h, id + r * 4 + i).fill(COL.pin).ink(1.4); line(c, -0.09 * h, -0.62 * h, 0.09 * h, -0.62 * h, 1.6, id + 40, COL.stripe); c.restore(); } }
}

/* ---- Darkness: all eyes, and one of them brought a flashlight ---- */
function darkness(c, t, ta) {
  boil(0, 0);
  c.fillStyle = '#100814'; c.fillRect(0, 0, W, H);
  const v = c.createRadialGradient(320, 260, 60, 320, 260, 420); v.addColorStop(0, 'rgba(74,44,79,0.5)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  boil(Math.floor(ta * 12));
  const on = t >= CLICK, swing = seg(t, CLICK + 0.05, S3 - 0.15);
  const spots = [[110, 330, 120], [230, 300, 110], [350, 320, 116], [470, 296, 108], [570, 330, 120], [170, 440, 150], [420, 450, 150]];
  spots.forEach(([x, y, h], j) => {
    const o = { id: 9300 + j, legs: 0.05, brows: 'up', mouth: 'smile', look: [Math.sin(t * 3 + j) * 0.5, 0], arms: clap(ta, j, true) };
    if (j === 6) { o.arms = { r: [0.12, -0.04, 0.26, -0.14, true], l: [0.06, -0.08, 0.02, -0.2, true] }; o.look = [0.6, -0.3]; o.hold = { r: (cc, hx, hy, hh) => torch(cc, hx, hy, hh) }; }
    if (on && j === 6) { o.mouth = 'open'; o.brows = 'up'; }
    realm(c, x, y, h, o, DARK);
  });
  /* the flashlight's beam, out of 6's hand and across to us */
  if (on) {
    const hh = 150, hx = 420 + (0.17 + 0.26) * hh, hy = 450 - 0.05 * hh - (0.43 + 0.14) * hh, a = lerp(-0.9, -2.3, E.io(swing));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28;
    const g = c.createRadialGradient(hx, hy, 6, hx, hy, 520); g.addColorStop(0, '#FFF2C0'); g.addColorStop(1, 'rgba(255,242,192,0)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a - 0.2) * 640, hy + Math.sin(a - 0.2) * 640); c.lineTo(hx + Math.cos(a + 0.2) * 640, hy + Math.sin(a + 0.2) * 640); c.closePath(); c.fill();
    c.restore();
  }
}
function torch(c, x, y, h) {
  c.save(); c.translate(x, y); c.rotate(-0.9);
  new Pen(c, 9320).m(-0.05 * h, -0.035 * h).l(0.22 * h, -0.04 * h).l(0.28 * h, -0.08 * h).l(0.28 * h, 0.08 * h).l(0.22 * h, 0.04 * h).l(-0.05 * h, 0.035 * h).z().fill('#8A8A96').ink(2);
  new Pen(c, 9321).m(0.28 * h, -0.08 * h).l(0.29 * h, -0.08 * h).l(0.29 * h, 0.08 * h).l(0.28 * h, 0.08 * h).z().fill('#FFF2C0').ink(1.4);
  c.restore();
}

/* ---- the Astral: afloat, some of it upside down ---- */
function astral(c, t, ta) {
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071C22'); g.addColorStop(1, '#2C6E68'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const x = rnd(i, 1, 9400) * W, y = rnd(i, 2, 9400) * H, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i)); c.fillStyle = 'rgba(220,255,250,' + (0.7 * tw).toFixed(2) + ')'; c.fillRect(x, y, 2.4, 2.4); }
  for (let i = 0; i < 3; i++) { c.save(); c.globalAlpha = 0.12; oval(c, 160 + i * 170, 140 + (i % 2) * 120, 150, 50, 9410 + i).fill('#9FF2E6'); c.restore(); }
  boil(Math.floor(ta * 12));
  const float = [[110, 300, 100, 0], [250, 200, 92, Math.PI], [390, 330, 110, 0], [520, 190, 96, Math.PI], [600, 380, 84, 0], [190, 430, 80, 0.5]];
  float.forEach(([x, y, h, r], j) => {
    const bob = stay(Math.sin(t * 2.2 + j * 1.7) * 10), spin = j === 5 ? stay(t * 1.4) : 0;
    realm(c, x, y + bob, h, { id: 9420 + j, legs: 0.12, rot: r + spin, brows: 'up', mouth: 'smile', look: [0, r ? 0.6 : -0.3], arms: clap(ta, j, true) }, ASTRAL);
  });
}

/* ---- the Lost: still arguing about it; they stop to clap ---- */
function lost(c, t, ta) {
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3A1408'); g.addColorStop(1, '#C8582A'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { const k = ((t * 0.3 + i / 7) % 1); c.save(); c.globalAlpha = 0.18 * (1 - k); oval(c, rnd(i, 1, 9450) * W, 380 - k * 300, 60 + k * 50, 24 + k * 14, 9451 + i).fill('#8A8A8A'); c.restore(); }
  boil(Math.floor(ta * 12));
  const hush = t >= HUSH, clapping = t >= HUSH + 0.18;
  /* the crowd behind, in their own arguments */
  [[70, 250], [150, 250], [490, 246], [570, 246]].forEach(([x, y], j) => {
    const o = { id: 9460 + j, legs: 0.06, look: [j % 2 ? -1 : 1, 0], brows: 'angry', mouth: 'open', talk: hush ? null : Math.abs(Math.sin(ta * 20 + j)) };
    if (hush) { o.look = [0, 0]; o.brows = 'flat'; o.mouth = 'flat'; if (clapping) o.arms = clap(ta, j, false); }
    realm(c, x, y, 70, o, LOST);
  });
  if (!hush) { bubble(c, 110, 150, '7-10!', 80, 182, 16, 9470, false, 1); bubble(c, 530, 146, '10-7!', 560, 178, 16, 9471, false, 1); }
  /* the 7 and the 10, nose to nose */
  const L = { id: 9480, legs: 0.08, look: [1, 0], brows: 'angry', mouth: 'open', talk: hush ? null : Math.abs(Math.sin(ta * 22)) };
  const R = { id: 9481, legs: 0.08, look: [-1, 0], brows: 'angry', mouth: 'open', talk: hush ? null : Math.abs(Math.sin(ta * 22 + 1.4)) };
  if (hush) { L.look = R.look = [0, 0]; L.brows = R.brows = 'flat'; L.mouth = R.mouth = 'flat'; L.talk = R.talk = null; if (clapping) { L.arms = clap(ta, 0, false); R.arms = clap(ta, 1, false); } }
  else { L.arms = { r: [0.12, -0.1, 0.24, -0.06, true] }; R.arms = { l: [0.12, -0.1, 0.24, -0.06, true] }; }
  realm(c, 226, 468, 200, L, LOST, '7');
  realm(c, 414, 468, 200, R, LOST, '10');
  if (!hush && t < S4 + 0.3) bubble(c, 196, 100, 'IT WAS A 7-10!', 232, 196, 24, 9490, false, seg(t, S4 + 0.02, S4 + 0.12));
  if (!hush && t >= S4 + 0.24) bubble(c, 452, 100, 'A 10-7!', 410, 196, 26, 9491, false, seg(t, S4 + 0.24, S4 + 0.34));
}

/* ---- the Light: it glows, and it does not stop ---- */
function light(c, t, ta) {
  boil(0, 0);
  const k = seg(t, S5, WHITE);
  const g = c.createRadialGradient(320, 260, 20, 320, 260, 460); g.addColorStop(0, '#FFF6D0'); g.addColorStop(1, '#E3A93C'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(320, 250); c.rotate(stay(t * 0.5)); c.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(800, -70); c.lineTo(800, 70); c.closePath(); c.fill(); }
  c.restore();
  boil(Math.floor(ta * 12));
  [[170, 420, 150], [320, 440, 170], [470, 420, 150]].forEach(([x, y, h], j) => {
    c.save(); c.globalAlpha = 0.5 + 0.5 * k; const r = c.createRadialGradient(x, y - h * 0.5, 10, x, y - h * 0.5, h * (0.9 + k)); r.addColorStop(0, 'rgba(255,255,230,0.9)'); r.addColorStop(1, 'rgba(255,255,230,0)'); c.fillStyle = r; c.fillRect(x - 300, y - 400, 600, 600); c.restore();
    realm(c, x, y, h, { id: 9510 + j, legs: 0.06, brows: 'up', mouth: 'smile', look: [0, 0], arms: clap(ta, j, true) }, LIGHT);
  });
  c.fillStyle = 'rgba(255,255,248,' + (0.92 * E.in2(k)).toFixed(3) + ')'; c.fillRect(0, 0, W, H);
}

/* ---- the pit: the rack, in shades, gets up for it ---- */
const PITCREW = [[7, 490, 0], [8, 545, 0], [9, 600, 0], [10, 655, 0], [6, 710, 0], [2, 515, 1], [4, 570, 1], [1, 625, 1], [5, 680, 1], [3, 735, 1]];
function pit(c, t, ta) {
  c.translate(W / 2, H / 2); c.scale(1.2, 1.2); c.translate(-530, -336);
  boil(0, 0); deckSet(c, t);
  const glare = c.createLinearGradient(820, 0, 440, 0); glare.addColorStop(0, 'rgba(255,220,140,0.55)'); glare.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = glare; c.fillRect(300, -100, 600, 700);
  boil(Math.floor(ta * 12));
  const sh = E.out2(seg(t, SHADES, SHADES + 0.08));
  /* the realms on the deck, in their shades too */
  [[310, DY - 2, DARK, 0], [372, DY - 64, ASTRAL, Math.PI], [432, DY - 2, LOST, 0]].forEach(([x, y, R, r], j) => {
    const o = { id: 9250 + j, legs: 0.08, rot: r, brows: 'up', mouth: 'smile', look: [0.4, 0], arms: t >= RISE ? clap(ta, j + 3, true) : null };
    if (t < SHADES) { o.open = 0.2; o.brows = 'angry'; o.mouth = 'grit'; }
    const yy = y + (r ? stay(Math.sin(t * 2.2) * 6) : 0);
    realm(c, x, yy, PIN_H * 0.86, o, R);
    shades(c, x, yy, PIN_H * 0.86, o, sh, 9260 + j * 6);
  });
  PITCREW.forEach(([n, x, row], j) => {
    const look = n === 1 ? { cap: true } : Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
    const h = n === 1 ? VIC_H * (row ? 0.9 : 0.8) : PIN_H * (row ? 0.95 : 0.85), base = DY + (row ? 104 : 74);
    const up = E.back(seg(t, RISE + j * 0.025, RISE + 0.28 + j * 0.025));
    const o = Object.assign({ id: 9200 + n, legs: 0.08 }, look);
    o.rot = (j % 2 ? 1.45 : -1.45) * (1 - up); o.look = [0, 0]; o.lashes = n === 4; o.tag = n === 9 ? '$4.99' : null;
    if (t < SHADES) { o.open = 0.2; o.brows = 'angry'; o.mouth = 'grit'; }
    else { o.brows = 'up'; o.mouth = up > 0.5 ? 'open' : 'smile'; if (up > 0.6) o.arms = clap(ta, j, true); }
    const y = base + (1 - up) * 46;
    pin(c, x, y, h, o);
    shades(c, x, y, h, o, sh, 9230 + j * 6);
  });
}

/* ---- the frame: the Curator hangs it ---- */
function frame(c, t, ta) {
  boil(0, 0);
  c.fillStyle = '#2E1B12'; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x, 0, 3, H); }
  c.fillStyle = '#4A2E1C'; c.fillRect(0, 380, W, 100); new Pen(c, 9100).m(0, 380).l(W, 380).ink(2.4);
  /* the picture light */
  const pl = c.createRadialGradient(330, 60, 10, 330, 170, 330); pl.addColorStop(0, 'rgba(255,226,160,0.42)'); pl.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = pl; c.fillRect(0, 0, W, H);
  new Pen(c, 9101).m(250, 30).l(410, 30).l(400, 44).l(260, 44).z().fill('#B8862E').ink(2); line(c, 330, 0, 330, 30, 3, 9102, '#8A6420');
  boil(Math.floor(ta * 12));
  const lift = 1 - E.out2(seg(t, S7, HANG)), sway = t < HANG ? -0.05 * lift : t < SETTLE ? 0.07 * Math.sin((t - HANG) * 16) * Math.exp(-(t - HANG) * 3) : 0.07 * Math.sin((SETTLE - HANG) * 16) * Math.exp(-(SETTLE - HANG) * 3) * (1 - E.out2(seg(t, SETTLE, SETTLE + 0.1)));
  const fy = 196 + lift * 30;
  oval(c, 330, 58, 4, 4, 9103).fill('#8A6420').ink(1.4);
  c.save(); c.translate(330, 58); c.rotate(stay(sway)); c.translate(-330, -58);
  line(c, 330, 58, 96, fy - 110, 1.2, 9104, '#C9B999'); line(c, 330, 58, 564, fy - 110, 1.2, 9105, '#C9B999');
  scorecard(c, 330, fy);
  c.restore();
  /* the plaque */
  new Pen(c, 9106).m(230, 334).l(430, 334).l(430, 364).l(230, 364).z().fill('#C9A04A').ink(2);
  text(c, 'GIFT OF THE BOWLER', 330, 350, 17, { font: FONT.cond, weight: 800, col: '#3A2410' });
  /* the Curator: plum coat, teal hair */
  const done = t >= SETTLE + 0.16, o = { id: 9110, legs: 0, brows: 'up', mouth: done ? 'smile' : 'flat', look: done ? [0.2, 0.1] : [-0.5, -0.9] };
  o.arms = done ? clap(ta, 0, false) : { l: [0.06, -0.34, 0.116, -0.64, true], r: [0.02, 0.12, 0.04, 0.24, false] };
  o.dress = coat;
  pin(c, 150, 600, 280, o);
  hair(c, 150, 600, 280);
}
function coat(c, h, id, lw) {
  c.save(); shape(c, h, id + 60); c.clip();
  c.fillStyle = COL.plum; c.fillRect(-0.4 * h, -0.62 * h, 0.8 * h, 0.66 * h);
  new Pen(c, id + 61).m(-0.07 * h, -0.6 * h).l(0, -0.42 * h).l(0.07 * h, -0.6 * h).z().fill('#F6EEDB');
  line(c, -0.09 * h, -0.62 * h, 0.02 * h, -0.36 * h, lw, id + 62, '#14101A'); line(c, 0.09 * h, -0.62 * h, -0.02 * h, -0.36 * h, lw, id + 63, '#14101A');
  for (let i = 0; i < 3; i++) oval(c, 0.03 * h, -0.3 * h + i * 0.09 * h, 0.012 * h, 0.012 * h, id + 64 + i).fill('#C9A04A');
  c.restore();
  shape(c, h, id + 70).ink(lw);
}
function hair(c, x, y, h) {
  new Pen(c, 9120).m(x - 0.17 * h, y - 0.84 * h).q(x - 0.2 * h, y - 1.08 * h, x + 0.02 * h, y - 1.07 * h).q(x + 0.24 * h, y - 1.06 * h, x + 0.2 * h, y - 0.86 * h)
    .q(x + 0.1 * h, y - 0.98 * h, x - 0.02 * h, y - 0.95 * h).q(x - 0.12 * h, y - 0.94 * h, x - 0.17 * h, y - 0.84 * h).z().fill(COL.teal).ink(2.4);
}
/* the scoresheet, framed in gold: twelve X's and 300 */
function scorecard(c, x, y) {
  const w = 540, h = 220, l = x - w / 2, tp = y - h / 2;
  new Pen(c, 9130).m(l, tp).l(l + w, tp).l(l + w, tp + h).l(l, tp + h).z().fill('#D9A63A').ink(3);
  new Pen(c, 9131).m(l + 10, tp + 10).l(l + w - 10, tp + 10).l(l + w - 10, tp + h - 10).l(l + 10, tp + h - 10).z().fill('#A8741E').ink(1.6);
  new Pen(c, 9132).m(l + 22, tp + 22).l(l + w - 22, tp + 22).l(l + w - 22, tp + h - 22).l(l + 22, tp + h - 22).z().fill('#F6EEDB').ink(2);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(l + 4, tp + 4, w - 8, 4);
  text(c, 'KINGS COUNTY LANES', l + 40, tp + 42, 15, { font: FONT.cond, weight: 800, col: '#7A2E2E', align: 'left' });
  text(c, 'LANE 3', l + w - 40, tp + 42, 15, { font: FONT.cond, weight: 800, col: '#7A2E2E', align: 'right' });
  const bx = l + 33, by = tp + 64, bw = 46, bh = 92;
  for (let f = 0; f < 10; f++) {
    const last = f === 9, fw = last ? 64 : bw, fx = bx + f * bw;
    new Pen(c, 9140 + f).m(fx, by).l(fx + fw, by).l(fx + fw, by + bh).l(fx, by + bh).z().ink(1.6);
    text(c, String(f + 1), fx + fw / 2, by - 8, 11, { font: FONT.cond, weight: 700, col: '#5A5048' });
    const boxes = last ? 3 : 1;
    for (let b = 0; b < boxes; b++) {
      const sx = fx + fw - (boxes - b) * 21;
      new Pen(c, 9160 + f * 3 + b).m(sx, by).l(sx + 21, by).l(sx + 21, by + 24).l(sx, by + 24).z().ink(1.2);
      text(c, 'X', sx + 10.5, by + 13, 19, { font: FONT.cond, weight: 800, col: '#B8262F' });
    }
    text(c, String((f + 1) * 30), fx + fw / 2, by + 62, last ? 30 : 18, { font: FONT.display, weight: 900, col: INK });
  }
}

/* the Curator, for the cartoons that borrow him (No. 149, Deep Storage): a pin in the plum coat with the teal hair. o
   is pin()'s own; the hair goes where pin() puts the head */
export function curator(c, x, y, h, o) {
  o = Object.assign({ id: 9110, legs: 0 }, o, { dress: coat });
  pin(c, x, y, h, o);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.translate(0, -(o.legs || 0) * h); c.scale(o.sx || 1, o.sy || 1); hair(c, 0, 0, h); c.restore();
}
