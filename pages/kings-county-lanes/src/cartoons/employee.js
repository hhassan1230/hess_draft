/* ---------- No. 141 · Employee of the Month (the nine pool, reel two) ----------
   The machine's NINE!, and then the honest version. The one left is Gary, the new guy. The Machine reaches down and
   lifts him out, takes his picture, hangs it on the wall over the deck, shakes his hand with a claw, and sets him back
   down on his spot, alone, facing the foul line. Card, on the frame's little brass plate: TERM ENDS NEXT BALL. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, flash, stay, MOTION } from './kit.js';
import { DY, PIN_H, at, deckSet } from './sets.js';
import { factory, slip } from './factory.js';

const SLIP = 1.0, IN = SLIP + 0.22, GRAB = 1.86, SNAP = 2.42, HANG = 2.66, SHAKE = 3.0, SET = 3.36, CARD = 4.15;
const [GX, GY] = at(391, 0.5);                                 /* Gary's spot */
const FX = 452, FY = 46;                                       /* where his picture hangs */

export const EMPLOYEE = {
  id: 'employee', no: 141, title: 'Employee of the Month', pool: 'nine', len: 5.7,
  cues: [[0, 'factory'], [SLIP, 'slip'], [1.5, 'winch', 0.36], [GRAB, 'clank'], [2.1, 'winch', 0.3], [SNAP, 'flashbulb'], [HANG, 'pip', 2], [SHAKE, 'squeak'], [SHAKE + 0.16, 'squeak'], [SET, 'clank'], [3.5, 'winch', 0.3], [3.86, 'gulp'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) return plaque(c, t);
    if (t < SLIP) { factory(c, t, { word: 'NINE!' }); return; }
    slip(c, seg(t, SLIP, IN), (k) => factory(k, SLIP, { word: 'NINE!' }), (k) => deck(k, t));
  },
};

/* the claw the Machine reaches down with: a rod from the dark, a knuckle whose underside is at y, two fingers that
   reach len further down (open 0..1), round a head to its neck */
function claw(c, x, y, open, id, len) {
  len = len || 44;
  line(c, x, -200, x, y - 16, 8, id); line(c, x, -200, x, y - 16, 4, id + 1, '#8D939E');
  new Pen(c, id + 2).m(x - 16, y - 18).l(x + 16, y - 18).l(x + 12, y).l(x - 12, y).z().fill('#5E6470').ink(2.2);
  for (const s of [-1, 1]) curve(c, x + s * 8, y, x + s * (26 + open * 14), y + len * 0.5, x + s * (9 + open * 18), y + len, 4.5, id + 4 + (s > 0 ? 1 : 0), '#3C3F48');
}
function deck(c, t) {
  const ta = twos(t), push = stay(E.io(seg(t, IN, CARD)));
  c.save(); c.translate(W / 2, H / 2); c.scale(1.3 + push * 0.06, 1.3 + push * 0.06); c.translate(-392, -198);
  boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
  /* the picture on the wall, once it's up */
  if (t >= HANG) photoFrame(c, FX, FY, 1, 8100);
  /* Gary: alone and pleased; up in the claw; snapped; shaken by the hand; set down; then the lane */
  const lift = E.io(seg(t, GRAB + 0.04, GRAB + 0.34)) * (1 - E.io(seg(t, SET - 0.3, SET)));
  const o = { id: 109, tag: '$4.99', brows: 'up', mouth: 'smile', look: [0.3, -0.3] };
  if (t < 1.5) o.look = [Math.sin(t * 5) > 0 ? -0.6 : 0.6, 0];
  if (t >= GRAB && t < SNAP) { o.mouth = 'o'; o.look = [0, -1]; }
  if (t >= SNAP - 0.12 && t < SNAP + 0.3) { o.mouth = 'open'; o.look = [0.5, -0.2]; o.open = t < SNAP + 0.06 ? 0.1 : 1; }
  if (t >= SHAKE && t < SET) { o.mouth = 'open'; o.look = [0.6, 0]; o.arms = { r: [0.14, -0.04, 0.3, -0.04 + Math.sin((t - SHAKE) * 40) * 0.05 * (MOTION.calm ? 0 : 1), true] }; }
  if (t >= SET + 0.1) { o.look = [-1, 0]; o.mouth = t > 3.82 ? 'gulp' : 'smile'; o.brows = t > 3.82 ? 'worried' : 'up'; }
  const gy = GY - lift * 120;
  pin(c, GX, gy, PIN_H * 0.97, o);
  /* the claw: down, round his neck, up with him, holding; down again, open, gone */
  const down = E.io(seg(t, 1.5, GRAB)) * (1 - E.io(seg(t, SET + 0.14, SET + 0.5)));
  const ph = PIN_H * 0.97;
  if (down > 0) { const cy = lerp(-80, GY - ph * 0.99, down) - lift * 120; claw(c, GX, cy, t >= GRAB && t < SET + 0.1 ? 0.12 : 1, 8110, ph * 0.38); }
  /* a third arm, for the handshake: in from the right, grips his glove, pumps it */
  if (t >= SHAKE - 0.2 && t < SET) {
    const k = E.out2(seg(t, SHAKE - 0.2, SHAKE)) * (1 - E.in2(seg(t, SET - 0.12, SET))), pump = MOTION.calm ? 0 : Math.sin((t - SHAKE) * 40) * 0.05 * ph;
    const hx = GX + 0.17 * ph + 0.3 * ph, hy = gy - 0.43 * ph - 0.04 * ph + pump;
    claw(c, lerp(hx + 90, hx, k), lerp(-60, hy - 24, k), t >= SHAKE ? 0.05 : 0.8, 8150, 26);
  }
  /* a second arm with an instant camera: in, flash, the picture out, up to the wall */
  if (t >= 2.05 && t < HANG + 0.1) {
    const k = E.out2(seg(t, 2.05, 2.3)), out = seg(t, SNAP + 0.04, SNAP + 0.2), up = E.io(seg(t, SNAP + 0.22, HANG));
    const ax = lerp(560, 506, k), ay = lerp(-30, 150, k);
    line(c, ax + 30, -200, ax + 30, ay - 20, 7, 8120); line(c, ax + 30, -200, ax + 30, ay - 20, 3.4, 8121, '#8D939E');
    new Pen(c, 8122).m(ax - 34, ay - 22).l(ax + 34, ay - 22).l(ax + 34, ay + 22).l(ax - 34, ay + 22).z().fill('#E9E4DA').ink(2.4);
    oval(c, ax - 8, ay + 2, 13, 13, 8123).fill('#23262E').ink(2); oval(c, ax - 8, ay + 2, 6, 6, 8124).fill('#4A6A9A');
    new Pen(c, 8125).m(ax + 12, ay - 18).l(ax + 30, ay - 18).l(ax + 30, ay - 8).l(ax + 12, ay - 8).z().fill('#FFFDF0').ink(1.6);
    if (out > 0) { const px = lerp(ax, FX, up), py = lerp(ay + 22 + out * 26, FY, up), s = lerp(0.45, 1, up); photoFrame(c, px, py, s, 8130, up < 0.6); }
  }
  c.restore();
  /* the flash, over everything */
  if (t >= SNAP && t < SNAP + 0.1) { const a = flash(0.85 * (1 - seg(t, SNAP, SNAP + 0.1))); if (a) { c.fillStyle = 'rgba(255,255,250,' + a + ')'; c.fillRect(0, 0, W, H); } }
}
/* the picture: a Polaroid on its way up, then in a frame with a little plate */
function photoFrame(c, x, y, s, id, bare) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (!bare) { new Pen(c, id).m(-30, -34).l(30, -34).l(30, 30).l(-30, 30).z().fill('#5A3A22').ink(2.2); text(c, 'EMPLOYEE OF THE MONTH', 0, -26, 5.4, { font: FONT.cond, weight: 800, col: '#FFD27A' }); }
  new Pen(c, id + 1).m(-22, -20).l(22, -20).l(22, 22).l(-22, 22).z().fill('#FFFDF0').ink(1.4);
  c.fillStyle = '#8FB8D8'; c.fillRect(-18, -16, 36, 28);
  pin(c, 0, 26, 40, { id: 109, brows: 'up', mouth: 'smile', look: [0, 0] });
  c.restore();
}
/* the card: in close on the frame and its plate */
function plaque(c, t) {
  boil(0, 0);
  c.fillStyle = '#2E1B12'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,200,140,0.06)'; for (let i = 0; i < 20; i++) c.fillRect(0, i * 26, W, 2);
  boil(Math.floor(t * 12));
  new Pen(c, 8140).m(170, 40).l(470, 40).l(470, 420).l(170, 420).z().fill('#5A3A22').ink(3.4);
  new Pen(c, 8141).m(186, 56).l(454, 56).l(454, 404).l(186, 404).z().fill('#3C2416').ink(2);
  text(c, 'EMPLOYEE OF THE MONTH', 320, 84, 26, { font: FONT.cond, weight: 800, col: '#FFD27A' });
  new Pen(c, 8142).m(222, 104).l(418, 104).l(418, 316).l(222, 316).z().fill('#FFFDF0').ink(2);
  c.fillStyle = '#8FB8D8'; c.fillRect(234, 116, 172, 168);
  pin(c, 320, 300, 170, { id: 109, brows: 'up', mouth: 'smile', look: [0, 0], tag: '$4.99' });
  /* the plate */
  const a = seg(t, CARD + 0.25, CARD + 0.35);
  new Pen(c, 8143).m(212, 332).l(428, 332).l(428, 384).l(212, 384).z().fill('#D9B45A').ink(2.2);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(216, 336, 208, 4);
  for (const [sx, sy] of [[220, 340], [420, 340], [220, 376], [420, 376]]) { c.fillStyle = '#8A6A2A'; c.beginPath(); c.arc(sx, sy, 2.4, 0, Math.PI * 2); c.fill(); }
  c.save(); c.globalAlpha = a;
  c.font = '800 25px ' + FONT.display; const fs = Math.min(25, 25 * 190 / c.measureText('TERM ENDS NEXT BALL.').width);
  text(c, 'TERM ENDS NEXT BALL.', 320, 359, fs, { font: FONT.display, weight: 800, col: '#3A2A0A' }); c.restore();
}
