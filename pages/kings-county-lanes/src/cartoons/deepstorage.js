/* ---------- No. 149 · Deep Storage (the ball's trip home) ----------
   Behind the pit's door: MUSEUM MULTIVERSE, DEEP STORAGE. The night guard (the Sleeper, in a cap) is asleep on his
   stool. The ball goes past him on tiptoe, three squeaks, and into a canvas leaning on the wall, which ripples. Then
   it is in the pictures, one after another, each in its own manner: a cave wall (BALL ON ROCK, 30,000 B.C.: the
   hunters think again and leave on all fours); a cubist staircase (BALL DESCENDING A STAIRCASE: a cube, both eyes on
   one face, its earlier selves hanging behind it); a park all in dots (A SUNDAY AFTERNOON, INTERRUPTED: it meets a
   parasol and has to gather itself); a blueprint (SCORE-O-TRON INDUSTRIES, BALL, 16 LB, DO NOT SCALE). It comes out
   onto a plinth, still a blueprint, and shakes it off. A spotlight. The Curator tilts his head and sets a label:
   BALL. 16 LBS. ARTIST UNKNOWN. The ball holds its chin up. Then the guard, behind his flashlight: NO BOWLING! The
   ball is gone, and a ball-shaped puff hangs where it was. The Curator considers it, and turns the label over:
   DUST, BALL-SHAPED. 1991.
   (Background: NO FLASH. NO FOOD. NO BOWLING. The four pictures are in four manners and copy no picture.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, speed, bubble, squash, land, antic, smear, MOTION } from './kit.js';
import { curator } from './museum.js';
import { OPEN_T, OPENER_CUES, opener, lead, fit, plate, label } from './trip.js';

const R = 30;
/* each picture's label is up 1.2 s (the cave from 2.1, the stairs from 3.3, the park from 4.5), the blueprint 0.8 s,
   the last label 1.1 s; the Curator walks in while the ball is landing. The whole runs 10 s, so that a trip ball is
   back at the line inside 14.5 s of its call */
const SLOW = 1.12, TIP = [1.26, 1.42, 1.58], CLEAR = 1.72, ROLL = 1.76, SPLASH = 1.94,
  CAVE = 2.1, C_STOP = 2.42, C_THINK = 2.56, C_RUN = 2.86,
  CUBE = 3.3, THUMP = [3.45, 3.63, 3.81, 3.99, 4.17], C_EXIT = 4.26,
  PARK = 4.5, P_HIT = 4.82, P_GATHER = 5.1, P_ROLL = 5.38,
  BLUE = 5.7, HALL = 6.5, H_LAND = 6.66, H_SHAKE = 6.72, H_CLEAN = 6.92, SPOT = 6.94, CUR_IN = 6.5, TILT = 7.0, SET = 7.16, PAT = 7.28, PROUD = 7.44,
  GUARD = 7.62, TAKE = 7.72, SPIN = 7.82, GONE = 8.02, MUSE = 8.36, QUIET = 8.5, FLIP = 8.74, FLIPPED = 8.86, END = 10.0;
const GOLD = '#E3C067', DUST = '#D9D2C2', OCHRE = '#8B2E1A', CHAR = '#2A1E18', BP = '#EAF2FF', BPBLUE = '#1F4E8C';

export const DEEPSTORAGE = {
  id: 'deepstorage', no: 149, title: 'Deep Storage', pool: 'trip', len: END,
  cues: [...OPENER_CUES, [0.87, 'rumble', 0.25], [1.0, 'snooze'], [TIP[0], 'squeak'], [TIP[1], 'squeak'], [TIP[2], 'squeak'], [SPLASH - 0.02, 'gliss'],
    [C_STOP, 'tap'], [C_RUN, 'legs', 0.35], [THUMP[0], 'tap'], [THUMP[1], 'tap'], [THUMP[2], 'tap'], [THUMP[3], 'tap'], [THUMP[4], 'tap'],
    [P_HIT, 'pop'], [P_HIT + 0.02, 'popcorn', 0.3], [BLUE + 0.05, 'scribble', 0.5],
    [H_LAND, 'tap'], [H_SHAKE, 'flutter', 0.24], [SPOT, 'click'], [PAT, 'pat'], [GUARD + 0.05, 'squeal', 0.35], [GONE, 'whoosh'], [GONE + 0.05, 'legs', 0.45],
    [FLIP, 'fwip'], [FLIPPED + 0.02, 'ding']],
  /* the park is painted onto sheets of its own, once a play, on the first frame and not at its cut; they are let go when
     the trip stops */
  stop() { PARKS = null; LADY = null; },
  draw(c, t) {
    if (!PARKS && t < BLUE) { PARKS = [parkArt(0), parkArt(1)]; LADY = ladyArt(); }
    if (t < OPEN_T) return opener(c, t);
    const ta = twos(t), f = Math.floor(t * 12 + 1e-6);
    c.save();
    if (t < CAVE) basement(c, t, ta, f);
    else if (t < CUBE) cave(c, t, ta, f);
    else if (t < PARK) stairs(c, t, f);
    else if (t < BLUE) park(c, t, f);
    else if (t < HALL) blueprint(c, t, f);
    else hall(c, t, ta, f);
    c.restore();
  },
};

/* a guard's cap, on a pin of height h whose head is at (x, y - h): over the eyes when he is asleep */
function guardCap(c, x, y, h, rot, low) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.translate(0, -h + (low || 0) * h);
  new Pen(c, 15400).m(-0.16 * h, 0.07 * h).l(-0.18 * h, -0.03 * h).q(0, -0.12 * h, 0.18 * h, -0.03 * h).l(0.16 * h, 0.07 * h).z().fill('#27324E').ink(2);
  c.fillStyle = '#121A2C'; c.fillRect(-0.16 * h, 0.035 * h, 0.32 * h, 0.035 * h);
  new Pen(c, 15401).m(-0.02 * h, 0.07 * h).q(0.2 * h, 0.06 * h, 0.26 * h, 0.115 * h).q(0.12 * h, 0.1 * h, -0.02 * h, 0.1 * h).z().fill('#0B0F1A').ink(1.6);
  c.fillStyle = GOLD; c.beginPath(); c.arc(0.02 * h, -0.012 * h, 0.028 * h, 0, Math.PI * 2); c.fill();
  c.restore();
}
function torch(c, hx, hy, h) {
  c.save(); c.translate(hx, hy); c.rotate(0.15);
  c.fillStyle = '#2B2F3A'; c.fillRect(-0.02 * h, -0.025 * h, 0.16 * h, 0.05 * h); c.fillStyle = '#C9CED6'; c.fillRect(0.14 * h, -0.04 * h, 0.05 * h, 0.08 * h);
  c.restore();
}

/* ================= the basement: 0.85 to 2.1 ================= */
const LEAN = [556, 404, -0.05];                    /* the canvas leaning on the wall: the middle of its foot, and its lean */
function leaning(c, t, ta) {
  const rip = seg(t, SPLASH, CAVE), wob = MOTION.calm ? 0 : Math.sin(rip * 26) * 0.012 * (rip > 0 ? 1 - rip * 0.5 : 0);
  c.save(); c.translate(LEAN[0], LEAN[1]); c.rotate(LEAN[2] + wob);
  new Pen(c, 15420).m(-78, 0).l(78, 0).l(78, -210).l(-78, -210).z().fill('#B8862E').ink(2.6);
  new Pen(c, 15421).m(-66, -12).l(66, -12).l(66, -198).l(-66, -198).z().fill('#C9A46A').ink(2);
  /* what is on it: the next place, small */
  c.save(); c.beginPath(); c.rect(-66, -198, 132, 186); c.clip();
  c.fillStyle = 'rgba(120,80,40,0.25)'; c.beginPath(); c.ellipse(-20, -150, 46, 26, 0.4, 0, Math.PI * 2); c.ellipse(34, -60, 40, 24, -0.3, 0, Math.PI * 2); c.fill();
  line(c, -66, -52, 66, -56, 2, 15422, CHAR);
  for (let i = 0; i < 3; i++) { const x = 8 + i * 20; new Pen(c, 15423 + i).m(x, -58).l(x, -84).ink(4.5, OCHRE); oval(c, x, -90, 4.5, 4.5, 15426 + i).fill(OCHRE); line(c, x + 2, -78, x - 12, -98, 1.6, 15429 + i, CHAR); }
  if (rip > 0) { c.strokeStyle = 'rgba(255,250,235,0.85)'; for (let i = 0; i < 3; i++) { const k = rip * 1.25 - i * 0.2; if (k <= 0 || k >= 1) continue; c.lineWidth = 3.2 * (1 - k); c.beginPath(); c.ellipse(0, -104, 16 + k * 90, 12 + k * 70, 0, 0, Math.PI * 2); c.stroke(); } }
  c.restore();
  c.restore();
}
function basement(c, t, ta, f) {
  boil(0, 0);
  c.fillStyle = '#2B313B'; c.fillRect(-20, -20, W + 40, 440);
  c.fillStyle = '#242932'; c.fillRect(-20, 296, W + 40, 112);
  line(c, -20, 296, W + 20, 296, 2, 15440, '#161A20');
  for (const y of [18, 38]) { line(c, -20, y, W + 20, y, 10, 15441, '#12141A'); line(c, -20, y - 2, W + 20, y - 2, 3, 15442, '#3D4450'); }
  c.fillStyle = '#4C4841'; c.fillRect(-20, 404, W + 40, 100);
  line(c, -20, 404, W + 20, 404, 2.4, 15443);
  /* one bulb */
  const g = c.createRadialGradient(404, 86, 4, 404, 110, 250); g.addColorStop(0, 'rgba(255,226,160,0.5)'); g.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = g; c.fillRect(120, -20, 560, 440);
  line(c, 404, 44, 404, 74, 1.6, 15444); oval(c, 404, 84, 8, 10, 15445).fill('#FFE9A8').ink(1.6);
  /* whose basement, and its rules */
  line(c, 96, 44, 96, 60, 1.6, 15446); line(c, 296, 44, 296, 60, 1.6, 15447);
  plate(c, 196, 98, 304, 80, ['MUSEUM MULTIVERSE', 'DEEP STORAGE'], { id: 15448, fill: '#17171D', col: GOLD, border: GOLD, size: 28 });
  plate(c, 548, 112, 164, 108, ['NO FLASH.', 'NO FOOD.', 'NO BOWLING.'], { id: 15450, fill: '#ECE8DC', border: COL.stripe, size: 25 });
  /* what is kept down here: crates, and something under a sheet */
  for (const [x, y, w, h, i] of [[14, 318, 96, 86, 0], [30, 246, 78, 72, 1]]) {
    new Pen(c, 15452 + i).m(x, y).l(x + w, y).l(x + w, y + h).l(x, y + h).z().fill('#8A6A44').ink(2.4);
    line(c, x, y + 14, x + w, y + 14, 1.6, 15454 + i, 'rgba(0,0,0,0.4)'); line(c, x, y + h - 14, x + w, y + h - 14, 1.6, 15456 + i, 'rgba(0,0,0,0.4)');
    line(c, x + 8, y + 18, x + w - 8, y + h - 18, 1.6, 15458 + i, 'rgba(0,0,0,0.3)');
  }
  new Pen(c, 15460).m(396, 404).q(386, 330, 404, 262).q(410, 226, 426, 224).q(444, 226, 448, 262).q(468, 330, 458, 404).z().fill('#D9D6CC').ink(2.4);
  curve(c, 410, 280, 424, 330, 416, 398, 1.4, 15461, 'rgba(0,0,0,0.3)'); curve(c, 440, 276, 434, 334, 444, 398, 1.4, 15462, 'rgba(0,0,0,0.3)');
  boil(f);
  leaning(c, t, ta);
  /* the night guard, on his stool */
  const jolt = t >= TIP[2] && t < TIP[2] + 0.2 && !MOTION.calm ? antic(t, TIP[2], TIP[2] + 0.2) : 0, br = MOTION.calm ? 0 : Math.sin(ta * 2.6) * 0.02;
  for (const dx of [-16, 0, 16]) line(c, 266 + dx * 0.6, 356, 266 + dx * 1.3, 404, 3.4, 15464 + dx, '#3A2A1C');
  oval(c, 266, 356, 30, 6, 15470).fill('#6B4A2E').ink(2);
  pin(c, 266, 354 - jolt * 6, 150, { id: 8, rot: -0.1 + jolt * 0.05, open: 0.04, mouth: 'o', brows: 'flat', sx: 1 - br, sy: 1 + br, arms: { l: [0.03, 0.14, 0.05, 0.28, true], r: [0.05, 0.12, 0.12, 0.24, true] }, hold: { r: torch } });
  guardCap(c, 266, 354 - jolt * 6, 150, -0.1 + jolt * 0.05 + 0.12, 0.05 - jolt * 0.02);
  for (let i = 0; i < 3; i++) {
    const ph = MOTION.calm ? 0.25 + i * 0.25 : (t * 0.8 + i / 3) % 1, a = Math.sin(ph * Math.PI);
    c.save(); c.globalAlpha = a; text(c, 'z', 300 + ph * 54 + i * 3, 196 - ph * 62, 22 + ph * 24, { font: FONT.hand, weight: 700, col: '#E8ECF4' }); c.restore();
  }
  /* the ball: in, slower, past him on tiptoe, and into the picture */
  const id = 15480, y0 = 436 - R, STOPS = [140, 222, 304, 386];
  if (t < SLOW) {
    const x = lerp(-50, STOPS[0], E.out2(seg(t, 0.87, SLOW)));
    if (!MOTION.calm && t < 1.0) smear(c, 3, 0.3, (j) => ball(c, x - (1 - j) * 50, y0, R, (x - (1 - j) * 50) / R, id));
    lead(c, x, y0, R, t < SLOW - 0.06 ? x / R : 0, { id });
  } else if (t < ROLL) {
    let i = 0; while (i < 3 && t >= TIP[i] + 0.13) i++;
    const k = i < 3 ? seg(t, TIP[i], TIP[i] + 0.13) : 0, x = i < 3 ? lerp(STOPS[i], STOPS[i + 1], E.io(k)) : STOPS[3], hop = Math.sin(k * Math.PI) * 15;
    const d = Math.hypot(266 - x, 200), clear = t >= CLEAR, [sx, sy] = squash(k > 0 && k < 1 ? -0.3 : 0.08);
    lead(c, x, y0 - hop, R, 0, { id, eyes: seg(t, SLOW, SLOW + 0.1), look: clear ? [1, -0.3] : [(266 - x) / d, -200 / d], wide: clear ? 0 : 0.5, lids: clear ? 0.7 : 1, sx, sy });
  } else if (t < SPLASH) {
    const k = seg(t, ROLL, SPLASH), x = lerp(STOPS[3], LEAN[0], E.in2(k)), y = lerp(y0, 300, k) - Math.sin(k * Math.PI) * 60, s = lerp(1, 0.72, k);
    if (!MOTION.calm) smear(c, 3, 0.3, (j) => ball(c, x - (1 - j) * 40, y + (1 - j) * 14, R * s, k * 5, id));
    ball(c, x, y, R * s, k * 5, id);
  }
}

/* ================= a cave wall: 2.1 to 3.3 ================= */
function rock(c) {
  c.fillStyle = '#C9A46A'; c.fillRect(-20, -20, W + 40, H + 40);
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? 'rgba(120,80,40,0.13)' : 'rgba(255,240,200,0.12)'; c.beginPath(); c.ellipse(rnd(i, 1, 149) * W, rnd(i, 2, 149) * H, 60 + rnd(i, 3, 149) * 90, 30 + rnd(i, 4, 149) * 50, rnd(i, 5, 149) * 3, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(60,36,20,0.35)'; c.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) { let x = rnd(i, 6, 149) * W, y = rnd(i, 7, 149) * 200; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (rnd(i, j, 150) - 0.4) * 60; y += 20 + rnd(i, j, 151) * 40; c.lineTo(x, y); } c.stroke(); }
  const g = c.createRadialGradient(320, 240, 180, 320, 240, 430); g.addColorStop(0, 'rgba(30,16,8,0)'); g.addColorStop(1, 'rgba(30,16,8,0.62)'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
}
/* a hunter: a pin in red ochre, charcoal limbs, a spear. On his feet with it up; thinking again; gone on all fours */
function hunter(c, x, y, t, i) {
  const t1 = C_THINK + i * 0.05, t2 = C_RUN + i * 0.04, id = 15500 + i * 20, S = 1.6;
  const body = (n) => new Pen(c, id + n).m(0, -62).q(9, -62, 8, -51).q(4, -44, 11, -30).q(15, -10, 0, -6).q(-15, -10, -11, -30).q(-4, -44, -8, -51).q(-9, -62, 0, -62).z().fill(OCHRE);
  if (t < t2) {
    const think = E.io(seg(t, t1, t1 + 0.12));
    c.save(); c.translate(x, y); c.scale(S, S); c.rotate(0.12 * think);
    line(c, -5, -8, -10, 0, 3.4, id + 1, CHAR); line(c, 5, -8, 10, 0, 3.4, id + 2, CHAR);
    body(3);
    const hx = lerp(-16, -12, think), hy = lerp(-50, -30, think), a = lerp(-0.5, -1.57, think);          /* the spear: at the disc, then at the sky */
    line(c, 0, -38, hx, hy, 3, id + 4, CHAR);
    line(c, hx - Math.cos(a) * 26, hy - Math.sin(a) * 26, hx + Math.cos(a) * 44, hy + Math.sin(a) * 44, 2.6, id + 5, CHAR);
    const up = think > 0.5, tx = hx + Math.cos(a) * (up ? 44 : -26), ty = hy + Math.sin(a) * (up ? 44 : -26), d = up ? 1 : -1;
    new Pen(c, id + 6).m(tx + Math.cos(a) * 12 * d, ty + Math.sin(a) * 12 * d).l(tx + Math.sin(a) * 5, ty - Math.cos(a) * 5).l(tx - Math.sin(a) * 5, ty + Math.cos(a) * 5).z().fill(CHAR);
    c.restore(); return;
  }
  c.save(); c.translate(x, y); c.scale(S, S); line(c, -30, -2, 34, -6, 2.6, id + 7, CHAR); c.restore();        /* the spear stays where it fell */
  const run = t - t2, gx = x + (MOTION.calm ? 130 : run * run * 900 + run * 300), ph = run * 44;
  c.save(); c.translate(gx, y); c.scale(S, S);
  c.save(); c.translate(0, -16); c.rotate(Math.PI / 2 - 0.12); body(8); c.restore();
  for (let j = 0; j < 4; j++) { const lx = -34 + j * 15 + (j > 1 ? 8 : 0), sw = MOTION.calm ? (j % 2 ? 8 : -8) : Math.sin(ph + j * 1.7) * 12; line(c, lx, -14, lx + sw, 0, 3.2, id + 9 + j, CHAR); }
  c.restore();
}
function cave(c, t, ta, f) {
  boil(0, 0); rock(c);
  boil(f, 1.3);
  curve(c, -20, 394, 300, 384, W + 20, 396, 3, 15560, CHAR);
  /* older marks: three hands, and the rack */
  for (let i = 0; i < 3; i++) { const x = 60 + i * 52, y = 96 + (i % 2) * 22; oval(c, x, y, 11, 13, 15562 + i).fill('rgba(139,46,26,0.75)'); for (let j = 0; j < 5; j++) { const q = -2.5 + j * 0.47; line(c, x + Math.cos(q) * 9, y + Math.sin(q) * 11, x + Math.cos(q) * 24, y + Math.sin(q) * 26, 4, 15566 + i * 5 + j, 'rgba(139,46,26,0.75)'); } }
  for (let r = 0, n = 0; r < 4; r++) for (let k = 0; k <= r; k++, n++) { const x = 250 + (k - r / 2) * 20, y = 150 - r * 17; line(c, x, y, x, y - 11, 4.2, 15590 + n, 'rgba(42,30,24,0.7)'); }
  for (let i = 0; i < 3; i++) hunter(c, [404, 486, 566][i], [390, 380, 392][i], t, i);
  /* the disc */
  const DR = 44, out = E.in2(seg(t, C_RUN + 0.2, CUBE)), x = lerp(-60, 196, E.out2(seg(t, CAVE, C_STOP))) + out * 580, a = x / DR, y = 392 - DR;
  oval(c, x, y, DR, DR, 15600).fill('#A5451E').ink(3.8, CHAR);
  for (const [dx, dy] of [[-12, -11], [12, -11], [0, 12]]) { const px = x + dx * Math.cos(a) - dy * Math.sin(a), py = y + dx * Math.sin(a) + dy * Math.cos(a); c.fillStyle = CHAR; c.beginPath(); c.arc(px, py, 5.6, 0, Math.PI * 2); c.fill(); }
  boil(f);
  label(c, 506, 58, ['BALL ON ROCK', '30,000 B.C.'], { w: 232, size: 26, id: 15610 });
}

/* ================= a cubist staircase: 3.3 to 4.5 ================= */
const TREAD = (k) => [118 + k * 96, 140 + k * 56];
function cube(c, x, y, s, ang, alpha, ghost, id) {
  const d = s * 0.3, h = s / 2;
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= alpha;
  new Pen(c, id).m(-h, -h).l(h, -h).l(h + d, -h - d).l(-h + d, -h - d).z().fill(ghost ? 'rgba(122,63,143,0.5)' : '#8A52A0').ink(2.2);
  new Pen(c, id + 1).m(h, -h).l(h + d, -h - d).l(h + d, h - d).l(h, h).z().fill(ghost ? 'rgba(61,27,77,0.5)' : '#3D1B4D').ink(2.2);
  new Pen(c, id + 2).m(-h, -h).l(h, -h).l(h, h).l(-h, h).z().fill(ghost ? 'rgba(91,42,110,0.5)' : '#5B2A6E').ink(2.4);
  if (!ghost) {
    /* both eyes on the one face, and neither where you would put it */
    oval(c, -s * 0.2, -s * 0.06, s * 0.18, s * 0.22, id + 3).fill('#FFFFFF').ink(2); oval(c, s * 0.2, -s * 0.2, s * 0.13, s * 0.15, id + 4).fill('#FFFFFF').ink(2);
    c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.15, -s * 0.0, s * 0.07, 0, Math.PI * 2); c.arc(s * 0.23, -s * 0.16, s * 0.055, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1A0F22'; for (const [px, py] of [[-0.12, -0.66], [0.1, -0.7], [0.02, -0.58]]) { c.beginPath(); c.ellipse(px * s + d * 0.5, py * s, s * 0.06, s * 0.035, 0, 0, Math.PI * 2); c.fill(); }
    line(c, -s * 0.3, s * 0.28, s * 0.1, s * 0.3, 2, id + 5);
  }
  c.restore();
}
function stairs(c, t, f) {
  boil(0, 0);
  /* the planes */
  c.fillStyle = '#56607A'; c.fillRect(-20, -20, W + 40, H + 40);
  const P = [['#7C6F64', [[-20, -20], [260, -20], [120, 210], [-20, 300]]], ['#3F4656', [[260, -20], [660, -20], [660, 140], [380, 200]]], ['#8A8072', [[380, 200], [660, 140], [660, 330], [470, 300]]],
    ['#6B5B6E', [[-20, 300], [120, 210], [250, 500], [-20, 500]]], ['#4A5266', [[120, 210], [380, 200], [470, 300], [330, 500], [250, 500]]], ['#9A8F7A', [[470, 300], [660, 330], [660, 500], [330, 500]]]];
  P.forEach(([col, pts], i) => { const p = new Pen(c, 15620 + i).m(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) p.l(pts[j][0], pts[j][1]); p.z().fill(col).ink(2.4); });
  /* the stairs: five treads, their risers, what holds them up */
  new Pen(c, 15630).m(70, 140).l(70, 500).l(646, 500).l(646, 420).l(550, 420).z().fill('#2C3040').ink(2.4);
  for (let k = 0; k < 5; k++) {
    const x = 70 + k * 96, y = 140 + k * 56;
    new Pen(c, 15632 + k).m(x, y).l(x + 96, y).l(x + 112, y - 14).l(x + 16, y - 14).z().fill(k % 2 ? '#C9BFA8' : '#E0D6BC').ink(2.2);
    new Pen(c, 15638 + k).m(x + 96, y).l(x + 112, y - 14).l(x + 112, y + 42).l(x + 96, y + 56).z().fill('#6F6A7A').ink(2.2);
    new Pen(c, 15644 + k).m(x, y).l(x + 96, y).l(x + 96, y + 56).l(x, y + 56).z().fill(k % 2 ? '#8E8698' : '#A39BAA').ink(2.2);
  }
  [[[300, -20], [420, -20], [220, 500], [120, 500]], [[560, -20], [660, 60], [400, 500], [320, 500]], [[-20, 170], [660, 250], [660, 296], [-20, 226]]].forEach((pts, i) => {
    const p = new Pen(c, 15650 + i).m(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) p.l(pts[j][0], pts[j][1]); p.z().fill(i === 2 ? 'rgba(20,16,30,0.10)' : 'rgba(246,236,206,0.11)').ink(1.4, 'rgba(20,16,24,0.4)');
  });
  boil(f);
  /* the cube: corner over corner, a thump a tread, and where it has been */
  const S = 60, at = (u) => {                         /* u: how many treads down it is, by halves and wholes */
    const k = Math.floor(u), fr = u - k, a = TREAD(Math.min(4, k)), b = k >= 4 ? [a[0] + 110, a[1] + 70] : TREAD(k + 1);
    return [lerp(a[0], b[0], fr), lerp(a[1], b[1], fr) - S / 2 - Math.sin(fr * Math.PI) * 26, u * Math.PI / 2];
  };
  let u;
  if (t < THUMP[0]) { const k = E.in2(seg(t, CUBE, THUMP[0])), a = TREAD(0); cube(c, lerp(a[0] - 80, a[0], k), lerp(-50, a[1] - S / 2, k), S, -Math.PI / 2 * (1 - k), 1, false, 15660); label(c, 508, 66, ['BALL DESCENDING', 'A STAIRCASE'], { w: 236, size: 25, id: 15690 }); return; }
  if (t < THUMP[4]) { let k = 0; while (k < 3 && t >= THUMP[k + 1]) k++; u = k + (MOTION.calm ? 0 : E.in2(seg(t, THUMP[k] + 0.03, THUMP[k + 1]))); }
  else u = 4 + (MOTION.calm ? 0 : E.in2(seg(t, C_EXIT, PARK)) * 1.6);
  for (let g = 0; g <= u - 0.5 + 1e-6; g += 0.5) { const [gx, gy, ga] = at(g); cube(c, gx, gy, S, ga, Math.max(0.1, 0.42 - (u - g) * 0.07), true, 15670 + Math.round(g * 2) * 3); }
  const [x, y, a] = at(u);
  cube(c, x, y, S, a, 1, false, 15660);
  label(c, 508, 66, ['BALL DESCENDING', 'A STAIRCASE'], { w: 236, size: 25, id: 15690 });
}

/* ================= a park in dots: 4.5 to 5.7 ================= */
let PARKS = null, LADY = null;
function dots(g, n, seed, pal, r, at) {                 /* n dots of a palette, each where at(i) says (or nowhere) */
  pal.forEach((col, j) => { g.fillStyle = col; g.beginPath(); for (let i = j; i < n; i += pal.length) { const p = at(i); if (!p) continue; g.moveTo(p[0] + r, p[1]); g.arc(p[0], p[1], r * (0.8 + rnd(i, seed, 9) * 0.4), 0, Math.PI * 2); } g.fill(); });
}
function parkArt(v) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const box = (x0, y0, x1, y1, s, test) => (i) => { const x = lerp(x0, x1, rnd(i, s + v, 1)), y = lerp(y0, y1, rnd(i, s + v, 2)); return !test || test(x, y) ? [x, y] : null; };
  g.fillStyle = '#EDE6CF'; g.fillRect(0, 0, W, H);
  dots(g, 1050, 11, ['#BFD9EE', '#D8E6F0', '#F3E3D3', '#A9C8E6', '#E6D3E3'], 3.6, box(0, 0, W, 200, 11));
  dots(g, 460, 12, ['#3F6B47', '#55805A', '#2E5540', '#6F9562'], 3.4, box(0, 146, W, 206, 12, (x, y) => y > 180 - 26 * Math.abs(Math.sin(x / 47))));
  dots(g, 560, 13, ['#7FB2D9', '#A6CCE8', '#5F97C7', '#EAF2F7'], 3.4, box(0, 202, W, 258, 13));
  dots(g, 60, 14, ['#FFFFFF', '#F3E3D3'], 3, box(486, 200, 520, 236, 14, (x, y) => x - 486 < (y - 200) * 0.95));
  dots(g, 2300, 15, ['#8DBF5E', '#A8CF6E', '#6FA84E', '#C9DC7A', '#5E9647'], 3.6, box(0, 254, W, H, 15));
  dots(g, 460, 16, ['#3F7A4A', '#356A5A', '#4A8A4F'], 3.6, box(-40, 340, 270, 470, 16, (x, y) => ((x - 110) / 155) ** 2 + ((y - 404) / 62) ** 2 < 1));
  dots(g, 190, 17, ['#6B4A2E', '#8A6238', '#4E3A28'], 3.4, box(72, 170, 104, 404, 17));
  dots(g, 950, 18, ['#2F6B3F', '#4A8A4F', '#6FA84E', '#255A3A', '#8DBF5E'], 3.8, box(-40, 10, 236, 226, 18, (x, y) => ((x - 96) / 136) ** 2 + ((y - 118) / 106) ** 2 < 1));
  return cv;
}
/* who it interrupts: a pin under a parasol, in dots, on a sheet of her own so she can jump */
function ladyArt() {
  const cv = document.createElement('canvas'); cv.width = 220; cv.height = 260; const g = cv.getContext('2d');
  const box = (x0, y0, x1, y1, s, test) => (i) => { const x = lerp(x0, x1, rnd(i, s, 1)), y = lerp(y0, y1, rnd(i, s, 2)); return !test || test(x, y) ? [x, y] : null; };
  const inPin = (x, y) => ((x - 80) / 17) ** 2 + ((y - 96) / 19) ** 2 < 1 || ((x - 80) / (y > 170 ? 30 : 26)) ** 2 + ((y - 176) / 62) ** 2 < 1;
  const near = (x, y) => ((x - 82) / 21) ** 2 + ((y - 96) / 23) ** 2 < 1 || ((x - 82) / (y > 170 ? 34 : 30)) ** 2 + ((y - 178) / 66) ** 2 < 1;
  dots(g, 420, 20, ['#4E4380', '#3F6B8A', '#5B3F7A'], 3.2, box(40, 70, 124, 250, 20, (x, y) => near(x, y) && !inPin(x, y)));
  dots(g, 560, 21, ['#FFF6E0', '#F6E6C8', '#FFFFFF', '#F2D9B8'], 3.4, box(44, 74, 116, 244, 21, (x, y) => inPin(x, y) && y < 168));
  dots(g, 120, 26, ['#B8324A', '#D0506A', '#8E2238'], 3.2, box(60, 74, 100, 92, 26, (x, y) => inPin(x, y)));
  dots(g, 460, 22, ['#6B5B9A', '#8A7AB8', '#4E4380', '#A99AD0'], 3.4, box(44, 160, 116, 244, 22, (x, y) => inPin(x, y) && y >= 164));
  dots(g, 46, 23, ['#C8102E', '#E0455A'], 3, box(64, 118, 96, 128, 23));
  dots(g, 420, 24, ['#E0603A', '#F08A4A', '#C8442E', '#F6B26B'], 3.6, box(70, 8, 214, 62, 24, (x, y) => y < 60 && ((x - 142) / 70) ** 2 + ((y - 60) / 50) ** 2 < 1));
  dots(g, 40, 25, ['#5A3A1C', '#3A2412'], 2.6, (i) => { const k = rnd(i, 25, 1); return [lerp(142, 104, k) + rnd(i, 25, 2) * 3, lerp(60, 150, k)]; });
  g.fillStyle = INK; g.beginPath(); g.arc(74, 100, 3.2, 0, Math.PI * 2); g.arc(87, 100, 3.2, 0, Math.PI * 2); g.fill();
  return cv;
}
const DOTS = 70, DOTCOL = ['#5B2A6E', '#7A3F8F', '#3D1B4D', '#8E5AA8', '#4A3B8C'];
function dotBall(c, slot) {                              /* slot(i) -> [x, y] for each of its dots */
  DOTCOL.forEach((col, j) => { c.fillStyle = col; c.beginPath(); for (let i = j; i < DOTS; i += DOTCOL.length) { const p = slot(i); c.moveTo(p[0] + 4, p[1]); c.arc(p[0], p[1], 3.8, 0, Math.PI * 2); } c.fill(); });
}
function park(c, t, f) {
  const calm = MOTION.calm;
  c.drawImage(PARKS[calm ? 0 : Math.floor(f / 4) % 2], 0, 0);              /* the dots shimmer three times a second: a whole field changing twelve times a second is a strobe to somebody */
  const jump = calm ? 0 : antic(t, P_HIT, P_HIT + 0.3);
  c.save(); c.translate(336, 408 - jump * 30); c.rotate(jump * 0.12); c.scale(1.3, 1.3); c.drawImage(LADY, -80, -244); c.restore();
  /* the ball: a heap of dots that rolls, comes apart on the parasol, and gathers itself beyond her */
  const y0 = 404 - R, home = (i, a) => { const r = R * Math.sqrt(rnd(i, 31, 1)), q = rnd(i, 31, 2) * Math.PI * 2 + a; return [Math.cos(q) * r, Math.sin(q) * r]; };
  const X1 = 250, X2 = 470;
  let cx, eyes = true;
  if (t < P_HIT) { cx = lerp(-40, X1, seg(t, PARK, P_HIT)); dotBall(c, (i) => { const h = home(i, cx / R); return [cx + h[0], y0 + h[1]]; }); }
  else if (t < P_ROLL) {
    const fly = seg(t, P_HIT, P_GATHER), back = E.io(seg(t, P_GATHER, P_ROLL)); cx = lerp(X1, X2, back); eyes = back > 0.85;
    dotBall(c, (i) => {
      const h = home(i, X1 / R), q = -Math.PI * (0.1 + rnd(i, 32, 1) * 0.8), v = 150 + rnd(i, 32, 2) * 300;
      const bx = X1 + h[0] + Math.cos(q) * v * fly * 0.9 + 40 * fly, by = y0 + h[1] + Math.sin(q) * v * fly + 150 * fly * fly, h2 = home(i, X2 / R);
      return [lerp(bx, X2 + h2[0], back), lerp(by, y0 + h2[1], back)];
    });
  } else { cx = lerp(X2, 700, E.in2(seg(t, P_ROLL, BLUE))); dotBall(c, (i) => { const h = home(i, cx / R); return [cx + h[0], y0 + h[1]]; }); }
  if (eyes) for (const s of [-1, 1]) { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(cx + s * 9, y0 - 7, 6.4, 0, Math.PI * 2); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(cx + s * 9 + 2, y0 - 6, 2.8, 0, Math.PI * 2); c.fill(); }
  boil(f);
  label(c, 492, 66, ['A SUNDAY AFTERNOON,', 'INTERRUPTED'], { w: 272, size: 25, id: 15700 });
}

/* ================= a blueprint: 5.7 to 6.5 ================= */
function blueprint(c, t, f) {
  boil(0, 0);
  c.fillStyle = BPBLUE; c.fillRect(-20, -20, W + 40, H + 40);
  c.strokeStyle = 'rgba(234,242,255,0.13)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x += 32) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y <= H; y += 32) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  c.strokeStyle = BP; c.lineWidth = 2.4; c.strokeRect(14, 14, W - 28, H - 28);
  /* a pin in elevation, its centre line; the line the ball runs on, dimensioned */
  c.save(); c.translate(84, 200); c.scale(0.86, 0.86); c.strokeStyle = BP; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-30, -30, -26, -70, -11, -92); c.bezierCurveTo(-7, -104, -20, -118, -20, -132); c.bezierCurveTo(-20, -152, -10, -160, 0, -160);
  c.bezierCurveTo(10, -160, 20, -152, 20, -132); c.bezierCurveTo(20, -118, 7, -104, 11, -92); c.bezierCurveTo(26, -70, 30, -30, 14, 0); c.closePath(); c.stroke();
  c.setLineDash([10, 5, 2, 5]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -176); c.lineTo(0, 16); c.stroke(); c.setLineDash([]);
  c.restore();
  const Y = 300; line(c, 40, Y, 606, Y, 2.2, 15720, BP);
  for (let x = 40; x <= 606; x += 47.2) line(c, x, Y - 6, x, Y + 6, 1.4, 15721, BP);
  line(c, 40, Y + 30, 606, Y + 30, 1.2, 15722, BP); for (const [x, s] of [[40, 1], [606, -1]]) { line(c, x, Y + 20, x, Y + 40, 1.2, 15723, BP); new Pen(c, 15724).m(x, Y + 30).l(x + s * 12, Y + 26).l(x + s * 12, Y + 34).z().fill(BP); }
  text(c, '60 FT', 323, Y + 46, 18, { font: FONT.cond, weight: 800, col: BP });
  /* the title block */
  c.fillStyle = BPBLUE; c.fillRect(316, 364, 310, 102); c.strokeStyle = BP; c.lineWidth = 2.2; c.strokeRect(316, 364, 310, 102);
  for (const y of [398, 432]) line(c, 316, y, 626, y, 1.4, 15726, BP);
  fit(c, 'SCORE-O-TRON INDUSTRIES', 471, 382, 25, 296, { font: FONT.cond, weight: 800, col: BP });
  fit(c, 'BALL, 16 LB', 471, 416, 25, 296, { font: FONT.cond, weight: 800, col: BP });
  fit(c, 'DO NOT SCALE', 471, 450, 25, 296, { font: FONT.cond, weight: 800, col: BP });
  boil(f);
  /* the ball: a circle, its centre, what it is, how big; and all of it travelling */
  const k = seg(t, BLUE + 0.04, HALL - 0.02), x = lerp(96, 760, MOTION.calm ? 0.36 : k * 0.45 + E.in2(k) * 0.55), y = Y - 36;
  bpBall(c, x, y, 34, x / 34, 15730, true);
}
function bpBall(c, x, y, r, a, id, notes) {
  oval(c, x, y, r, r, id).ink(2.6, BP);
  line(c, x - r - 10, y, x + r + 10, y, 1.2, id + 1, BP); line(c, x, y - r - 10, x, y + r + 10, 1.2, id + 2, BP);
  for (const [dx, dy] of [[-0.26, -0.2], [0.26, -0.2], [0, 0.29]]) { const px = x + (dx * Math.cos(a) - dy * Math.sin(a)) * r, py = y + (dx * Math.sin(a) + dy * Math.cos(a)) * r; oval(c, px, py, r * 0.11, r * 0.11, id + 3).ink(1.6, BP); }
  if (!notes) return;
  line(c, x + r * 0.7, y - r * 0.7, x + 70, y - 96, 1.4, id + 6, BP); line(c, x + 70, y - 96, x + 214, y - 96, 1.4, id + 7, BP);
  text(c, 'BALL, 16 LB', x + 142, y - 111, 25, { font: FONT.cond, weight: 800, col: BP });
  line(c, x - r, y - r - 26, x + r, y - r - 26, 1.2, id + 8, BP); for (const s of [-1, 1]) { line(c, x + s * r, y - r - 34, x + s * r, y - 6, 1, id + 9, 'rgba(234,242,255,0.6)'); new Pen(c, id + 10).m(x + s * r, y - r - 26).l(x + s * (r - 10), y - r - 30).l(x + s * (r - 10), y - r - 22).z().fill(BP); }
}

/* ================= the far end: 6.5 to the end ================= */
const PL = [320, 296];                                /* the plinth's top, in the middle */
function hall(c, t, ta, f) {
  const calm = MOTION.calm, id = 15760, by = PL[1] - R, lit = t >= SPOT;
  c.translate(320, 356); c.scale(1.2, 1.2); c.translate(-320, -356);                /* a step closer than it was laid out */
  boil(0, 0);
  c.fillStyle = '#3A2636'; c.fillRect(-80, -80, W + 160, 510);
  c.fillStyle = '#2E1E2B'; c.fillRect(-80, 330, W + 160, 100);
  line(c, -80, 330, W + 80, 330, 2, 15762, '#1A1018');
  c.fillStyle = '#5A4638'; c.fillRect(-80, 430, W + 160, 80); line(c, -80, 430, W + 80, 430, 2.4, 15763);
  c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.4; c.beginPath(); for (let x = -68; x < W + 100; x += 58) { c.moveTo(x, 430); c.lineTo(x - 26, 500); } c.stroke();
  /* the picture it came out of */
  new Pen(c, 15764).m(-30, 132).l(86, 132).l(86, 322).l(-30, 322).z().fill('#B8862E').ink(2.6);
  c.fillStyle = BPBLUE; c.fillRect(-30, 146, 102, 162); c.strokeStyle = 'rgba(234,242,255,0.5)'; c.lineWidth = 1.4; c.strokeRect(-24, 152, 90, 150);
  line(c, -20, 262, 62, 262, 1.4, 15765, BP);
  /* the light, when it comes on */
  if (lit) {
    c.fillStyle = 'rgba(10,4,12,0.42)'; c.fillRect(-80, -80, W + 160, H + 160);
    const g = c.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, 'rgba(255,240,200,0.5)'); g.addColorStop(1, 'rgba(255,240,200,0.1)');
    c.fillStyle = g; c.beginPath(); c.moveTo(296, -80); c.lineTo(344, -80); c.lineTo(486, 440); c.lineTo(154, 440); c.closePath(); c.fill();
  }
  /* the plinth */
  new Pen(c, 15766).m(200, 310).l(440, 310).l(440, 440).l(200, 440).z().fill(lit ? '#F4F0E6' : '#CFC9BC').ink(2.6);
  new Pen(c, 15767).m(188, 296).l(452, 296).l(452, 312).l(188, 312).z().fill(lit ? '#FFFDF6' : '#DAD4C6').ink(2.6);
  new Pen(c, 15768).m(190, 432).l(450, 432).l(450, 446).l(190, 446).z().fill(lit ? '#E6E0D2' : '#BDB7AA').ink(2.4);
  boil(f);
  /* its label: one side, then the other */
  if (t >= PAT - 0.04) {
    const k = calm ? 1 : E.back(seg(t, PAT - 0.04, PAT + 0.08)), turn = seg(t, FLIP, FLIPPED), sy = calm ? 1 : Math.max(0.06, Math.abs(Math.cos(turn * Math.PI)));
    c.save(); c.translate(PL[0], 374); c.scale(k, k * sy);
    if (turn < 0.5) label(c, 0, 0, ['BALL. 16 LBS.', 'ARTIST UNKNOWN.'], { w: 226, size: 25, id: 15770 }); else label(c, 0, 0, ['DUST, BALL-SHAPED.', '1991'], { w: 226, size: 25, id: 15772 });
    c.restore();
  }
  /* the Curator */
  const CH = 190, CY = 456;
  if (t >= CUR_IN) {
    const walk = seg(t, CUR_IN, TILT - 0.04), x = lerp(700, 530, E.out2(walk)), o = { id: 9110, legs: 0.1, brows: 'up', mouth: 'flat', look: [-1, -0.35] };
    if (walk < 1 && !calm) o.run = (t - CUR_IN) * 26;
    if (t >= TILT && t < SET) { o.rot = -0.12 * E.io(seg(t, TILT, TILT + 0.1)); o.arms = { l: [0.06, -0.02, -0.06, -0.24, true] }; }
    if (t >= SET && t < PROUD) { const k = antic(t, SET, PAT + 0.1); o.arms = { l: [0.1, 0.04, 0.1 + 0.36 * k, 0.1 + 0.1 * k, true] }; o.rot = -0.06 - 0.1 * k; o.look = [-1, 0.4]; }
    if (t >= PROUD && t < GUARD) { o.mouth = 'smile'; o.arms = { l: [0.04, 0.12, -0.04, 0.24, true], r: [0.04, 0.12, -0.04, 0.24, true] }; }
    if (t >= GUARD && t < MUSE) { o.take = t < GUARD + 0.3 && !calm ? 1 : 0; o.brows = 'worried'; o.mouth = 'o'; o.look = [-1, t >= GONE ? 0.1 : -0.2]; o.rot = t >= GONE && !calm ? 0.1 * antic(t, GONE + 0.08, MUSE) : 0; }
    if (t >= MUSE) {
      o.look = [-1, -0.35]; o.brows = 'up';
      if (t < FLIP) { o.rot = -0.1; o.arms = { l: [0.06, -0.02, -0.06, -0.24 + (calm ? 0 : Math.sin(ta * 9) * 0.02), true] }; }
      if (t >= FLIP && t < FLIPPED + 0.1) { const k = antic(t, FLIP - 0.04, FLIPPED + 0.1); o.arms = { l: [0.1, 0.04, 0.1 + 0.36 * k, 0.1 + 0.1 * k, true] }; o.rot = -0.06 - 0.1 * k; o.look = [-1, 0.4]; }
      if (t >= FLIPPED + 0.1) { o.mouth = 'smile'; o.arms = { l: [0.04, 0.12, -0.04, 0.24, true], r: [0.04, 0.12, -0.04, 0.24, true] }; }
    }
    curator(c, x, CY, CH, o);
  }
  /* the ball: out of the picture still a drawing, onto the plinth, and itself again */
  if (t < H_LAND) {
    const k = seg(t, HALL, H_LAND), x = lerp(30, PL[0], k), y = lerp(230, by, k) - Math.sin(k * Math.PI) * 90;
    c.fillStyle = BPBLUE; c.beginPath(); c.arc(x, y, 36, 0, Math.PI * 2); c.fill(); bpBall(c, x, y, R, k * 7, 15780, false);
  } else if (t < H_CLEAN) {
    const sh = seg(t, H_SHAKE, H_CLEAN), wag = calm ? 0 : Math.sin(sh * 40) * 0.4 * (sh > 0 ? 1 : 0), [sx, sy] = squash(land(t, H_LAND, 0.2));
    lead(c, PL[0], by, R, 0, { id, eyes: sh > 0.5 ? 1 : 0, lids: 0.1, sx, sy, rot: wag });
    c.save(); c.globalAlpha = 1 - sh; c.translate(PL[0], by); c.rotate(wag); c.fillStyle = BPBLUE; c.beginPath(); c.arc(0, 0, 36 - sh * 4, 0, Math.PI * 2); c.fill(); bpBall(c, 0, 0, R, 0, 15780, false); c.restore();
    if (sh > 0) for (let i = 0; i < 10; i++) { const q = rnd(i, 7, 149) * Math.PI * 2, d = 30 + sh * (50 + rnd(i, 8, 149) * 70); c.save(); c.globalAlpha = 1 - sh; c.translate(PL[0] + Math.cos(q) * d, by + Math.sin(q) * d + sh * sh * 60); c.rotate(q + sh * 6); c.fillStyle = i % 2 ? BPBLUE : BP; c.fillRect(-7, -2.5, 14, 5); c.restore(); }
  } else if (t < GONE) {
    let look = [0.3, -0.2], lids = 1, rot = 0, wide = 0, ang = 0, eyes = 1;
    if (t >= CUR_IN) look = [1, 0];
    if (t >= PAT) look = [0.2, 1];
    if (t >= PROUD) { look = [0.4, -0.5]; lids = 0.45; rot = -0.2 * E.io(seg(t, PROUD, PROUD + 0.1)); }
    if (t >= GUARD + 0.04) { look = [-1, 0]; lids = 1; rot = 0; wide = 1; }
    const up = t >= TAKE && t < SPIN && !calm ? antic(t, TAKE, SPIN) * 14 : 0;
    if (t >= SPIN) { ang = calm ? 0 : (t - SPIN) * 60; eyes = calm ? 1 : 0; }
    if (t >= SPIN && !calm) { c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(PL[0], by, R + 8 + i * 5, (R + 8 + i * 5) * 0.34, 0.2 * i - 0.2, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } c.restore(); }
    lead(c, PL[0], by - up, R, ang, { id, eyes, look, lids, rot, wide });
  } else {
    /* gone; and what it leaves */
    const k = seg(t, GONE, GONE + 0.16);
    if (k < 1 && !calm) { const x = lerp(PL[0], 760, E.in2(k)); speed(c, x - R, by - 20 * k, 130, R * 1.2, 6, 15790, 1, 0.9); smear(c, 3, 0.35, (j) => ball(c, x - (1 - j) * 80, by - 20 * k, R, x / R, id)); ball(c, x, by - 20 * k, R, x / R, id); }
    dustBall(c, PL[0], by, seg(t, GONE, GONE + 0.2), ta);
  }
  /* the guard: in behind his flashlight, and through */
  if (t >= GUARD && t < (calm ? QUIET : QUIET + 0.1)) {              /* with Reduce motion he does not run through: he is there, and then he is not */
    const k = seg(t, GUARD, QUIET), x = calm ? 110 : lerp(-70, 110, E.out2(seg(t, GUARD, GUARD + 0.18))) + E.in2(seg(t, GONE - 0.1, QUIET)) * 700, GH = 150, GY = 462;
    c.save(); c.globalAlpha = 0.34; c.fillStyle = '#FFF3C0'; c.beginPath(); c.moveTo(x + 44, GY - 78); c.lineTo(x + 330, GY - 190); c.lineTo(x + 330, GY - 20); c.closePath(); c.fill(); c.restore();
    pin(c, x, GY, GH, { id: 8, legs: 0.12, run: calm ? 1 : t * 30, blur: !calm, open: 1, brows: 'angry', mouth: 'open', look: [1, -0.1], rot: 0.1, arms: { r: [0.1, 0.02, 0.24, -0.02, true], l: [0.08, -0.1, 0.16, -0.26, true] }, hold: { r: torch } });
    guardCap(c, x, GY - 0.12 * GH, GH, 0.1);
  }
  /* what he shouted hangs where he shouted it, as the puff does */
  if (t >= GUARD + 0.05 && t < QUIET + 0.1) bubble(c, 176, 200, 'NO BOWLING!', 130, 327, 34, 15796, false, seg(t, GUARD + 0.05, GUARD + 0.15));
}
/* a ball-shaped puff: it does not go anywhere */
function dustBall(c, x, y, k, ta) {
  if (k <= 0) return;
  const s = MOTION.calm ? 1 : E.back(k), w = MOTION.calm ? 0 : Math.sin(ta * 3) * 1.2;
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < 9; i++) { const q = (i / 9) * Math.PI * 2 + 0.3; oval(c, Math.cos(q) * (R - 7) + w * Math.cos(q * 2), Math.sin(q) * (R - 7) + w * Math.sin(q * 3), 11.5, 10.5, 15800 + i).fill(DUST).ink(1.8, 'rgba(26,20,16,0.7)'); }
  oval(c, 0, 0, R - 6, R - 6, 15810).fill(DUST);
  for (const [dx, dy, r] of [[-9, -6, 5], [10, -8, 4], [0, 9, 5]]) { c.strokeStyle = 'rgba(26,20,16,0.35)'; c.lineWidth = 1.4; c.beginPath(); c.arc(dx, dy, r, 0.4, 3.6); c.stroke(); }
  c.restore();
}
