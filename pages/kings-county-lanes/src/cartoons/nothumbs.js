/* ---------- No. 134 · No Thumbs (the strike pool, reel two) ----------
   The machine's own STRIKE!: the house ball in sunglasses bounces in, winks and gives a thumbs-up. The film slips, and
   we're backstage. The thumb is a foam hand on a stick, and Murray is holding it up. He has held it up for every strike
   since 1991. A director in a canvas chair: "Again." "Happier." Card: THE BALL HAS NO THUMBS. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, bubble, MOTION } from './kit.js';
import { intertitle } from './sets.js';
import { factory, slip, smallPrint } from './factory.js';
import { clipLoad, clipReady, clipStart, clipTick, clipShows, clipDraw, clipStop } from './clip.js';

const SLIP = 1.25, IN = SLIP + 0.22, CARD = 4.3, LEN = 5.9;
/* with the machine's rendered STRIKE! (clip.js) the clip runs to the thumbs-up, held a beat, before the film slips:
   everything from the slip on comes that much later. The clip brings its own fanfare, so its cues start at the slip */
const CLIP_SLIP = 4.2, D = CLIP_SLIP - SLIP;
const CARD_OPTS = { word: 'STRIKE!', ball: true, ballX: 470, ballY: 330, ballR: 54, wink: 0.72, thumb: 0.84 };
const CUES = [[0, 'factory'], [0.72, 'ding'], [0.84, 'squeak'], [SLIP, 'slip'], [1.95, 'groan', 0.55], [2.25, 'pip', 0], [2.72, 'pip', 2], [2.98, 'squeak'], [3.88, 'clap'], [CARD, 'stamp']];
const CLIP_CUES = CUES.filter((q) => q[0] >= SLIP).map((q) => [q[0] + D].concat(q.slice(1)));
let clip = false;                                          /* this play has the rendered clip */
const FLOOR = 372, BX = 318, BY = 322, BR = 46;            /* the riser's top, the ball on it */
const MX = 528, MY = 344, MH = 112;                        /* Murray, on his step stool */

export const NOTHUMBS = {
  id: 'nothumbs', no: 134, title: 'No Thumbs', pool: 'strike',
  get len() { return clip ? LEN + D : LEN; },
  get cues() { return clip ? CLIP_CUES : CUES; },
  /* the player's hooks: a play starts (a held still for the tests, or Reduce motion: the drawn card), a frame, it stops */
  start(still, calm) { clipLoad('strike'); clip = !still && !calm && clipReady('strike') && clipStart('strike', CLIP_SLIP); },
  tick(t, live, sfx) { if (clip) clipTick('strike', t, live, sfx); },
  stop() { if (clip) clipStop('strike'); },
  draw(c, t) {
    const d = clip ? D : 0, s = SLIP + d;
    if (t >= CARD + d) return intertitle(c, t - d, CARD, 'THE BALL HAS NO THUMBS.');
    if (t < s) { machine(c, t); return; }
    slip(c, seg(t, s, IN + d), (k) => machine(k, s), (k) => backstage(k, t - d));
  },
};
/* the machine's STRIKE!: the rendered clip, or the drawn card (a clip whose play was refused shows the card) */
function machine(c, t) {
  if (clip && clipShows('strike')) { clipDraw(c, 'strike', W, H); smallPrint(c); }
  else factory(c, t, CARD_OPTS);
}

/* the studio behind the animation */
function backstage(c, t) {
  const ta = twos(t);
  c.save(); c.translate(W / 2, H / 2); c.scale(1.2, 1.2); c.translate(-326, -292);         /* in close enough to read faces */
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#1B1820'); g.addColorStop(1, '#2E2834');
  c.fillStyle = g; c.fillRect(0, 0, W, FLOOR);
  c.fillStyle = '#3A3440'; c.fillRect(0, FLOOR, W, H - FLOOR);
  line(c, 0, FLOOR, W, FLOOR, 2.4, 7400);
  /* a flag on a stand at the back, a softbox up right, the cables */
  new Pen(c, 7401).m(18, 60).l(150, 56).l(152, 236).l(20, 240).z().fill('#0C0B0E').ink(2.2);
  line(c, 86, 238, 86, FLOOR, 4, 7402); line(c, 86, FLOOR, 52, FLOOR + 14, 3, 7403); line(c, 86, FLOOR, 120, FLOOR + 14, 3, 7404);
  new Pen(c, 7405).m(470, 22).l(616, 18).l(604, 104).l(482, 108).z().fill('#E9E4DA').ink(2.4);
  line(c, 543, 106, 548, 150, 3, 7406);
  /* the lamp's light on the riser */
  c.save(); c.globalAlpha = 0.18; c.fillStyle = '#FFE7B0';
  c.beginPath(); c.moveTo(540, 92); c.lineTo(BX - 120, FLOOR + 18); c.lineTo(BX + 130, FLOOR + 18); c.closePath(); c.fill(); c.restore();
  curve(c, 0, 420, 160, 400, 300, 452, 3.4, 7407, '#141216'); curve(c, 640, 438, 520, 470, 420, 446, 3.4, 7408, '#141216');
  boil(Math.floor(t * 12));
  director(c, t, ta);
  /* the riser, the ball on it, its sunglasses */
  new Pen(c, 7410).m(BX - 92, FLOOR - 4).l(BX - 92, FLOOR + 16).b(BX - 60, FLOOR + 34, BX + 60, FLOOR + 34, BX + 92, FLOOR + 16).l(BX + 92, FLOOR - 4).z().fill('#4E4656').ink(2.4);
  oval(c, BX, FLOOR - 4, 92, 18, 7411).fill('#6A6272').ink(2.4);
  ball(c, BX, BY, BR, 0, 7412);
  shades(c, BX, BY, BR);
  murray(c, t, ta);
  c.restore();
  slate(c, t);
}
function shades(c, x, y, r) {
  for (const s of [-1, 1]) oval(c, x + s * r * 0.3, y - r * 0.19, r * 0.25, r * 0.17, 7420 + s).fill('#09060C').ink(1.8);
  line(c, x - r * 0.07, y - r * 0.24, x + r * 0.07, y - r * 0.24, 2.4, 7423);
  for (const s of [-1, 1]) { c.fillStyle = 'rgba(190,230,255,0.7)'; c.beginPath(); c.ellipse(x + s * r * 0.3 - r * 0.08, y - r * 0.25, r * 0.07, r * 0.035, -0.4, 0, Math.PI * 2); c.fill(); }
}
/* the foam hand, thumb up, on the end of its stick */
function foamHand(c, x, y, s, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  new Pen(c, id).m(-24, -10).l(22, -12).q(30, -11, 30, -2).l(30, 26).q(30, 34, 22, 34).l(-20, 34).q(-26, 34, -26, 26).z().fill('#FFFFFF').ink(2.6);
  for (let i = 0; i < 3; i++) oval(c, 26, -2 + i * 12, 9, 6.5, id + 1 + i).fill('#FFFFFF').ink(2);
  new Pen(c, id + 5).m(-24, -8).l(-24, -50).q(-24, -62, -13, -62).q(-3, -62, -3, -50).l(-3, -10).z().fill('#FFFFFF').ink(2.6);
  new Pen(c, id + 6).m(-22, 34).l(22, 34).l(20, 46).l(-20, 46).z().fill('#E3E7EE').ink(2.2);
  c.restore();
}
/* Murray on his stool, holding it up: strained, then sagging, then hoisting it again with a smile he doesn't mean */
function murray(c, t, ta) {
  /* the stool */
  new Pen(c, 7430).m(MX - 34, MY).l(MX + 34, MY).l(MX + 30, MY + 6).l(MX - 30, MY + 6).z().fill('#8A5A2B').ink(2.2);
  line(c, MX - 26, MY + 6, MX - 32, FLOOR + 12, 3.2, 7431); line(c, MX + 26, MY + 6, MX + 32, FLOOR + 12, 3.2, 7432);
  line(c, MX - 29, MY + 22, MX + 29, MY + 22, 2.6, 7433);
  const sag = E.io(seg(t, 1.9, 2.2)) * (1 - E.back(seg(t, 2.95, 3.12))), strain = t < 1.9 || t >= 2.95;
  const shiver = MOTION.calm ? 0 : (rnd(Math.floor(t * 24), 7434, 1) - 0.5) * 1.6 * (strain ? 1 : 0.3);
  const o = { id: 5, legs: 0.1, brows: 'angry', mouth: 'grit', look: [-0.7, -0.4], open: 0.75 };
  if (t >= 1.9 && t < 2.95) { o.brows = 'sad'; o.mouth = 'frown'; o.look = [-0.2, 0.4]; o.open = 0.5; }
  if (t >= 2.25 && t < 2.95) { o.look = [-1, 0]; }
  if (t >= 2.95) { o.brows = 'flat'; o.mouth = 'smile'; o.open = 0.45; o.look = [0, 0]; }
  /* both hands on the stick, the stick out over the ball to the hand */
  const hx = MX - 40, hy = MY - MH * 0.36 + sag * 10;
  const fx = BX + BR * 1.3, fy = BY - BR * 0.1 + sag * 34, rot = 0.1 + sag * 0.5;
  o.arms = { l: [0.1, 0.06, 0.32, 0.06, true], r: [-0.05, 0.12, -0.12, 0.08, true] };
  pin(c, MX + shiver, MY, MH, o);
  line(c, hx, hy, fx + 18, fy + 30, 5.2, 7435); line(c, hx, hy, fx + 18, fy + 30, 2.4, 7436, '#C9A06A');
  foamHand(c, fx, fy, 0.82, rot, 7440);
  /* sweat */
  if (strain || sag > 0) for (let i = 0; i < 3; i++) { const k = ((t * 1.4 + i / 3) % 1); oval(c, MX + 24 + i * 6, MY - MH * 1.02 + k * 40, 2.6, 3.6, 7450 + i).fill('#BFE3FF').ink(1); }
}
/* the director, in his canvas chair at the left, with a megaphone and headphones */
function director(c, t, ta) {
  const x = 116, seat = 352;
  line(c, x - 40, seat, x + 34, FLOOR + 16, 3.4, 7460, '#8A5A2B'); line(c, x + 34, seat, x - 40, FLOOR + 16, 3.4, 7461, '#8A5A2B');
  new Pen(c, 7462).m(x - 46, seat - 4).l(x + 40, seat - 4).l(x + 40, seat + 4).l(x - 46, seat + 4).z().fill('#2B3A5A').ink(2);
  new Pen(c, 7463).m(x - 50, seat - 96).l(x - 44, seat - 96).l(x - 44, seat).l(x - 50, seat).z().fill('#8A5A2B').ink(1.8);
  new Pen(c, 7464).m(x - 48, seat - 92).l(x + 6, seat - 92).l(x + 6, seat - 62).l(x - 48, seat - 62).z().fill('#2B3A5A').ink(2);
  text(c, 'DIRECTOR', x - 21, seat - 77, 11, { font: FONT.cond, weight: 800, col: '#F2E6CF' });
  const talking = (t >= 2.25 && t < 2.5) || (t >= 2.72 && t < 3.0);
  const up = E.out2(seg(t, 2.1, 2.25)) * (1 - seg(t, 3.25, 3.4));
  const o = { id: 21, legs: 0.12, dangle: 1, brows: up > 0.5 ? 'angry' : 'flat', mouth: talking ? 'open' : 'flat', look: [1, 0], open: 0.85 };
  o.arms = { r: [0.12, -0.04 - up * 0.1, 0.26, -0.14 - up * 0.12, true], l: [0.04, 0.1, 0.0, 0.2, false] };
  o.hold = { r: (k, hx, hy, h) => megaphone(k, hx, hy, h, up) };
  pin(c, x - 4, seat - 2, 98, o);
  /* the headphones */
  const hy = seat - 2 - 0.12 * 98 - 0.86 * 98;
  curve(c, x - 4 - 20, hy + 8, x - 4, hy - 18, x - 4 + 20, hy + 8, 3.2, 7466);
  for (const s of [-1, 1]) oval(c, x - 4 + s * 19, hy + 12, 6, 9, 7467 + s).fill('#23262E').ink(1.8);
  if (t >= 2.25 && t < 2.72) bubble(c, 196, 186, 'Again.', 168, 238, 30, 7470, false, seg(t, 2.25, 2.36) * 1);
  if (t >= 2.72 && t < 3.3) bubble(c, 214, 182, 'Happier.', 170, 236, 30, 7471, false, seg(t, 2.72, 2.83) * 1);
}
function megaphone(c, x, y, h, up) {
  c.save(); c.translate(x, y); c.rotate(-0.25 - up * 0.2);
  new Pen(c, 7480).m(-2, -6).l(36, -18).l(36, 18).l(-2, 6).z().fill('#E8D46A').ink(2.2);
  oval(c, 36, 0, 5, 18, 7481).fill('#C9B44A').ink(2);
  c.restore();
}
/* the slate, into the bottom of the frame, and snapped: the take number is the joke */
function slate(c, t) {
  if (t < 3.45) return;
  const k = E.out3(seg(t, 3.45, 3.68)), x = lerp(-180, 170, k), y = lerp(520, 352, k), shut = seg(t, 3.78, 3.88);
  c.save(); c.translate(x, y); c.rotate(-0.06);
  new Pen(c, 7490).m(-120, -10).l(120, -10).l(120, 120).l(-120, 120).z().fill('#16141A').ink(3);
  c.fillStyle = '#F2E6CF'; for (let i = 0; i < 2; i++) c.fillRect(-112, 22 + i * 46, 224, 2);
  c.fillRect(-2, 24, 2, 90);
  text(c, 'STRIKE!', -58, 46, 22, { font: FONT.hand, weight: 700, col: '#F2E6CF' });
  text(c, 'SC. 1', 58, 46, 22, { font: FONT.hand, weight: 700, col: '#F2E6CF' });
  text(c, 'TAKE', -58, 92, 22, { font: FONT.hand, weight: 700, col: '#F2E6CF' });
  text(c, '4,112', 58, 92, 30, { font: FONT.hand, weight: 700, col: '#FFD27A' });
  /* the clapstick: open, then shut */
  c.save(); c.translate(-120, -10); c.rotate(-0.42 * (1 - shut));
  new Pen(c, 7491).m(0, -24).l(240, -24).l(240, 0).l(0, 0).z().fill('#16141A').ink(3);
  c.fillStyle = '#F2E6CF'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(14 + i * 40, -24); c.lineTo(34 + i * 40, -24); c.lineTo(24 + i * 40, 0); c.lineTo(4 + i * 40, 0); c.closePath(); c.fill(); }
  c.restore();
  /* the hand holding it */
  oval(c, 120, 70, 16, 14, 7492).fill(COL.glove).ink(2.2);
  c.restore();
}
