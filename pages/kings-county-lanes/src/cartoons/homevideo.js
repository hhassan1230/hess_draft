/* ---------- No. 137 · Home Video (the spare pool, reel two) ----------
   The machine's SPARE!, then the tape changes to camcorder footage with the date blinking in the corner and a laugh
   track. The second ball takes the pins left; one goes off the back curtain, comes back, lands on its feet, takes a
   bow, and the sweep takes it. A host in a cardigan wipes away tears. Card: THE WINNER GETS $10,000. THE PINS GET
   SWEPT. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, speed, puff, stay, MOTION } from './kit.js';
import { DY, PIN_H, BALL_R, at, deckSet } from './sets.js';
import { factory } from './factory.js';

const SWITCH = 1.1, TAPE = SWITCH + 0.28, HIT = 1.66, WALL = 2.02, LAND = 2.56, SWEEP = 3.12, HOST = 3.62, CARD = 4.7;
const LEAVE = [[2, 267, -0.5, { brows: 'up' }], [4, 329, -1, { lashes: true }], [9, 391, 0.5, { tag: '$4.99' }]];

export const HOMEVIDEO = {
  id: 'homevideo', no: 137, title: 'Home Video', pool: 'spare', len: 6.3,
  cues: [[0, 'factory'], [SWITCH, 'tape', 0.3], [TAPE + 0.05, 'rumble', 0.3], [HIT, 'crash'], [HIT + 0.08, 'laugh', 0.8], [WALL, 'boing'], [LAND, 'squeak'], [LAND + 0.1, 'laugh', 0.7], [SWEEP, 'clank'], [SWEEP + 0.3, 'laugh', 1.0], [HOST, 'applause', 0.8], [HOST + 0.2, 'laugh', 0.9], [CARD, 'kaching']],
  draw(c, t) {
    if (t < SWITCH) { factory(c, t, { word: 'SPARE!', ball: true, ballX: 470, ballY: 336, ballR: 46 }); return; }
    if (t < TAPE) { factory(c, SWITCH, { word: 'SPARE!', ball: true, ballX: 470, ballY: 336, ballR: 46 }); tracking(c, seg(t, SWITCH, TAPE)); return; }
    if (t < HOST) { footage(c, t); camcorder(c, t); return; }
    if (t < CARD) { host(c, t); return; }
    blueScreen(c, t);
  },
};

/* the tape changing: tracking bars rolling down, the colour slipping */
function tracking(c, k) {
  if (MOTION.calm) { c.fillStyle = 'rgba(10,20,90,' + k + ')'; c.fillRect(0, 0, W, H); return; }
  for (let i = 0; i < 5; i++) { const y = ((k * 1.6 + i * 0.23) % 1) * H; c.fillStyle = 'rgba(230,230,240,' + (0.35 + 0.4 * rnd(i, Math.floor(k * 20), 7801)) + ')'; c.fillRect(0, y, W, 4 + rnd(i, 7802, 1) * 14); }
  c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(0,80,255,' + 0.35 * k + ')'; c.fillRect(0, 0, W, H); c.restore();
}
/* the footage: the deck, the ball, the pins, the sweep, shot from the bleachers on a camcorder */
function footage(c, t) {
  const ta = twos(t), drift = stay(1);
  c.save(); c.translate(W / 2, H / 2); c.scale(1.28, 1.28);
  c.translate(-300 + Math.sin(t * 1.7) * 6 * drift, -268 + Math.cos(t * 2.3) * 4 * drift);
  boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
  LEAVE.forEach(([n, rx, d, o], i) => {
    const [x0, y0, k] = at(rx, d), h = PIN_H * k * 0.94, hitAt = HIT + i * 0.06;
    if (t < hitAt) { pin(c, x0, y0, h, Object.assign({ id: 90 + n, look: [-0.8, 0.1], brows: t > HIT - 0.3 ? 'up' : 'flat', mouth: t > HIT - 0.3 ? 'o' : 'flat' }, o)); return; }
    if (n !== 9) {
      /* off and away, spinning, out of the top of the picture */
      const u = t - hitAt; const x = x0 + u * (n === 2 ? 260 : 340), y = y0 - u * 1500 + u * u * 900;
      if (u < 0.9) pin(c, x, y, h, Object.assign({ id: 90 + n, rot: u * (n === 2 ? 14 : -16), take: 0.4, legs: 0.12, run: u * 40 }, o));
      return;
    }
    gary(c, t, ta, x0, y0, h, hitAt);
  });
  if (t < HIT + 0.5) { const k = seg(t, TAPE, HIT + 0.5), x = lerp(-40, 640, k); speed(c, x - BALL_R, DY - BALL_R, 80, BALL_R * 1.2, 5, 7810, 1, 0.7); ball(c, x, DY - BALL_R, BALL_R, k * 18, 7811); }
  if (t >= HIT && t < HIT + 0.3) puff(c, 300, DY - 30, 50, seg(t, HIT, HIT + 0.3), 7812, 8);
  sweepBar(c, t);
  c.restore();
}
/* Gary: back into the curtain, off it, back on his feet in the middle of the deck, a bow; then the sweep */
function gary(c, t, ta, x0, y0, h, hitAt) {
  const o = { id: 99, tag: '$4.99', legs: 0.12 };
  let x, y, rot = 0;
  if (t < WALL) { const k = seg(t, hitAt, WALL); x = lerp(x0, 548, E.out2(k)); y = lerp(y0, 250, k) - Math.sin(k * Math.PI) * 60; rot = k * 5; o.take = 0.5; o.run = t * 40; }
  else if (t < LAND) {
    const k = seg(t, WALL, LAND), sq = t < WALL + 0.06 ? 0.6 : 1;
    x = lerp(548, 318, k); y = lerp(250, DY, E.in2(k)) - Math.sin(k * Math.PI) * 120; rot = (1 - k) * -7; o.sx = 1 / sq; o.sy = sq; o.brows = 'up'; o.mouth = 'open'; o.run = t * 30;
  } else {
    x = 318 + (t >= SWEEP + 0.1 ? (sweepX(t) - 230) : 0); y = DY;
    const land = seg(t, LAND, LAND + 0.12), bow = seg(t, LAND + 0.3, LAND + 0.55) * (1 - seg(t, SWEEP - 0.1, SWEEP));
    o.sy = t < LAND + 0.12 ? lerp(0.7, 1, E.elastic(land)) : 1; o.sx = 1 / o.sy;
    rot = bow * 0.5; o.mouth = 'smile'; o.brows = 'up'; o.look = [-0.4, 0.4];
    o.arms = bow > 0 ? { l: [0.1, 0.04, 0.22, 0.12, true], r: [0.1, -0.24, 0.2, -0.46, true] } : { l: [0.14, -0.2, 0.26, -0.44, true], r: [0.14, -0.2, 0.26, -0.44, true] };
    if (t >= SWEEP) { rot = 0.2; o.take = E.back(seg(t, SWEEP, SWEEP + 0.12)) * 0.6; o.arms = null; }
    if (x > 470) { const f = seg(x, 470, 520); y = DY + E.in2(f) * 200; rot = 0.2 + f * 1.4; }
  }
  if (y < 640) pin(c, x, y, h, o);
  if (t >= WALL && t < WALL + 0.18) puff(c, 560, 250, 34, seg(t, WALL, WALL + 0.18), 7820, 6);
}
const sweepX = (t) => lerp(230, 560, E.io(seg(t, SWEEP + 0.1, SWEEP + 0.55)));
/* the machine's sweep: down at the front of the deck, then back to the pit with everything in front of it */
function sweepBar(c, t) {
  if (t < SWEEP - 0.25) return;
  const down = E.in2(seg(t, SWEEP - 0.25, SWEEP)), x = t < SWEEP + 0.1 ? 230 : sweepX(t), y = lerp(40, DY - 6, down);
  if (t > SWEEP + 0.8) return;
  line(c, x + 4, -120, x + 4, y - 64, 4, 7830, '#5E6470');
  new Pen(c, 7831).m(x - 6, y - 70).l(x + 12, y - 70).l(x + 12, y).l(x - 6, y).z().fill('#2A2730').ink(2.4);
  c.fillStyle = COL.honey; c.fillRect(x - 6, y - 70, 18, 6);
}
/* the camcorder's own marks: PLAY, the date, the clock, the softness */
function camcorder(c, t) {
  c.save();
  c.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  if (!MOTION.calm && rnd(Math.floor(t * 12), 7840, 1) > 0.8) { const y = rnd(Math.floor(t * 12), 7841, 1) * H; c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, y, W, 3); }
  const font = '700 26px ' + FONT.cond;
  c.font = font; c.textBaseline = 'top'; c.textAlign = 'left';
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText('PLAY ▶', 32, 30); c.fillStyle = '#F4F4F4'; c.fillText('PLAY ▶', 30, 28);
  c.textAlign = 'left'; c.textBaseline = 'bottom';
  const blink = Math.floor(t * 2) % 2 === 0 || MOTION.calm;
  if (blink) { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText('OCT 31 1994', 32, H - 54); c.fillStyle = '#FFB347'; c.fillText('OCT 31 1994', 30, H - 56); }
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText('PM 9:47', 32, H - 24); c.fillStyle = '#FFB347'; c.fillText('PM 9:47', 30, H - 26);
  c.restore();
}
/* the host, in a cardigan, on a set made of shapes, laughing until he cries */
function host(c, t) {
  const ta = twos(t);
  boil(0, 0);
  c.fillStyle = '#2FB3B0'; c.fillRect(0, 0, W, H);
  new Pen(c, 7850).m(-20, 300).l(260, 120).l(420, 480).l(-20, 500).z().fill('#F05AA0');
  new Pen(c, 7851).m(380, -20).l(660, -20).l(660, 260).z().fill('#F2D23C');
  oval(c, 520, 380, 140, 140, 7852).fill('#6A4FD8');
  c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 12; i++) c.fillRect(rnd(i, 7853, 1) * W, rnd(i, 7854, 1) * H, 18, 18);
  /* the desk */
  new Pen(c, 7855).m(150, 360).l(490, 360).l(470, 480).l(170, 480).z().fill('#E9E2CF').ink(3);
  c.fillStyle = '#F05AA0'; c.fillRect(170, 372, 300, 14);
  boil(Math.floor(t * 12));
  const shake = MOTION.calm ? 0 : Math.sin(t * 40) * 2.5;
  const x = 320 + shake, y = 372, h = 210;
  const pound = MOTION.calm ? 0 : Math.abs(Math.sin(t * 15)) * 0.05;
  pin(c, x, y, h, { id: 140, brows: 'up', mouth: 'open', open: 0.12, look: [0, 0], arms: { l: [0.06, -0.25, -0.1, -0.38, true], r: [0.22, 0.1, 0.25, 0.34 + pound, true] } });
  /* the cardigan */
  new Pen(c, 7860).m(x - h * 0.17, y - h * 0.5).q(x - h * 0.26, y - h * 0.26, x - h * 0.16, y - h * 0.02).l(x + h * 0.16, y - h * 0.02).q(x + h * 0.26, y - h * 0.26, x + h * 0.17, y - h * 0.5).q(x, y - h * 0.44, x - h * 0.17, y - h * 0.5).z().fill('#B23A3A').ink(2.6);
  new Pen(c, 7861).m(x - h * 0.05, y - h * 0.47).l(x, y - h * 0.3).l(x + h * 0.05, y - h * 0.47).ink(2.2);
  line(c, x, y - h * 0.3, x, y - h * 0.03, 2.2, 7862);
  for (let i = 0; i < 3; i++) oval(c, x + 6, y - h * 0.25 + i * h * 0.07, 3.6, 3.6, 7863 + i).fill('#F2E6CF').ink(1.4);
  c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const yy = y - h * 0.4 + i * h * 0.09; c.beginPath(); c.moveTo(x - h * 0.17, yy); c.lineTo(x - h * 0.08, yy + 8); c.lineTo(x - h * 0.17, yy + 16); c.stroke(); c.beginPath(); c.moveTo(x + h * 0.17, yy); c.lineTo(x + h * 0.08, yy + 8); c.lineTo(x + h * 0.17, yy + 16); c.stroke(); }
  /* the tears, both ways */
  for (let i = 0; i < 6; i++) {
    const k = ((ta * 1.6 + i / 6) % 1), s = i % 2 ? 1 : -1, ex = x + s * h * 0.064, ey = y - h * 0.8;
    oval(c, ex + s * (14 + k * 70), ey - 10 + k * k * 120 - k * 50, 4, 6, 7870 + i).fill('#8FD3FF').ink(1.2);
  }
  /* a tape on the desk, the third joke */
  new Pen(c, 7880).m(200, 342).l(280, 342).l(280, 362).l(200, 362).z().fill('#16141A').ink(2);
  c.fillStyle = '#F2E6CF'; c.fillRect(210, 346, 60, 8); text(c, 'LANE 3 #47', 240, 350, 8, { font: FONT.cond, weight: 800, col: INK });
}
/* the card: a VCR's blue screen */
function blueScreen(c, t) {
  c.fillStyle = '#1430B8'; c.fillRect(0, 0, W, H);
  c.font = '800 26px ' + FONT.cond; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#FFFFFF'; c.fillText('PLAY ▶', 30, 28);
  const a = seg(t, CARD, CARD + 0.1);
  c.save(); c.globalAlpha = a;
  for (const [s, y, size] of [['THE WINNER GETS $10,000.', 200, 46], ['THE PINS GET SWEPT.', 268, 46]]) {
    text(c, s, W / 2 + 3, y + 3, size, { font: FONT.cond, weight: 800, col: 'rgba(0,0,0,0.45)' });
    text(c, s, W / 2, y, size, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  }
  c.restore();
}
