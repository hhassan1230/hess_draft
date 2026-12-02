/* ---------- No. 21 · Technical Difficulties (the seventh strike in a row: the streak's third) ----------
   An ordinary strike, too hard: the picture jumps, tears, rolls and shrinks to a dot. Color bars and the long tone.
   Gary walks into the middle of the bars with a sign, WE ARE EXPERIENCING TECHNICAL DIFFICULTIES, and turns it round:
   PLEASE STAND BY. Then the ball rolls in along the foot of the bars and knocks them over like pins, onto him; the
   tone sags and stops; from under the pile his sign says HELP. Card: PLEASE STAND BY. (WE CAN'T.) (The room's: the
   bars going over like pins.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, ball, speed, sign, shake, MOTION } from './kit.js';
import { DY, PIN_H, BALL_R, CAST, at, deckSet, intertitle } from './sets.js';

const IN = 0.3, BS = 1500, BREAK = 0.95, BARS = 1.15, WALK = 1.35, FLIP = 2.4, ROLL = 2.9, RB = 760, HELP = 3.95, CARD = 4.7;
const bx = (t) => -60 + (t - IN) * BS;
const hitAt = (x) => IN + (x + 60 - 30) / BS;
const FLOOR = 318, BW = W / 7;
const TOP = ['#C0C0C0', '#C0C000', '#00C0C0', '#00C000', '#C000C0', '#C00000', '#0000C0'];
const MID = ['#0000C0', '#131313', '#C000C0', '#131313', '#00C0C0', '#131313', '#C0C0C0'];
const GX = 330;
/* when each bar goes over: as the ball reaches it */
const fallAt = (i) => ROLL + (i * BW + 10 + 60) / RB;
export const TECHDIFF = {
  id: 'techdiff', no: 21, title: 'Technical Difficulties', pool: 'streak', len: 6.0,
  cues: [[IN - 0.05, 'rumble', 0.3], [hitAt(259), 'crash'], [hitAt(259) + 0.01, 'bonkBig'], [0.72, 'snow', 0.3], [BREAK, 'tvOn'], [BARS, 'bars', 2.4], [WALK, 'legs'],
    [FLIP, 'fwip'], [ROLL, 'rumble', 0.6], [fallAt(0), 'sag'], [fallAt(0), 'clank'], [fallAt(2), 'clank'], [fallAt(4), 'clank'], [fallAt(4) + 0.06, 'bonk'], [fallAt(6), 'clank'], [HELP, 'pop'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'PLEASE STAND BY.', '(WE CAN’T.)', CARD + 0.45); return; }
    const ta = twos(t);
    if (t < BREAK) { strike(c, t, ta); return; }
    if (t < BARS) { collapse(c, t); return; }
    bars(c, t, ta);
  },
};

/* an ordinary strike: the deck, the rack, the ball much too fast; then the picture going wrong */
function strike(c, t, ta) {
  const hk = seg(t, hitAt(259), hitAt(259) + 0.3), bad = seg(t, 0.66, BREAK);
  c.save(); c.translate(W / 2, H / 2); c.scale(1.12, 1.12); c.translate(-300, -240);
  if (hk > 0) c.translate(shake(Math.sin(t * 95) * 9 * (1 - hk * 0.3)), shake(Math.cos(t * 80) * 6));
  /* rolling: the picture slips upward, a black bar where it wraps */
  const roll = MOTION.calm ? 0 : E.in2(seg(t, 0.8, BREAK)) * 300;
  c.translate(0, -roll);
  boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
  const order = CAST.slice().sort((a, b) => b[2] - a[2]);
  for (const [n, x0, d, look] of order) {
    const [x, y, k] = at(x0, d), hit = hitAt(x - 30), o = Object.assign({ id: 9500 + n, legs: 0.08 }, look);
    if (t < hit) { if (t > IN) { o.look = [-1, 0]; o.take = Math.min(0.7, seg(t, IN, IN + 0.15) * 0.7); } pin(c, x, y, PIN_H * 0.9 * k, o); }
    else { const u = t - hit; o.take = 0.9; o.legs = 0.16; o.rot = (rnd(n, 1, 9510) - 0.4) * 12 * u; pin(c, x + (300 + rnd(n, 2, 9510) * 400) * u, y - (1000 + rnd(n, 3, 9510) * 500) * u + 900 * u * u, PIN_H * 0.9 * k, o); }
  }
  if (t >= IN) { const x = bx(t), y = DY - BALL_R + 2; speed(c, x - BALL_R, y, 110, BALL_R * 1.3, 6, 9520, 1, 0.9); ball(c, x, y, BALL_R, x / BALL_R, 9521); }
  c.restore();
  if (roll > 0) { c.fillStyle = '#000'; c.fillRect(0, H - (roll * 1.12) % H, W, 26); }
  /* tearing: bands of the picture shoved sideways, and noise */
  if (bad > 0) {
    for (let i = 0; i < 7; i++) {
      const y = (rnd(i, Math.floor(t * 24), 9530) * H) | 0, hh = 4 + rnd(i, Math.floor(t * 24), 9531) * 18 * bad, dx = (rnd(i, Math.floor(t * 24), 9532) - 0.5) * 120 * bad;
      if (!MOTION.calm) { try { c.drawImage(c.canvas, 0, y, W, hh, dx, y, W, hh); } catch (e) {} }
      c.fillStyle = 'rgba(255,255,255,' + (0.18 * bad) + ')'; c.fillRect(0, y, W, 1.5);
    }
  }
}
/* the picture shrinks to a line, the line to a dot, the dot to nothing */
function collapse(c, t) {
  const k = seg(t, BREAK, BARS);
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const lw = k < 0.5 ? lerp(W, 8, E.in2(k / 0.5)) : lerp(8, 0, (k - 0.5) / 0.5), lh = k < 0.5 ? lerp(60, 4, k / 0.5) : 4;
  c.fillStyle = '#F4F6FF'; c.shadowColor = '#BFD0FF'; c.shadowBlur = 14;
  c.fillRect(W / 2 - lw / 2, H / 2 - lh / 2, lw, lh);
  c.shadowBlur = 0;
}
/* the test pattern: the bars on their floor, the strip under them, the bottom row; then the bars going over */
function bars(c, t, ta) {
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  /* the strip and the bottom row stay put */
  MID.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * BW, FLOOR, BW + 1, 36); });
  const bottom = [['#00214C', 1.25], ['#FFFFFF', 1.25], ['#32006A', 1.25], ['#131313', 1.5], ['#090909', 0.33], ['#131313', 0.34], ['#1D1D1D', 0.33], ['#131313', 1]];
  let x = 0; for (const [col, w] of bottom) { c.fillStyle = col; c.fillRect(x, FLOOR + 36, w * BW + 1, H - FLOOR - 36); x += w * BW; }
  /* the tone's level as the bars stand; gone once they are down */
  const standing = (i) => t < fallAt(i);
  /* bars that are up, or only starting to go, behind Gary; the rest over him */
  const ang = (i) => (t < fallAt(i) ? 0 : E.in2(seg(t, fallAt(i), fallAt(i) + 0.32)) * (1.44 + rnd(i, 1, 9549) * 0.16) + (t >= fallAt(i) + 0.32 ? Math.sin(seg(t, fallAt(i) + 0.32, fallAt(i) + 0.5) * Math.PI) * -0.06 : 0));
  for (let i = 0; i < 7; i++) if (ang(i) < 0.35) bar(c, i, ang(i));
  gary(c, t, ta);
  for (let i = 0; i < 7; i++) if (ang(i) >= 0.35) bar(c, i, ang(i));
  /* the ball, along the foot of the bars */
  if (t >= ROLL && t < ROLL + 1.2) { const bx2 = -60 + (t - ROLL) * RB, r = 26; speed(c, bx2 - r, FLOOR - r, 60, r * 1.2, 5, 9540, 1, 0.8); ball(c, bx2, FLOOR - r, r, bx2 / r, 9541); }
  /* HELP, from under the pile */
  if (t >= HELP) { const k = E.back(seg(t, HELP, HELP + 0.2)); sign(c, GX + 40, FLOOR - 30 - 40 * k, 110, 44, ['HELP'], { id: 9545, hx: GX + 30, hy: FLOOR + 4, rot: -0.12 }); }
  /* the station's corner bug, for the look of it */
  if (t < fallAt(6)) { c.save(); c.globalAlpha = 0.7; text(c, 'S-O-T 2000 · LANE 3', W - 90, 20, 12, { font: FONT.cond, weight: 800, col: '#FFFFFF' }); c.restore(); }
}
/* one bar: a tall block of colour that goes over to the right about its foot, like a pin */
function bar(c, i, a) {
  const x0 = i * BW, x1 = x0 + BW;
  c.save(); c.translate(x1, FLOOR); c.rotate(a);
  new Pen(c, 9550 + i).m(-BW, -FLOOR).l(0, -FLOOR).l(0, 0).l(-BW, 0).z().fill(TOP[i]);
  if (a > 0.01) new Pen(c, 9550 + i).m(-BW, -FLOOR).l(0, -FLOOR).l(0, 0).l(-BW, 0).z().ink(2.2);
  c.restore();
}
/* Gary in the middle of the bars with his sign; turning it round; under the pile */
function gary(c, t, ta) {
  if (t < WALK) return;
  const h = PIN_H * 1.05, k = E.out2(seg(t, WALK, WALK + 0.55)), x = lerp(-60, GX, k);
  const buried = t >= fallAt(3) + 0.1;
  if (buried) return;
  const o = { id: 9560, legs: 0.12, brows: 'up', mouth: 'gulp', tag: '$4.99', look: [0.2, 0.1] };
  if (k < 1) { o.run = ta * 26; o.look = [1, 0]; }
  o.arms = { l: [-0.04, -0.14, 0.04, -0.3, true], r: [-0.04, -0.14, 0.04, -0.3, true] };
  if (t >= fallAt(2)) { o.take = 0.85; o.look = [1, -0.6]; o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] }; }
  pin(c, x, FLOOR, h, o);
  if (t < fallAt(2)) {
    /* the board, held up on its stake; turned round at FLIP */
    const turn = seg(t, FLIP - 0.08, FLIP + 0.08), sc = Math.abs(Math.cos(turn * Math.PI));
    const lines = turn < 0.5 ? ['WE ARE EXPERIENCING', 'TECHNICAL DIFFICULTIES'] : ['PLEASE', 'STAND BY'];
    const hy = FLOOR - 0.12 * h - 0.73 * h;
    c.save(); c.translate(x, hy - 62); c.scale(sc || 0.02, 1);
    sign(c, 0, 0, 230, 78, lines, { id: 9565, hx: 0, hy: 62 });
    c.restore();
  }
}
