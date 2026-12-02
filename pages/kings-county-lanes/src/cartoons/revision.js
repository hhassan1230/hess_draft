/* ---------- No. 74 · Revision (a spare) ----------
   The pins left, the real ones from your first ball, stand on the deck. An animator's hand in a cardigan cuff comes in
   with a pencil and turns it round to the eraser. It rubs them out one at a time from the feet up, each one protesting
   until its mouth goes ("Could you at least—"), then blows the crumbs off the lane.
   Card: RED HOOK INK & PAINT REGRETS THE ERROR. (The room's: the real leave, and the last word.) */
import { W, H, INK, COL, FONT, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, bubble, speed, squash, antic } from './kit.js';
import { DY, PIN_H, VIC_H, CAST, spot, leave, deckSet, intertitle } from './sets.js';

const IN = 0.45, OVER = 0.95, TURN = 1.0, TURNED = 1.26, START = 1.32, BUDGET = 2.7, BLOW = 4.36, CARD = 5.15;
const SKIN = '#E9B99A', KNIT = '#7A5636';
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, CAST.find((r) => r[0] === n)[3]));
const LINES = ['Hey!', 'Do you mind?', 'I was here first!', 'Excuse me!', 'Not the face—', 'We have a union!', 'Rude.', 'HEY!'];
/* the plan: who goes when, left to right; the last one gets its say */
function plan() {
  const l = leave([3, 6, 10]).slice().sort((a, b) => spot(a)[0] - spot(b)[0]), n = l.length;
  const each = clamp(BUDGET / (n + 0.6), 0.3, 1.05), last = Math.max(each * 1.6, 0.95);
  let t = START; const out = [];
  l.forEach((p, i) => { const d = i === n - 1 ? last : each; out.push({ p, t0: t, t1: t + d, last: i === n - 1 }); t += d + 0.1; });
  return out;
}
export const REVISION = {
  id: 'revision', no: 74, title: 'Revision', pool: 'spare', len: 6.55,
  get cues() {
    const P = plan(), q = [[IN, 'fwip'], [TURN, 'fwip']];
    P.forEach((e) => q.push([e.t0, 'erase', e.t1 - e.t0]));
    q.push([BLOW, 'whoosh'], [BLOW + 0.05, 'poof'], [CARD, 'ding']);
    return q;
  },
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, ['RED HOOK INK & PAINT', 'REGRETS THE ERROR.']); return; }
    const ta = twos(t), P = plan();
    c.save();
    c.translate(W / 2, H / 2); c.scale(1.24, 1.24); c.translate(-322, -262);     /* close on the deck */
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    let tip = null;
    for (const e of P) {
      const [x, y, k] = spot(e.p), h = (e.p === 1 ? VIC_H : PIN_H * k);
      const u = seg(t, e.t0, e.t1), ey = y - u * h * 1.12;
      const o = Object.assign({ id: 6000 + e.p, legs: 0.06 }, look(e.p));
      if (t < e.t0) {
        o.look = t < OVER ? [0, 0] : [0.5, -0.8]; o.mouth = t < OVER ? 'smile' : 'flat'; o.brows = t < OVER ? 'flat' : 'up';
        pin(c, x, y, h, o);
        continue;
      }
      if (u >= 1) { c.save(); c.globalAlpha *= 0.05; pin(c, x, y, h, o); c.restore(); continue; }   /* the eraser never quite gets it all */
      /* rubbed out from the feet up: what is left is above the eraser's ragged edge */
      o.brows = 'angry'; o.mouth = 'open'; o.talk = Math.max(0, Math.sin(ta * 30)); o.look = [0, lerp(0.9, -0.2, u)];
      if (e.last && u > 0.72) { o.talk = 0.6; }
      c.save(); c.beginPath(); c.moveTo(x - h, y - h * 1.6);
      c.lineTo(x + h, y - h * 1.6); c.lineTo(x + h, ey);
      for (let i = 0; i <= 8; i++) c.lineTo(x + h - i * h / 4, ey + (i % 2 ? -5 : 4));
      c.closePath(); c.clip(); pin(c, x, y, h, o); c.restore();
      c.save(); c.globalAlpha *= 0.12; pin(c, x, y, h, o); c.restore();
      const scrub = Math.sin(t * 48) * h * 0.22;
      tip = [x + scrub, ey];
      crumbs(c, x, y, u, e.p, t, h);
      /* the protest: a line each; the last one's is cut off when the eraser gets to its mouth */
      const say = e.last ? 'Could you at least—' : LINES[(e.p * 3) % LINES.length];
      const cut = e.last ? u < 0.78 : u < 0.65;
      if (cut && u > 0.04) bubble(c, x - 92, y - h - 58, say, x - 8, y - h - 4, e.last ? 20 : 22, 6050 + e.p, false, seg(u, 0.04, 0.16));
    }
    /* the crumbs that stay till the end, and then the wind */
    for (const e of P) if (t >= e.t1) crumbs(c, spot(e.p)[0], spot(e.p)[1], 1, e.p, t, PIN_H);
    hand(c, t, tip, P);
    if (t > BLOW && t < BLOW + 0.5) speed(c, 120, DY - 40, 260, 70, 9, 6090, 1, 0.8 * (1 - seg(t, BLOW + 0.3, BLOW + 0.5)));
    c.restore();
  },
};
/* eraser crumbs: rolled bits at the pin's feet, more as it goes; the breath sends them down the lane */
function crumbs(c, x, y, u, id, t, h) {
  const n = Math.floor(4 + u * 14), blow = t > BLOW ? E.in2(seg(t, BLOW, BLOW + 0.5)) : 0;
  for (let i = 0; i < n; i++) {
    const cx = x + (rnd(id, i, 6070) - 0.5) * h * 0.7 + blow * (500 + rnd(id, i, 6071) * 300), cy = y + 2 - rnd(id, i, 6072) * 8 - blow * rnd(id, i, 6073) * 60;
    if (cx > W + 20) continue;
    c.save(); c.translate(cx, cy); c.rotate(rnd(id, i, 6074) * 3);
    oval(c, 0, 0, 3 + rnd(id, i, 6075) * 3, 1.8, 6076 + i).fill(i % 3 ? '#D9A0A8' : '#B8A8A0').ink(0.8);
    c.restore();
  }
}
/* the animator's hand: a cardigan cuff, an old hand, a yellow pencil; it comes in, turns the pencil, rubs, leaves */
function hand(c, t, tip, P) {
  const last = P[P.length - 1], first = P[0];
  let x, y, ang = 0.42, eraser = t >= TURNED, spin = 0;
  const [fx, fy] = spot(first.p), out = seg(t, BLOW + 0.1, BLOW + 0.6);
  if (t < OVER) { const k = E.out3(seg(t, IN, OVER)); x = lerp(760, fx + 64, k); y = lerp(-260, fy - PIN_H * 0.78, k); }
  else if (t < START) { x = fx + 64 - seg(t, TURNED, START) * 64; y = fy - PIN_H * 0.78 + antic(t, TURN, TURNED) * -18 + seg(t, TURNED, START) * PIN_H * 0.78; spin = t < TURNED ? E.io(seg(t, TURN, TURNED)) * Math.PI : 0; }
  else if (tip) { [x, y] = tip; }
  else {
    /* between pins, or after the last: to the next, or up and away */
    const next = P.find((e) => e.t0 > t);
    if (next) { const [nx, ny, k] = spot(next.p), prev = [...P].reverse().find((e) => e.t1 <= t), [px, py] = spot(prev.p), m = E.io(seg(t, prev.t1, next.t0)); x = lerp(px, nx, m); y = lerp(py - PIN_H * 1.1, ny, m) - Math.sin(m * Math.PI) * 30; }
    else { const [lx, ly] = spot(last.p); x = lerp(lx, 820, E.in2(out)); y = lerp(ly - PIN_H * 1.15, -300, E.in2(out)); }
  }
  /* the working end at (x, y); the grip G up the pencil; the hand and the cardigan from there, out of the way */
  const G = 150;
  c.save(); c.translate(x, y); c.rotate(ang); c.translate(0, -G);
  c.save(); c.rotate(spin); pencil(c, eraser, G); c.restore();
  c.save(); c.scale(0.8, 0.8); c.translate(0, 112);
  new Pen(c, 6100).m(38, -150).l(150, -470).l(260, -440).l(96, -130).z().fill(KNIT).ink(2.4);
  for (let i = 0; i < 6; i++) line(c, 44 + i * 9, -150 - i * 4, 152 + i * 18, -462 + i * 6, 1.2, 6101 + i, 'rgba(0,0,0,0.25)');
  new Pen(c, 6110).m(30, -150).l(100, -136).l(104, -118).l(26, -132).z().fill('#5A3E24').ink(2);
  new Pen(c, 6111).m(10, -136).q(40, -146, 84, -122).l(60, -84).q(30, -74, 8, -96).z().fill(SKIN).ink(2.2);
  for (let i = 0; i < 3; i++) { oval(c, -6, -112 + i * 14, 11, 7, 6120 + i).fill(SKIN).ink(1.8); line(c, -12, -112 + i * 14, -2, -112 + i * 14, 1, 6124 + i, 'rgba(120,70,50,0.5)'); }
  oval(c, 14, -128, 9, 12, 6128).fill(SKIN).ink(1.8);
  oval(c, 40, -110, 3, 2.4, 6129).fill('#B8826A'); oval(c, 52, -118, 2.4, 2, 6130).fill('#B8826A');
  c.restore();
  c.restore();
}
/* the pencil, drawn from the grip: its working end G below, its other end 60 above; the eraser down, or the point */
function pencil(c, eraserDown, G) {
  c.save(); if (!eraserDown) { c.translate(0, G - 60); c.scale(1, -1); c.translate(0, -(G - 60) - 0); c.translate(0, -(G - 60)); c.translate(0, G - 60); }
  const e = eraserDown ? G : -60, d = eraserDown ? -1 : 1, top = eraserDown ? -60 : G;
  c.restore();
  /* drawn end to end along y: from the working end a to the far end b */
  const a = G, b = -60, er = eraserDown, at = (k) => lerp(a, b, k), L = a - b;
  const yE0 = er ? a : b, yE1 = er ? a - 14 : b + 14, yF1 = er ? a - 26 : b + 26, yB1 = er ? b + 21 : a - 21, yG = er ? b + 5 : a - 5, yP = er ? b : a;
  new Pen(c, 6140).m(-7, yE0).l(-7, yE1).l(7, yE1).l(7, yE0).z().fill('#E88A9A').ink(1.6);
  new Pen(c, 6141).m(-7, yE1).l(7, yE1).l(7, yF1).l(-7, yF1).z().fill('#B8B8C4').ink(1.6);
  new Pen(c, 6144).m(-7, yF1).l(7, yF1).l(7, yB1).l(-7, yB1).z().fill('#F2C230').ink(1.8);
  line(c, -2, yF1, -2, yB1, 1, 6145, 'rgba(160,110,20,0.5)');
  new Pen(c, 6146).m(-7, yB1).l(7, yB1).l(1.6, yG).l(-1.6, yG).z().fill('#E8C89A').ink(1.6);
  new Pen(c, 6147).m(-1.6, yG).l(1.6, yG).l(0, yP).z().fill('#3A3A44').ink(1);
}
