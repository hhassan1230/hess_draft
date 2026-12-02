/* ---------- No. 14 · The Pardon (a turkey: the first special play) ----------
   Big Vic, in a mayor's sash, pardons a turkey at a podium hung with bunting, under a banner: THE ANNUAL PARDONING OF
   THE TURKEY, and smaller, SAME TURKEY SINCE 1991. Flashbulbs, a handshake for the cameras. The ball comes through and
   takes the press, the podium and Vic; the turkey, who has done this before, hops it. It straightens its tie, and Vic's
   sash floats down onto it. Card: THE TURKEY HAS BEEN PARDONED. THE PINS HAVE NOT. (The room's: the small print, the
   hop and the sash.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin, ball, puff, bubble, speed, shake, flash } from './kit.js';
import { DY, VIC_H, PIN_H, BALL_R, deckSet, intertitle } from './sets.js';

const RUMBLE = 2.8, IN = 3.0, CARD = 5.35, PX = 255, TX = 362, BS = 1200;
const bx = (t) => -60 + (t - IN) * BS;                             /* the ball's x once it is on */
const hitAt = (x) => IN + (x + 60) / BS;
const HIT = { gloria: hitAt(95 - 52), deuce: hitAt(150 - 52), pod: hitAt(PX - 58) };
const FLASHES = [[1.92, 0], [2.08, 1], [2.45, 0]];                 /* when, whose camera */

export const PARDON = {
  id: 'pardon', no: 14, title: 'The Pardon', pool: 'turkey', len: 6.7,
  cues: [[0.05, 'fanfare'], [1.92, 'flashbulb'], [2.08, 'flashbulb'], [2.45, 'flashbulb'], [RUMBLE, 'rumble', 0.5], [2.94, 'take'],
    [HIT.gloria, 'crash'], [HIT.pod, 'crash'], [HIT.pod + 0.02, 'bonkBig'], [3.26, 'boing'], [3.3, 'slide', 0.6], [3.5, 'pop'], [3.62, 'flutter', 0.7],
    [4.0, 'fwip'], [4.38, 'flutter', 0.55], [4.95, 'ding'], [5.05, 'gobble'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE TURKEY HAS BEEN PARDONED.', 'THE PINS HAVE NOT.', CARD + 0.45); return; }
    const ta = twos(t), hitK = seg(t, HIT.pod, HIT.pod + 0.3);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.18, 1.18); c.translate(-300, -236);
    if (t >= HIT.pod && t < HIT.pod + 0.3) c.translate(shake(Math.sin(t * 95) * 7 * (1 - hitK)), shake(Math.cos(t * 80) * 5 * (1 - hitK)));
    boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
    banner(c, t);
    /* the press, cameras up, on the deck at the left */
    press(c, t, ta, 95, 4, { lashes: true }, HIT.gloria, [620, -760, 11], 0);
    press(c, t, ta, 150, 2, { brows: 'up' }, HIT.deuce, [520, -880, -9], 1);
    /* Vic behind the podium, then the podium in front of him; at the hit both go */
    vic(c, t, ta);
    podium(c, t);
    turkey(c, t, ta);
    /* the ball */
    if (t >= IN && t < 3.7) {
      const x = bx(t), over = Math.max(0, x - 470), y = DY - BALL_R + 4 + over * over * 0.012;
      if (x < 520) speed(c, x - BALL_R, y, 70, BALL_R * 1.4, 6, 8410, 1, 0.9);
      ball(c, x, y, BALL_R, x / BALL_R, 8411);
    }
    for (const [at, x, id] of [[HIT.gloria, 110, 8420], [HIT.deuce, 165, 8430], [HIT.pod, 255, 8440]]) puff(c, x, DY - 30, 52, seg(t, at, at + 0.55), id, 8);
    papers(c, t);
    sash(c, t);
    /* Vic's lines */
    if (t >= 0.35 && t < 1.2) bubble(c, 215, 150, 'By the power vested in me…', 238, 196, 21, 8450, false, seg(t, 0.35, 0.47));
    if (t >= 1.3 && t < 2.15) bubble(c, 250, 150, '…I pardon this turkey.', 250, 196, 22, 8451, false, seg(t, 1.3, 1.42));
    c.restore();
    /* the flashbulbs, over everything */
    for (const [at] of FLASHES) if (t >= at && t < at + 0.08) { const a = flash(0.4 * (1 - seg(t, at, at + 0.08))); if (a) { c.fillStyle = 'rgba(255,255,245,' + a + ')'; c.fillRect(0, 0, W, H); } }
  },
};

/* the banner under the masking unit; at the hit its right rope goes and it swings down from the left */
function banner(c, t) {
  const drop = E.bounce(seg(t, HIT.pod + 0.05, HIT.pod + 0.75)) * 0.42;
  c.save(); c.translate(112, 88); c.rotate(drop);
  line(c, 0, -14, 0, 4, 2, 8401, '#C9B38A'); if (drop < 0.01) line(c, 306, -14, 306, 4, 2, 8402, '#C9B38A');
  new Pen(c, 8403).m(0, 0).q(153, 10, 306, 0).l(306, 40).q(153, 50, 0, 40).z().fill('#F4E6C8').ink(2.2);
  c.fillStyle = '#B8262F'; c.fillRect(4, 3, 298, 4);
  c.font = '800 19px ' + FONT.cond; const fs = Math.min(19, 19 * 284 / c.measureText('THE ANNUAL PARDONING OF THE TURKEY').width);
  text(c, 'THE ANNUAL PARDONING OF THE TURKEY', 153, 20, fs, { font: FONT.cond, weight: 800, col: '#2A1A12' });
  text(c, 'SAME TURKEY SINCE 1991', 153, 37, 10.5, { font: FONT.cond, weight: 700, col: '#7A2E2E' });
  c.restore();
}
/* a pin from the papers: a press camera up to its face, its flash going; at the hit, it goes */
function press(c, t, ta, x, n, o, at, fly, who) {
  const firing = FLASHES.some(([f, w]) => w === who && t >= f && t < f + 0.1);
  const cam = (cc, hx, hy, h) => {
    const x = hx - h * 0.13, y = hy - h * 0.03;
    new Pen(cc, 8460 + who).m(x - h * 0.13, y - h * 0.08).l(x + h * 0.12, y - h * 0.08).l(x + h * 0.12, y + h * 0.08).l(x - h * 0.13, y + h * 0.08).z().fill('#2C2A30').ink(1.8);
    oval(cc, x + h * 0.16, y, h * 0.055, h * 0.065, 8462 + who).fill('#4A5A7A').ink(1.6);
    line(cc, x - h * 0.06, y - h * 0.08, x - h * 0.06, y - h * 0.2, 2, 8464 + who);
    new Pen(cc, 8466 + who).m(x - h * 0.17, y - h * 0.2).q(x - h * 0.06, y - h * 0.35, x + h * 0.05, y - h * 0.2).z().fill(firing ? '#FFFDE8' : '#C9CDD3').ink(1.6);
    if (firing) { cc.save(); cc.globalAlpha = 0.85; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(cc, x - h * 0.06 + Math.cos(a) * h * 0.13, y - h * 0.26 + Math.sin(a) * h * 0.13, x - h * 0.06 + Math.cos(a) * h * 0.26, y - h * 0.26 + Math.sin(a) * h * 0.26, 2.4, 8468 + i, '#FFF3A0'); } cc.restore(); }
  };
  const h = PIN_H * 0.9, oo = Object.assign({ id: 8470 + n, legs: 0.08, look: [1, -0.1], brows: 'flat', mouth: 'flat', arms: { r: [0.1, -0.16, 0.12, -0.36, true], l: [0.08, -0.14, -0.12, -0.34, true] }, hold: { r: cam } }, o);
  if (t >= RUMBLE && t < at) { oo.look = [-1, 0]; oo.mouth = 'o'; oo.brows = 'worried'; }
  if (t < at) { pin(c, x, DY, h, oo); return; }
  const k = t - at; if (k > 1.2) return;
  const [vx, vy, w] = fly; oo.take = 0.8; oo.rot = w * k; oo.arms = { l: [0.1, -0.3, 0.2, -0.55, true], r: [0.1, -0.3, 0.22, -0.6, true] }; oo.hold = null;
  pin(c, x + vx * k, DY + vy * k + 700 * k * k, h, oo);
}
function vic(c, t, ta) {
  const h = VIC_H, talking = (t >= 0.35 && t < 1.2) || (t >= 1.3 && t < 2.1), shaking = t >= 2.2 && t < 2.8;
  const o = { id: 1, cap: true, legs: 0.12, look: [0.4, 0.3], brows: 'flat', mouth: 'flat', talk: talking ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null,
    arms: { l: [0.06, 0.06, 0.14, 0.04, true], r: [0.06, 0.06, 0.14, 0.04, true] },
    hold: { l: (cc, hx, hy) => { new Pen(cc, 8480).m(hx - 6, hy - 18).l(hx + 14, hy - 20).l(hx + 15, hy - 4).l(hx - 5, hy - 2).z().fill('#FFFDF4').ink(1.4); } } };
  if (shaking) { o.arms.r = [0.2, -0.02, 0.46, 0.02 + Math.sin(ta * 30) * 0.03, true]; o.look = [0.6, 0.2]; o.mouth = 'smile'; o.talk = null; }
  if (t >= RUMBLE && t < HIT.pod) { o.look = [-1, 0]; o.mouth = 'o'; o.talk = null; o.take = t >= 2.94 ? 0.7 : 0; }
  if (t < HIT.pod) { pin(c, PX, DY, h, o); vicSash(c, PX, DY, h); return; }
  const k = t - HIT.pod; if (k > 1.2) return;
  o.take = 0.9; o.rot = 13 * k; o.legs = 0.14; o.arms = { l: [0.1, -0.3, 0.18, -0.6, true], r: [0.1, -0.3, 0.2, -0.62, true] }; o.hold = null;
  pin(c, PX + 470 * k, DY - 980 * k + 720 * k * k, h, o);
}
function vicSash(c, x, y, h) {
  c.save(); c.translate(x, y);
  new Pen(c, 8485).m(-0.21 * h, -0.62 * h).l(-0.13 * h, -0.67 * h).l(0.2 * h, -0.42 * h).l(0.14 * h, -0.36 * h).z().fill(COL.honey).ink(1.8);
  text(c, 'HIS HONOR', 0, -0.52 * h, 8, { font: FONT.cond, weight: 800, col: '#7A2E2E', rot: 0.62 });
  c.restore();
}
/* the podium: bunting in a half fan on its front, the lane's seal, a gooseneck mic; at the hit it goes end over end */
function podium(c, t) {
  let x = PX, y = DY, r = 0;
  if (t >= HIT.pod) { const k = t - HIT.pod; if (k > 1.1) return; x += 700 * k; y += -640 * k + 900 * k * k; r = 8 * k; }
  c.save(); c.translate(x, y); c.rotate(r);
  new Pen(c, 8490).m(-38, -52).l(38, -52).l(32, 0).l(-32, 0).z().fill('#5A3A22').ink(2.4);
  new Pen(c, 8491).m(-42, -58).l(42, -58).l(40, -50).l(-40, -50).z().fill('#7A5032').ink(2);
  const cols = [COL.ember, COL.cream, COL.navy, COL.cream, COL.ember];
  for (let i = 0; i < 5; i++) { const a0 = Math.PI * i / 5, a1 = Math.PI * (i + 1) / 5; c.beginPath(); c.moveTo(0, -50); c.arc(0, -50, 30, a0, a1); c.closePath(); c.fillStyle = cols[i]; c.fill(); }
  new Pen(c, 8492).m(-30, -50).q(0, -18, 30, -50).ink(1.8);
  oval(c, 0, -14, 10, 10, 8493).fill(COL.honey).ink(1.6); text(c, '3', 0, -13, 13, { font: FONT.display, weight: 900, col: '#7A2E2E' });
  curve(c, -22, -58, -26, -78, -12, -86, 2.4, 8494);
  oval(c, -9, -88, 6, 5, 8495).fill('#2C2A30').ink(1.4);
  c.restore();
}
/* the turkey: a fan tail, a tie, a look that says it has done this before. Faces left, toward Vic and the cameras */
function turkey(c, t, ta) {
  const H2 = 124;
  let y = DY, sy = 1, sx = 1;
  if (t >= 3.12 && t < 3.2) sy = 1 - 0.16 * seg(t, 3.12, 3.2);
  else if (t >= 3.2 && t < 3.5) { const k = seg(t, 3.2, 3.5); y = DY - 106 * Math.sin(k * Math.PI); sy = 1.06; }
  else if (t >= 3.5 && t < 3.62) { sy = 1 - 0.2 * Math.sin(seg(t, 3.5, 3.62) * Math.PI); sx = 1 + 0.1 * Math.sin(seg(t, 3.5, 3.62) * Math.PI); }
  const shaking = t >= 2.2 && t < 2.8, landed = t >= 3.5;
  const tieRot = landed ? 0.55 * (1 - E.io(seg(t, 4.0, 4.32))) : 0;
  const wingUp = shaking ? 1 : t >= 3.95 && t < 4.42 ? 2 : 0;
  let look = [-0.5, 0.1], lid = 0.45;
  if (t >= RUMBLE && t < 3.5) { look = [-1, 0]; lid = 0.5; }
  if (t >= 4.95 && t < 5.15) { look = [0.1, 0.9]; lid = 0.3; }
  if (t >= 5.15) { look = [0.3, 0]; lid = 0.6; }
  c.save(); c.translate(TX, y); c.scale(-sx, sy);                 /* drawn facing right, flipped to face left */
  const h = H2;
  /* the tail fan */
  const tc = ['#B8562A', '#E09A3A', '#7A3E1E'];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.33 + Math.sin(ta * 3 + i) * 0.015, cx = -0.06 * h, cy = -0.5 * h;
    c.save(); c.translate(cx, cy); c.rotate(a + Math.PI / 2);
    new Pen(c, 8500 + i).m(0, 0).q(-0.13 * h, -0.28 * h, 0, -0.52 * h).q(0.13 * h, -0.28 * h, 0, 0).z().fill(tc[i % 3]).ink(1.8);
    new Pen(c, 8510 + i).m(-0.07 * h, -0.38 * h).q(0, -0.43 * h, 0.07 * h, -0.38 * h).ink(3, COL.cream);
    c.restore();
  }
  /* legs */
  for (const s of [-1, 1]) {
    line(c, s * 0.07 * h, -0.16 * h, s * 0.08 * h, -0.01 * h, 3, 8520 + s, '#E08A2A');
    for (const d of [-1, 0, 1]) line(c, s * 0.08 * h, -0.01 * h, s * 0.08 * h + d * 0.05 * h + 0.03 * h, 0, 2.4, 8522 + s * 3 + d, '#E08A2A');
  }
  /* the body, the breast */
  oval(c, 0, -0.4 * h, 0.3 * h, 0.27 * h, 8530).fill('#6E4024').ink(2.4);
  oval(c, 0.09 * h, -0.43 * h, 0.15 * h, 0.17 * h, 8531).fill('#8A5532');
  /* the neck and the head */
  new Pen(c, 8532).m(0.08 * h, -0.6 * h).q(0.12 * h, -0.74 * h, 0.18 * h, -0.84 * h).l(0.24 * h, -0.8 * h).q(0.2 * h, -0.7 * h, 0.2 * h, -0.56 * h).z().fill('#C77B5A').ink(1.8);
  oval(c, 0.2 * h, -0.87 * h, 0.085 * h, 0.08 * h, 8533).fill('#D98C6A').ink(2);
  new Pen(c, 8534).m(0.27 * h, -0.9 * h).l(0.36 * h, -0.87 * h).l(0.27 * h, -0.84 * h).z().fill(COL.honey).ink(1.6);
  curve(c, 0.26 * h, -0.92 * h, 0.33 * h, -0.9 * h, 0.31 * h, -0.8 * h, 0.028 * h, 8535, '#C8282E');
  oval(c, 0.22 * h, -0.79 * h, 0.028 * h, 0.05 * h, 8536).fill('#C8282E').ink(1.4);
  /* the eye: half shut, a little bored */
  const ex = 0.215 * h, ey = -0.895 * h, er = 0.034 * h;
  oval(c, ex, ey, er, er * 1.1, 8537).fill('#FFFFFF').ink(1.4);
  c.fillStyle = INK; c.beginPath(); c.arc(ex - look[0] * er * 0.4, ey + look[1] * er * 0.4, er * 0.48, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#D98C6A'; c.fillRect(ex - er * 1.2, ey - er * 1.25, er * 2.4, er * 2.2 * lid);
  line(c, ex - er * 1.05, ey - er * 1.1 + er * 2.2 * lid, ex + er * 1.05, ey - er * 1.1 + er * 2.2 * lid, 1.6, 8538);
  /* the tie: a knot at the throat; after the hop it is askew until the wing puts it right */
  c.save(); c.translate(0.17 * h, -0.62 * h); c.rotate(tieRot);
  new Pen(c, 8539).m(-0.025 * h, 0).l(0.025 * h, 0).l(0.018 * h, 0.035 * h).l(-0.018 * h, 0.035 * h).z().fill(COL.teal).ink(1.4);
  new Pen(c, 8540).m(-0.016 * h, 0.035 * h).l(0.016 * h, 0.035 * h).l(0.03 * h, 0.2 * h).l(0, 0.24 * h).l(-0.03 * h, 0.2 * h).z().fill(COL.teal).ink(1.4);
  c.fillStyle = COL.cream; c.fillRect(-0.022 * h, 0.09 * h, 0.044 * h, 0.012 * h); c.fillRect(-0.026 * h, 0.15 * h, 0.052 * h, 0.012 * h);
  c.restore();
  /* the wing: at its side; out for the handshake; up to the tie */
  c.save(); c.translate(0.02 * h, -0.46 * h);
  c.rotate(wingUp === 1 ? -1.55 + Math.sin(ta * 30) * 0.06 : wingUp === 2 ? -2.3 + Math.sin(seg(t, 4.0, 4.32) * Math.PI) * 0.25 : 0.25);
  new Pen(c, 8542).m(0, -0.05 * h).q(0.12 * h, -0.06 * h, 0.26 * h, 0.02 * h).q(0.12 * h, 0.09 * h, 0, 0.06 * h).z().fill('#5A321C').ink(1.8);
  for (let i = 0; i < 3; i++) line(c, 0.1 * h + i * 0.04 * h, -0.02 * h, 0.14 * h + i * 0.04 * h, 0.04 * h, 1.2, 8543 + i, '#3A200E');
  c.restore();
  c.restore();
}
/* Vic's index cards, coming down after him */
function papers(c, t) {
  if (t < HIT.pod) return;
  for (let i = 0; i < 3; i++) {
    const k = seg(t, HIT.pod + 0.1 + i * 0.12, HIT.pod + 1.4 + i * 0.12); if (k <= 0 || k >= 1) continue;
    const x = 250 + i * 40 + Math.sin(k * 9 + i) * 26, y = lerp(90, DY - 6, k), r = Math.sin(k * 11 + i) * 0.7;
    c.save(); c.translate(x, y); c.rotate(r); new Pen(c, 8550 + i).m(-10, -7).l(10, -7).l(10, 7).l(-10, 7).z().fill('#FFFDF4').ink(1.4); line(c, -6, -2, 6, -2, 1, 8555 + i, '#9AA0AA'); line(c, -6, 2, 4, 2, 1, 8558 + i, '#9AA0AA'); c.restore();
  }
}
/* the sash: up off Vic at the hit, a flutter at the top of the picture, then down onto the turkey, where it stays */
function sash(c, t) {
  if (t < HIT.pod) return;
  let x = TX - 2, y = DY - 58, r = 0.7;
  if (t < 3.6) { const k = E.out2(seg(t, HIT.pod, 3.6)); x = lerp(PX, 300, k); y = lerp(DY - 70, 96, k); r = k * 3; }
  else if (t < 4.35) { const k = seg(t, 3.6, 4.35); x = lerp(300, 336, k); y = 96 + Math.sin(k * 6) * 6; r = 3 + Math.sin(t * 6) * 0.4; }
  else if (t < 4.95) { const k = seg(t, 4.35, 4.95); x = lerp(336, TX - 2, E.io(k)) + Math.sin(k * 10) * 18 * (1 - k); y = lerp(96, DY - 58, E.in2(k)); r = lerp(3 + Math.sin(t * 6) * 0.4, 0.7, E.out2(k)); }
  c.save(); c.translate(x, y); c.rotate(r);
  new Pen(c, 8560).m(-34, -5).l(34, -5).l(34, 5).l(-34, 5).z().fill(COL.honey).ink(1.8);
  text(c, 'HIS HONOR', 0, 0, 8.5, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  c.restore();
}
