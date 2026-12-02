/* ---------- No. 49 · Ten Count (a strike) ----------
   A boxing ring under one hot light. The ball, in a champion's belt, waits in its corner while the referee counts over
   the pins. Each pin tries to get up on its own number and is knocked flat by the one getting up next to it. Rose has
   stood through all of it, arms folded; on ten she lies down, neatly, and takes Gary with her. Card: …TEN.
   (The room's: the referee's bow tie.) */
import { W, H, INK, COL, FONT, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, shake, flash, stay, squash, land } from './kit.js';
import { PIN_H, VIC_H, CAST, intertitle } from './sets.js';

const T1 = 0.92, BEAT = 0.42, TEN = T1 + 9 * BEAT, BELL = TEN + 0.34, CARD = 5.75;
const COUNT = ['ONE!', 'TWO!', 'THREE!', 'FOUR!', 'FIVE!', 'SIX!', 'SEVEN!', 'EIGHT!', 'NINE!', 'TEN!'];
const FLOOR = 390, X0 = 142, GAP = 46, LIE = -1.47;
/* two rows on the canvas, odd numbers in front, so nine pins down read as nine */
const row = (k) => (k % 2 ? [FLOOR + 6, 1] : [FLOOR - 16, 0.92]);
const tk = (k) => T1 + (k - 1) * BEAT;                                  /* when the count says k */
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, CAST.find((r) => r[0] === n)[3]));
export const TENCOUNT = {
  id: 'tencount', no: 49, title: 'Ten Count', pool: 'strike', len: 7.1,
  cues: [[0.05, 'applause', 0.5], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => [tk(k), 'tap']), ...[2, 3, 4, 5, 6, 7, 8, 9].map((k) => [tk(k) + 0.1, 'bonk']),
    [TEN, 'stamp'], [TEN + 0.22, 'bonk'], [BELL, 'bell', 0.5], [BELL + 0.05, 'applause', 1.2], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, '…TEN.'); return; }
    const ta = twos(t);
    c.save();
    const z = 1.05 + stay(0.09 * seg(t, 0, CARD));                       /* the lens leans in on the count, toward the canvas */
    c.translate(W / 2, 330); c.scale(z, z); c.translate(-W / 2, -330);
    arena(c, t);
    boil(Math.floor(ta * 12));
    champ(c, t, ta);
    ref(c, t, ta);
    for (const k of [2, 4, 6, 8, 1, 3, 5, 7, 9]) downed(c, t, k);    /* the back row first */
    rose(c, t);
    light(c);
    call(c, t);
    c.restore();
  },
};

/* the house: dark, a crowd, flashbulbs; the ring and its ropes */
function arena(c, t) {
  boil(0, 0);
  c.fillStyle = '#0D0911'; c.fillRect(-40, -40, W + 80, H + 80);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 18; i++) {
    const x = -20 + i * 40 + (row % 2) * 20, y = 210 - row * 34;
    c.fillStyle = row === 0 ? '#2A1E30' : row === 1 ? '#221828' : '#1A1220';
    c.beginPath(); c.arc(x, y, 13, 0, Math.PI * 2); c.fill(); c.fillRect(x - 17, y + 8, 34, 30);
  }
  for (let i = 0; i < 4; i++) {
    const k = ((t * 3.1 + i * 0.37) % 1);
    if (k < 0.06) { const x = rnd(i, Math.floor(t * 3.1 + i * 0.37), 4000) * W, y = 120 + rnd(i, 7, 4000) * 90; c.fillStyle = 'rgba(255,255,255,' + flash(0.9).toFixed(2) + ')'; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); }
  }
  /* the apron and the canvas */
  new Pen(c, 4001).m(20, FLOOR).l(620, FLOOR).l(632, FLOOR + 24).l(8, FLOOR + 24).z().fill('#C9D2E2').ink(2.4);
  new Pen(c, 4002).m(8, FLOOR + 24).l(632, FLOOR + 24).l(632, H + 10).l(8, H + 10).z().fill('#7A1E2A').ink(2.4);
  text(c, 'KINGS COUNTY FIGHT NIGHT', 320, FLOOR + 50, 22, { font: FONT.cond, weight: 800, col: '#F4D9A0' });
  /* the posts and the ropes */
  for (const [x, col] of [[36, '#C8262F'], [604, '#2E5FA8']]) {
    new Pen(c, 4003 + x).m(x - 7, FLOOR + 4).l(x + 7, FLOOR + 4).l(x + 7, 236).l(x - 7, 236).z().fill('#9AA0AA').ink(2);
    for (const y of [258, 298, 338]) new Pen(c, 4005 + x + y).m(x - 12, y - 10).l(x + 12, y - 10).l(x + 12, y + 10).l(x - 12, y + 10).z().fill(col).ink(1.8);
  }
  for (const [y, col] of [[258, '#F4EEDD'], [298, '#C8262F'], [338, '#F4EEDD']]) { line(c, 36, y, 604, y + 2, 7, 4010 + y, INK); line(c, 36, y, 604, y + 2, 4, 4011 + y, col); }
}
/* the one hot light over the middle of the ring */
function light(c) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, 'rgba(255,240,200,0.16)'); g.addColorStop(1, 'rgba(255,240,200,0.03)');
  c.fillStyle = g; c.beginPath(); c.moveTo(286, -40); c.lineTo(354, -40); c.lineTo(560, FLOOR); c.lineTo(80, FLOOR); c.closePath(); c.fill();
  c.restore();
  c.save(); c.globalCompositeOperation = 'multiply';
  const v = c.createRadialGradient(320, 300, 160, 320, 300, 460); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(60,40,70,1)');
  c.fillStyle = v; c.fillRect(-40, -40, W + 80, H + 80);
  c.restore();
}
/* the champ: on its stool in the corner, the belt on, eyes half shut */
function champ(c, t, ta) {
  const x = 78, y = 340;
  new Pen(c, 4020).m(x - 30, FLOOR).l(x - 22, 372).l(x + 22, 372).l(x + 30, FLOOR).z().fill('#5A3A24').ink(2);
  ball(c, x, y, 34, 0.5, 4021);
  new Pen(c, 4022).m(x - 34, y - 2).q(x, y + 12, x + 34, y - 2).l(x + 33, y + 10).q(x, y + 24, x - 33, y + 10).z().fill('#8A1E26').ink(1.8);
  new Pen(c, 4023).m(x - 14, y).l(x + 14, y).l(x + 16, y + 18).l(x - 16, y + 18).z().fill('#E8C04A').ink(1.8);
  oval(c, x, y + 9, 6, 6, 4024).fill('#FFF2C0').ink(1.2);
  new Pen(c, 4025).m(x - 30, y - 22).q(x, y - 48, x + 30, y - 22).l(x + 36, y + 6).q(x + 30, y - 12, x + 24, y - 16).q(x, y - 34, x - 24, y - 16).q(x - 30, y - 12, x - 36, y + 6).z().fill('#F4EEDD').ink(1.8);
  const lid = t > BELL + 0.2 ? 0.1 : 0.5;
  for (const s of [-1, 1]) { oval(c, x + s * 10, y - 12, 7, 8, 4026 + s).fill('#FFFFFF').ink(1.4); c.fillStyle = INK; c.beginPath(); c.arc(x + s * 10 + 2, y - 11, 2.6, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3B2350'; c.fillRect(x + s * 10 - 8, y - 21, 16, 9 * (1 - lid) + 4); }
}
/* the referee: stripes, a bow tie, an arm that comes down on every number */
function ref(c, t, ta) {
  const h = PIN_H * 1.16, x = 330, y = FLOOR - 34;
  let k = 0; for (let i = 1; i <= 10; i++) if (t >= tk(i) - 0.14) k = i;
  const into = k ? t - (tk(k) - 0.14) : 9;                               /* the arm goes up 0.14 before the number, comes down on it */
  const up = into < 0.14 ? E.out2(into / 0.14) : 1 - E.in3(seg(into, 0.14, 0.2));
  const o = { id: 4030, legs: 0.08, brows: 'up', mouth: k && into > 0.12 && into < 0.36 ? 'open' : 'flat', look: [-0.6, 0.6] };
  o.arms = { r: [0.12, lerp(0.04, -0.34, up), lerp(0.28, 0.12, up), lerp(0.1, -0.62, up), true], l: [0.08, 0.1, 0.12, 0.22, false] };
  if (t >= TEN) { o.look = [1, 0.3]; o.brows = 'flat'; }
  o.dress = (cc, hh, id, lw) => {
    cc.save(); cc.beginPath(); cc.rect(-0.3 * hh, -0.62 * hh, 0.6 * hh, 0.62 * hh); cc.clip();
    for (let i = -4; i <= 4; i++) { cc.fillStyle = i % 2 ? '#1A1410' : '#F4EEDD'; cc.fillRect(i * 0.06 * hh - 0.03 * hh, -0.62 * hh, 0.06 * hh, 0.64 * hh); }
    cc.restore();
    new Pen(cc, id + 60).m(-0.07 * hh, -0.6 * hh).l(0, -0.56 * hh).l(-0.07 * hh, -0.52 * hh).z().fill('#C8262F').ink(lw * 0.8);
    new Pen(cc, id + 61).m(0.07 * hh, -0.6 * hh).l(0, -0.56 * hh).l(0.07 * hh, -0.52 * hh).z().fill('#C8262F').ink(lw * 0.8);
    oval(cc, 0, -0.56 * hh, 0.018 * hh, 0.018 * hh, id + 62).fill('#C8262F').ink(lw * 0.6);
  };
  c.save(); c.globalAlpha *= 1; pin(c, x, y, h, o); c.restore();
  /* the stripes cover the body; the outline again over them */
}
/* pin k: down; up on its number; knocked flat when the next one comes up into it */
function downed(c, t, k) {
  const x = X0 + (k - 1) * GAP, [fy, sc] = row(k), h = (k === 1 ? VIC_H * 0.9 : PIN_H * 0.9) * sc, o = Object.assign({ id: 4100 + k, legs: 0.05 }, look(k));
  const t0 = tk(k), t1 = k < 9 ? tk(k + 1) + 0.06 : TEN + 0.2;
  let rot = LIE, sx = 1, sy = 1;
  o.open = 0.5; o.mouth = 'flat'; o.brows = 'flat';
  if (t >= t0 && t < t1) {
    /* up, a wobble, the effort on the face */
    const r = E.back(seg(t, t0, t0 + 0.16));
    rot = lerp(LIE, 0, r) + Math.sin((t - t0) * 26) * 0.07 * seg(t, t0 + 0.1, t0 + 0.2);
    o.open = 1; o.brows = 'up'; o.mouth = 'grit'; o.look = [0.5, 0];
    /* and the next one comes up leaning into it */
    if (k < 9 && t >= tk(k + 1)) { o.take = 0.3; o.mouth = 'o'; }
    [sx, sy] = squash(0.25 * Math.sin(seg(t, t0, t0 + 0.12) * Math.PI));
  } else if (t >= t1) {
    const f = E.in2(seg(t, t1, t1 + 0.13));
    rot = lerp(0, LIE - 0.04, f); o.take = 0.5 * (1 - seg(t, t1 + 0.13, t1 + 0.5)); o.mouth = 'o'; o.brows = 'up';
    const L = land(t, t1 + 0.13, 0.3); [sx, sy] = squash(L * 0.6);
    if (t > t1 + 0.5) { o.open = 0.3; o.mouth = 'flat'; o.brows = 'flat'; o.look = [0, 0]; }
  }
  /* the next pin's lean, the push that does it */
  if (k > 1 && t >= t0 && t < t0 + 0.22) rot -= 0.28 * Math.sin(seg(t, t0 + 0.04, t0 + 0.22) * Math.PI);
  o.rot = rot;
  c.save(); c.translate(x, fy - 2); c.scale(sx, sy); pin(c, 0, 0, h, o); c.restore();
}
/* Rose, the 10, standing through it with her arms folded; on ten she lies down, neatly, onto Gary */
function rose(c, t) {
  const x = 566, h = PIN_H * 0.98;
  const o = Object.assign({ id: 4110, legs: 0.05 }, look(10));
  o.arms = { l: [-0.05, 0.08, -0.27, 0.0, true], r: [-0.05, 0.1, -0.27, 0.03, true] };
  o.look = t < TEN - 0.4 ? [-0.8, 0.3] : [0, 0];
  const k = E.io(seg(t, TEN, TEN + 0.36));
  o.rot = lerp(0, LIE + 0.04, k);
  if (t >= TEN) { o.open = lerp(1, 0.2, k); o.mouth = 'flat'; o.brows = 'flat'; }
  pin(c, x, FLOOR + 4, h, o);
}
/* the number, big, under the light */
function call(c, t) {
  let k = 0; for (let i = 1; i <= 10; i++) if (t >= tk(i)) k = i;
  if (!k || t > TEN + 0.9) return;
  const u = t - tk(k), p = E.back(seg(u, 0, 0.14)), a = k === 10 ? 1 : 1 - seg(u, BEAT - 0.08, BEAT);
  c.save(); c.globalAlpha *= a; c.translate(330, 92); c.scale(p, p); c.rotate((k % 2 ? -1 : 1) * 0.05);
  text(c, COUNT[k - 1], 0, 0, k === 10 ? 92 : 64, { font: FONT.cond, weight: 800, col: k === 10 ? '#FFD84A' : '#FFFFFF', outline: 10, outlineCol: INK });
  c.restore();
}
