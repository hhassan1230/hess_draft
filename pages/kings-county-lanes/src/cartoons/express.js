/* ---------- No. 34 · Express (the strike pool) ----------
   The pins on a subway platform, reading the paper. One by one they lower it and lean out over the edge to look down
   the tunnel, the way everybody does. Big Vic does a take. The ball comes through on the express. The papers hang in
   the air for a beat, then drop. The pins are stuck across the front of the ball like bugs on a windshield. The
   platform's loudspeaker has something to say about it. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, speed, shake, MOTION } from './kit.js';

const PL = 322;                                        /* the platform's top */
const RIDERS = [[148, 1, { cap: true }], [214, 4, { lashes: true }], [276, 9, { tag: '$4.99' }], [338, 5, { brows: 'angry' }], [400, 6, { brows: 'worried' }], [462, 2, {}], [524, 10, { brows: 'angry' }], [586, 7, { brows: 'angry' }]];
const LOOK = 0.62, TAKE = 1.5, PASS = 1.86, GONE = 2.14, DROP = 2.62, BUGS = 3.0, PA = 4.05;
const HEADS = ['PINS STAND FIRM', 'GUTTER CRISIS', 'RENT: WHY', 'LOCAL 10 SAYS NO', 'BALL SEEN IN BKLYN', 'OIL PRICES', 'METS LOSE', 'SPLIT DECISION'];

export const EXPRESS = {
  id: 'express', no: 34, title: 'Express', pool: 'strike', len: 5.6,
  cues: [[0, 'rumble', 1.7], [0.7, 'rustle', 0.6], [TAKE, 'take'], [PASS - 0.12, 'train', 0.7], [GONE + 0.1, 'blink'], [DROP, 'flutter', 0.5], [BUGS, 'whoosh'], [PA, 'pa', 1.3]],
  draw(c, t) {
    if (t >= BUGS && t < PA) return windshield(c, t);
    const ta = twos(t);
    const sh = shake(t >= PASS && t < PASS + 0.3 ? (1 - seg(t, PASS, PASS + 0.3)) * 6 : 0);
    c.save(); if (sh) c.translate(Math.sin(ta * 80) * sh, Math.cos(ta * 70) * sh * 0.6);
    boil(0, 0); station(c, t);
    boil(Math.floor(t * 12));
    if (t < PA) riders(c, t, ta); else litter(c);
    if (t >= PASS - 0.06 && t < GONE) theTrain(c, t, ta);
    if (t >= PA) speaker(c, t);
    c.restore();
  },
};

/* the station: tiles, the name band in mosaic, green columns, the yellow edge, the tracks */
function station(c, t) {
  c.fillStyle = '#E9E2CF'; c.fillRect(-20, -20, W + 40, PL + 20);
  c.strokeStyle = 'rgba(150,140,120,0.35)'; c.lineWidth = 1;
  for (let y = 12; y < PL; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let y = 12, r = 0; y < PL; y += 18, r++) for (let x = (r % 2) * 18; x < W; x += 36) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 18); c.stroke(); }
  /* the name, in a maroon band with a mosaic border: the third joke */
  c.fillStyle = '#6E2430'; c.fillRect(-20, 86, W + 40, 64);
  c.fillStyle = '#C9A76A'; for (let x = 0; x < W; x += 12) { c.fillRect(x, 88, 6, 5); c.fillRect(x + 6, 143, 6, 5); }
  new Pen(c, 7501).m(150, 96).l(490, 96).l(490, 140).l(150, 140).z().fill('#F2EAD6').ink(2.2);
  text(c, 'BOWLING GREEN', 320, 120, 34, { font: FONT.display, weight: 800, col: '#1F2A44' });
  /* columns */
  for (const x of [62, 578]) {
    new Pen(c, 7510 + x).m(x - 13, -20).l(x + 13, -20).l(x + 13, PL).l(x - 13, PL).z().fill('#22402F').ink(2.4);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x - 9, -20, 4, PL + 20);
    for (let y = 30; y < PL; y += 46) { c.fillStyle = '#152A1F'; c.beginPath(); c.arc(x, y, 2, 0, Math.PI * 2); c.fill(); }
  }
  /* the platform, its yellow edge, its face; the track bed below */
  c.fillStyle = '#9A958C'; c.fillRect(-20, PL, W + 40, 22);
  c.fillStyle = '#E8C23A'; c.fillRect(-20, PL + 14, W + 40, 10);
  c.fillStyle = '#B79A2A'; for (let x = 4; x < W; x += 10) { c.beginPath(); c.arc(x, PL + 19, 1.6, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#4A4640'; c.fillRect(-20, PL + 24, W + 40, 44);
  line(c, -20, PL + 24, W + 20, PL + 24, 2.4, 7520);
  c.fillStyle = '#17130F'; c.fillRect(-20, PL + 68, W + 40, H);
  c.fillStyle = '#5C5A57'; c.fillRect(-20, PL + 112, W + 40, 6); c.fillRect(-20, PL + 136, W + 40, 6);
  c.fillStyle = '#2A241E'; for (let x = -10; x < W; x += 34) c.fillRect(x, PL + 106, 18, 44);
  line(c, -20, PL + 68, W + 20, PL + 68, 2.4, 7521);
  /* a light in the tunnel, getting bigger */
  if (t > 0.9 && t < PASS) { const k = E.in2(seg(t, 0.9, PASS)); c.save(); c.globalAlpha = 0.25 + 0.6 * k; const g = c.createRadialGradient(0, PL + 70, 2, 0, PL + 70, 40 + k * 160); g.addColorStop(0, 'rgba(255,250,215,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(-20, PL - 140, 260, 300); c.restore(); }
}
/* the riders: reading; lowering the paper and leaning out to look down the tunnel; Vic's take; gone, the papers
   hanging where they were, then falling */
function riders(c, t, ta) {
  RIDERS.forEach(([x, n, o], i) => {
    const h = n === 1 ? 104 : 92, look = seg(t, LOOK + i * 0.07, LOOK + i * 0.07 + 0.2), lean = E.out2(look);
    const py = PL - h * 0.86;                              /* where a paper is held, over the face */
    if (t < GONE) {
      const oo = Object.assign({ id: 60 + n, legs: 0.1, brows: 'flat', mouth: 'flat', look: [-1, 0.2] }, o);
      oo.rot = -0.28 * lean;
      if (n === 1 && t >= TAKE) { oo.take = E.back(seg(t, TAKE, TAKE + 0.14)) * 0.9; oo.look = [-1, 0]; }
      else if (lean > 0.5) { oo.brows = oo.brows === 'angry' ? 'angry' : 'up'; oo.mouth = 'o'; }
      oo.arms = lean < 0.5 ? { l: [0.04, -0.1, -0.02, -0.4, true], r: [0.04, -0.1, -0.02, -0.4, true] } : { l: [0.06, 0.04, 0.1, 0.18, true], r: [0.08, -0.02, 0.18, 0.06, true] };
      pin(c, x, PL, h, oo);
      if (lean < 0.5) paper(c, x, py - 6, 1, 7600 + i, HEADS[i], 0);
      else paper(c, x + 18, PL - h * 0.5, 0.75, 7600 + i, HEADS[i], -0.5);
    } else if (t < DROP + 0.5) {
      /* the papers stay where they were for a beat; then they go down, swaying */
      const k = seg(t, DROP, DROP + 0.5), sway = MOTION.calm ? 0 : Math.sin((t - DROP) * 14 + i) * 10 * k;
      paper(c, x + 18 + sway, lerp(PL - h * 0.5, PL - 8, E.in2(k)), 0.75, 7600 + i, HEADS[i], lerp(-0.5, 1.45, k));
    } else paper(c, x + 18, PL - 8, 0.75, 7600 + i, HEADS[i], 1.5);
  });
}
function paper(c, x, y, s, id, head, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  new Pen(c, id).m(-30, -22).l(30, -24).l(31, 22).l(-29, 24).z().fill('#F1EDE2').ink(2);
  line(c, 0, -22, 0, 23, 1, id + 1, '#B7B0A0');
  text(c, 'THE DAILY PIN', -15, -14, 6, { font: FONT.display, weight: 900, col: INK });
  text(c, head, -15, -4, 5, { font: FONT.cond, weight: 800, col: INK });
  c.fillStyle = 'rgba(40,40,40,0.35)'; for (let i = 0; i < 5; i++) { c.fillRect(-27, 3 + i * 3.6, 24, 1.4); c.fillRect(3, -18 + i * 3.6, 24, 1.4); }
  c.fillStyle = 'rgba(40,40,40,0.25)'; c.fillRect(3, 2, 24, 16);
  c.restore();
}
/* the express: the ball, as big as the tunnel, and gone */
function theTrain(c, t, ta) {
  const k = seg(t, PASS - 0.06, GONE), r = 168, x = lerp(-r - 40, W + r + 60, k), y = PL + 60;
  speed(c, x - r * 0.5, y - 20, 260, r * 1.6, 12, 7700 + Math.floor(ta * 12) % 3, 1, 0.8);
  ball(c, x, y, r, -k * 9, 7701);
  c.save(); c.globalAlpha = 0.9; const g = c.createRadialGradient(x + r * 0.86, y - r * 0.1, 4, x + r * 0.86, y - r * 0.1, 70); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(x + r * 0.5, y - r * 0.6, 160, 140); c.restore();
}
function litter(c) { RIDERS.forEach(([x, n], i) => paper(c, x + 18, PL - 8, 0.75, 7600 + i, HEADS[i], 1.5)); }
/* the ball coming at us down the tunnel, the pins splayed across its face, the papers still flapping */
function windshield(c, t) {
  const ta = twos(t);
  boil(0, 0);
  c.fillStyle = '#0D0B0A'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) {
    const k = ((ta * 2.2 + i / 9) % 1), a = (i / 9) * Math.PI * 2 + 0.3, d = 60 + E.in2(k) * 520;
    c.save(); c.globalAlpha = MOTION.calm ? 0.25 : 0.2 + 0.6 * k; line(c, 320 + Math.cos(a) * d, 250 + Math.sin(a) * d * 0.8, 320 + Math.cos(a) * (d + 40 + k * 90), 250 + Math.sin(a) * (d + 40 + k * 90) * 0.8, 4, 7710 + i, '#FFE7A8'); c.restore();
  }
  boil(Math.floor(t * 12));
  const r = 196, cx = 320 + (MOTION.calm ? 0 : Math.sin(t * 13) * 3), cy = 252;
  ball(c, cx, cy, r, 0.2, 7720);
  /* the pins, flattened on the front: each splayed at its own angle, arms and legs out */
  const SPLAT = [[-120, -70, -0.5, 4], [-40, -118, 0.15, 9], [60, -96, 0.6, 5], [130, -20, 1.2, 10], [-138, 40, -1.1, 2], [-50, 6, -0.2, 1], [40, 60, 0.35, 6], [118, 96, 0.9, 7]];
  SPLAT.forEach(([dx, dy, rot, n], i) => {
    const o = { id: 80 + n, rot, sx: 1.2, sy: 0.84, legs: 0.16, take: 0.35, brows: 'up', arms: { l: [0.2, -0.2, 0.4, -0.38, true], r: [0.2, -0.2, 0.4, -0.38, true] } };
    if (n === 1) o.cap = true; if (n === 9) o.tag = '$4.99';
    pin(c, cx + dx, cy + dy + 52, 78, o);
  });
  /* one paper still held, flapping */
  const f = MOTION.calm ? 0 : Math.sin(t * 40) * 0.3;
  paper(c, cx + 165, cy - 120, 1.1, 7730, 'BALL SEEN IN BKLYN', 0.4 + f);
}
/* the loudspeaker on the column, and what it says */
function speaker(c, t) {
  const x = 578, y = 196;
  new Pen(c, 7740).m(x - 12, y - 12).l(x - 40, y - 26).l(x - 40, y + 26).l(x - 12, y + 12).z().fill('#7C7F86').ink(2.4);
  oval(c, x - 40, y, 6, 26, 7741).fill('#5A5D64').ink(2.2);
  if (t < PA + 0.12) return;
  const k = MOTION.calm ? 1 : E.back(seg(t, PA + 0.12, PA + 0.3));
  c.save(); c.translate(x - 60, y); c.scale(k, k); c.translate(-(x - 60), -y);
  const p = new Pen(c, 7742), cx = 340, cy = 214, n = 22;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = i % 2 ? 0.86 : 1; const px = cx + Math.cos(a) * 160 * rr, py = cy + Math.sin(a) * 74 * rr; if (i === 0) p.m(px, py); else p.l(px, py); }
  p.z().fill('#FFF7DE').ink(2.6);
  new Pen(c, 7743).m(x - 46, y - 4).l(cx + 132, cy - 22).l(cx + 140, cy + 2).z().fill('#FFF7DE').ink(2.2);
  text(c, 'THIS WAS AN', cx, cy - 20, 26, { font: FONT.cond, weight: 800, col: INK });
  text(c, '[UNINTELLIGIBLE]', cx, cy + 8, 26, { font: FONT.cond, weight: 800, col: '#B8262F' });
  text(c, 'TRAIN.', cx, cy + 36, 26, { font: FONT.cond, weight: 800, col: INK });
  c.restore();
}
