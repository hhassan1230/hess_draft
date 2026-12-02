/* ---------- No. 119 · War Stories (a nine) ----------
   The pin you left, in a rocking chair under a blanket, tells a fresh rack of nine young pins about the day the ball
   came, the long way round: the ball they had back then, the fella who leaned on him for eleven years, whether it was
   a Tuesday. The young pins nod off one by one, a snore going up from each. The sweep bar comes down and takes all
   nine. He doesn't notice: "…and that's why you never trust a Tuesday." Card: THE YOUNG PINS DID NOT ASK.
   (The room's: the tangents and the sweep.) */
import { W, H, INK, COL, FONT, PLAY, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, zee, MOTION } from './kit.js';
import { DY, EDGE, PIN_H, VIC_H, CAST, deckSet, intertitle } from './sets.js';

const LINES = [[0.35, ['It was 1962.', "Or '63."]], [1.4, ['We had a different ball then.', 'Called it Dolores.']], [2.5, ['Dolores had two holes', 'and a temper.']],
  [3.55, ['A fella leaned on me eleven years.', 'Never said why.']], [4.95, ["…and that's why you never", 'trust a Tuesday.']]];
const SAY = 0.95, DROP = 4.45, SWEEP = 4.72, PIT = 5.3, CARD = 6.1;
const RX = 112, SEAT = DY - 34, ZS = 1.28, ZX = 292, ZY = 250;
const KIDS = [[236, DY - 12], [284, DY - 12], [332, DY - 12], [380, DY - 12], [428, DY - 12], [260, DY + 3], [308, DY + 3], [356, DY + 3], [404, DY + 3]];
const ORDER = [4, 0, 7, 2, 8, 5, 1, 6, 3];
const asleepAt = (i) => 1.55 + ORDER.indexOf(i) * 0.3;
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]));
const barX = (t) => (t < SWEEP ? 196 : lerp(196, 560, E.io(seg(t, SWEEP, PIT))));
export const WARSTORIES = {
  id: 'warstories', no: 119, title: 'War Stories', pool: 'nine', len: 7.3,
  cues: [[0.05, 'creak'], [LINES[0][0], 'mumble', 0.9], [LINES[1][0], 'mumble', 1.0], [1.9, 'creak'], [LINES[2][0], 'mumble', 0.9], [2.2, 'snore'], [LINES[3][0], 'mumble', 1.1], [3.3, 'snore'],
    [3.8, 'creak'], [4.1, 'snore'], [DROP, 'winch', 0.25], [SWEEP - 0.02, 'clank'], [SWEEP + 0.05, 'slide', 0.55], [LINES[4][0], 'mumble', 1.0], [PIT - 0.12, 'bonk'], [PIT, 'bonk'], [PIT + 0.1, 'bonk'], [5.6, 'creak'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE YOUNG PINS DID NOT ASK.'); return; }
    const ta = twos(t);
    c.save();
    c.translate(W / 2, H / 2); c.scale(ZS, ZS); c.translate(-ZX, -ZY);
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    kids(c, t, ta);
    sweepBar(c, t);
    oldTimer(c, t, ta);
    c.restore();
    talk(c, t);
  },
};
/* the pin you left (the 10 from the menu) */
const teller = () => { const o = PLAY.o; return o && o.left && o.left.length ? o.left[0] : 10; };
/* the rocker, the blanket, the spectacles, the pin who will not stop talking */
function oldTimer(c, t, ta) {
  const n = teller(), h = n === 1 ? VIC_H : PIN_H, rock = Math.sin(t * 2.3) * 0.07 * (MOTION.calm ? 0.4 : 1);
  c.save(); c.translate(RX, DY - 2); c.rotate(rock); c.translate(-RX, -(DY - 2));
  /* the chair's back and its rockers */
  new Pen(c, 11900).m(RX - 40, SEAT + 4).l(RX - 52, SEAT - 118).l(RX + 2, SEAT - 124).l(RX + 2, SEAT + 4).z().fill('#7A4A26').ink(2.4);
  for (let i = 0; i < 3; i++) line(c, RX - 44 + i * 14, SEAT - 108, RX - 38 + i * 14, SEAT - 4, 2, 11901 + i, '#4A2A16');
  new Pen(c, 11905).m(RX - 70, DY - 6).q(RX, DY + 10, RX + 74, DY - 8).ink(5, '#5A3418');
  for (const lx of [RX - 36, RX + 34]) line(c, lx, SEAT + 2, lx + (lx < RX ? -4 : 4), DY - 2, 4, 11906 + lx, '#5A3418');
  new Pen(c, 11908).m(RX - 46, SEAT).l(RX + 46, SEAT).l(RX + 44, SEAT + 8).l(RX - 44, SEAT + 8).z().fill('#8A5A34').ink(2.2);
  /* him */
  const saying = LINES.some(([t0]) => t >= t0 && t < t0 + SAY), o = Object.assign({ id: 11910 + n }, look(n));
  delete o.tag; delete o.sling;
  o.look = [1, 0.15]; o.open = 0.5; o.brows = 'flat'; o.mouth = 'flat';
  if (saying) o.talk = Math.abs(Math.sin(t * 15)) > 0.4 ? 1 : 0;
  o.arms = { r: [0.12, 0.1, 0.24, 0.08 + Math.sin(t * 5) * 0.04 * (saying ? 1 : 0), true], l: [0.06, 0.12, 0.08, 0.26, true] };
  pin(c, RX, SEAT, h, o);
  /* the spectacles */
  c.save(); c.translate(RX, SEAT);
  for (const s of [-1, 1]) oval(c, s * 0.064 * h, -0.8 * h, 0.07 * h, 0.07 * h, 11920 + s).ink(Math.max(1.6, h * 0.018), '#5A4A3A');
  line(c, -0.006 * h, -0.81 * h, 0.006 * h, -0.81 * h, Math.max(1.6, h * 0.018), 11922, '#5A4A3A');
  c.restore();
  /* the blanket over the knees */
  new Pen(c, 11930).m(RX - 44, SEAT - 0.3 * h).q(RX, SEAT - 0.34 * h, RX + 48, SEAT - 0.28 * h).l(RX + 52, SEAT + 26).q(RX, SEAT + 32, RX - 46, SEAT + 24).z().fill('#8A2E2E').ink(2.4);
  c.save(); new Pen(c, 11930).m(RX - 44, SEAT - 0.3 * h).q(RX, SEAT - 0.34 * h, RX + 48, SEAT - 0.28 * h).l(RX + 52, SEAT + 26).q(RX, SEAT + 32, RX - 46, SEAT + 24).z(); c.clip();
  c.fillStyle = 'rgba(246,238,219,0.35)'; for (let i = -3; i <= 3; i++) { c.fillRect(RX + i * 16 - 2, SEAT - 0.4 * h, 5, 0.4 * h + 40); c.fillRect(RX - 60, SEAT - 0.25 * h + (i + 3) * 10, 120, 3); }
  c.restore();
  for (let i = 0; i < 9; i++) line(c, RX - 42 + i * 11, SEAT + 26 + Math.sin(i) * 2, RX - 43 + i * 11, SEAT + 33, 1.4, 11931 + i, '#8A2E2E');
  c.restore();
}
/* the young pins: bright-eyed, then nodding off one at a time, then swept */
function kids(c, t, ta) {
  const bx = barX(t);
  KIDS.forEach(([x0, y0], i) => {
    const h = 64, z = asleepAt(i), dozing = seg(t, z - 0.35, z), asleep = t >= z;
    const o = { id: 11950 + i, look: [-1, 0.05], brows: 'up', mouth: 'smile', open: 1 };
    if (i === 3) o.cap = true;
    let x = x0, y = y0, rot = 0;
    if (dozing > 0) { o.open = Math.max(0, 1 - dozing * 1.1); o.brows = 'flat'; o.mouth = dozing > 0.5 ? 'o' : 'flat'; o.look = [-0.6, 0.6]; }
    if (asleep) { const lean = (i % 2 ? 1 : -1) * 0.14; rot = lean + Math.sin(t * 2 + i) * 0.015; o.sy = 1 + Math.sin(t * 2.4 + i) * 0.02; }
    /* before they fall asleep, a slow blink or two */
    if (!dozing && Math.sin(t * 3 + i * 2.1) > 0.97) o.open = 0.1;
    /* the sweep: pushed along in front of the bar, over, and into the pit */
    let gone = 0;
    if (t >= SWEEP && bx + 12 > x0 - 14) {
      const push = bx + 14 + (i % 4) * 4;
      x = Math.max(x0, push); rot = lerp(rot, 1.4, seg(x - x0, 0, 60));
      if (x > EDGE) { gone = x - EDGE; y = y0 + gone * gone * 0.05; }
    }
    o.rot = rot;
    if (gone > 0) { c.save(); c.beginPath(); c.rect(-200, -200, W + 400, DY - 18 + 200); c.rect(-200, -200, EDGE + 200, H + 400); c.clip(); }
    pin(c, x, y, h, o);
    if (gone > 0) c.restore();
    if (asleep && gone === 0) for (let k = 0; k < 2; k++) { const ph = ((t - z) * 0.7 + k * 0.5 + i * 0.13) % 1; zee(c, x + 10 + ph * 20, y - h * 1.05 - ph * 40, 12 + ph * 8, Math.sin(ph * Math.PI), 11970 + i * 2 + k); }
  });
}
/* the Machine's sweep bar: down from the masking unit, then the whole way to the pit */
function sweepBar(c, t) {
  if (t < DROP || t > PIT + 0.35) return;
  const down = E.in2(seg(t, DROP, SWEEP)), x = barX(t), y = lerp(40, DY + 4, down), up = seg(t, PIT, PIT + 0.35);
  const yy = y - up * 260;
  line(c, x + 6, -140, x + 6, yy - 80, 5, 11990, '#5E6470');
  new Pen(c, 11991).m(x - 8, yy - 84).l(x + 16, yy - 84).l(x + 16, yy).l(x - 8, yy).z().fill('#2A2730').ink(2.6);
  c.fillStyle = COL.honey; c.fillRect(x - 8, yy - 84, 24, 7);
}
/* his story, in bubbles that do not stop coming */
function talk(c, t) {
  for (const [t0, lines] of LINES) {
    if (t < t0 || t >= t0 + SAY + 0.08) continue;
    const pop = seg(t, t0, t0 + 0.12), n = teller(), h = n === 1 ? VIC_H : PIN_H;
    const tx = W / 2 + (RX + 26 - ZX) * ZS, ty = H / 2 + (SEAT - 0.74 * h - ZY) * ZS + Math.sin(t * 2.3) * 4;
    bubble2(c, 366, 74, lines, tx, ty, 23, 11995, pop);
  }
}
function bubble2(c, x, y, lines, tx, ty, size, id, pop) {
  c.save();
  if (pop < 1 && !MOTION.calm) { const k = E.back(pop); c.translate(tx, ty); c.scale(k, k); c.translate(-tx, -ty); }
  c.font = '700 ' + size + 'px ' + FONT.hand;
  const w = Math.max(...lines.map((s) => c.measureText(s).width)) + 36, lh = size * 1.12, h = lines.length * lh + size * 0.9, r = 22;
  const l = x - w / 2, rr = x + w / 2, tp = y - h / 2, bt = y + h / 2, bx = Math.max(l + r + 10, Math.min(rr - r - 10, tx + 40));
  new Pen(c, id).m(l + r, tp).l(rr - r, tp).q(rr, tp, rr, tp + r).l(rr, bt - r).q(rr, bt, rr - r, bt).l(bx + 12, bt).l(tx, ty).l(bx - 12, bt).l(l + r, bt).q(l, bt, l, bt - r).l(l, tp + r).q(l, tp, l + r, tp).z().fill('#FFFDF6').ink(2.4);
  lines.forEach((s, i) => text(c, s, x, y - ((lines.length - 1) * lh) / 2 + i * lh + 2, size, { font: FONT.hand, weight: 700, col: INK }));
  c.restore();
}
