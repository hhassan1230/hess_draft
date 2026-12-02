/* ---------- No. 17 · Hambone (four strikes running: a special play) ----------
   A premiere: a step-and-repeat, velvet ropes, the house behind them with cameras. The ball return groans and smokes;
   a red carpet unrolls out of its mouth; and out on a silver platter, in parsley and sunglasses, rides a glazed ham,
   waving. Flashbulbs. Roses from the rope line. Gary faints. The ham sniffs a rose and throws it back to Gloria, then
   turns to us and lowers its shades. Card: FOUR IN A ROW. THE HAM HAS ARRIVED. (The room's: the pineapple rings, the
   step-and-repeat, Gary.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, puff, shake, flash, cut } from './kit.js';
import { CAST, intertitle } from './sets.js';

const GROAN = 0.15, ROLL = 0.6, OUT = 1.05, STOP = 2.3, FAINT = 3.0, PICK = 3.2, SNIFF = 3.42, TOSS = 3.72, SHADES = 4.08, WINK = 4.45, CARD = 4.9;
const FY = 424, MOUTH = 168, HAMX = 336, RY = 366;                   /* the carpet's line; the hood's mouth; where the ham stops; the rope line */
const look = (n) => Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
/* the rope line: [number, x, what they throw and when, or a camera] */
const CROWD = [[4, 222, 2.3], [9, 286, null], [2, 352, 2.6, 'cam'], [6, 418, 2.45], [5, 486, null, 'cam'], [3, 552, null]];
const FLASHES = [[1.42, 352], [1.7, 486], [2.02, 352], [2.2, 486]];
const ROSES = [[2.3, 222, 300], [2.45, 418, 262], [2.6, 352, 412]];   /* thrown when, from whom, landing where */

export const HAMBONE = {
  id: 'hambone', no: 17, title: 'Hambone', pool: 'fourbagger', len: 6.3,
  cues: [[GROAN, 'groan', 0.5], [0.42, 'poof'], [ROLL, 'fwip'], [OUT - 0.05, 'fanfare'], [1.15, 'applause', 1.4], [1.42, 'flashbulb'], [1.7, 'flashbulb'], [2.02, 'flashbulb'],
    [2.3, 'fwip'], [2.6, 'fwip'], [FAINT, 'slide', 0.3], [FAINT + 0.3, 'bonk'], [SNIFF, 'sniff'], [TOSS, 'whoosh'], [3.95, 'oooo', 0.5], [SHADES + 0.1, 'slide', 0.2], [WINK, 'twinkle', 0.4], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'FOUR IN A ROW.', 'THE HAM HAS ARRIVED.', CARD + 0.45); return; }
    const ta = twos(t), push = t >= SHADES ? E.io(seg(t, SHADES - 0.1, SHADES + 0.2)) : 0;
    c.save();
    /* a push in on the ham for its look at us; a cut with Reduce motion */
    const zk = cut(push);
    if (zk > 0) { const z = lerp(1, 1.6, zk); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-lerp(320, HAMX, zk), -lerp(240, 330, zk)); }
    if (t >= GROAN && t < ROLL) c.translate(shake(Math.sin(t * 70) * 1.5), 0);
    boil(0, 0); backdrop(c); boil(Math.floor(ta * 12));
    crowd(c, t, ta);
    ropes(c);
    hood(c, t, ta);
    carpet(c, t);
    roses(c, t);
    const hx = hamX(t);
    if (t >= OUT) {
      /* out of the mouth: what is still inside the machine is not seen */
      c.save(); c.beginPath(); c.moveTo(104, 470); c.lineTo(104, 350); c.quadraticCurveTo(108, 304, 150, 302); c.quadraticCurveTo(186, 304, 190, 330);
      c.lineTo(190, -400); c.lineTo(W + 400, -400); c.lineTo(W + 400, H + 400); c.lineTo(104, H + 400); c.closePath(); c.clip();
      ham(c, hx, FY - 2, t, ta);
      c.restore();
    }
    c.restore();
    for (const [a] of FLASHES) if (t >= a && t < a + 0.08) { const al = flash(0.35 * (1 - seg(t, a, a + 0.08))); if (al) { c.fillStyle = 'rgba(255,255,245,' + al + ')'; c.fillRect(0, 0, W, H); } }
  },
};
const hamX = (t) => lerp(MOUTH - 40, HAMX, E.out3(seg(t, OUT, STOP)));

/* the step-and-repeat */
function backdrop(c) {
  c.fillStyle = '#EFE6D2'; c.fillRect(-60, -60, W + 120, 400);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
    const x = k * 170 + (r % 2) * 85, y = 30 + r * 42;
    if (r % 2) text(c, 'KINGS COUNTY LANES', x, y, 15, { font: FONT.cond, weight: 800, col: '#8A1E26' });
    else { oval(c, x, y, 12, 12, 9700 + r * 9 + k).fill('#8A1E26'); text(c, '3', x, y + 1, 15, { font: FONT.display, weight: 900, col: '#EFE6D2' }); }
  }
  c.fillStyle = '#2A1A22'; c.fillRect(-60, 336, W + 120, 200);
  new Pen(c, 9790).m(-60, 336).l(W + 60, 336).ink(2.4);
}
/* the rope line: who is behind it, with cameras, with roses; Gary, who faints */
function crowd(c, t, ta) {
  for (const [n, x, rose, cam] of CROWD) {
    const o = Object.assign({ id: 9720 + n, legs: 0.1 }, look(n), { look: [-0.6, 0] });
    const h = 100, tossing = rose && t >= rose - 0.15 && t < rose + 0.15;
    if (t >= OUT) { o.look = [lerp(-0.8, 0.2, seg(hamX(t), MOUTH, 420)), 0.1]; o.brows = 'up'; o.mouth = n === 5 ? 'flat' : 'open'; }
    if (!cam && t >= OUT && !tossing) { const a = Math.sin(ta * 18 + n) * 0.05; o.arms = { l: [0.06, -0.2, 0.1 + a, -0.42, true], r: [0.06, -0.2, 0.1 - a, -0.42, true] }; }
    if (cam) {
      const firing = FLASHES.some(([a, fx]) => fx === x && t >= a && t < a + 0.1);
      o.arms = { r: [0.1, -0.16, 0.12, -0.36, true], l: [0.08, -0.14, -0.12, -0.34, true] };
      o.hold = { r: (cc, hx, hy, hh) => camera(cc, hx, hy, hh, firing, n) };
    }
    if (tossing) o.arms = { r: [0.1, -0.3, 0.06 - seg(t, rose - 0.15, rose + 0.1) * 0.3, -0.6, true] };
    if (n === 4 && t >= 3.95) { o.mouth = 'smile'; o.open = 0.55; o.look = [0, -0.4]; o.arms = { l: [0.06, -0.12, -0.1, -0.3, true], r: [0.06, -0.12, -0.12, -0.32, true] }; }
    if (n === 9) {
      /* Gary: transfixed, then over backwards, stiff */
      if (t >= 2.4) { o.take = Math.min(0.6, seg(t, 2.4, 2.6) * 0.6); o.arms = null; }
      if (t >= FAINT) { o.take = 0; o.open = 0.05; o.mouth = 'o'; o.rot = -E.in2(seg(t, FAINT, FAINT + 0.3)) * 1.45; o.brows = null; }
    }
    pin(c, x, RY - 4, h, o);
    if (n === 4 && t >= 3.95) heart(c, x + 4, RY - 128 - seg(t, 3.95, 4.5) * 30, seg(t, 3.95, 4.1), 1 - seg(t, 4.5, 4.8));
  }
  /* the rose Gloria caught */
  if (t >= TOSS + 0.24) rose(c, 222 - 14, RY - 66, -0.6, 9730);
}
function camera(c, hx, hy, h, firing, n) {
  const x = hx - h * 0.13, y = hy - h * 0.03;
  new Pen(c, 9740 + n).m(x - h * 0.13, y - h * 0.08).l(x + h * 0.12, y - h * 0.08).l(x + h * 0.12, y + h * 0.08).l(x - h * 0.13, y + h * 0.08).z().fill('#2C2A30').ink(1.6);
  oval(c, x + h * 0.15, y, h * 0.05, h * 0.06, 9742 + n).fill('#4A5A7A').ink(1.4);
  new Pen(c, 9744 + n).m(x - h * 0.15, y - h * 0.18).q(x - h * 0.05, y - h * 0.32, x + h * 0.05, y - h * 0.18).z().fill(firing ? '#FFFDE8' : '#C9CDD3').ink(1.4);
  line(c, x - h * 0.05, y - h * 0.08, x - h * 0.05, y - h * 0.18, 2, 9746 + n);
}
function heart(c, x, y, k, a) {
  if (k <= 0 || a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(k, k);
  new Pen(c, 9750).m(0, 8).b(-16, -2, -10, -16, 0, -8).b(10, -16, 16, -2, 0, 8).z().fill('#E8506A').ink(1.8);
  c.restore();
}
/* the stanchions and their velvet rope, in front of the crowd */
function ropes(c) {
  const xs = [190, 300, 410, 520, 630];
  for (let i = 0; i < xs.length - 1; i++) { curve(c, xs[i], 338, (xs[i] + xs[i + 1]) / 2, 362, xs[i + 1], 338, 7, 9760 + i, INK); curve(c, xs[i], 338, (xs[i] + xs[i + 1]) / 2, 362, xs[i + 1], 338, 4.5, 9765 + i, '#A8182A'); }
  for (const x of xs) { line(c, x, 336, x, 392, 6, 9770 + x, INK); line(c, x, 336, x, 392, 3.5, 9771 + x, '#D9B24A'); oval(c, x, 332, 6, 6, 9772 + x).fill('#E8C66A').ink(1.4); oval(c, x, 394, 12, 4, 9773 + x).fill('#D9B24A').ink(1.4); }
}
/* the ball return: a cabinet and its hood, the mouth on the carpet's side; a groan, smoke, a light inside */
const mouth = (c) => new Pen(c, 9782).m(104, 448).l(104, 350).q(108, 304, 150, 302).q(186, 304, 190, 330).l(190, 448).z();
function hood(c, t, ta) {
  const glow = seg(t, 0.3, 0.6);
  new Pen(c, 9780).m(10, 448).l(10, 330).q(12, 266, 98, 262).q(188, 266, 192, 330).l(192, 448).z().fill('#2F8A86').ink(2.6);
  c.fillStyle = '#E8C66A'; c.fillRect(12, 326, 92, 6);
  text(c, 'KCL', 56, 300, 22, { font: FONT.display, weight: 900, col: '#F2E6CF' });
  text(c, 'BALL RETURN', 56, 360, 10, { font: FONT.cond, weight: 800, col: '#F2E6CF' });
  mouth(c).fill(glow > 0 ? '#4A2420' : '#140C10');
  if (glow > 0) { c.save(); mouth(c); c.clip(); c.globalAlpha = 0.7 * glow; const g = c.createRadialGradient(170, 420, 4, 170, 420, 110); g.addColorStop(0, '#FFD27A'); g.addColorStop(1, 'rgba(255,210,122,0)'); c.fillStyle = g; c.fillRect(100, 290, 100, 170); c.restore(); }
  mouth(c).ink(2.4);
  puff(c, 196, 392, 46, seg(t, 0.42, 1.1), 9783, 8, '#E9E2D6');
  puff(c, 220, 350, 34, seg(t, 0.55, 1.25), 9784, 6, '#E9E2D6');
}
/* the red carpet, unrolling out of the mouth */
function carpet(c, t) {
  const k = E.out2(seg(t, ROLL, ROLL + 0.42)), x1 = lerp(120, W + 40, k);
  if (k <= 0) return;
  new Pen(c, 9785).m(112, FY - 18).l(x1, FY - 18).l(x1 + 18, FY + 26).l(106, FY + 26).z().fill('#B8202E').ink(2.2);
  c.fillStyle = '#D9B24A'; c.fillRect(114, FY - 14, x1 - 114, 2); c.fillRect(108, FY + 20, x1 - 100, 2);
  if (k < 1) { oval(c, x1 + 8, FY + 4, 14, 24, 9786).fill('#A01A28').ink(2); oval(c, x1 + 8, FY + 4, 5, 9, 9787).fill('#6A1018').ink(1.2); }
}
/* the roses, in the air and on the carpet; the one the ham picks up, sniffs and throws back */
function roses(c, t) {
  ROSES.forEach(([at, from, to], i) => {
    if (t < at) return;
    const k = seg(t, at, at + 0.42), x = lerp(from, to, k), y = lerp(RY - 70, FY + 4, k) - Math.sin(k * Math.PI) * 110;
    if (i === 2 && t >= PICK + 0.12) return;                           /* that one is in the ham's hand */
    rose(c, x, y, k < 1 ? k * 9 : 0.4 + i * 0.6, 9800 + i * 7);
  });
  /* back over its shoulder to Gloria */
  if (t >= TOSS && t < TOSS + 0.24) { const k = seg(t, TOSS, TOSS + 0.24); rose(c, lerp(HAMX + 30, 222 - 14, k), lerp(FY - 90, RY - 66, k) - Math.sin(k * Math.PI) * 120, k * 12, 9830); }
}
function rose(c, x, y, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot);
  line(c, 0, 0, 0, 26, 2.2, id, '#2E7A3A');
  new Pen(c, id + 1).m(0, 14).q(9, 8, 11, 14).q(6, 18, 0, 16).z().fill('#3E9A4A').ink(1.2);
  oval(c, 0, -3, 8, 7, id + 2).fill('#C8202E').ink(1.6);
  curve(c, -4, -4, 0, -9, 4, -3, 1.2, id + 3, '#6A1018'); curve(c, -2, 0, 1, -4, 4, 0, 1.2, id + 4, '#6A1018');
  c.restore();
}
/* the ham: on its platter in parsley; glazed, scored, cloved, a pineapple ring and a cherry; a frill on the bone;
   sunglasses; small gloved arms. It waves, picks up a rose, sniffs it, throws it back, lowers its shades */
function ham(c, x, y, t, ta) {
  /* the platter, under it, in the mouth's shadow while it comes out */
  oval(c, x, y, 82, 16, 9840).fill('#D6DCE6').ink(2.2);
  oval(c, x, y - 2, 68, 11, 9841).fill('#B8BEC9').ink(1.2);
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, px = x + Math.cos(a) * 70, py = y - 4 + Math.sin(a) * 8; for (let j = 0; j < 3; j++) oval(c, px + (j - 1) * 5, py - 3 - (j % 2) * 3, 5, 4, 9842 + i * 3 + j).fill('#3E9A4A').ink(1); }
  const bob = Math.abs(Math.sin(ta * 6)) * 2 * (t < STOP ? 1 : 0);
  c.save(); c.translate(x, y - 6 - bob);
  /* the bone, up and to the right, with its frill */
  line(c, 22, -78, 50, -114, 15, 9870, INK); line(c, 22, -78, 50, -114, 10, 9871, '#EAD6A6');
  oval(c, 54, -118, 11, 9, 9872).fill('#EAD6A6').ink(2.2);
  const fr = new Pen(c, 9873); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 11 : 19; const px = 41 + Math.cos(a) * rr, py = -98 + Math.sin(a) * rr * 0.55; if (i === 0) fr.m(px, py); else fr.l(px, py); }
  fr.z().fill('#FFFFFF').ink(2.2);
  oval(c, 41, -98, 9, 5, 9874).ink(1.2, '#9AA0AA');
  /* the body */
  const body = () => new Pen(c, 9875).m(-56, -2).q(-66, -60, -26, -92).q(4, -108, 30, -84).q(48, -64, 50, -34).q(52, -4, 30, 0).z();
  body().fill('#B8562A');
  c.save(); body(); c.clip();
  c.fillStyle = '#D98A4A'; c.beginPath(); c.ellipse(-10, -70, 40, 22, -0.3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(90,30,10,0.55)'; c.lineWidth = 1.4;
  for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(-80 + i * 16, 0); c.lineTo(-80 + i * 16 + 110, -110); c.stroke(); c.beginPath(); c.moveTo(-80 + i * 16 + 110, 0); c.lineTo(-80 + i * 16, -110); c.stroke(); }
  c.fillStyle = '#3A1A0E'; for (let m = -6; m <= 12; m++) for (let n = -8; n <= 8; n++) if (((m + n) % 2 + 2) % 2 === 0) { c.beginPath(); c.arc(-25 + 8 * m, -55 + 8 * n, 1.6, 0, Math.PI * 2); c.fill(); }
  c.restore();
  body().ink(2.6);
  /* a pineapple ring and its cherry, pinned to its side */
  oval(c, -36, -30, 13, 13, 9876).fill('#F2D24A').ink(1.8); oval(c, -36, -30, 5, 5, 9877).fill('#C8202E').ink(1.2);
  line(c, -36, -30, -30, -36, 1, 9879, '#FFFFFF');
  /* the face: sunglasses, and under them eyes, for later */
  const down = E.io(seg(t, SHADES + 0.06, SHADES + 0.26)), wink = t >= WINK && t < WINK + 0.22;
  const gy = -66 + down * 12;
  if (down > 0.05) {
    for (const ex of [-20, 6]) {
      oval(c, ex, -66, 7, 8, 9878 + ex).fill('#FFFFFF').ink(1.4);
      if (wink && ex === 6) { c.fillStyle = '#B8562A'; c.fillRect(ex - 8, -75, 16, 17); curve(c, ex - 7, -66, ex, -61, ex + 7, -66, 1.8, 9880); }
      else { c.fillStyle = INK; c.beginPath(); c.arc(ex + 1, -65, 3.4, 0, Math.PI * 2); c.fill(); }
    }
    line(c, -27, -80, -13, -82 - (t >= WINK ? 4 : 0), 2, 9881); line(c, 0, -80, 13, -78, 2, 9882);
  }
  for (const ex of [-20, 6]) new Pen(c, 9883 + ex).m(ex - 12, gy - 7).l(ex + 11, gy - 7).q(ex + 11, gy + 9, ex, gy + 9).q(ex - 12, gy + 9, ex - 12, gy - 7).z().fill('#14101A').ink(1.6);
  line(c, -9, gy - 4, -4, gy - 4, 2.4, 9885); line(c, -32, gy - 5, -46, gy - 9, 2, 9886); line(c, 17, gy - 5, 28, gy - 9, 2, 9887);
  c.save(); c.globalAlpha = 0.6; line(c, -27, gy - 3, -20, gy - 6, 2, 9888, '#FFFFFF'); line(c, -1, gy - 3, 6, gy - 6, 2, 9889, '#FFFFFF'); c.restore();
  if (t >= SNIFF && t < TOSS) new Pen(c, 9890).m(-14, -44).q(-7, -40, 0, -44).ink(2.2);
  else curve(c, -18, -46, -6, -36, 6, -46, 2.2, 9890);
  /* the arms: a wave; a reach for the rose; the rose to its face; a throw; the shades */
  const waving = t < STOP + 0.3, wv = Math.sin(ta * 16) * 10;
  let L = [-70 + wv * 0.4, -96 + Math.abs(wv) * 0.3], R = [62, -34];
  let rh = null;
  if (!waving) L = [-62, -26];
  if (t >= PICK && t < SNIFF) { const k = E.io(seg(t, PICK, PICK + 0.12)); R = [lerp(62, 74, k), lerp(-34, 4, k)]; if (t >= PICK + 0.12) R = [lerp(74, 4, seg(t, PICK + 0.12, SNIFF)), lerp(4, -42, seg(t, PICK + 0.12, SNIFF))]; }
  if (t >= SNIFF && t < TOSS) R = [2, -42];
  if (t >= TOSS && t < TOSS + 0.2) { const k = E.out2(seg(t, TOSS, TOSS + 0.16)); R = [lerp(2, 40, k), lerp(-42, -110, k)]; }
  if (t >= PICK + 0.12 && t < TOSS) rh = R;
  if (t >= SHADES && t < WINK + 0.3) L = [lerp(-62, -26, seg(t, SHADES, SHADES + 0.08)), lerp(-26, gy - 2, seg(t, SHADES, SHADES + 0.08))];
  arm(c, -48, -50, L[0], L[1], -1, 9891);
  if (rh) rose(c, rh[0] + 6, rh[1] - 10, -0.4, 9895);
  arm(c, 46, -48, R[0], R[1], 1, 9893);
  c.restore();
}
function arm(c, sx, sy, hx, hy, s, id) {
  curve(c, sx, sy, (sx + hx) / 2 + s * 10, (sy + hy) / 2 - 8, hx, hy, 4.4, id);
  oval(c, hx, hy, 10, 9, id + 1).fill(COL.glove).ink(1.8);
  oval(c, hx + s * 8, hy - 2, 4, 3, id + 2).fill(COL.glove).ink(1.2);
}
