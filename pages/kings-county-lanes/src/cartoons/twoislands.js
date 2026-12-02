/* ---------- No. 78 · Two Islands (the split pool) ----------
   The pins left, on two tiny desert islands, a palm tree each, waving across the water. And waving. And waving. One of
   them stops, and puts a message in a bottle. It drifts across to the other one, who is still waving. It reads:
   STOP WAVING. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin } from './kit.js';

const SEA = 292, TOP = SEA - 25, PH = 104;
const LX = 150, RX = 492;                                 /* the islands */
const LAND = 2.06, ARRIVE = 3.62, INSERT = 4.1;
const SPLASH = [420, SEA + 30], SHORE = [250, SEA + 14];

export const TWOISLANDS = {
  id: 'twoislands', no: 78, title: 'Two Islands', pool: 'split', len: 5.7,
  cues: [[0, 'surf', 5.6], [0.62, 'squeak'], [1.0, 'squeak'], [1.52, 'blink'], [1.9, 'whoosh'], [2.06, 'bloop'], [3.62, 'pip', 3], [3.9, 'pop'], [4.1, 'fwip'], [4.9, 'gull']],
  draw(c, t) {
    if (t >= INSERT) return note(c, t);
    const ta = twos(t);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.16, 1.16); c.translate(-320, -236);
    boil(0, 0); sea(c, t, ta); island(c, LX, -1, 0); island(c, RX, 1, 10);
    boil(Math.floor(t * 12));
    waver(c, t, ta);
    sender(c, t, ta);
    bottle(c, t, ta);
    c.restore();
  },
};

/* the sky, the sun, the sea, its little waves going by */
function sea(c, t, ta) {
  const g = c.createLinearGradient(0, 0, 0, SEA - 70); g.addColorStop(0, '#FFE6B0'); g.addColorStop(1, '#FFC27A');
  c.fillStyle = g; c.fillRect(-60, -60, W + 120, SEA + 10);
  oval(c, 320, 88, 40, 40, 5001).fill('#FFF3CF').ink(2.4);
  const s = c.createLinearGradient(0, SEA - 70, 0, H); s.addColorStop(0, '#3FA7B3'); s.addColorStop(1, '#16586A');
  c.fillStyle = s; c.fillRect(-60, SEA - 70, W + 120, H - SEA + 140);
  line(c, -60, SEA - 70, W + 60, SEA - 70, 2.2, 5002);
  c.save(); c.globalAlpha = 0.75;
  for (let r = 0; r < 7; r++) {
    const y = SEA - 52 + r * r * 4.2 + r * 14, n = 5 + (r % 2), w = 16 + r * 5, drift = (ta * (10 + r * 4)) % (W / n);
    for (let i = -1; i < n; i++) { const x = i * (W / n) + drift + (r % 2) * 40; curve(c, x - w, y, x, y - w * 0.32, x + w, y, 1.6 + r * 0.25, 5010 + r * 10 + i, '#CDF2F2'); }
  }
  c.restore();
}
/* a mound of sand, a ring of foam, a palm on the outside */
function island(c, x, side, id) {
  c.save(); c.globalAlpha = 0.7; oval(c, x, SEA + 8, 116, 13, 5100 + id).ink(2.2, '#EAFBFB'); c.restore();
  oval(c, x, SEA + 6, 99, 10, 5101 + id).fill('#C9A15A');
  new Pen(c, 5102 + id).m(x - 98, SEA + 6).b(x - 72, SEA - 38, x + 72, SEA - 38, x + 98, SEA + 6).z().fill('#F3D38A').ink(2.6);
  const bx = x + side * 52, by = SEA - 12, tx = x + side * 70, ty = SEA - 158;
  curve(c, bx, by, bx + side * 30, (by + ty) / 2, tx, ty, 13, 5103 + id);
  curve(c, bx, by, bx + side * 30, (by + ty) / 2, tx, ty, 8.5, 5104 + id, '#9C6A36');
  [-2.75, -2.2, -1.55, -0.95, -0.4].forEach((a, i) => {
    const aa = side > 0 ? a : -Math.PI - a, len = 62 + (i % 2) * 12;
    const ex = tx + Math.cos(aa) * len, ey = ty + Math.sin(aa) * len * 0.55 + 26, mx = tx + Math.cos(aa) * len * 0.5, my = ty + Math.sin(aa) * len * 0.5 - 12;
    new Pen(c, 5110 + id + i).m(tx, ty).q(mx - 9, my - 9, ex, ey).q(mx + 7, my + 9, tx, ty).z().fill(i % 2 ? '#3E9B4F' : '#2F8A44').ink(2);
  });
  oval(c, tx - 7, ty + 9, 7, 7, 5120 + id).fill('#6B4423').ink(1.6); oval(c, tx + 6, ty + 11, 7, 7, 5121 + id).fill('#6B4423').ink(1.6);
}
const wave = (ta, k, big) => { const w = Math.sin(ta * 17 + k) * (big ? 0.11 : 0.07); return [0.08, -0.2, 0.14 + w, big ? -0.6 : -0.48, true]; };
/* the 7, on the left: waves, waves with both arms, jumps; follows the bottle in; opens it */
function waver(c, t, ta) {
  const o = { id: 7, legs: 0.1, brows: 'up', mouth: 'smile', look: [1, -0.15] };
  let y = TOP, rot = 0;
  if (t < 0.6) o.arms = { r: wave(ta, 0) };
  else if (t < ARRIVE - 0.2) {
    const big = t > 1.2;
    o.arms = { l: wave(ta, 1.6, big), r: wave(ta, 0, big) };
    if (big) y -= Math.abs(Math.sin(ta * 9)) * 14;
    o.mouth = big ? 'open' : 'smile';
    if (t > 2.2) { const k = seg(t, 2.06, ARRIVE); o.look = [lerp(1, 0.3, k), lerp(0.2, 0.8, k)]; rot = 0.08 * seg(t, 2.6, 3.0); }
  } else {
    /* the bottle comes ashore at his feet: down for it, up with it, a look, the cork */
    const k = seg(t, ARRIVE - 0.2, ARRIVE), up = seg(t, ARRIVE, ARRIVE + 0.14);
    rot = lerp(0.08, 0.32, k) * (1 - up);
    o.look = up > 0 ? [0.5, -0.2] : [0.6, 0.9]; o.mouth = up > 0 ? 'o' : 'smile';
    o.arms = up > 0 ? { l: [0.04, 0.02, -0.02, -0.14, true], r: [0.08, -0.02, 0.06, -0.2, true] } : { r: [0.12, 0.08, 0.26, 0.22, true] };
    if (up > 0) o.hold = { r: (c2, hx, hy, h) => bottleAt(c2, hx, hy - h * 0.02, -0.5 - 0.3 * seg(t, 3.9, 4.0), t < 3.9) };
  }
  pin(c, LX - 6, y, PH, o);
  /* the cork, off and away */
  if (t >= 3.9) { const k = t - 3.9; oval(c, LX + 30 + k * 160, TOP - PH * 0.64 - k * 300 + k * k * 900, 4, 3, 5300).fill('#B4834A').ink(1.4); }
}
/* the 10, on the right: waves back, has had it, goes round the palm for a bottle, throws it, folds her arms */
function sender(c, t, ta) {
  const o = { id: 10, legs: 0.1, brows: 'up', mouth: 'smile', look: [-1, -0.15] };
  if (t < 1.5) {
    const big = t > 0.8 && t < 1.5;
    o.arms = big ? { l: wave(ta, 0.8, true), r: wave(ta, 2.4, true) } : { l: wave(ta, 0.8) };
  } else {
    o.brows = 'flat'; o.mouth = 'flat'; o.open = 0.55;
    if (t > 1.52 && t < 1.6) o.open = 0.05;
    if (t < 1.66) o.arms = { l: [0.06, 0.06, 0.08, 0.16, true], r: [0.06, 0.06, 0.08, 0.16, true] };
    else if (t < 1.84) { o.look = [1, 0]; o.arms = { l: [0.06, 0.06, 0.08, 0.16, true], r: [0.2, -0.04, 0.4, -0.02, false] }; }
    else if (t < 1.98) {
      /* the throw: back, over, and gone */
      const k = seg(t, 1.84, 1.98);
      o.arms = { l: [0.06, 0.06, 0.08, 0.16, true], r: k < 0.5 ? [0.1, -0.24, 0.02, -0.5, true] : [-0.1, -0.2, -0.22, -0.3, true] };
      if (k < 0.5) o.hold = { r: (c2, hx, hy) => bottleAt(c2, hx, hy, -2.2, true) };
    } else o.arms = { l: [-0.02, 0.0, -0.13, -0.06, true], r: [-0.02, 0.04, -0.13, -0.1, true] };
    if (t > 1.66 && t < 1.84) o.hold = { r: (c2, hx, hy) => bottleAt(c2, hx, hy, -0.4, true) };
  }
  pin(c, RX + 6, TOP, PH, o);
}
/* the bottle: thrown (an arc), in (a splash), across (bobbing), ashore */
function bottle(c, t, ta) {
  if (t < 1.91 || t >= ARRIVE) return;
  if (t < LAND) {
    const k = seg(t, 1.91, LAND), x = lerp(RX - 24, SPLASH[0], k), y = lerp(TOP - PH * 0.95, SPLASH[1], k) - Math.sin(k * Math.PI) * 60;
    bottleAt(c, x, y, -2.2 + k * 5, true); return;
  }
  const k = E.io(seg(t, LAND + 0.25, ARRIVE)), x = lerp(SPLASH[0], SHORE[0], k), y = lerp(SPLASH[1], SHORE[1], k) + Math.sin(ta * 7) * 3;
  /* the splash, a ring or two */
  const s = seg(t, LAND, LAND + 0.5);
  if (s < 1) { c.save(); c.globalAlpha = 1 - s; oval(c, SPLASH[0], SPLASH[1] + 8, 14 + s * 40, 4 + s * 8, 5200).ink(2.2, '#EAFBFB'); for (let i = 0; i < 4; i++) oval(c, SPLASH[0] + (i - 1.5) * 12 * (1 + s), SPLASH[1] - 14 - s * 30 + s * s * 50 + (i % 2) * 6, 3, 4, 5201 + i).fill('#CDF2F2').ink(1.2); c.restore(); }
  c.save(); c.beginPath(); c.rect(0, 0, W, y + 6); c.clip();
  bottleAt(c, x, y, -0.25 + Math.sin(ta * 5) * 0.28, true);
  c.restore();
  c.save(); c.globalAlpha = 0.6; curve(c, x - 18, y + 7, x, y + 3, x + 18, y + 7, 1.6, 5210, '#EAFBFB'); c.restore();
}
function bottleAt(c, x, y, rot, corked) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 5400).m(-15, -6).l(6, -6).q(10, -6, 12, -3).l(19, -3).l(19, 3).l(12, 3).q(10, 6, 6, 6).l(-15, 6).q(-18, 0, -15, -6).z().fill('rgba(110,190,140,0.85)').ink(1.8);
  new Pen(c, 5401).m(-11, -2.4).l(4, -2.4).l(4, 2.4).l(-11, 2.4).z().fill(COL.paper).ink(0.9);
  if (corked) oval(c, 21, 0, 3.6, 3, 5402).fill('#B4834A').ink(1.2);
  c.restore();
}
/* the insert: the note, unrolled between two gloves, over the water */
function note(c, t) {
  const ta = twos(t);
  boil(0, 0);
  const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2C93A1'); s.addColorStop(1, '#16586A'); c.fillStyle = s; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.5;
  for (let r = 0; r < 6; r++) for (let i = -1; i < 5; i++) { const x = i * 160 + (ta * 18 + r * 50) % 160, y = 40 + r * 82; curve(c, x - 34, y, x, y - 10, x + 34, y, 2.4, 5500 + r * 10 + i, '#CDF2F2'); }
  c.restore();
  boil(Math.floor(t * 12));
  const k = E.out3(seg(t, INSERT, INSERT + 0.24)), w = lerp(40, 480, k), hh = 196, cx = W / 2, cy = H / 2 - 6;
  c.font = '700 70px ' + FONT.hand; const fit = Math.min(70, 70 * 400 / c.measureText('STOP WAVING.').width);
  c.save(); c.fillStyle = 'rgba(0,30,40,0.35)'; c.fillRect(cx - w / 2 + 12, cy - hh / 2 + 14, w, hh); c.restore();
  new Pen(c, 5600).m(cx - w / 2, cy - hh / 2).l(cx + w / 2, cy - hh / 2 + 3).l(cx + w / 2, cy + hh / 2).l(cx - w / 2, cy + hh / 2 - 2).z().fill(COL.paper).ink(2.6);
  c.save(); c.beginPath(); c.rect(cx - w / 2 + 4, cy - hh / 2, w - 8, hh); c.clip();
  text(c, 'STOP WAVING.', cx, cy - 12, fit, { font: FONT.hand, weight: 700, col: COL.penBlue, rot: -0.03 });
  text(c, '— the 10', cx + 120, cy + 58, 34, { font: FONT.hand, weight: 700, col: COL.penBlue, rot: -0.03 });
  c.restore();
  /* the rolled ends, and the gloves on them */
  for (const sd of [-1, 1]) {
    const ex = cx + sd * w / 2;
    new Pen(c, 5610 + sd).m(ex - 9, cy - hh / 2 - 6).l(ex + 9, cy - hh / 2 - 6).l(ex + 9, cy + hh / 2 + 6).l(ex - 9, cy + hh / 2 + 6).z().fill('#E8D8B6').ink(2.4);
    oval(c, ex + sd * 6, cy + 10, 24, 30, 5620 + sd).fill(COL.glove).ink(2.6);
    for (let f = 0; f < 3; f++) oval(c, ex - sd * 10, cy - 8 + f * 15, 11, 7, 5630 + sd * 4 + f).fill(COL.glove).ink(2);
    line(c, ex + sd * 22, cy + 30, ex + sd * 60, cy + 120, 9, 5640 + sd);
  }
}
