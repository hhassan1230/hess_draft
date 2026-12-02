/* ---------- No. 86 · Standoff (a split) ----------
   High noon on a western Main Street, the saloon on one side and a water tower reading KINGS COUNTY behind. The two
   sides of your split face each other from either end of the street, gloves hovering at their hips. The clock strikes
   twelve. Close on the eyes. Close on a twitching glove. A tumbleweed rolls slowly down the middle of the street
   between them, and it's the ball. They watch it go. They draw: combs. They fix their hair, nod to each other and go
   back inside. Card: NOBODY'S MOVING TODAY. (The room's: the ball as the tumbleweed. The floor's: the hair is a bald
   dome under the hat, and the comb gets one careful stroke and a gleam.) */
import { W, H, INK, COL, FONT, PLAY, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, shake, smear, star } from './kit.js';
import { PIN_H, CAST, intertitle } from './sets.js';

const WHISTLE = 0.12, TWANG = 0.66, TICK = 0.76, BONG = 0.86, ECU_L = 0.9, ECU_R = 1.35, ECU_G = 1.8, WIDE = 2.2, TW0 = 2.3, TW1 = 3.5,
  BACK = 3.55, DRAW = 3.75, LIFT = 3.9, COMB = 4.0, GLEAM = 4.5, HATON = 4.6, NOD = 4.7, TURN = 4.95, GONE = 5.45, CARD = 5.6;
const FEET = 410, AL = 104, AR = 536;
/* where each pin stands across the deck, left to right */
const LAT = { 1: 0, 2: -1, 3: 1, 4: -2, 5: 0, 6: 2, 7: -3, 8: -1, 9: 1, 10: 3 };
const look = (n) => Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
export const STANDOFF = {
  id: 'standoff', no: 86, title: 'Standoff', pool: 'split', len: 6.8,
  cues: [[0.02, 'wind', 2.0], [WHISTLE, 'whistle', 1], [TWANG, 'twang'], [TICK, 'click'], [BONG, 'bong'], [ECU_R + 0.05, 'bong'], [ECU_G, 'creak'], [ECU_G + 0.25, 'bong'],
    [TW0, 'wind', 1.4], [TW0 + 0.3, 'rustle', 0.2], [TW0 + 0.75, 'rustle', 0.2], [TW0 + 1.05, 'rustle', 0.2], [BACK, 'twang'], [DRAW, 'whoosh'], [DRAW + 0.05, 'fwip'],
    [COMB, 'comb'], [COMB + 0.25, 'comb'], [GLEAM, 'twinkle'], [HATON, 'pat'], [TURN, 'legs', 0.5], [GONE - 0.1, 'creak'], [GONE, 'pat'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, "NOBODY'S MOVING TODAY."); return; }
    const ta = twos(t);
    if (t >= ECU_L && t < WIDE) { closeUp(c, t, ta); return; }
    if (t >= DRAW && t < HATON + 0.1) { splitScreen(c, t, ta); return; }
    boil(0, 0); street(c, t); boil(Math.floor(ta * 12));
    const [L, R] = sides();
    doors(c, t, -1);
    doors(c, t, 1);
    duelists(c, t, ta, L, -1);
    duelists(c, t, ta, R, 1);
    tumbleweed(c, t, ta);
  },
};
/* the split, as two sides: the leave sorted across the deck and cut at its widest gap (the 7-10 from the menu) */
function sides() {
  const o = PLAY.o, l = (o && o.left && o.left.length ? o.left : [7, 10]).slice().sort((a, b) => LAT[a] - LAT[b]);
  if (l.length < 2) return [l, []];
  let cutAt = 1, gap = -1;
  for (let i = 1; i < l.length; i++) { const g = LAT[l[i]] - LAT[l[i - 1]]; if (g > gap) { gap = g; cutAt = i; } }
  return [l.slice(0, cutAt), l.slice(cutAt)];
}
/* Main Street at noon: the sky, the sun, the mesas, the bank, the clock tower, the saloon and the water tower */
function street(c, t) {
  const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#F7C15A'); g.addColorStop(1, '#FBE2A0');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha *= 0.5; oval(c, 120, 56, 46, 46, 8601).fill('#FFF8E0'); c.restore(); oval(c, 120, 56, 26, 26, 8602).fill('#FFFDF0');
  new Pen(c, 8603).m(0, 300).l(0, 252).l(40, 250).l(60, 232).l(150, 230).l(168, 254).l(250, 256).l(262, 240).l(330, 238).l(350, 262).l(470, 262).l(486, 226).l(560, 224).l(580, 250).l(640, 252).l(640, 300).z().fill('#C98A5A');
  /* the water tower, behind the saloon */
  for (const lx of [436, 456, 504, 524]) line(c, lx, 160, lx + (lx < 480 ? -6 : 6), 300, 3, 8604 + lx, '#5A3A22');
  line(c, 430, 230, 530, 230, 2, 8608, '#5A3A22');
  new Pen(c, 8609).m(420, 88).l(540, 88).l(536, 162).l(424, 162).z().fill('#8A5A34').ink(2.4);
  new Pen(c, 8610).m(414, 90).l(480, 58).l(546, 90).z().fill('#6B4423').ink(2.4);
  for (let i = 0; i < 4; i++) line(c, 424, 104 + i * 16, 536, 104 + i * 16, 1, 8611 + i, 'rgba(0,0,0,0.25)');
  text(c, 'KINGS', 480, 112, 22, { font: FONT.cond, weight: 900, col: COL.cream });
  text(c, 'COUNTY', 480, 138, 22, { font: FONT.cond, weight: 900, col: COL.cream });
  /* the clock tower, in the middle of everything */
  new Pen(c, 8620).m(282, 330).l(282, 128).l(358, 128).l(358, 330).z().fill('#B9784A').ink(2.4);
  new Pen(c, 8621).m(272, 130).l(320, 84).l(368, 130).z().fill('#7A3E2A').ink(2.4);
  oval(c, 320, 168, 30, 30, 8622).fill('#FBF1D6').ink(2.4);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(c, 320 + Math.sin(a) * 24, 168 - Math.cos(a) * 24, 320 + Math.sin(a) * 27, 168 - Math.cos(a) * 27, 1.6, 8623 + i); }
  const mn = t < TICK ? -0.105 : 0, bong = t > BONG && t < BONG + 0.3 ? shake(Math.sin((t - BONG) * 60) * 1.5 * (1 - (t - BONG) / 0.3)) : 0;
  line(c, 320, 168, 320 + Math.sin(mn) * 22, 168 - Math.cos(mn) * 22, 2.6, 8640);
  line(c, 320 + bong, 168, 320 + bong, 152, 3.4, 8641);
  oval(c, 320, 168, 3, 3, 8642).fill(INK);
  new Pen(c, 8643).m(300, 330).l(300, 290).q(320, 270, 340, 290).l(340, 330).z().fill('#3A2418').ink(2);
  /* the bank on the left, the saloon on the right: false fronts */
  facade(c, 0, 214, '#9C6B45', 'BANK', -1);
  facade(c, 418, 640, '#A8743E', 'SALOON', 1);
  /* the street */
  const sg = c.createLinearGradient(0, 330, 0, H); sg.addColorStop(0, '#E2BE84'); sg.addColorStop(1, '#C99A5E');
  c.fillStyle = sg; c.fillRect(0, 330, W, H - 330);
  new Pen(c, 8650).m(0, 330).l(W, 330).ink(2.2);
  c.save(); c.globalAlpha *= 0.35;
  for (let i = 0; i < 14; i++) { const y = 345 + i * 10 + rnd(8651, i, 1) * 6, x = rnd(8651, i, 2) * W; line(c, x, y, x + 30 + rnd(8651, i, 3) * 60, y, 1.4, 8652 + i, '#8A6238'); }
  c.restore();
}
function facade(c, x0, x1, col, name, sd) {
  new Pen(c, 8660 + sd).m(x0, 330).l(x0, 150).l(x1, 150).l(x1, 330).z().fill(col).ink(2.4);
  for (let y = 162; y < 330; y += 14) line(c, x0, y, x1, y, 1, 8662 + sd + y, 'rgba(60,30,10,0.25)');
  new Pen(c, 8665 + sd).m(x0 + 20, 158).l(x1 - 20, 158).l(x1 - 20, 194).l(x0 + 20, 194).z().fill('#F2E6CF').ink(2.2);
  text(c, name, (x0 + x1) / 2, 177, 26, { font: FONT.display, weight: 900, col: '#5A2A1A' });
  /* the porch roof */
  new Pen(c, 8667 + sd).m(x0, 236).l(x1, 236).l(x1 + sd * 0, 250).l(x0, 250).z().fill('#6B4423').ink(2);
  for (const px of [x0 + 14, x1 - 14]) line(c, px, 250, px, 330, 4, 8668 + sd + px, '#5A3A22');
  const wx = sd < 0 ? x0 + 34 : x1 - 74;
  new Pen(c, 8670 + sd).m(wx, 262).l(wx + 40, 262).l(wx + 40, 300).l(wx, 300).z().fill('#3A2A30').ink(2);
  line(c, wx + 20, 262, wx + 20, 300, 1.4, 8671 + sd, '#8A6A50');
}
/* the doors they go back in by: the bank's on the left, the saloon's swinging pair on the right */
const DOOR = { [-1]: 128, [1]: 512 };
function doors(c, t, sd) {
  const x = DOOR[sd], top = 262, bot = 330;
  new Pen(c, 8680 + sd).m(x - 26, bot).l(x - 26, top).l(x + 26, top).l(x + 26, bot).z().fill('#22140E').ink(2.2);
  if (sd < 0) return;
  /* batwings: swinging after the last one goes through */
  const sw = t > GONE ? Math.sin((t - GONE) * 16) * 0.9 * Math.exp(-(t - GONE) * 3) : 0;
  for (const s of [-1, 1]) {
    c.save(); c.translate(x + s * 26, 0); c.scale(Math.cos(sw * s * 0.8) * 1, 1);
    new Pen(c, 8684 + s).m(0, 280).l(-s * 25, 284).l(-s * 25, 318).l(0, 318).z().fill('#C98A4A').ink(2);
    c.restore();
  }
}
/* one duelist's pose at t: the pin's options and how far the hat is off */
function pose(t, n, i, sd, x) {
  const o = Object.assign({ id: 8700 + n, legs: 0.1 }, look(n));
  delete o.tag; delete o.sling;
  o.look = [-sd, 0]; o.brows = 'angry'; o.mouth = 'flat'; o.open = 0.55;
  let lift = 0;
  const armKey = sd < 0 ? 'r' : 'l', other = sd < 0 ? 'l' : 'r';
  /* the drawing hand over the holster, the other one hanging */
  const twitch = t >= BACK && t < DRAW ? Math.sin(t * 34 + i) * 0.015 : 0;
  o.arms = { [armKey]: [0.1, 0.12, 0.13, 0.24 + twitch, true], [other]: [0.05, 0.12, 0.07, 0.27, false] };
  /* the tumbleweed goes by: heads follow it */
  if (t >= TW0 && t < BACK) {
    const k2 = seg(t, TW0, TW1);
    o.look = [Math.max(-1, Math.min(1, (320 - x) / 140)), lerp(-0.1, 0.6, k2)]; o.open = 0.8; o.brows = 'flat';
  }
  if (t >= BACK && t < DRAW) { o.look = [-sd, 0]; o.open = 0.4; o.brows = 'angry'; o.mouth = 'grit'; }
  /* the draw: the comb up to the dome; the other hand lifts the hat off it */
  if (t >= DRAW && t < HATON + 0.1) {
    const up = E.out3(seg(t, DRAW, DRAW + 0.12));
    const stroke = t >= COMB && t < GLEAM ? Math.sin(seg(t, COMB, GLEAM) * Math.PI * 2) : 0;
    o.arms[armKey] = [lerp(0.1, 0.16, up), lerp(0.12, -0.36, up), lerp(0.13, -0.15 + stroke * 0.07, up), lerp(0.24, -0.62, up), true];
    o.hold = { [armKey]: (cc, px, py, hh) => comb(cc, px, py, hh) };
    lift = E.out2(seg(t, LIFT, LIFT + 0.1)) * (1 - E.in2(seg(t, HATON - 0.05, HATON + 0.05)));
    const hk = E.out2(seg(t, LIFT - 0.12, LIFT));
    o.arms[other] = [lerp(0.05, 0.14, hk), lerp(0.12, -0.3, hk), lerp(0.07, 0.03, hk), lerp(0.27, -0.54 - 0.16 * lift, hk), true];
    o.mouth = 'flat'; o.open = 0.7; o.brows = 'flat'; o.look = [-sd * 0.2, -0.75];
    if (t >= GLEAM && t < HATON) { o.mouth = 'smile'; o.open = 0.3; o.look = [-sd, 0]; }
  }
  if (t >= HATON + 0.1 && t < TURN) {
    const nod = Math.sin(seg(t, NOD, NOD + 0.22) * Math.PI);
    o.look = [-sd, 0.2 + nod * 0.6]; o.mouth = 'smile'; o.brows = 'flat'; o.open = 0.6; o.rot = nod * 0.08 * -sd;
  }
  o.dress = (cc, hh, id, lw) => { holster(cc, hh, sd, lw); hat(cc, hh, sd, lw, lift, n); };
  return [o, lift];
}
/* one side of the split, standing at its end of the street */
function duelists(c, t, ta, side, sd) {
  if (!side.length) return;
  const anchor = sd < 0 ? AL : AR;
  side.slice().sort((a, b) => Math.abs(LAT[b]) - Math.abs(LAT[a])).forEach((n, i) => {
    const k = 1 - i * 0.06, h = PIN_H * 1.05 * k, base = anchor - sd * i * 30, by = FEET - i * 12;
    let x = base, y = by;
    const [o] = pose(t, n, i, sd, x);
    /* back inside: turn, walk to the door, gone */
    if (t >= TURN) {
      if (t > GONE - 0.08) return;
      const k3 = E.io(seg(t, TURN, GONE));
      x = lerp(base, DOOR[sd], k3); y = lerp(by, 336, k3); o.run = ta * 22 + i; o.look = [sd, -0.1]; o.mouth = 'flat'; o.brows = 'flat'; o.arms = {};
    }
    pin(c, x, y, h * (t >= TURN ? lerp(1, 0.8, E.io(seg(t, TURN, GONE))) : 1), o);
  });
}
/* the draw, side by side: each side's nearest pin, close, the comb, the hat, the gleam */
function splitScreen(c, t, ta) {
  const [L, R] = sides();
  boil(Math.floor(ta * 12));
  for (const sd of [-1, 1]) {
    const side = sd < 0 ? L : R, n = side.length ? side.slice().sort((a, b) => Math.abs(LAT[b]) - Math.abs(LAT[a]))[0] : (sd < 0 ? 7 : 10);
    const x0 = sd < 0 ? 0 : W / 2, cx = x0 + W / 4 + sd * 18, h = 400, feet = 575;
    c.save(); c.beginPath(); c.rect(x0, 0, W / 2, H); c.clip();
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F7C15A'); g.addColorStop(1, '#FBE2A0');
    c.fillStyle = g; c.fillRect(x0, 0, W / 2, H);
    c.fillStyle = sd < 0 ? '#9C6B45' : '#A8743E'; c.fillRect(x0, 300, W / 2, H);
    for (let y = 312; y < H; y += 16) line(c, x0, y, x0 + W / 2, y, 1.2, 8990 + y, 'rgba(60,30,10,0.25)');
    const [o] = pose(t, n, 0, sd, cx);
    const up = E.out3(seg(t, DRAW, DRAW + 0.12));
    if (up > 0 && up < 1) smear(c, 3, 0.4, (k) => { c.translate(0, (1 - up) * 160 * (1 - k)); });
    pin(c, cx, feet, h, o);
    if (t >= GLEAM && t < GLEAM + 0.32) {
      const gk = seg(t, GLEAM, GLEAM + 0.32), top = feet - h * 1.1;
      star(c, cx - h * 0.09, top + h * 0.07, 26 * (1 - Math.abs(gk * 2 - 1)) + 4, gk * 2, 8992 + n, '#FFFFFF');
    }
    c.restore();
  }
  c.fillStyle = '#000000'; c.fillRect(W / 2 - 4, 0, 8, H);
}
/* the comb, drawn from the glove */
function comb(c, x, y, h) {
  const w = h * 0.34;
  c.save(); c.translate(x, y);
  new Pen(c, 8750).m(-w / 2, -h * 0.02).l(w / 2, -h * 0.02).l(w / 2, h * 0.012).l(-w / 2, h * 0.012).z().fill('#2A2A30').ink(1.4);
  for (let i = 0; i < 13; i++) line(c, -w / 2 + 3 + i * (w - 6) / 12, h * 0.012, -w / 2 + 3 + i * (w - 6) / 12, h * 0.05, Math.max(1.3, h * 0.008), 8751 + i, '#2A2A30');
  c.restore();
}
/* a gun belt with a holster on the drawing side */
function holster(c, h, sd, lw) {
  new Pen(c, 8760).m(-0.2 * h, -0.2 * h).q(0, -0.15 * h, 0.2 * h, -0.2 * h).l(0.2 * h, -0.16 * h).q(0, -0.11 * h, -0.2 * h, -0.16 * h).z().fill('#6B4423').ink(lw * 0.8);
  const hx = -sd * 0.2 * h;
  new Pen(c, 8761).m(hx - 0.04 * h, -0.19 * h).l(hx + 0.04 * h, -0.19 * h).l(hx + 0.03 * h, -0.05 * h).l(hx - 0.02 * h, -0.04 * h).z().fill('#5A3418').ink(lw * 0.8);
}
/* the hat: black on the left, white on the right; lifted off the dome by lift */
function hat(c, h, sd, lw, lift, n) {
  const col = sd < 0 ? '#2A2024' : '#F2E6CF', band = sd < 0 ? '#8A2A2A' : '#5A3A22';
  const y = -0.97 * h;
  c.save(); c.translate(lift * 0.04 * h * sd, -lift * 0.16 * h + y); c.rotate(-lift * 0.25 * sd); c.translate(0, -y);
  new Pen(c, 8770 + n).m(-0.27 * h, y + 0.02 * h).q(0, y - 0.05 * h, 0.27 * h, y + 0.02 * h).q(0.18 * h, y + 0.05 * h, 0, y + 0.03 * h).q(-0.18 * h, y + 0.05 * h, -0.27 * h, y + 0.02 * h).z().fill(col).ink(lw);
  new Pen(c, 8772 + n).m(-0.14 * h, y).l(-0.12 * h, y - 0.2 * h).q(0, y - 0.15 * h, 0.12 * h, y - 0.2 * h).l(0.14 * h, y).q(0, y + 0.02 * h, -0.14 * h, y).z().fill(col).ink(lw);
  new Pen(c, 8774 + n).m(-0.14 * h, y - 0.02 * h).l(0.14 * h, y - 0.02 * h).l(0.135 * h, y - 0.055 * h).l(-0.135 * h, y - 0.055 * h).z().fill(band);
  c.restore();
}
/* the tumbleweed, which is the ball: in from the back of the street, bouncing, out past the lens */
function tumbleweed(c, t, ta) {
  if (t < TW0 || t > TW1) return;
  const k = seg(t, TW0, TW1), r = lerp(10, 74, k * k), x = lerp(330, 300, k), bounce = Math.abs(Math.sin(k * Math.PI * 3)) * lerp(10, 70, k);
  const y = lerp(338, 560, k * k) - r - bounce, spin = -t * 5;
  c.save(); c.globalAlpha *= 0.3; oval(c, x, lerp(338, 560, k * k) - r * 0.08, r * 0.9, r * 0.16, 8800).fill('#5A3A22'); c.restore();
  ball(c, x, y, r * 0.8, spin, 8801);
  /* the ball looks one way, then the other, then at nobody */
  const lx = k < 0.35 ? -0.8 : k < 0.6 ? 0.8 : 0;
  for (const s of [-1, 1]) { const ex = x + s * r * 0.24, ey = y - r * 0.18; oval(c, ex, ey, r * 0.17, r * 0.21, 8802 + s).fill('#FFFFFF').ink(Math.max(1.2, r * 0.04)); oval(c, ex + lx * r * 0.07, ey + r * 0.04, r * 0.08, r * 0.1, 8804 + s).fill(INK); c.fillStyle = COL.ball; c.fillRect(ex - r * 0.2, ey - r * 0.24, r * 0.4, r * 0.15); }
  /* the twigs round it */
  for (let i = 0; i < 24; i++) {
    const a0 = rnd(8810, i, 1) * Math.PI * 2 + spin * (i % 2 ? 1 : -0.6), a1 = a0 + 1.2 + rnd(8810, i, 2) * 1.6, rr = r * (i < 6 ? 0.5 + rnd(8810, i, 3) * 0.3 : 0.85 + rnd(8810, i, 3) * 0.3);
    new Pen(c, 8820 + i).m(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr).q(x + Math.cos((a0 + a1) / 2) * rr * 1.25, y + Math.sin((a0 + a1) / 2) * rr * 1.25, x + Math.cos(a1) * rr, y + Math.sin(a1) * rr).ink(Math.max(1.4, r * 0.05), '#7A5230');
  }
  if (bounce < 6 && k > 0.2) puff(c, x, y + r * 0.95, r * 0.5, (k * 3) % 1, 8840 + Math.floor(k * 3), 5, '#E8CC98');
}
/* the close-ups: the left side's eyes, the right side's, a glove over a holster */
function closeUp(c, t, ta) {
  boil(Math.floor(ta * 12));
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F7C15A'); g.addColorStop(1, '#E8A852');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const [L, R] = sides();
  if (t < ECU_G) {
    const sd = t < ECU_R ? -1 : 1, n = (sd < 0 ? L : R)[0] || (sd < 0 ? 7 : 10), h = 1150, k = seg(t, sd < 0 ? ECU_L : ECU_R, sd < 0 ? ECU_R : ECU_G);
    const o = Object.assign({ id: 8900 + n }, look(n)); delete o.tag; delete o.sling;
    o.look = [-sd * 0.9, 0]; o.brows = 'angry'; o.open = lerp(0.6, 0.32, E.out2(k)); o.mouth = 'flat';
    pin(c, 320 + sd * 8 * k, 240 + 0.8 * h, h, o);
    /* a bead of sweat */
    const sy = 240 + lerp(-40, 70, E.in2(k)), sx = 320 - sd * 150;
    new Pen(c, 8950).m(sx, sy - 16).q(sx + 10, sy + 2, sx, sy + 8).q(sx - 10, sy + 2, sx, sy - 16).z().fill('#BFE6FF').ink(2.2);
  } else {
    const k = seg(t, ECU_G, WIDE), tw = Math.sin(t * 38) * 0.5 + Math.sin(t * 23) * 0.5;
    /* the belt and the holster, close */
    new Pen(c, 8960).m(-20, 300).q(320, 270, 660, 300).l(660, 360).q(320, 330, -20, 360).z().fill('#6B4423').ink(3);
    for (let i = 0; i < 6; i++) oval(c, 40 + i * 110, 315 - Math.sin(i) * 4, 10, 16, 8961 + i).fill('#D9B048').ink(2);
    new Pen(c, 8970).m(250, 300).l(420, 300).l(400, 520).l(290, 520).z().fill('#5A3418').ink(3.2);
    new Pen(c, 8971).m(300, 300).l(372, 300).l(366, 230).l(306, 230).z().fill('#22181A').ink(3);
    /* the glove, hovering, the fingers going */
    const gx = 330, gy = 150 + Math.sin(t * 9) * 3;
    for (let i = 0; i < 4; i++) {
      const fx = gx - 66 + i * 40, ph = tw * (i % 2 ? 1 : -1) * 9 + Math.sin(t * 30 + i * 1.7) * 7;
      new Pen(c, 8981 + i).m(fx - 15, gy + 30).l(fx - 14, gy + 86 + ph).q(fx - 2, gy + 104 + ph, fx + 14, gy + 92 + ph).l(fx + 15, gy + 30).z().fill(COL.glove).ink(3.2);
    }
    oval(c, gx, gy + 16, 86, 46, 8980).fill(COL.glove).ink(3.2);
    new Pen(c, 8987).m(gx + 80, gy + 10).q(gx + 128, gy + 30, gx + 112, gy + 62 + tw * 6).q(gx + 96, gy + 70, gx + 76, gy + 40).z().fill(COL.glove).ink(3.2);
    for (const dx of [-30, 0, 30]) curve(c, gx + dx, gy - 8, gx + dx + 3, gy + 14, gx + dx, gy + 34, 2.4, 8988 + dx);
    new Pen(c, 8986).m(gx - 92, gy - 8).q(gx, gy - 44, gx + 92, gy - 8).l(gx + 84, gy - 40).q(gx, gy - 74, gx - 84, gy - 40).z().fill(COL.glove).ink(3.2);
  }
  /* the letterbox */
  c.fillStyle = '#000000'; c.fillRect(0, 0, W, 118); c.fillRect(0, 362, W, H - 362);
}
