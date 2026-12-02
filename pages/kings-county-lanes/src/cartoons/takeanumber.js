/* ---------- No. 147 · Take a Number (the ball's trip home) ----------
   Behind the pit's door: the Dept. of Ball Returns, a waiting room under one fluorescent tube. NOW SERVING 003. The
   ball takes a number and the ticket keeps coming: 9,412. It sags. It waits on the bench beside a ball that got here
   first (004, a beard to the floor, cobwebs): the clock's hands go round, the calendar sheds, a web reaches it, a
   beard grows. Then the board runs up to 9,412 all at once and Bev says NEXT. At the window she looks at it over her
   glasses, winds the stamp up and brings it down: the ball stands on its edge like a coin, RETURNED across its face.
   A pneumatic tube takes it, a lump going up the pipe and out along the ceiling, and the board goes back to 003.
   Card: YOUR BALL HAS BEEN RETURNED. PLEASE ALLOW 6 TO 8 WEEKS.
   (Background: ALL RETURNS FINAL; WINDOW 2, which is a mouse hole, and CLOSED.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, speed, bubble, squash, land, antic, smear, shake, MOTION } from './kit.js';
import { intertitle } from './sets.js';
import { OPEN_T, OPENER_CUES, opener, lead, fit, plate } from './trip.js';

/* the floor; the ball; where the chute, the dispenser, the bench's seat and its two sitters, the counter's ledge, the
   spot on it, the tube's riser are; the ball once it is flat; Bev */
const FLOOR = 400, R = 30, CHUTE = 58, DISP = 150, SEAT = 368, BX = 262, OLDX = 352, LEDGE = 316, LX = 500, PIPE = 432, D = 62, BEV = [584, 356, 150];
const LAND = 1.1, EYES = 1.2, SCOOT = 1.5, BUMP = 1.75, PRINT = 1.8, PRINTED = 2.2, TAKE = 2.4, AGAIN = 2.55, SAG = 2.68, HOP = 2.85, SIT = 3.08, SPIN = 4.4, CALL = 4.82, WAKE = 4.86, ZIP = 4.98,
  ON = 5.2, WIND = 5.46, SLAM = 5.94, LIFT = 6.08, BLINK = 6.6, SUCK = 7.0, GONE = 7.16, FLIP = 7.36, OUT = 7.78, SHUT = 7.8, CARD = 7.9, END = 9.7;
const AMBER = '#FFB347', LED = '#FF7A1A', NAVY = '#22305A', GLASS = '#A9CDBE', DUST = '#E6E9DC', RED = '#FF5A4E', TICKET = '#F6EEDB';

export const TAKEANUMBER = {
  id: 'takeanumber', no: 147, title: 'Take a Number', pool: 'trip', len: END,
  cues: [...OPENER_CUES, [0.9, 'slide', 0.2], [LAND, 'tap'], [1.3, 'ding'], [SCOOT, 'pat'], [BUMP, 'clank'], [PRINT, 'ratchet', 0.4], [PRINTED, 'fwip'], [TAKE, 'take'], [SAG, 'sag'],
    [SIT, 'tap'], [SIT + 0.1, 'tick', 10], [3.35, 'flutter', 0.2], [3.62, 'flutter', 0.2], [3.89, 'flutter', 0.2], [4.0, 'snooze'],
    [SPIN, 'popcorn', 0.42], [CALL, 'ding'], [CALL + 0.01, 'creak'], [CALL + 0.03, 'fwip'], [WAKE, 'blink'], [ZIP, 'whoosh'], [ON, 'tap'], [WIND, 'winch', 0.3],
    [SLAM, 'stamp'], [SLAM + 0.02, 'flatten'], [LIFT + 0.04, 'boing'], [BLINK, 'blink'], [SUCK, 'thwoop'], [GONE + 0.08, 'bloop'], [FLIP, 'click'], [GONE + 0.3, 'bloop'], [GONE + 0.5, 'bloop'],
    [SHUT, 'clap'], [CARD, 'ding'], [CARD + 0.55, 'ding']],
  draw(c, t) {
    if (t < OPEN_T) return opener(c, t);
    if (t >= CARD) return intertitle(c, t, CARD, ['YOUR BALL HAS', 'BEEN RETURNED.'], 'PLEASE ALLOW 6 TO 8 WEEKS.', CARD + 0.55);
    const ta = twos(t), f = Math.floor(t * 12 + 1e-6);
    c.save();
    const sh = shake(t >= SLAM && t < SLAM + 0.28 ? (1 - seg(t, SLAM, SLAM + 0.28)) * 8 : 0);
    if (sh) c.translate(Math.sin(ta * 90) * sh, Math.cos(ta * 70) * sh * 0.7);
    boil(0, 0); room(c);
    boil(f);
    clock(c, t); calendar(c, t); tube(c, t);
    theWindow(c, t, ta);
    bench(c, ta);
    dispenser(c, t, ta);
    theBall(c, t, ta, f);
    bell(c, t);
    if (stamping(t)) stampArm(c, t, ta);
    if (t >= CALL + 0.03 && t < WIND + 0.04) bubble(c, 518, 196, 'NEXT.', 566, 246, 30, 14790, false, seg(t, CALL + 0.03, CALL + 0.15));
    /* the tube overhead, not quite steady */
    if (!MOTION.calm && rnd(f, 77, 1) > 0.86) { c.fillStyle = 'rgba(20,30,20,0.09)'; c.fillRect(-20, -20, W + 40, H + 40); }
    c.restore();
  },
};

/* the room: institutional green, a wainscot, linoleum; the tube light; the signs; the chute it came down */
function room(c) {
  c.fillStyle = '#BFC9B4'; c.fillRect(-20, -20, W + 40, 320);
  c.fillStyle = '#93A493'; c.fillRect(-20, 300, W + 40, 100);
  line(c, -20, 300, W + 20, 300, 2.2, 14700);
  c.fillStyle = '#5F6C61'; c.fillRect(-20, 388, W + 40, 12);
  c.fillStyle = '#CFC3A4'; c.fillRect(-20, FLOOR, W + 40, 100);
  c.fillStyle = 'rgba(120,105,80,0.35)'; for (let i = 0; i < 46; i++) c.fillRect(rnd(i, 1, 147) * W, FLOOR + 6 + rnd(i, 2, 147) * 70, 3, 2);
  line(c, -20, FLOOR, W + 20, FLOOR, 2.4, 14701);
  const g = c.createRadialGradient(250, 30, 10, 250, 60, 330); g.addColorStop(0, 'rgba(250,255,225,0.5)'); g.addColorStop(1, 'rgba(250,255,225,0)'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, 420);
  new Pen(c, 14702).m(170, 14).l(350, 14).l(346, 32).l(174, 32).z().fill('#F6F8EA').ink(2);
  line(c, 200, 0, 200, 14, 1.6, 14703); line(c, 320, 0, 320, 14, 1.6, 14704);
  plate(c, 268, 74, 336, 52, ['DEPT. OF BALL RETURNS'], { id: 14710, fill: '#F1E9D2', col: NAVY, border: NAVY, size: 36 });
  plate(c, DISP, 208, 132, 62, ['TAKE A', 'NUMBER'], { id: 14712, fill: '#F1E9D2', col: COL.stripe, size: 24 });
  new Pen(c, 14713).m(DISP - 9, 245).l(DISP + 9, 245).l(DISP, 259).z().fill(COL.stripe).ink(1.6);
  /* window 2 */
  plate(c, 64, 326, 122, 30, ['WINDOW 2'], { id: 14716, fill: '#E9E2CF', size: 24, ink: 1.8 });
  new Pen(c, 14717).m(28, 346).l(40, 346).l(34, 355).z().fill(INK);
  new Pen(c, 14718).m(18, 388).l(18, 374).q(34, 356, 50, 374).l(50, 388).z().fill('#141812').ink(1.8);
  c.fillStyle = '#7C8088'; for (let i = 0; i < 3; i++) c.fillRect(22, 372 + i * 5, 24, 2);
  c.fillStyle = '#C9CDD3'; c.fillRect(14, 386, 40, 4);
  line(c, 98, 350, 62, 362, 1, 14719, INK); line(c, 98, 350, 134, 360, 1, 14720, INK);
  c.fillStyle = INK; c.beginPath(); c.arc(98, 350, 2, 0, Math.PI * 2); c.fill();
  plate(c, 98, 373, 94, 28, ['CLOSED'], { id: 14721, fill: TICKET, col: COL.stripe, size: 24, ink: 1.8, rot: -0.05 });
  /* the chute */
  new Pen(c, 14724).m(30, -20).l(86, -20).l(86, 92).l(30, 92).z().fill('#7C8088').ink(2.2);
  c.fillStyle = '#23262E'; c.fillRect(34, 82, 48, 10);
  c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(34, -20, 5, 100);
}

/* the clock: its hands go round while it waits */
function clock(c, t) {
  const x = 302, y = 196, k = seg(t, SIT, SPIN), a = E.io(k) * Math.PI * 2;
  oval(c, x, y, 30, 30, 14730).fill('#F6F4EA').ink(2.4);
  for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; line(c, x + Math.cos(q) * 24, y + Math.sin(q) * 24, x + Math.cos(q) * 27, y + Math.sin(q) * 27, 1.4, 14731 + i); }
  if (k > 0 && k < 1 && !MOTION.calm) { c.save(); c.globalAlpha = 0.25; c.fillStyle = INK; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 24, a * 12 - 1.2, a * 12); c.closePath(); c.fill(); c.restore(); }
  line(c, x, y, x + Math.sin(a * 2 + 2.1) * 13, y - Math.cos(a * 2 + 2.1) * 13, 3, 14744);
  line(c, x, y, x + Math.sin(a * 12 + 0.3) * 22, y - Math.cos(a * 12 + 0.3) * 22, 2, 14745);
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, 2.4, 0, Math.PI * 2); c.fill();
}
/* the calendar: three pages go */
const PAGES = [[3.35, 12], [3.62, 13], [3.89, 14]];
function calendar(c, t) {
  const x = 388, y = 196, day = 12 + PAGES.filter((p) => t >= p[0]).length;
  const page = (px, py, n, rot, alpha) => {
    c.save(); c.globalAlpha *= alpha; c.translate(px, py); c.rotate(rot);
    new Pen(c, 14750).m(-22, -28).l(22, -28).l(22, 28).l(-22, 28).z().fill('#FBF6EA').ink(1.8);
    c.fillStyle = COL.stripe; c.fillRect(-21, -27, 42, 12);
    text(c, String(n), 0, 6, 28, { font: FONT.display, weight: 900, col: INK });
    c.restore();
  };
  page(x, y, day, 0, 1);
  for (const [t0, n] of PAGES) {
    const k = seg(t, t0, t0 + 0.42); if (k <= 0 || k >= 1) continue;
    page(x + k * 40, y + E.in2(k) * 150, n, k * 2.2, 1 - k * 0.5);
  }
}
/* the pneumatic tube: up the wall from the counter's end, along under the ceiling and out through the wall; and the
   lump that goes along it */
function along(u) { const d = u * 596; return d < 134 ? [PIPE, 262 - d, true] : [PIPE - (d - 134), 128, false]; }
function tube(c, t) {
  const run = (w, col, id) => new Pen(c, id).m(PIPE, 262).l(PIPE, 128).l(-30, 128).ink(w, col);
  run(20, INK, 14760); run(15, GLASS, 14761);
  c.save(); c.globalAlpha = 0.5; new Pen(c, 14762).m(PIPE - 3, 258).l(PIPE - 3, 131).l(-30, 125).ink(2.5, '#FFFFFF'); c.restore();
  c.fillStyle = '#3A3F4A'; for (const bx of [120, 200, 280, 360]) c.fillRect(bx - 4, 116, 8, 24);
  c.fillRect(PIPE - 12, 200, 24, 8); c.fillRect(PIPE - 13, 255, 26, 9);
  if (t >= GONE && t < OUT) {
    const [x, y, up] = along(seg(t, GONE, OUT));
    oval(c, x, y, up ? 15 : 23, up ? 23 : 15, 14765).fill(GLASS).ink(2.4);
    oval(c, x, y, up ? 11 : 18, up ? 18 : 11, 14766).fill(COL.ball);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(x - 5, y - 5, 5, 2.5, -0.6, 0, Math.PI * 2); c.fill();
  }
}
/* the tube's bell, on its hose at the counter's end: it swings over when there is something to take, and swallows */
function bell(c, t) {
  const k = E.io(seg(t, SUCK - 0.2, SUCK)) * (1 - E.io(seg(t, GONE + 0.06, GONE + 0.3))), gulp = MOTION.calm ? 0 : antic(t, GONE - 0.04, GONE + 0.14);
  const bx = lerp(PIPE, 452, k), by = lerp(296, 268, k);
  curve(c, PIPE, 260, PIPE + k * 4, 282, bx, by, 15, 14768, INK); curve(c, PIPE, 260, PIPE + k * 4, 282, bx, by, 10, 14769, GLASS);
  c.save(); c.translate(bx, by); c.rotate(lerp(0, -1.2, k)); c.scale(1 + gulp * 0.3, 1 + gulp * 0.12);
  new Pen(c, 14770).m(-9, 0).l(9, 0).l(22, 22).l(-22, 22).z().fill('#C9A76A').ink(2.2);
  oval(c, 0, 22, 22, 5, 14771).fill('#2A1A0E').ink(1.8);
  c.restore();
}

/* the window: Bev behind the glass, the sash, the frame, the board over it; the counter */
const stamping = (t) => t >= WIND - 0.02 && t < LIFT + 0.32;
function theWindow(c, t, ta) {
  const up = E.out2(seg(t, CALL + 0.02, CALL + 0.2)) * (1 - E.in2(seg(t, SHUT - 0.14, SHUT))), [bx, by, bh] = BEV;
  c.fillStyle = '#6F8271'; c.fillRect(454, 156, 172, 160);
  c.fillStyle = '#566557'; c.fillRect(600, 196, 26, 120); c.fillStyle = '#48564A'; for (let i = 0; i < 3; i++) c.fillRect(603, 204 + i * 36, 20, 3);      /* a cabinet */
  /* Bev: at her forms until there is somebody; then she calls it, and looks at it over her glasses */
  c.save(); c.beginPath(); c.rect(454, 150, 172, 166); c.clip();
  const busy = t < CALL || t >= GONE, wind = seg(t, WIND, WIND + 0.28);
  const o = { id: 6, brows: t >= WIND && t < LIFT ? 'angry' : 'flat', mouth: t >= CALL + 0.03 && t < CALL + 0.3 ? 'open' : 'flat', open: busy ? 0.5 : 0.62,
    look: busy ? [-0.2, 1] : t < ON ? [-0.8, 0.2] : [-1, 0.6], arms: { r: [0.03, 0.14, 0, 0.3, true] } };
  o.rot = t >= WIND && t < SLAM - 0.07 ? 0.1 * E.out2(wind) : t >= SLAM - 0.07 && t < LIFT ? -0.12 : t >= ON && t < WIND ? -0.05 : 0;
  pin(c, bx, by + (busy && !MOTION.calm ? Math.abs(Math.sin(ta * 7)) * 2 : 0), bh, o);
  specs(c, bx, by, bh, o.rot);
  if (!stamping(t)) stampArm(c, t, ta);
  c.restore();
  /* the sash */
  c.save(); c.beginPath(); c.rect(454, 30, 172, 286); c.clip();
  const sy = 156 - up * 124;
  c.fillStyle = 'rgba(205,232,238,0.34)'; c.fillRect(454, sy, 172, 160);
  c.save(); c.globalAlpha = 0.5; new Pen(c, 14772).m(470, sy + 150).l(520, sy + 8).l(540, sy + 8).l(490, sy + 150).z().fill('#FFFFFF'); c.restore();
  if (up < 0.5) { oval(c, 540, sy + 96, 13, 13, 14773).ink(1.8, '#5F6C61'); c.fillStyle = '#5F6C61'; c.fillRect(500, sy + 146, 80, 4); }
  new Pen(c, 14774).m(454, sy + 160).l(626, sy + 160).ink(5, '#5F6C61');
  c.restore();
  new Pen(c, 14775).m(446, 148).l(634, 148).l(634, 318).l(446, 318).z().ink(9, '#4E5B50');
  new Pen(c, 14776).m(442, 144).l(638, 144).l(638, 318).l(442, 318).z().ink(2.2);
  /* the board */
  new Pen(c, 14777).m(450, 28).l(630, 28).l(630, 128).l(450, 128).z().fill('#15171C').ink(2.6);
  text(c, 'NOW SERVING', 540, 49, 24, { font: FONT.cond, weight: 800, col: AMBER });
  const spin = seg(t, SPIN, CALL), n = t >= FLIP || spin <= 0 ? 3 : t >= CALL ? 9412 : Math.floor(lerp(4, 9412, E.in2(spin)));
  const s = n < 1000 ? String(n).padStart(3, '0') : Math.floor(n / 1000) + ',' + String(n % 1000).padStart(3, '0');
  if (spin > 0 && spin < 1 && !MOTION.calm) { c.save(); c.globalAlpha = 0.35; for (const dy of [-8, 8]) text(c, s, 540, 90 + dy, 54, { font: FONT.cond, weight: 800, col: LED }); c.restore(); }
  const pop = t >= CALL && t < CALL + 0.2 && !MOTION.calm ? 1 + 0.18 * (1 - seg(t, CALL, CALL + 0.2)) : 1, flap = t >= FLIP && !MOTION.calm ? lerp(0.15, 1, seg(t, FLIP, FLIP + 0.1)) : 1;
  c.save(); c.translate(540, 90); c.scale(pop, pop * flap);
  text(c, s, 0, 0, 56, { font: FONT.cond, weight: 800, col: t >= CALL && t < CALL + 0.5 ? '#FFD84A' : LED });
  c.restore();
  /* the counter, its ledge, and the small print */
  new Pen(c, 14780).m(440, 322).l(W + 20, 322).l(W + 20, FLOOR).l(440, FLOOR).z().fill('#7A6248').ink(2.2);
  plate(c, 540, 362, 176, 60, ['ALL RETURNS', 'FINAL'], { id: 14782, fill: '#E9E2CF', size: 25, ink: 1.8 });
  new Pen(c, 14781).m(422, 314).l(W + 20, 314).l(W + 20, 324).l(422, 324).z().fill('#A48A68').ink(2.2);
}
/* half-moon glasses on a chain */
function specs(c, x, y, h, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  const ey = -0.775 * h;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.066 * h, ey, 0.052 * h, 0.1, Math.PI - 0.1); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); line(c, s * 0.066 * h - 0.052 * h, ey, s * 0.066 * h + 0.052 * h, ey, 1.6, 14784 + s); }
  curve(c, 0.118 * h, ey, 0.2 * h, -0.6 * h, 0.14 * h, -0.5 * h, 1.2, 14786, '#B8862E');
  c.restore();
}
/* her stamp and the arm on it: at rest on the ledge; up beside her head, a hold, and down; and back */
function stampArm(c, t, ta) {
  const [bx, by, bh] = BEV, sx = bx - 0.17 * bh, sy = by - 0.43 * bh, REST = [552, 282], TOP = [534, 176];
  let hx = REST[0], hy = REST[1], rot = 0;
  if (t >= WIND && t < SLAM - 0.07) { const k = E.back(seg(t, WIND, WIND + 0.28)); hx = lerp(REST[0], TOP[0], k); hy = lerp(REST[1], TOP[1], k) - (MOTION.calm ? 0 : antic(t, SLAM - 0.2, SLAM - 0.07) * 8); rot = lerp(0, -0.5, k); }
  else if (t >= SLAM - 0.07 && t < SLAM) { const k = E.in3(seg(t, SLAM - 0.07, SLAM)); hx = lerp(TOP[0], LX, k); hy = lerp(TOP[1] - 8, 270, k); rot = lerp(-0.5, 0, k); }
  else if (t >= SLAM && t < LIFT) { hx = LX + (MOTION.calm ? 0 : Math.sin(ta * 50) * 1.5); hy = 270; }
  else if (t >= LIFT && t < LIFT + 0.32) { const k = E.io(seg(t, LIFT, LIFT + 0.3)); hx = lerp(LX, REST[0], k); hy = lerp(270, REST[1], k) - Math.sin(k * Math.PI) * 50; }
  if (t >= SLAM - 0.07 && t < SLAM && !MOTION.calm) smear(c, 3, 0.3, (j) => stamp(c, lerp(TOP[0], hx, j), lerp(TOP[1], hy, j), rot));
  curve(c, sx, sy, (sx + hx) / 2 - 16, (sy + hy) / 2 + 4, hx, hy, bh * 0.045, 14787);
  stamp(c, hx, hy, rot);
  oval(c, hx, hy, 9.5, 9, 14788).fill(COL.glove).ink(1.8);
}
function stamp(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 14791).m(-6, 4).l(6, 4).l(5, 18).l(-5, 18).z().fill('#8A5A2B').ink(1.8);
  new Pen(c, 14792).m(-30, 16).l(30, 16).l(30, 32).l(-30, 32).z().fill('#7A2E2E').ink(2.2);
  c.restore();
}

/* the bench, and who was here first: asleep under the dust, 004 */
function bench(c, ta) {
  for (const x of [222, 390]) new Pen(c, 14800 + x).m(x - 4, SEAT + 6).l(x + 4, SEAT + 6).l(x + 6, FLOOR).l(x - 6, FLOOR).z().fill('#4A3524').ink(1.8);
  new Pen(c, 14802).m(206, SEAT).l(406, SEAT).l(406, SEAT + 9).l(206, SEAT + 9).z().fill('#7A5634').ink(2.2);
  const oy = SEAT - 28, br = MOTION.calm ? 0 : Math.sin(ta * 2.4) * 0.03;
  lead(c, OLDX, oy, 28, 0, { id: 14900, eyes: 1, lids: 0.1, sx: 1 - br, sy: 1 + br });
  c.save(); c.globalAlpha = 0.38; oval(c, OLDX, oy, 28, 28, 14906).fill('#C9C5B8'); c.restore();
  for (const s of [-1, 1]) curve(c, OLDX + s * 8.7 - 6, oy - 6, OLDX + s * 8.7, oy - 2, OLDX + s * 8.7 + 6, oy - 6, 1.8, 14908 + s);
  beard(c, OLDX, oy, 28, 1, 0, 50, 14910);
  c.save(); c.globalAlpha = 0.9;
  for (const [x2, y2, i] of [[418, 300, 0], [404, SEAT, 1], [322, 300, 2]]) line(c, OLDX + (x2 - OLDX) * 0.3, oy + (y2 - oy) * 0.3, x2, y2, 1.1, 14912 + i, '#F4F1E8');
  for (let i = 1; i <= 3; i++) curve(c, OLDX + 12 + i * 9, oy - 22 - i * 5, OLDX + 30 + i * 8, oy - 16 - i * 2, OLDX + 26 + i * 9, oy + 2 - i * 3, 1, 14915 + i, '#F4F1E8');
  c.restore();
  ticket(c, 392, 416, '004', 0.07, 1, 14920, '#DDD5BE');
  line(c, 364, 396, 390, 372, 0.9, 14924, '#F4F1E8'); line(c, 378, 394, 392, 374, 0.9, 14925, '#F4F1E8');
  /* and a spider, in no hurry */
  const sy = 284 + (MOTION.calm ? 0 : Math.sin(ta * 2.2) * 6);
  line(c, 344, 138, 344, sy, 0.8, 14926, '#F4F1E8');
  c.fillStyle = INK; c.beginPath(); c.arc(344, sy + 3, 3.4, 0, Math.PI * 2); c.fill();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, 344, sy + 3, 344 + s * 7, sy - 2 + i * 4, 0.9, 14928 + i + (s > 0 ? 3 : 0));
}
function ticket(c, x, y, s, rot, k, id, fill) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(0.8 * k, 0.8 * k);
  new Pen(c, id).m(-52, -28).l(52, -28).l(52, 28).l(-52, 28).z().fill(fill).ink(2.2);
  c.setLineDash([3, 4]); line(c, -38, -26, -38, 26, 1.2, id + 1, 'rgba(26,20,16,0.5)'); c.setLineDash([]);
  text(c, 'No.', -18, -15, 13, { font: FONT.cond, weight: 800, col: INK });
  text(c, s, 8, 5, 36, { font: FONT.cond, weight: 800, col: COL.stripe });
  c.restore();
}

/* the dispenser, and a ticket that does not stop */
function dispenser(c, t, ta) {
  const jolt = t >= BUMP && t < BUMP + 0.22 && !MOTION.calm ? Math.sin((t - BUMP) * 70) * 3 * (1 - seg(t, BUMP, BUMP + 0.22)) : 0;
  const buzz = t >= PRINT && t < PRINTED && !MOTION.calm ? Math.sin(ta * 90) * 1.2 : 0;
  oval(c, DISP, FLOOR, 24, 5, 14830).fill('#5E636C').ink(1.8);
  c.save(); c.translate(jolt + buzz, 0);
  new Pen(c, 14831).m(DISP - 4, 310).l(DISP + 4, 310).l(DISP + 4, FLOOR - 2).l(DISP - 4, FLOOR - 2).z().fill('#8A8F99').ink(1.8);
  new Pen(c, 14832).m(DISP - 24, 280).q(DISP - 24, 272, DISP - 16, 272).l(DISP + 16, 272).q(DISP + 24, 272, DISP + 24, 280).l(DISP + 24, 312).l(DISP - 24, 312).z().fill(COL.stripe).ink(2.2);
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(DISP - 19, 277, 5, 30);
  c.fillStyle = '#1A1014'; c.fillRect(DISP + 12, 290, 12, 9);
  c.restore();
  /* the strip: out of the slot, down to the floor, and along it to what it says */
  const d = seg(t, PRINT, PRINTED) * 116;
  if (d > 0) {
    const pts = [[DISP + 26, 295], [DISP + 30, 295 + Math.min(d, 97)]]; if (d > 97) pts.push([DISP + 30 + (d - 97), 392 + (d - 97) * 0.4]);
    for (const [w, col, id] of [[13, INK, 14835], [9.5, TICKET, 14836]]) { const p = new Pen(c, id).m(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.l(pts[i][0], pts[i][1]); p.ink(w, col); }
  }
  if (t >= PRINTED) ticket(c, 232, 406, '9,412', -0.06, MOTION.calm ? 1 : E.back(seg(t, PRINTED, PRINTED + 0.14)), 14840, TICKET);
}

/* the ball, from the chute to the tube */
function theBall(c, t, ta, f) {
  if (t >= GONE) return;
  const BOARD = [0.9, -0.75], SLIP = [1, 0.6], id = 14850;
  /* down the chute */
  if (t < LAND) {
    const k = E.in2(seg(t, OPEN_T + 0.04, LAND)), y = lerp(60, FLOOR - R, k), [sx, sy] = squash(-0.8 * k);
    c.save(); c.beginPath(); c.rect(-20, 90, W + 40, H); c.clip();
    if (!MOTION.calm) smear(c, 3, 0.3, (j) => lead(c, CHUTE, y - (1 - j) * 60, R, 0, { id }));
    lead(c, CHUTE, y, R, 0, { id, sx, sy });
    c.restore(); return;
  }
  /* it finds the board, scoots to the dispenser in two hops, bumps it, and reads what comes out */
  if (t < HOP) {
    const k = seg(t, SCOOT, BUMP), x = lerp(CHUTE, DISP - 34, E.io(k)) + (MOTION.calm ? 0 : antic(t, BUMP - 0.02, BUMP + 0.12) * 5), hop = Math.abs(Math.sin(k * Math.PI * 2)) * 14;
    let look = BOARD, lids = 1, sq = land(t, LAND, 0.26), wide = 0, up = 0;
    if (t >= SCOOT && t < BUMP) look = [1, 0.1];
    if (t >= BUMP) { sq = -0.35 * antic(t, BUMP, BUMP + 0.14); look = [1, lerp(-0.2, 1, seg(t, PRINT, PRINTED))]; }
    if (t >= PRINTED) look = SLIP;
    if (t >= TAKE) { look = BOARD; wide = 1; up = MOTION.calm ? 0 : antic(t, TAKE, TAKE + 0.12) * 10; }
    if (t >= AGAIN) { look = SLIP; wide = 0.4; }
    const sag = E.io(seg(t, SAG, SAG + 0.14));
    if (sag > 0) { sq = 0.8 * sag; lids = lerp(1, 0.5, sag); look = [0.5, 0.9]; wide = 0; }
    const [sx, sy] = squash(sq);
    lead(c, x, FLOOR - R - hop - up, R, 0, { id, eyes: seg(t, EYES, EYES + 0.12), look, lids, wide, sx, sy });
    puff(c, x, FLOOR - 4, 22, seg(t, LAND, LAND + 0.3), 14851, 5, DUST);
    if (sag > 0) puff(c, x + 30, FLOOR - R + 8, 12, seg(t, SAG, SAG + 0.3), 14852, 4, DUST);          /* a sigh */
    return;
  }
  /* up onto the bench, and a long sit: the web, the beard, the lids */
  if (t < ZIP) {
    const k = seg(t, HOP, SIT), x = lerp(DISP - 34, BX, E.io(k)), wait = seg(t, SIT + 0.08, SPIN - 0.1), woke = t >= WAKE;
    const y = lerp(FLOOR - R, SEAT - R, k) - Math.sin(k * Math.PI) * 70 - (woke && !MOTION.calm ? antic(t, WAKE, WAKE + 0.1) * 8 : 0);
    const [sx, sy] = squash(k < 1 ? -0.4 * Math.sin(k * Math.PI) : land(t, SIT, 0.3) + antic(t, WAKE + 0.04, ZIP + 0.02) * 0.5);
    const lids = woke ? 1 : lerp(0.5, 0.75, seg(t, SIT, SIT + 0.1)) * lerp(1, 0.3, E.io(wait));
    if (t >= SIT) web(c, x, y, wait);
    lead(c, x, y, R, 0, { id, eyes: 1, look: woke ? BOARD : [0.3, lerp(0.3, 0.8, wait)], lids, wide: woke ? 1 : 0, sx, sy });
    if (t >= SIT) beard(c, x, y, R, wait, 0, 46, 14880);
    return;
  }
  /* gone to the counter: what the wait put on it hangs there a moment */
  if (t < ZIP + 0.34) { beard(c, BX, SEAT - R, R, 1, seg(t, ZIP + 0.06, ZIP + 0.34), 46, 14880); puff(c, BX, SEAT - R, 34, seg(t, ZIP, ZIP + 0.34), 14854, 8, DUST); }
  if (t < ON) {
    const k = E.io(seg(t, ZIP, ON)), x = lerp(BX, LX, k), y = lerp(SEAT - R, LEDGE - R, k) - Math.sin(k * Math.PI) * 40;
    speed(c, x - R, y, 110, R * 1.2, 6, 14856 + f % 3, 1, 0.9);
    if (!MOTION.calm) smear(c, 3, 0.35, (j) => lead(c, x - (1 - j) * 64, y + (1 - j) * 6, R, 0, { id }));
    lead(c, x, y, R, 0, { id, eyes: 1, look: [1, -0.2], sx: 1.14, sy: 0.88 }); return;
  }
  /* on the ledge: it looks at Bev, then at what she is lifting */
  if (t < SLAM) {
    const wind = seg(t, WIND + 0.08, SLAM - 0.08), [sx, sy] = squash(land(t, ON, 0.28) + 0.4 * E.out2(wind));
    lead(c, LX, LEDGE - R, R, 0, { id, eyes: 1, look: t < WIND + 0.08 ? [0.9, -0.3] : [0.6, -1], wide: E.out2(wind), sx, sy });
    return;
  }
  /* stamped: flat under it; then up on its edge like a coin, dazed, RETURNED across its face; and into the bell */
  if (t < LIFT + 0.02) { oval(c, LX, LEDGE - 7, D + 10, 8, 14860).fill(COL.ball).ink(2.4); puff(c, LX, LEDGE - 4, 46, seg(t, SLAM, SLAM + 0.3), 14861, 9, DUST); return; }
  const up = Math.min(1.08, E.back(seg(t, LIFT + 0.02, LIFT + 0.2))), suck = seg(t, SUCK, GONE), go = E.in2(suck);
  const wob = MOTION.calm ? 0 : Math.sin((t - LIFT) * 16) * 0.07 * (1 - seg(t, LIFT, LIFT + 0.5));
  const ry = lerp(8, D, up), cx = lerp(LX, 474, go), cy = lerp(LEDGE - ry, 276, go);
  c.save(); c.translate(cx, cy); c.rotate(wob - 0.57 * Math.min(1, suck * 3));
  c.scale(lerp(1, 0.4, suck) * (1 + 0.5 * Math.sin(suck * Math.PI)), (ry / D) * lerp(1, 0.3, suck));
  ball(c, 0, 0, D, 0, 14862);
  if (up > 0.6) {
    const shut = t >= BLINK && t < BLINK + 0.09, ey = -0.36 * D;
    for (const s of [-1, 1]) {
      const ex = s * 0.31 * D;
      if (shut) { curve(c, ex - 14, ey, ex, ey + 8, ex + 14, ey, 2.6, 14864 + s); continue; }
      oval(c, ex, ey, 14.5, 18, 14864 + s).fill('#FFFFFF').ink(2.4);
      /* dazed: each pupil going round on its own; then it comes to, and looks at her */
      const ph = ta * 14 + s * 1.6, px = t >= BLINK ? 6 : MOTION.calm ? -s * 5 : Math.cos(ph) * 6, py = t >= BLINK ? -5 : MOTION.calm ? 3 : Math.sin(ph) * 8;
      c.fillStyle = INK; c.beginPath(); c.arc(ex + px, ey + py, 5, 0, Math.PI * 2); c.fill();
    }
    c.save(); oval(c, 0, 0, D - 2, D - 2, 14867); c.clip();
    c.translate(0, 0.24 * D); c.rotate(-0.1);
    c.fillStyle = 'rgba(255,90,78,0.16)'; c.fillRect(-60, -16, 120, 32);
    c.strokeStyle = RED; c.lineWidth = 3.2; c.strokeRect(-60, -16, 120, 32);
    fit(c, 'RETURNED', 0, 1, 28, 110, { font: FONT.cond, weight: 800, col: RED, outline: 3, outlineCol: 'rgba(24,10,26,0.55)' });
    c.restore();
  }
  c.restore();
  if (suck > 0) speed(c, cx + 34, cy, 56, 30, 5, 14868, -1, 0.8);
}
/* what a long wait puts on a ball: k 0 to 1 */
function web(c, x, y, k) {
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, k * 1.4) * 0.9;
  const p = (a, b) => [lerp(x + R * 0.5, a, k), lerp(y - R * 0.7, b, k)];
  for (const [a, b, i] of [[x + 56, y - 100, 0], [x - 40, y - 104, 1], [x - 56, y + 30, 2]]) { const [px, py] = p(a, b); line(c, x + R * 0.3 * (i < 2 ? 1 : -1.6), y - R * 0.8, px, py, 1.1, 14870 + i, '#F4F1E8'); }
  if (k > 0.5) for (let i = 1; i <= 3; i++) curve(c, x - 6 * i, y - R - i * 13, x - 22 - i * 5, y - R - 6 - i * 7, x - 20 - i * 10, y - R * 0.9 - i * 2, 1, 14874 + i, '#F4F1E8');
  c.restore();
}
/* a beard on a ball of radius r: k how grown, fall how far it has dropped off, len its length */
function beard(c, x, y, r, k, fall, len, id) {
  if (k <= 0.05) return;
  const l = len * E.out2(k), w = r * 0.62;
  c.save(); c.translate(x, y + r * 0.2 + fall * fall * 150); c.globalAlpha *= 1 - fall * 0.6;
  new Pen(c, id).m(-w, 0).q(-w * 1.1, l * 0.5, -w * 0.5, l * 0.72).q(-w * 0.3, l * 0.6, -w * 0.1, l * 0.95).q(0, l * 1.1, w * 0.12, l * 0.95).q(w * 0.3, l * 0.6, w * 0.5, l * 0.72).q(w * 1.1, l * 0.5, w, 0).q(0, 8, -w, 0).z()
    .fill('#F8F6EE').ink(1.8);
  c.restore();
}
