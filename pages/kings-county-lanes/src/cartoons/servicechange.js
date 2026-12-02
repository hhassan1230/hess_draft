/* ---------- No. 148 · Service Change (the ball's trip home) ----------
   Behind the pit's door: a brick sewer, and an alligator's den in it (a recliner, a lamp, the paper, HOME SWEET
   SEWER). His slippered feet are across the walkway. The ball beeps. One yellow eye comes over the paper; the
   footrest goes up like a drawbridge; the ball goes under, and down a grate, onto the tracks, in front of a stopped
   train. The PA: WE ARE BEING HELD MOMENTARILY BY THE BALL AHEAD OF US. Then the horn, and a chase, to a dead end
   where Murray, in a painter's cap, is putting the last stroke on a tunnel. The ball goes into the painting and away
   down it. Murray knocks: paint. The headlight finds him; he holds up a sign: I'D LIKE TO SPEAK TO LOCAL 10. The
   train folds up against the wall like an accordion, and a notice unrolls over the painted tunnel: SERVICE CHANGE.
   THIS TUNNEL IS RUNNING AS A WALL.
   (Background: NO DUMPING. NO SWIMMING. and, in another hand, NO SOLICITING. The train is silver with a blue stripe
   and says LOCAL: it is nobody's train.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, sign, puff, speed, squash, land, antic, smear, star, shake, flash, cut, MOTION } from './kit.js';
import { OPEN_T, OPENER_CUES, opener, lead, whole, fit, plate, label } from './trip.js';

const R = 30, WALK = 392, BED = 418, VP = [492, 322], DEN = 1.3;
const BRAKE = 1.2, STOP = 1.34, BEEP = 1.42, PEEK = 1.6, DUCK = 1.92, RAISE = 2.0, GO = 2.2, LOWER = 2.45, DROP = 2.6, PAGE = 2.66,
  TRACKS = 2.84, THUD = 3.0, PA = 3.14, PA_OFF = 4.74, SAG = 3.54, WRIST = 3.94, HORN = 4.84, RUN = 4.98, CHASE = 5.19,
  WALL = 5.64, BACK = 5.8, ZOOM = 5.94, IN = 6.06, AWAY = 6.28, KNOCK1 = 6.56, KNOCK2 = 6.74, LIGHT = 6.9, SIGN = 7.02, ARRIVE = 8.22, HIT = 8.36, FOLDED = 8.59, NOTICE = 8.64, END = 10.0;
const GREEN = '#5F8F4B', CHAIR = '#8A5A44', CHAIR_DK = '#5E3B2D', PINK = '#E88BA8', SOLE = '#E9D3A6', NEWS = '#EFE9D8', DUSTC = '#C9C2B0',
  BLUE = '#2F5FB3', AMBER = '#FFB347', LIT = '#E3DDB4', STEEL = '#C9CED6', STEEL_DK = '#9EA6B1', PAINT = '#0C0C12';

export const SERVICECHANGE = {
  id: 'servicechange', no: 148, title: 'Service Change', pool: 'trip', len: END,
  cues: [...OPENER_CUES, [0.87, 'rumble', 0.3], [BRAKE, 'screech'], [BEEP, 'horn'], [PEEK, 'rustle', 0.15], [RAISE, 'creak'], [GO, 'rumble', 0.3], [LOWER + 0.13, 'tap'], [DROP + 0.04, 'bloop'], [PAGE + 0.04, 'rustle', 0.2],
    [THUD, 'tap'], [PA - 0.1, 'chime'], [PA, 'pa', 1.5], [SAG + 0.1, 'groan', 0.5], [HORN, 'blare'], [RUN, 'whoosh'], [HORN + 0.25, 'train', 0.9],
    [ZOOM, 'whoosh'], [IN, 'pop'], [IN + 0.12, 'bloop'], [AWAY, 'take'], [KNOCK1, 'tap'], [KNOCK2, 'tap'], [LIGHT, 'rumble', 1.2], [SIGN, 'fwip'],
    [HIT - 0.02, 'crash'], [HIT + 0.12, 'wheeze'], [FOLDED + 0.05, 'twinkle', 0.6], [NOTICE, 'fwip'], [NOTICE + 0.2, 'pa', 0.6]],
  draw(c, t) {
    if (t < OPEN_T) return opener(c, t);
    const ta = twos(t), f = Math.floor(t * 12 + 1e-6);
    c.save();
    if (t < TRACKS) sewer(c, t, ta, f);
    else if (t < CHASE) held(c, t, ta, f);
    else if (t < WALL) chase(c, t, ta, f);
    else deadEnd(c, t, ta, f);
    c.restore();
  },
};

/* ================= the sewer: 0.85 to 2.84 ================= */
function bricks(c, x0, y0, x1, y1, rh, cw, col) {
  c.save(); c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath();
  for (let y = y0, i = 0; y <= y1; y += rh, i++) { c.moveTo(x0, y); c.lineTo(x1, y); for (let x = x0 + (i % 2) * cw / 2; x < x1; x += cw) { c.moveTo(x, y); c.lineTo(x, Math.min(y1, y + rh)); } }
  c.stroke(); c.restore();
}
function sewer(c, t, ta, f) {
  boil(0, 0);
  c.fillStyle = '#6A4A40'; c.fillRect(-20, -20, W + 40, 420);
  bricks(c, -20, 4, W + 20, 388, 24, 52, 'rgba(30,14,10,0.3)');
  let g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, 'rgba(8,6,10,0.7)'); g.addColorStop(1, 'rgba(8,6,10,0)'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, 200);
  /* the walkway's top, and the grate at the end of it */
  c.fillStyle = '#8F8C80'; c.fillRect(-20, 388, W + 40, 18);
  line(c, -20, 388, W + 20, 388, 2.4, 14870);
  c.fillStyle = '#17161A'; c.fillRect(556, 390, 72, 16);
  if (t < DROP) { c.strokeStyle = '#6A6E78'; c.lineWidth = 3; c.beginPath(); for (let x = 564; x < 626; x += 10) { c.moveTo(x, 390); c.lineTo(x, 406); } c.stroke(); }
  /* his den, drawn a third larger than it was laid out: an arch in the wall, a lamp, a rug, a sampler */
  c.save(); c.translate(432, 392); c.scale(DEN, DEN); c.translate(-450, -392);
  const nook = () => new Pen(c, 14800).m(330, 392).l(330, 214).q(330, 110, 460, 110).q(590, 110, 590, 214).l(590, 392).z();
  nook().fill('#3E2A26');
  c.save(); nook(); c.clip();
  g = c.createRadialGradient(560, 196, 8, 560, 210, 190); g.addColorStop(0, 'rgba(255,214,140,0.75)'); g.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = g; c.fillRect(320, 100, 280, 300);
  oval(c, 460, 390, 122, 9, 14801).fill('#8E3B46').ink(1.8);
  c.restore();
  nook().ink(3);
  plate(c, 446, 160, 166, 66, ['HOME SWEET', 'SEWER'], { id: 14804, fill: '#F1E6CC', col: '#8E3B46', border: '#8E3B46', edge: '#5A3A22', ink: 4, size: 24 });
  line(c, 562, 388, 562, 204, 3, 14806); oval(c, 562, 388, 16, 4, 14807).fill('#2A1C16');
  new Pen(c, 14808).m(540, 206).l(584, 206).l(575, 170).l(549, 170).z().fill('#E9C98A').ink(2.2);
  c.restore();
  /* the rules, and one more in his own hand */
  plate(c, 128, 150, 218, 88, ['NO DUMPING.', 'NO SWIMMING.'], { id: 14810, fill: '#ECE8DC', border: COL.stripe, size: 27, screws: true });
  plate(c, 132, 220, 216, 44, ['NO SOLICITING.'], { id: 14812, fill: COL.board, font: FONT.hand, weight: 700, size: 36, col: '#2E6B3A', rot: -0.035 });
  boil(f);
  c.save(); c.translate(432, 392); c.scale(DEN, DEN); c.translate(-450, -392);
  gator(c, t, ta);
  c.restore();
  sewerBall(c, t, ta);
  /* its front, and what runs under it */
  boil(0, 0);
  c.fillStyle = '#6D6B63'; c.fillRect(-20, 406, W + 40, 28);
  line(c, -20, 406, W + 20, 406, 2, 14871); line(c, -20, 434, W + 20, 434, 2.4, 14872);
  c.fillStyle = '#3F6B4A'; c.fillRect(-20, 434, W + 40, 70);
  c.strokeStyle = 'rgba(190,225,170,0.5)'; c.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const x = ((i * 113 + (MOTION.calm ? 0 : ta * 40)) % 760) - 60, y = 444 + (i % 3) * 12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 28, y); c.quadraticCurveTo(x + 42, y + 4, x + 56, y); c.stroke(); }
}
/* the alligator, as much of him as there is: a tail, a recliner, the paper, two hands, the feet */
function gator(c, t, ta) {
  const peek = E.io(seg(t, PEEK, PEEK + 0.12)) * (1 - E.io(seg(t, DUCK, DUCK + 0.08)));
  const up = E.io(seg(t, RAISE, RAISE + 0.2)) * (1 - E.in2(seg(t, LOWER, LOWER + 0.13))), turn = seg(t, PAGE, PAGE + 0.18);
  const tw = MOTION.calm ? 0 : Math.sin(ta * 3) * 5;
  new Pen(c, 14820).m(512, 352).q(566, 356, 592, 382).q(612, 398, 622, 364 + tw).q(606, 380, 594, 368).q(566, 340, 516, 334).z().fill(GREEN).ink(2.4);
  for (let i = 0; i < 4; i++) new Pen(c, 14821 + i).m(530 + i * 17, 340 + i * 7).l(538 + i * 17, 330 + i * 8).l(545 + i * 17, 345 + i * 8).z().fill('#3F6A35').ink(1.4);
  /* the recliner */
  new Pen(c, 14826).m(380, 356).l(380, 250).q(380, 214, 416, 214).l(484, 214).q(520, 214, 520, 250).l(520, 356).z().fill(CHAIR).ink(2.6);
  new Pen(c, 14827).m(406, 214).l(494, 214).l(494, 234).q(483, 244, 472, 234).q(461, 244, 450, 234).q(439, 244, 428, 234).q(417, 244, 406, 234).z().fill('#F3EBD6').ink(1.6);
  new Pen(c, 14828).m(376, 354).l(524, 354).l(524, 388).l(376, 388).z().fill(CHAIR_DK).ink(2.4);
  for (const s of [-1, 1]) { const x = 450 + s * 80; new Pen(c, 14829 + s).m(x - 17, 376).l(x - 17, 302).q(x - 17, 284, x, 284).q(x + 17, 284, x + 17, 302).l(x + 17, 376).z().fill(CHAIR).ink(2.4); }
  /* the top of his head, when he looks: one yellow eye, and his reading glasses */
  if (peek > 0) {
    c.save(); c.translate(424, 252 - peek * 30); c.rotate(0.42);
    new Pen(c, 14832).m(-46, 34).q(-50, 4, -27, 1).q(-23, -15, -9, -10).q(0, -3, 9, -10).q(23, -15, 27, 1).q(50, 4, 46, 34).z().fill(GREEN).ink(2.4);
    oval(c, -17, 2, 13, 12, 14834).fill('#F2D53C').ink(2);
    c.fillStyle = INK; c.beginPath(); c.ellipse(-21, 4, 3, 8.5, 0.3, 0, Math.PI * 2); c.fill();
    new Pen(c, 14835).m(-32, -5).q(-17, -13, -3, -6).ink(2.6);
    c.strokeStyle = '#D9B24A'; c.lineWidth = 2.2; c.beginPath(); c.arc(-17, 8, 16.5, 0.15, Math.PI - 0.15); c.stroke(); c.beginPath(); c.moveTo(-1, 10); c.lineTo(5, 10); c.stroke();
    c.restore();
  }
  /* the paper: two pages and a fold; what is in it is his business */
  const page = (id, back) => { new Pen(c, id).m(0, 222).l(78, 226).l(76, 320).l(0, 324).z().fill(back ? '#E4DDC9' : NEWS).ink(2.2); c.fillStyle = 'rgba(40,36,30,0.5)'; if (!back) c.fillRect(8, 234, 30, 24); for (let y = back ? 236 : 266; y < 314; y += 8) c.fillRect(8, y, 60, 2.5); if (!back) for (let y = 236; y < 258; y += 8) c.fillRect(44, y, 24, 2.5); };
  new Pen(c, 14840).m(372, 226).l(450, 222).l(450, 324).l(374, 320).z().fill(NEWS).ink(2.2);
  c.fillStyle = INK; c.fillRect(380, 233, 62, 9);
  c.fillStyle = 'rgba(40,36,30,0.5)'; for (let y = 250; y < 314; y += 8) { c.fillRect(380, y, 28, 2.5); c.fillRect(414, y, 28, 2.5); }
  c.save(); c.translate(450, 0); page(14842, false); c.restore();
  if (turn > 0 && turn < 1) { const sx = Math.cos(turn * Math.PI); c.save(); c.translate(450, -6 * Math.sin(turn * Math.PI)); c.scale(Math.abs(sx) < 0.06 ? 0.06 : sx, 1); page(14844, sx < 0); c.restore(); }
  line(c, 450, 222, 450, 324, 1.6, 14846);
  for (const s of [-1, 1]) { if (s > 0 && turn > 0 && turn < 1) continue; for (let i = 0; i < 3; i++) oval(c, 450 + s * 76, 264 + i * 11, 10, 5.5, 14847 + i + (s > 0 ? 3 : 0)).fill(GREEN).ink(1.8); }
  /* the footrest and the feet on it: down across the walkway, or up like a drawbridge */
  const a = up * 1.75, yF = 338 + 34 * Math.cos(a) - 98 * Math.sin(a), under = yF < 338;
  if (up < 0.35) for (const s of [-1, 1]) { const x = 450 + s * 26; new Pen(c, 14853 + s).m(x - 11, 318).l(x + 11, 318).l(x + 13, yF - 4).l(x - 13, yF - 4).z().fill(GREEN).ink(2.2); }
  new Pen(c, 14856).m(402, 338).l(498, 338).l(under ? 500 : 510, yF).l(under ? 400 : 390, yF).z().fill(under ? CHAIR_DK : CHAIR).ink(2.4);
  if (yF < 320) { line(c, 412, 332, 488, yF + 10, 2.4, 14857, '#22150F'); line(c, 488, 332, 412, yF + 10, 2.4, 14858, '#22150F'); }
  for (const s of [-1, 1]) slipper(c, 450 + s * 28, yF + lerp(4, -16, up), lerp(1, 0.6, up), 14860 + (s > 0 ? 10 : 0));
}
/* a slipper, sole to us: pink, fuzzy, three claws out of the toe. k: how much of the sole shows */
function slipper(c, x, y, k, id) {
  const rx = 23, ry = 31 * k;
  c.save(); c.translate(x, y);
  for (let i = -1; i <= 1; i++) { oval(c, i * 9, -ry - 1, 5.5, 6, id + 4 + i).fill(GREEN).ink(1.6); new Pen(c, id + 7 + i).m(i * 9 - 3, -ry - 5).l(i * 9, -ry - 13).l(i * 9 + 3, -ry - 5).z().fill('#F3EBD6').ink(1.2); }
  c.fillStyle = PINK; for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(q) * rx, Math.sin(q) * ry, 6.5, 0, Math.PI * 2); c.fill(); }
  oval(c, 0, 0, rx, ry, id).fill(PINK).ink(2.2);
  oval(c, 0, 2, rx * 0.7, ry * 0.74, id + 1).fill(SOLE).ink(1.6);
  for (let i = -1; i <= 1; i++) line(c, -rx * 0.42, i * ry * 0.3 + 2, rx * 0.42, i * ry * 0.3 + 2, 1.4, id + 2 + i, 'rgba(60,40,20,0.45)');
  c.restore();
}
function sewerBall(c, t, ta) {
  const y0 = WALK - R, id = 14880, X0 = 322;
  if (t < STOP) {                                        /* down the walkway, and the brakes */
    const x = lerp(-50, X0, E.out2(seg(t, 0.87, STOP))), braking = t >= BRAKE, lean = braking ? antic(t, BRAKE, STOP + 0.04) : 0, [sx, sy] = squash(0.3 * lean);
    if (!braking && !MOTION.calm) smear(c, 3, 0.3, (j) => ball(c, x - (1 - j) * 56, y0, R, (x - (1 - j) * 56) / R, id));
    if (braking) { c.strokeStyle = 'rgba(20,16,14,0.5)'; c.lineWidth = 3; for (const dy of [-3, 3]) { c.beginPath(); c.moveTo(264, WALK + dy + 4); c.lineTo(x - 8, WALK + dy + 4); c.stroke(); } puff(c, x - 34, WALK - 6, 20, seg(t, BRAKE, STOP + 0.12), 14882, 5, DUSTC); }
    lead(c, x, y0, R, braking ? 0 : x / R, { id, sx, sy, rot: 0.14 * lean }); return;
  }
  if (t < GO) {                                          /* it beeps; it is looked at; it watches the bridge go up */
    const hop = t >= BEEP && t < BEEP + 0.34 && !MOTION.calm ? Math.abs(Math.sin(((t - BEEP) / 0.17) * Math.PI)) * 7 : 0, seen = t >= PEEK + 0.06 && t < DUCK + 0.06;
    const look = t >= RAISE ? [1, lerp(0.2, -0.9, seg(t, RAISE, RAISE + 0.2))] : seen ? [0.9, -0.8] : [1, 0.25];
    lead(c, X0, y0 - hop, R, 0, { id, eyes: seg(t, STOP, STOP + 0.1), look, wide: seen ? 0.6 : 0 });
    if (t >= BEEP && t < BEEP + 0.34) { c.strokeStyle = INK; c.lineWidth = 2.4; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { if (t < BEEP + i * 0.17) continue; c.beginPath(); c.arc(X0, y0 - hop, R + 9 + i * 9, -0.45, 0.45); c.stroke(); } }
    return;
  }
  if (t < DROP) {                                        /* under, and on */
    const x = lerp(X0, 592, E.in2(seg(t, GO, DROP)));
    if (!MOTION.calm && t > GO + 0.12) smear(c, 3, 0.3, (j) => ball(c, x - (1 - j) * 50, y0, R, (x - (1 - j) * 50) / R, id));
    lead(c, x, y0, R, (x - X0) / R, { id }); return;
  }
  const k = E.in2(seg(t, DROP, DROP + 0.26)), [sx, sy] = squash(-0.6 * k);       /* and down */
  lead(c, 592, y0 + k * 130, R, 0, { id, sx, sy });
}

/* ================= the tracks: 2.84 to 5.64 ================= */
/* the tunnel: its wall, the lamps on it, the bed, the ties, the two rails */
function tunnel(c, lamps) {
  c.fillStyle = '#20222B'; c.fillRect(-20, -20, W + 40, 430);
  c.fillStyle = '#2A2D38'; c.fillRect(-20, 58, W + 40, 124);
  c.fillStyle = 'rgba(0,0,0,0.28)'; for (let x = 60; x < W; x += 170) c.fillRect(x, -20, 10, 420);
  for (let i = 0; i < 3; i++) line(c, -20, 74 + i * 9, W + 20, 78 + i * 9, 1.6, 15100 + i, '#0E0F14');
  for (const x of lamps) {
    const g = c.createRadialGradient(x, 114, 4, x, 114, 100); g.addColorStop(0, 'rgba(255,225,150,0.5)'); g.addColorStop(1, 'rgba(255,225,150,0)'); c.fillStyle = g; c.fillRect(x - 100, 14, 200, 200);
    c.fillStyle = '#0E0F14'; c.fillRect(x - 9, 98, 18, 8);
    oval(c, x, 115, 7, 9, 15104).fill('#FFE9A8').ink(1.6);
  }
  c.fillStyle = '#35312D'; c.fillRect(-20, 396, W + 40, 110);
  line(c, -20, 396, W + 20, 396, 2, 15106);
  for (let x = -30; x < W + 20; x += 46) new Pen(c, 15107).m(x, 400).l(x + 14, 400).l(x + 28, 444).l(x + 12, 444).z().fill('#27201B');
  line(c, -20, 406, W + 20, 406, 5, 15108, '#14141A'); line(c, -20, 404, W + 20, 404, 3, 15109, '#8E949E');
  line(c, -20, 437, W + 20, 437, 6.5, 15110, '#14141A'); line(c, -20, 434, W + 20, 434, 4, 15111, '#AEB4BD');
}
/* a conductor's cap, on a pin of height h whose head is at (x, y - h) */
function condCap(c, x, y, h, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.translate(0, -h);
  new Pen(c, 15120).m(-0.15 * h, 0.07 * h).l(-0.17 * h, -0.03 * h).q(0, -0.11 * h, 0.17 * h, -0.03 * h).l(0.15 * h, 0.07 * h).z().fill('#1F2A44').ink(2);
  c.fillStyle = '#0E1524'; c.fillRect(-0.15 * h, 0.035 * h, 0.3 * h, 0.035 * h);
  new Pen(c, 15121).m(0.02 * h, 0.07 * h).q(0.2 * h, 0.06 * h, 0.25 * h, 0.115 * h).q(0.12 * h, 0.1 * h, 0.02 * h, 0.1 * h).z().fill('#0B0F1A').ink(1.6);
  c.fillStyle = '#D9B24A'; c.beginPath(); c.arc(0.02 * h, -0.01 * h, 0.024 * h, 0, Math.PI * 2); c.fill();
  c.restore();
}
/* the train from the side, its nose at x: silver, a blue stripe, LOCAL, and nobody's mark on it. o: sag (how far the
   riders have got with it, 0 to 1), wrist (one of them looks at his), cond ('bored', 'horn', 'go'), jolt */
const WINS = [[10, 88], [104, 182], [198, 270], [-84, -6], [-178, -100], [-272, -194]];
function train(c, nose, ta, o) {
  o = o || {};
  const sag = o.sag || 0;
  c.save(); c.translate(nose - 350 + (o.jolt || 0), 0);
  c.fillStyle = '#15151A'; c.fillRect(-760, 382, 1098, 24);
  for (const x of [-244, -180, -40, 36, 100, 240, 304]) { oval(c, x, 404, 15, 15, 15130 + x).fill('#2B2B31').ink(2); c.fillStyle = '#6A6E78'; c.beginPath(); c.arc(x, 404, 5, 0, Math.PI * 2); c.fill(); }
  const g = c.createLinearGradient(0, 150, 0, 386); g.addColorStop(0, '#E0E4EA'); g.addColorStop(1, '#A7AEB9');
  new Pen(c, 15139).m(306, 150).l(328, 150).l(334, 134).l(300, 134).z().fill('#8A8F99').ink(2);
  new Pen(c, 15140).m(-760, 150).l(330, 150).q(350, 150, 350, 172).l(350, 386).l(-760, 386).z().fill(g).ink(2.6);
  c.fillStyle = BLUE; c.fillRect(-760, 290, 1109, 24);
  c.strokeStyle = 'rgba(0,0,0,0.14)'; c.lineWidth = 1; c.beginPath(); for (let y = 326; y < 384; y += 9) { c.moveTo(-760, y); c.lineTo(349, y); } c.stroke();
  line(c, 281, 158, 281, 384, 1.6, 15141, 'rgba(0,0,0,0.4)');
  c.fillStyle = '#3A3D45'; c.fillRect(346, 364, 13, 22);
  new Pen(c, 15142).m(96, 156).l(190, 156).l(190, 188).l(96, 188).z().fill('#101014').ink(2);
  text(c, 'LOCAL', 143, 173, 26, { font: FONT.cond, weight: 800, col: AMBER });
  /* the riders */
  WINS.forEach(([x0, x1], i) => {
    const frame = () => new Pen(c, 15150 + i).m(x0 + 6, 196).l(x1 - 6, 196).q(x1, 196, x1, 202).l(x1, 264).q(x1, 270, x1 - 6, 270).l(x0 + 6, 270).q(x0, 270, x0, 264).l(x0, 202).q(x0, 196, x0 + 6, 196).z();
    frame().fill(LIT);
    c.save(); frame(); c.clip();
    const cx = (x0 + x1) / 2, p = { id: 21 + i, open: lerp(i % 3 ? 0.9 : 0.5, i % 3 ? 0.42 : 0.1, sag), mouth: sag > 0.5 ? 'frown' : 'flat', look: [0.3, 0.2], rot: sag * (i % 2 ? -0.06 : 0.13) };
    if (i === 1 && o.wrist > 0) { p.arms = { l: [0.1, -0.04, -0.02, -0.26 * o.wrist, true] }; p.look = [-0.5, -0.2]; p.brows = 'angry'; p.hold = { l: (cc, hx, hy, h) => { cc.fillStyle = INK; cc.fillRect(hx - h * 0.05, hy + h * 0.04, h * 0.1, h * 0.03); cc.fillStyle = '#D9B24A'; cc.beginPath(); cc.arc(hx, hy + h * 0.055, h * 0.03, 0, Math.PI * 2); cc.fill(); } }; }
    if (i === 2) { p.arms = { r: [0.05, -0.2, 0.02, -0.5, true] }; p.brows = 'worried'; }
    pin(c, cx + (i === 1 ? 6 : 0), 338 + sag * 9, 128, p);
    c.restore();
    frame().ink(2.4);
  });
  /* the cab */
  const cab = () => new Pen(c, 15160).m(296, 196).l(334, 196).q(340, 196, 340, 202).l(340, 262).l(290, 262).l(290, 202).q(290, 196, 296, 196).z();
  cab().fill(LIT); c.save(); cab(); c.clip();
  const horn = o.cond === 'horn', go = o.cond === 'go', cp = { id: 31, look: [1, 0.1], open: horn || go ? 1 : 0.5, brows: horn || go ? 'angry' : 'flat', mouth: go ? 'grit' : 'flat', rot: go ? 0.12 : 0 };
  if (horn) cp.arms = { r: [0.06, -0.2, 0.03, -0.46, true] };
  pin(c, 314, 332, 112, cp); condCap(c, 314, 332, 112, cp.rot);
  c.restore(); cab().ink(2.4);
  /* the lamp */
  oval(c, 345, 350, 8, 10, 15164).fill('#FFF3B8').ink(2);
  c.restore();
}
function beam(c, nose, a) {
  const g = c.createLinearGradient(nose, 0, nose + 330, 0); g.addColorStop(0, 'rgba(255,238,170,' + (0.34 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,238,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(nose, 342); c.lineTo(nose + 330, 286); c.lineTo(nose + 330, 456); c.lineTo(nose, 360); c.closePath(); c.fill();
}
/* what the PA says: a spiky bubble, its tail at (tx, ty) */
function squawk(c, x, y, w, h, lines, tx, ty, id, k) {
  c.save();
  if (k < 1 && !MOTION.calm) { const s = E.back(Math.max(0.01, k)); c.translate(tx, ty); c.scale(s, s); c.translate(-tx, -ty); }
  const n = 30, at = Math.atan2(ty - y, tx - x), p = new Pen(c, id);
  for (let i = 0; i < n; i++) {
    const q = (i / n) * Math.PI * 2, far = i % 2 ? 1 : 0.84, cs = Math.cos(q), sn = Math.sin(q);
    let px = x + Math.sign(cs) * Math.pow(Math.abs(cs), 0.62) * (w / 2) * far, py = y + Math.sign(sn) * Math.pow(Math.abs(sn), 0.62) * (h / 2) * far;
    if (Math.abs(((q - at + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < Math.PI / n) { px = tx; py = ty; }
    if (i) p.l(px, py); else p.m(px, py);
  }
  p.z().fill('#FFFDF6').ink(2.6);
  lines.forEach((s, i) => fit(c, s, x, y + (i - (lines.length - 1) / 2) * 30 + 1, 27, w * 0.72, { font: FONT.cond, weight: 800, col: INK }));
  c.restore();
}
function held(c, t, ta, f) {
  const calm = MOTION.calm, sag = E.io(seg(t, SAG, SAG + 0.5)), horn = t >= HORN, lurch = calm ? 0 : E.in2(seg(t, HORN + 0.2, CHASE)) * 230;
  const jolt = horn && !calm ? Math.sin((t - HORN) * 80) * 4 * (1 - seg(t, HORN, HORN + 0.2)) : 0;
  boil(0, 0); tunnel(c, [150, 420]);
  /* the signal that is holding it: red */
  line(c, 606, 396, 606, 262, 4, 15170, '#0E0F14');
  new Pen(c, 15171).m(594, 206).l(618, 206).l(618, 264).l(594, 264).z().fill('#0E0F14').ink(2);
  let g = c.createRadialGradient(606, 222, 2, 606, 222, 34); g.addColorStop(0, 'rgba(255,60,50,0.6)'); g.addColorStop(1, 'rgba(255,60,50,0)'); c.fillStyle = g; c.fillRect(566, 182, 80, 80);
  c.fillStyle = '#FF4A3E'; c.beginPath(); c.arc(606, 222, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1F3A26'; c.beginPath(); c.arc(606, 248, 7, 0, Math.PI * 2); c.fill();
  boil(f);
  beam(c, 350 + lurch, horn ? 1.5 : 1);
  heldBall(c, t, ta);
  train(c, 350 + lurch, ta, { sag, wrist: seg(t, WRIST, WRIST + 0.15), cond: horn ? 'horn' : 'bored', jolt });
  if (horn && t < HORN + 0.3) { c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = -0.7 + i * 0.35, r0 = 22 + seg(t, HORN, HORN + 0.3) * 16; c.beginPath(); c.moveTo(366 + Math.cos(q) * r0, 262 + Math.sin(q) * r0); c.lineTo(366 + Math.cos(q) * (r0 + 22), 262 + Math.sin(q) * (r0 + 22)); c.stroke(); } }
  if (t >= PA && t < PA_OFF) squawk(c, 478, 94, 316, 124, ['WE ARE BEING HELD', 'MOMENTARILY BY THE', 'BALL AHEAD OF US.'], 322, 132, 15180, seg(t, PA, PA + 0.14));
  const fl = flash(horn && t < HORN + 0.1 ? 0.5 * (1 - seg(t, HORN, HORN + 0.1)) : 0);
  if (fl > 0) { c.fillStyle = 'rgba(255,250,220,' + fl.toFixed(3) + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
}
function heldBall(c, t, ta) {
  const id = 15190, X = 506, y0 = BED - R, calm = MOTION.calm;
  if (t < THUD) {                                        /* out of the ceiling */
    const k = E.in2(seg(t, TRACKS, THUD)), y = lerp(-40, y0, k), [sx, sy] = squash(-0.7 * k);
    if (!calm) smear(c, 3, 0.3, (j) => lead(c, X, y - (1 - j) * 70, R, 0, { id }));
    lead(c, X, y, R, 0, { id, sx, sy }); return;
  }
  if (t < HORN) {                                        /* it looks back at the lamp; reads the bubble; looks at us */
    let look = [-1, 0.1], lids = 0.7;
    if (t >= PA + 0.25) { look = [-0.5, -1]; lids = 1; }
    if (t >= PA + 1.1) look = [0, 0.1];
    if (t >= PA + 1.48) { look = [-1, 0.1]; lids = 0.8; }
    if (t >= PA + 1.26 && t < PA + 1.34) lids = 0.05;
    const [sx, sy] = squash(land(t, THUD, 0.3));
    lead(c, X, y0, R, 0, { id, eyes: seg(t, THUD + 0.04, THUD + 0.16), look, lids, sx, sy });
    puff(c, X, BED - 4, 22, seg(t, THUD, THUD + 0.3), 15192, 5, '#6E675E');
    return;
  }
  if (t < RUN || calm) {                                 /* the horn: a take, in the air */
    const up = calm ? 34 : antic(t, HORN, RUN + 0.02) * 46;
    lead(c, X, y0 - up, R, 0, { id, eyes: 1, look: [-1, 0], wide: 1, sx: 0.92, sy: 1.1 }); return;
  }
  const k = E.in2(seg(t, RUN, RUN + 0.2)), x = lerp(X, 720, k);                      /* and gone */
  speed(c, x - R, y0, 120, R * 1.3, 6, 15194, 1, 0.9);
  smear(c, 3, 0.35, (j) => lead(c, x - (1 - j) * 70, y0, R, 0, { id }));
  lead(c, x, y0, R, 0, { id, eyes: 1, look: [1, 0], wide: 0.6, sx: 1.2, sy: 0.84 });
}
/* the chase: the wall going by. With Reduce motion it is a still: the second of two cuts */
function chase(c, t, ta, f) {
  const calm = MOTION.calm, k = calm ? 0.5 : seg(t, CHASE, WALL), id = 15190, y0 = BED - R;
  boil(0, 0);
  c.fillStyle = '#20222B'; c.fillRect(-20, -20, W + 40, 430);
  c.fillStyle = '#2A2D38'; c.fillRect(-20, 58, W + 40, 124);
  for (let i = 0; i < 3; i++) line(c, -20, 74 + i * 9, W + 20, 78 + i * 9, 1.6, 15100 + i, '#0E0F14');
  for (let i = 0; i < 5; i++) {
    const x = calm ? 60 + i * 170 : ((((i * 190 - t * 2100) % 950) + 950) % 950) - 170;
    if (calm) { oval(c, x, 115, 7, 9, 15104).fill('#FFE9A8').ink(1.6); continue; }
    const g = c.createLinearGradient(x, 0, x + 190, 0); g.addColorStop(0, 'rgba(255,233,168,0.95)'); g.addColorStop(1, 'rgba(255,233,168,0)'); c.fillStyle = g; c.fillRect(x, 108, 190, 13);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 60, -20, 90, 420);
  }
  c.fillStyle = '#35312D'; c.fillRect(-20, 396, W + 40, 110);
  line(c, -20, 396, W + 20, 396, 2, 15106);
  if (calm) for (let x = -30; x < W + 20; x += 46) new Pen(c, 15107).m(x, 400).l(x + 14, 400).l(x + 28, 444).l(x + 12, 444).z().fill('#27201B');
  else { c.strokeStyle = 'rgba(20,16,14,0.55)'; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const y = 410 + i * 9; c.beginPath(); c.moveTo(-20, y); c.lineTo(W + 20, y); c.stroke(); } }
  line(c, -20, 406, W + 20, 406, 5, 15108, '#14141A'); line(c, -20, 404, W + 20, 404, 3, 15109, '#8E949E');
  line(c, -20, 437, W + 20, 437, 6.5, 15110, '#14141A'); line(c, -20, 434, W + 20, 434, 4, 15111, '#AEB4BD');
  boil(f);
  const nose = lerp(96, 236, k), sh = shake(3);
  c.save(); if (sh) c.translate(Math.sin(ta * 80) * sh, Math.cos(ta * 60) * sh * 0.6);
  beam(c, nose, 1.6);
  train(c, nose, ta, { sag: 0.2, cond: 'go' });
  c.restore();
  const x = lerp(520, 452, k), hop = calm ? 8 : Math.abs(Math.sin(t * 26)) * 12;
  speed(c, x - R, y0 - hop, 110, R * 1.4, 7, 15194 + (calm ? 0 : f % 3), 1, 0.9);
  if (!calm) smear(c, 3, 0.3, (j) => lead(c, x - (1 - j) * 44, y0 - hop, R, 0, { id }));
  lead(c, x, y0 - hop, R, 0, { id, eyes: 1, look: [-1, -0.1], wide: 1, sx: 1.16, sy: 0.87 });
}

/* ================= the dead end: 5.64 to the end ================= */
const wp = (u, v) => [lerp(388, 660, u), lerp(lerp(96, 30, u), lerp(392, 480, u), v)];
const arch = (c, id) => new Pen(c, id).m(404, 397).l(404, 255).q(404, 158, 488, 152).q(574, 146, 572, 244).l(572, 451.5).z();
function endWall(c) {
  new Pen(c, 15200).m(388, 96).l(660, 30).l(660, 480).l(388, 392).z().fill('#7A5346');
  c.save(); c.strokeStyle = 'rgba(30,14,10,0.34)'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 1; i < 14; i++) {
    const v = i / 14, a = wp(0, v), b = wp(1, v); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
    for (let j = 0; j < 7; j++) { const u = (j + (i % 2) * 0.5) / 7, p = wp(u, v), q = wp(u, v + 1 / 14); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
  }
  c.stroke(); c.restore();
  const g = c.createLinearGradient(388, 0, 540, 0); g.addColorStop(0, 'rgba(8,6,10,0.42)'); g.addColorStop(1, 'rgba(8,6,10,0)');
  new Pen(c, 15201).m(388, 96).l(660, 30).l(660, 480).l(388, 392).z().fill(g).ink(3);
  /* the painted tunnel: a stone surround, the dark, the rails going away into it, a light at the far end */
  arch(c, 15204).ink(17, '#8E887C'); arch(c, 15205).ink(21, INK); arch(c, 15206).ink(15, '#9C968A');
  arch(c, 15207).fill(PAINT);
  c.save(); arch(c, 15208); c.clip();
  for (const r of [0.74, 0.52, 0.34, 0.2]) { c.save(); c.translate(VP[0], VP[1]); c.scale(r, r); c.translate(-VP[0], -VP[1] - 60); arch(c, 15209).ink(3 / r, '#262633'); c.restore(); }
  for (const k of [0.12, 0.26, 0.4, 0.54, 0.68, 0.8]) line(c, lerp(425, VP[0], k) - 3, lerp(404, VP[1], k), lerp(512, VP[0], k) + 3, lerp(432, VP[1], k), 5 * (1 - k) + 1, 15210, '#3A2E26');
  line(c, 425, 404, VP[0], VP[1], 2.6, 15211, '#8E949E'); line(c, 512, 432, VP[0], VP[1], 3.2, 15212, '#AEB4BD');
  const h = c.createRadialGradient(VP[0], VP[1] - 4, 1, VP[0], VP[1] - 4, 26); h.addColorStop(0, 'rgba(255,236,160,0.9)'); h.addColorStop(1, 'rgba(255,236,160,0)'); c.fillStyle = h; c.fillRect(VP[0] - 30, VP[1] - 34, 60, 60);
  c.restore();
  arch(c, 15213).ink(2.4);
  /* it is wet */
  c.fillStyle = PAINT; for (const [x, l] of [[410, 9], [448, 14], [530, 11], [566, 16]]) { const y = 392 + (x - 388) * 0.3235 + 4; c.fillRect(x, y - 2, 3.5, l); c.beginPath(); c.arc(x + 1.7, y + l - 2, 2.6, 0, Math.PI * 2); c.fill(); }
}
function painterCap(c, x, y, h, rot, lift) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.translate(0, -h - (lift || 0));
  new Pen(c, 15220).m(-0.15 * h, 0.07 * h).q(-0.18 * h, -0.08 * h, 0, -0.1 * h).q(0.18 * h, -0.08 * h, 0.15 * h, 0.07 * h).z().fill('#F4F1E8').ink(2);
  new Pen(c, 15221).m(0.03 * h, 0.07 * h).q(0.2 * h, 0.05 * h, 0.26 * h, 0.11 * h).q(0.14 * h, 0.105 * h, 0.03 * h, 0.1 * h).z().fill('#DDD8CA').ink(1.6);
  c.fillStyle = PAINT; c.beginPath(); c.arc(-0.06 * h, 0.01 * h, 0.014 * h, 0, Math.PI * 2); c.arc(0.05 * h, -0.03 * h, 0.01 * h, 0, Math.PI * 2); c.fill();
  c.restore();
}
function deadEnd(c, t, ta, f) {
  const calm = MOTION.calm, id = 15190, y0 = BED - R, MH = 138, LEGS = 0.1, MY = 428;
  const hit = t >= HIT, fold = E.out2(seg(t, HIT, FOLDED)), rum = shake(t >= LIGHT && !hit ? seg(t, LIGHT, ARRIVE) * 2.2 : hit && t < HIT + 0.3 ? (1 - seg(t, HIT, HIT + 0.3)) * 9 : 0);
  if (rum) c.translate(Math.sin(ta * 90) * rum, Math.cos(ta * 70) * rum * 0.7);
  boil(0, 0); tunnel(c, [150]); endWall(c);
  /* the can */
  if (t < ARRIVE) { new Pen(c, 15230).m(262, 404).l(290, 404).l(288, 436).l(264, 436).z().fill('#B9BEC6').ink(2); oval(c, 276, 404, 14, 4.5, 15231).fill(PAINT).ink(1.6); c.fillStyle = PAINT; c.fillRect(282, 406, 3.5, 14); }
  boil(f);
  /* the lamp that is coming */
  const lit = t >= LIGHT && !hit ? E.out2(seg(t, LIGHT, LIGHT + 0.2)) * lerp(0.45, 1, seg(t, LIGHT, ARRIVE)) : 0;
  if (lit > 0) { const g = c.createLinearGradient(0, 0, 640, 0); g.addColorStop(0, 'rgba(255,240,175,' + (0.5 * lit).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,240,175,' + (0.14 * lit).toFixed(3) + ')'); c.fillStyle = g; c.beginPath(); c.moveTo(-20, 340); c.lineTo(660, 150); c.lineTo(660, 480); c.lineTo(-20, 430); c.closePath(); c.fill(); }
  /* the ball: in from the left, into the painting, and away down it */
  if (t >= ZOOM && t < IN) {
    const x = lerp(-60, 432, seg(t, ZOOM, IN));
    speed(c, x - R, y0, 130, R * 1.3, 6, 15240, 1, 0.9);
    if (!calm) smear(c, 4, 0.35, (j) => ball(c, x - (1 - j) * 90, y0, R, (x - (1 - j) * 90) / R, id));
    ball(c, x, y0, R, x / R, id);
  } else if (t >= IN && t < AWAY + 0.04) {
    const k = E.out2(seg(t, IN, AWAY)), s = lerp(1, 0.04, k);
    c.save(); arch(c, 15242); c.clip();
    ball(c, lerp(432, VP[0], k), lerp(y0, VP[1] - 4, k), R * s, k * 9, id);
    c.fillStyle = 'rgba(12,12,18,' + (0.55 * k).toFixed(3) + ')'; c.beginPath(); c.arc(lerp(432, VP[0], k), lerp(y0, VP[1] - 4, k), R * s + 1, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  if (!hit) murray(c, t, ta, MH, LEGS, MY);
  /* the train: in, and up against the wall like an accordion */
  if (t >= ARRIVE) {
    const nose = hit ? 404 : lerp(-90, 404, calm ? 1 : seg(t, ARRIVE, HIT)), xf = lerp(404, 262, fold);
    if (!hit && !calm) { beam(c, nose, 1.6); smear(c, 3, 0.3, (j) => train(c, nose - (1 - j) * 110, ta, { sag: 1, cond: 'go' })); }
    c.save(); c.beginPath(); c.rect(-40, 0, xf + 40, H); c.clip();
    train(c, nose + fold * 240, ta, { sag: 1, cond: 'go' });
    c.restore();
    if (hit) pleats(c, xf, fold);
    puff(c, 396, 380, 70, seg(t, HIT, HIT + 0.5), 15250, 11, DUSTC); puff(c, 330, 170, 50, seg(t, HIT + 0.05, HIT + 0.5), 15251, 8, DUSTC);
    if (t >= HIT + 0.1) {
      /* his arm, and his sign, out of the top of it */
      const k = calm ? 1 : E.back(seg(t, HIT + 0.1, HIT + 0.26));
      curve(c, 392, 168, 384, 146, 390, 168 - 44 * k, 5, 15254);
      new Pen(c, 15255).m(390, 168 - 44 * k).l(378, 168 - 70 * k).l(396, 168 - 86 * k).l(386, 168 - 104 * k).ink(5, COL.stake); new Pen(c, 15256).m(390, 168 - 44 * k).l(378, 168 - 70 * k).l(396, 168 - 86 * k).l(386, 168 - 104 * k).ink(2, '#5A3A1C');
      oval(c, 390, 168 - 44 * k, 7, 6.5, 15257).fill(COL.glove).ink(1.8);
      c.save(); c.translate(352, 168 - 118 * k); c.rotate(-0.2); c.scale(k, k);
      new Pen(c, 15258).m(-78, -24).l(-6, -30).l(8, -18).l(78, -26).l(74, 22).l(6, 30).l(-8, 18).l(-76, 26).z().fill(COL.board).ink(2.4);
      line(c, -6, -30, -8, 18, 1.4, 15259, 'rgba(0,0,0,0.4)'); line(c, 8, -18, 6, 30, 1.4, 15260, 'rgba(0,0,0,0.4)');
      fit(c, 'LOCAL 10.', 0, 1, 30, 130, { font: FONT.hand, weight: 700, col: INK });
      c.restore();
    }
    if (t >= FOLDED) for (let i = 0; i < 4; i++) { const q = (calm ? 0 : ta * 5) + i * 1.57; star(c, 300 + Math.cos(q) * 46, 118 + Math.sin(q) * 13, 9, q, 15262 + i, '#FFD84A'); }
  }
  /* the notice */
  if (t >= NOTICE) {
    const k = cut(E.out2(seg(t, NOTICE, NOTICE + 0.16))), x = 512, top = 104, hgt = 150;
    c.save(); c.beginPath(); c.rect(x - 112, top - 8, 224, hgt * k + 8); c.clip();
    label(c, x, top + hgt / 2, ['THIS TUNNEL IS', 'RUNNING AS', 'A WALL.'], { w: 204, size: 26, head: 'SERVICE CHANGE', id: 15270 });
    c.restore();
    for (const s of [-1, 1]) { c.save(); c.translate(x + s * 88, top + 2); c.rotate(s * 0.5); c.fillStyle = 'rgba(235,225,180,0.85)'; c.fillRect(-13, -6, 26, 12); c.restore(); }
    if (k < 1) new Pen(c, 15272).m(x - 106, top + hgt * k - 7).l(x + 106, top + hgt * k - 7).l(x + 106, top + hgt * k + 7).l(x - 106, top + hgt * k + 7).z().fill('#DDD5BE').ink(2);
  }
}
/* what is left of the front of it: n folds between xf and the wall */
function pleats(c, xf, k) {
  const n = 7, w = (404 - xf) / n;
  for (let i = 0; i < n; i++) {
    const xa = xf + i * w, xb = xa + w, odd = i % 2, ta = 150 + (odd ? -16 : 8) * k, tb = 150 + (odd ? 8 : -16) * k;
    new Pen(c, 15280 + i).m(xa, ta).l(xb, tb).l(xb, 386).l(xa, 386).z().fill(odd ? STEEL : STEEL_DK).ink(2.2);
    new Pen(c, 15290 + i).m(xa, 302 + (odd ? -7 : 7) * k).l(xb, 302 + (odd ? 7 : -7) * k).ink(22, BLUE);
    c.fillStyle = odd ? LIT : '#BDB790'; c.fillRect(xa + 3, 206 + (odd ? -8 : 4) * k, Math.max(0, w - 6), 46);
  }
  c.fillStyle = '#15151A'; c.fillRect(xf - 4, 382, 404 - xf + 4, 24);
}
/* Murray: the last stroke, a step back, arms folded; the take; two knocks; the lamp; the sign */
function murray(c, t, ta, h, legs, y) {
  const calm = MOTION.calm, yb = y - legs * h;
  let x = 366, o = { id: 5, legs, brows: 'angry', mouth: 'flat', look: [1, -0.1] }, capLift = 0, board = 0;
  if (t < BACK) { const k = seg(t, WALL + 0.04, BACK - 0.02); o.arms = { r: [0.12, -0.06, 0.2, lerp(-0.2, 0, k), true] }; o.hold = { r: brush }; }
  else if (t < AWAY) {
    x = lerp(366, 334, E.io(seg(t, BACK, BACK + 0.12))); if (t < BACK + 0.12 && !calm) o.run = (t - BACK) * 50;
    o.arms = { l: [0.08, 0.12, -0.25, 0.1, true], r: [0.08, 0.12, -0.25, 0.13, true] }; o.mouth = 'smile';
    if (t >= ZOOM) { o.rot = -0.1 * antic(t, ZOOM + 0.04, AWAY); capLift = calm ? 0 : antic(t, ZOOM + 0.06, AWAY) * 22; o.look = [1, 0]; }
  } else if (t < KNOCK1 - 0.16) { x = 334; o.take = calm ? 1 : antic(t, AWAY, KNOCK1 - 0.16) > 0.1 ? 1 : 0; o.arms = { l: [0.14, 0.02, 0.22, -0.12, true], r: [0.14, 0.02, 0.22, -0.12, true] }; }
  else if (t < LIGHT) {
    x = lerp(334, 372, E.io(seg(t, KNOCK1 - 0.16, KNOCK1 - 0.04))); if (t < KNOCK1 - 0.04 && !calm) o.run = (t - KNOCK1) * 50;
    const kn = Math.max(antic(t, KNOCK1 - 0.05, KNOCK1 + 0.09), antic(t, KNOCK2 - 0.05, KNOCK2 + 0.09));
    o.brows = 'worried'; o.look = [1, -0.1];
    if (t < KNOCK2 + 0.1) o.arms = { r: [0.1, -0.04, 0.1 + 0.14 * kn, -0.06, true] };
    else { o.arms = { r: [0.12, -0.02, 0.06, -0.2, true] }; o.hold = { r: (cc, hx, hy, hh) => { cc.fillStyle = PAINT; cc.beginPath(); cc.arc(hx + hh * 0.02, hy, hh * 0.04, 0, Math.PI * 2); cc.fill(); } }; o.look = [0.8, -0.5]; o.mouth = 'o'; }
    for (const [tk, i] of [[KNOCK1, 0], [KNOCK2, 1]]) if (t >= tk && t < tk + 0.12) for (let j = 0; j < 4; j++) { const q = -2.5 + j * 0.55; line(c, 416 + Math.cos(q) * 10, yb - 0.48 * h + Math.sin(q) * 10, 416 + Math.cos(q) * 30, yb - 0.48 * h + Math.sin(q) * 30, 3.2, 15300 + j + i * 4, '#F4F1E8'); }
  } else {
    x = 372; o.look = [-1, 0]; o.brows = 'worried'; o.mouth = t >= SIGN ? 'grit' : 'o';
    if (t >= SIGN) { board = calm ? 1 : E.back(seg(t, SIGN, SIGN + 0.14)); o.arms = { l: [0.1, -0.12, 0.16, -0.3, true], r: [0.08, 0.12, 0.02, 0.26, true] }; if (!calm) x += Math.sin(ta * 60) * 1.2; }
  }
  if (board > 0) sign(c, 258, 196, 244, 88, ["I'D LIKE TO SPEAK", 'TO LOCAL 10.'], { id: 15310, hx: x - 0.33 * h, hy: yb - 0.73 * h, size: 33, scale: board });
  pin(c, x, y, h, o);
  painterCap(c, x, yb, h, o.rot, capLift);
}
function brush(c, hx, hy, h) {
  c.save(); c.translate(hx, hy); c.rotate(0.9); c.scale(1.7, 1.7);
  c.fillStyle = COL.stake; c.fillRect(-0.012 * h, -0.02 * h, 0.024 * h, 0.14 * h);
  c.fillStyle = '#B9BEC6'; c.fillRect(-0.03 * h, -0.05 * h, 0.06 * h, 0.035 * h);
  c.fillStyle = PAINT; c.fillRect(-0.03 * h, -0.11 * h, 0.06 * h, 0.065 * h);
  c.restore();
}
