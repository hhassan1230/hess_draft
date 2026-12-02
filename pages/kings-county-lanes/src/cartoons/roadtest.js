/* ---------- No. 146 · The Road Test (a miss) ----------
   The ten pins stand in for the cones (five of them in traffic-cone hats; the rest watch from the back), and Murray,
   the examiner, rides on top of the ball with a clipboard, feet going to stay up. "Whenever you're ready." Beep beep.
   The ball, a STUDENT DRIVER flag on its back, weaves through all five without touching one. "Flawless." The form:
   HIT A CONE? NO. HIT A PEDESTRIAN? NO. HIT A PIN? NO. POINTS: 0 (PERFECT). PASSED. The pins give it a polite round,
   every one of them still standing. Card: LICENSED TO DRIVE. NOT TO BOWL. (New: the room's own, written on the floor.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin, ball, bubble, speed, MOTION } from './kit.js';
import { DY, PIN_H, CAST, at, deckSet, clipboard, intertitle } from './sets.js';

const GO = 1.1, STOP = 3.3, FORM = 4.05, CLAP = 4.65, CARD = 5.2, R = 34;
const CONES = [[170, 2], [230, 3], [290, 4], [350, 6], [410, 9]];          /* x, who */
const CROWD = [[215, 1], [285, 7], [355, 8], [425, 10]];
const look = (n) => (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3];
/* the ball's run: a slalom in depth, in front of the first cone, behind the second, and so on */
function run(t) {
  const k = E.io(seg(t, GO, STOP)), x = lerp(80, 470, k);
  const w = seg(x, 130, 150) * (1 - seg(x, 430, 452)), z = Math.cos(Math.PI * (x - 170) / 60) * 1.15 * w;
  return { x, z, moving: t > GO && t < STOP };
}
export const ROADTEST = {
  id: 'roadtest', no: 146, title: 'The Road Test', pool: 'miss', len: 6.6,
  cues: [[0.38, 'blink'], [0.95, 'horn'], [GO, 'whoosh'], [1.5, 'squeak'], [1.95, 'squeak'], [2.4, 'squeak'], [2.85, 'squeak'], [3.32, 'screech'], [3.45, 'pip', 0], [FORM, 'fwip'], [4.32, 'stamp'], [CLAP, 'golfclap', 0.55], [5.0, 'horn'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'LICENSED TO DRIVE.', 'NOT TO BOWL.', CARD + 0.4); return; }
    if (t >= FORM && t < CLAP) { form(c, t); return; }
    const ta = twos(t), B = run(t), clap = t >= CLAP;
    c.save(); c.translate(W / 2, H / 2); c.scale(1.16, 1.16); c.translate(-286, -246);
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    roadSign(c);
    /* the crowd at the back, watching, then a polite round */
    riser(c);
    for (const [x0, n] of CROWD) {
      const x = x0 + 20, y = DY - 44, k = 0.84, o = Object.assign({ id: 9700 + n, legs: 0.08, cap: n === 1 }, look(n));
      o.look = [Math.max(-1, Math.min(1, (B.x - x) / 120)), 0.2]; o.brows = clap ? 'up' : 'worried'; o.mouth = clap ? 'smile' : 'flat';
      if (n === 8) o.open = clap ? 0.5 : 0.15;
      if (clap) { const a = Math.abs(Math.sin(ta * 14 + n)) * 0.05; o.arms = { l: [0.08, -0.1, 0.12 - a, -0.22, true], r: [0.08, -0.1, 0.12 - a, -0.22, true] }; }
      pin(c, x, y, PIN_H * 0.84 * k, o);
    }
    if (B.z < 0) rider(c, t, ta, B);
    /* the cones: five pins in traffic-cone hats, leaning out of the way as it goes by */
    for (const [x, n] of CONES) {
      const near = Math.max(0, 1 - Math.abs(B.x - x) / 70) * (B.moving ? 1 : 0), o = Object.assign({ id: 9720 + n, legs: 0.08 }, look(n));
      o.rot = near * 0.14 * (B.z < 0 ? -1 : 1); o.look = [Math.max(-1, Math.min(1, (B.x - x) / 90)), B.z > 0 ? 0.5 : -0.2];
      o.brows = near > 0.2 ? 'worried' : clap ? 'up' : 'flat'; o.mouth = near > 0.4 ? 'gulp' : clap ? 'smile' : 'flat';
      if (n === 4) o.lashes = true;
      if (clap) { const a = Math.abs(Math.sin(ta * 14 + n * 2)) * 0.05; o.arms = { l: [0.08, -0.1, 0.12 - a, -0.22, true], r: [0.08, -0.1, 0.12 - a, -0.22, true] }; }
      const h = PIN_H * 0.82;
      c.save(); c.translate(x, DY); c.rotate(o.rot); pin(c, 0, 0, h, Object.assign(o, { rot: 0 })); coneHat(c, 0, -0.08 * h - h, h, 9740 + n); c.restore();
    }
    if (B.z >= 0) rider(c, t, ta, B);
    /* Murray's lines */
    const bx = B.x, by = DY - 12 - R * 2 - 84;
    if (t >= 0.38 && t < 1.05) bubble(c, Math.max(150, bx + 70), by - 40, "Whenever you're ready.", bx + 6, by + 6, 22, 9760, false, seg(t, 0.38, 0.5));
    if (t >= 0.92 && t < 1.25) text(c, 'BEEP BEEP', bx + 4, DY + 30, 16, { font: FONT.cond, weight: 800, col: COL.honey, outline: 3 });
    if (t >= 3.42 && t < 4.05) bubble(c, Math.min(420, bx - 60), by - 40, 'Flawless.', bx - 4, by + 6, 26, 9761, false, seg(t, 3.42, 3.54));
    if (t >= 4.95 && t < CARD) text(c, 'BEEP BEEP', bx - 8, DY + 30, 16, { font: FONT.cond, weight: 800, col: COL.honey, outline: 3 });
    c.restore();
  },
};

function roadSign(c) {
  for (const x of [222, 398]) line(c, x, 74, x, 96, 2, 9770 + x, '#9AA0AA');
  new Pen(c, 9771).m(184, 96).l(436, 96).l(436, 150).l(184, 150).z().fill('#F2E6CF').ink(2.2);
  c.fillStyle = '#2E7D4A'; c.fillRect(186, 98, 248, 22);
  text(c, 'ROAD TEST IN PROGRESS', 310, 109, 17, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  c.font = '800 14px ' + FONT.cond; const fs = Math.min(14, 14 * 232 / c.measureText('PLEASE DO NOT DISTRACT THE STUDENT').width);
  text(c, 'PLEASE DO NOT DISTRACT THE STUDENT', 310, 135, fs, { font: FONT.cond, weight: 800, col: INK });
}
/* a riser behind the course, for the ones watching */
function riser(c) {
  new Pen(c, 9775).m(176, DY - 44).l(470, DY - 44).l(470, DY - 30).l(176, DY - 30).z().fill('#8A5A2B').ink(2);
  for (const x of [190, 456]) line(c, x, DY - 30, x, DY - 8, 4, 9776 + x, '#5A3A22');
}
function coneHat(c, x, y, h, id) {
  new Pen(c, id).m(x - 0.15 * h, y + 0.06 * h).l(x + 0.15 * h, y + 0.06 * h).l(x + 0.12 * h, y + 0.11 * h).l(x - 0.12 * h, y + 0.11 * h).z().fill('#C8501A').ink(1.6);
  new Pen(c, id + 1).m(x - 0.1 * h, y + 0.07 * h).l(x, y - 0.26 * h).l(x + 0.1 * h, y + 0.07 * h).z().fill('#FF7A1A').ink(1.8);
  c.save(); new Pen(c, id + 1).m(x - 0.1 * h, y + 0.07 * h).l(x, y - 0.26 * h).l(x + 0.1 * h, y + 0.07 * h).z(); c.clip();
  c.fillStyle = '#FFFFFF'; c.fillRect(x - 0.12 * h, y - 0.1 * h, 0.24 * h, 0.045 * h); c.fillRect(x - 0.12 * h, y - 0.01 * h, 0.24 * h, 0.04 * h); c.restore();
}
/* the ball, its flag, and Murray on top with the form, feet going */
function rider(c, t, ta, B) {
  const s = 1 + B.z * 0.09, x = B.x + B.z * 6, y = DY + 6 + B.z * 14 - R * s;
  c.save(); c.translate(x, y); c.scale(s, s);
  if (B.moving) speed(c, -R, 0, 46, R * 1.4, 5, 9780, 1, 0.8);
  /* the flag on a whip at the back */
  line(c, -R * 0.7, -R * 0.6, -R * 1.25, -R * 2.3, 2.2, 9781, '#6A6A80');
  new Pen(c, 9782).m(-R * 1.25 - 30, -R * 2.3).l(-R * 1.25 + 30, -R * 2.3).l(-R * 1.25 + 30, -R * 2.3 + 22).l(-R * 1.25 - 30, -R * 2.3 + 22).z().fill('#FFFFFF').ink(1.6);
  text(c, 'STUDENT', -R * 1.25, -R * 2.3 + 7, 9.5, { font: FONT.cond, weight: 800, col: '#C8262F' });
  text(c, 'DRIVER', -R * 1.25, -R * 2.3 + 16, 9.5, { font: FONT.cond, weight: 800, col: '#C8262F' });
  ball(c, 0, 0, R, B.x / R, 9783);
  /* Murray, on top: running in place while it rolls, writing */
  const writing = B.moving || (t >= 3.6 && t < 4.05);
  pin(c, 0, -R + 2, 84, { id: 9790, legs: 0.2, run: B.moving ? ta * 26 : null, blur: B.moving, brows: 'flat', mouth: 'flat', look: [0.5, 0.8],
    arms: { l: [0.1, 0.0, 0.2, -0.1, true], r: writing ? [0.08, 0.02, 0.04 + Math.sin(ta * 40) * 0.02, -0.08, true] : [0.08, 0.1, 0.1, 0.24, true] },
    hold: { l: (cc, hx, hy, h) => clipboard(cc, hx + 6, hy, h) } });
  c.restore();
}
/* the form, close: three questions, the points, and the stamp */
function form(c, t) {
  boil(0, 0);
  c.fillStyle = '#5A3A22'; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 12; i++) line(c, 0, 18 + i * 40, W, 24 + i * 40, 1.4, 9800 + i, '#2E1A0E'); c.restore();
  boil(Math.floor(t * 12));
  const L = 120, Rr = 520, T = 40, Bt = 468;
  new Pen(c, 9820).m(L - 14, T - 8).l(Rr + 14, T - 8).l(Rr + 14, Bt + 8).l(L - 14, Bt + 8).z().fill('#8A5A2B').ink(2.6);
  new Pen(c, 9821).m(L, T + 10).l(Rr, T + 10).l(Rr - 2, Bt).l(L + 2, Bt - 2).z().fill('#FBF6EA').ink(2);
  new Pen(c, 9822).m(270, T - 20).l(370, T - 20).l(362, T + 22).l(278, T + 22).z().fill('#C9CDD3').ink(2);
  text(c, 'ROAD TEST · LANE 3', 320, T + 50, 30, { font: FONT.cond, weight: 800, col: INK });
  text(c, 'EXAMINER: MURRAY', 320, T + 78, 15, { font: FONT.cond, weight: 700, col: '#5A5048' });
  const rows = ['HIT A CONE?', 'HIT A PEDESTRIAN?', 'HIT A PIN?'];
  rows.forEach((q, i) => {
    const y = T + 126 + i * 56;
    text(c, q, L + 30, y, 25, { font: FONT.cond, weight: 800, col: INK, align: 'left' });
    for (const [lab, dx, on] of [['YES', 270, false], ['NO', 340, true]]) {
      new Pen(c, 9830 + i * 4 + (on ? 1 : 0)).m(L + dx, y - 11).l(L + dx + 22, y - 11).l(L + dx + 22, y + 11).l(L + dx, y + 11).z().fill('#FFFFFF').ink(1.8);
      text(c, lab, L + dx + 30, y, 18, { font: FONT.cond, weight: 700, col: INK, align: 'left' });
      if (on) new Pen(c, 9836 + i).m(L + dx + 3, y - 1).l(L + dx + 10, y + 8).l(L + dx + 26, y - 16).ink(3.4, '#2440B8');
    }
  });
  line(c, L + 24, T + 286, Rr - 24, T + 286, 2, 9840);
  text(c, 'POINTS: 0', L + 30, T + 318, 30, { font: FONT.cond, weight: 800, col: INK, align: 'left' });
  text(c, '(PERFECT)', L + 190, T + 320, 27, { font: FONT.hand, weight: 700, col: '#2440B8', align: 'left', rot: -0.04 });
  /* the stamp */
  if (t >= 4.3) {
    const p = MOTION.calm ? 1 : E.back(seg(t, 4.3, 4.42)), a = MOTION.calm ? seg(t, 4.3, 4.4) : 1;
    c.save(); c.globalAlpha = a; c.translate(388, 392); c.rotate(-0.16); c.scale(lerp(1.6, 1, p), lerp(1.6, 1, p));
    c.strokeStyle = '#C8262F'; c.lineWidth = 5; c.strokeRect(-92, -30, 184, 60); c.lineWidth = 2; c.strokeRect(-84, -23, 168, 46);
    text(c, 'PASSED', 0, 3, 42, { font: FONT.cond, weight: 800, col: '#C8262F' });
    c.restore();
  }
}
