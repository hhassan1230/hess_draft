/* ---------- No. 46 · Dinner Party (a strike) ----------
   Candlelight, a long table, Gloria hosting: "More wine, Murray?" The ball has the head of the table, a corner of the
   tablecloth in its finger holes. It leans back, and yanks. The cloth whips away; every plate, glass and candle stays
   exactly where it was, and a candle flickers. The pins go flying. Card: THE DISHES ARE FINE.
   (The room's: the finger holes, and the one glass that rings after.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, speed, bubble, shake, squash, land, antic, smear } from './kit.js';
import { PIN_H, CAST, intertitle } from './sets.js';

const ASK = 0.3, LOOK = 1.42, LEAN = 1.6, YANK = 1.98, GONE = 2.18, RING = 3.0, CARD = 3.7;
const TOP = 300, HEM = 372, SEAT = 346, BX = 50, BY = 278;
const GUESTS = [[6, 150], [2, 232], [4, 322], [5, 412], [9, 494], [7, 570]];   /* Bev, Deuce, Gloria hosting, Murray, Gary, Sal */
const look = (n) => Object.assign({}, CAST.find((r) => r[0] === n)[3]);
export const DINNER = {
  id: 'dinner', no: 46, title: 'Dinner Party', pool: 'strike', len: 5.1,
  cues: [[ASK, 'blink'], [LOOK, 'blink'], [LEAN, 'creak'], [YANK - 0.02, 'fwip'], [YANK, 'whoosh'], [YANK + 0.04, 'crash'], [YANK + 0.1, 'tink'], [YANK + 0.5, 'take'], [RING, 'tink'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE DISHES ARE FINE.'); return; }
    const ta = twos(t);
    c.save();
    const hk = seg(t, YANK, YANK + 0.25);
    if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 4 * (1 - hk)), 0);
    room(c, t);
    boil(Math.floor(ta * 12));
    chairs(c, t);
    guests(c, t, ta);
    host(c, t, ta);
    table(c, t, ta);
    if (t > ASK && t < 1.3) bubble(c, 290, 92, 'More wine, Murray?', 318, 196, 24, 5090, false, seg(t, ASK, ASK + 0.1));
    c.restore();
  },
};

/* the dining room: green paper, a painting, a chandelier, the floor */
function room(c, t) {
  boil(0, 0);
  c.fillStyle = '#23392E'; c.fillRect(-20, -20, W + 40, H + 40);
  for (let x = 0; x < W; x += 46) for (let y = 0; y < 300; y += 52) { c.fillStyle = 'rgba(214,190,120,0.07)'; c.beginPath(); c.ellipse(x + ((y / 52) % 2) * 23, y + 20, 8, 13, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#3A2418'; c.fillRect(-20, 360, W + 40, 130);
  for (let i = 0; i < 6; i++) line(c, -20, 380 + i * 18, W + 20, 380 + i * 18, 1.2, 5000 + i, 'rgba(0,0,0,0.3)');
  /* a still life, over the host */
  new Pen(c, 5010).m(260, 40).l(380, 40).l(380, 128).l(260, 128).z().fill('#B8862E').ink(2.4);
  new Pen(c, 5011).m(270, 50).l(370, 50).l(370, 118).l(270, 118).z().fill('#3A2A1E').ink(1.6);
  oval(c, 304, 96, 16, 14, 5012).fill('#B8262F').ink(1.4); oval(c, 330, 100, 13, 12, 5013).fill('#E8A33A').ink(1.4); oval(c, 318, 84, 9, 9, 5014).fill('#6A8A2A').ink(1.2);
  /* the candlelight */
  const g = c.createRadialGradient(320, 260, 30, 320, 260, 420); g.addColorStop(0, 'rgba(255,190,110,0.32)'); g.addColorStop(1, 'rgba(255,190,110,0)');
  c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
}
function chairs(c, t) {
  for (const [n, x] of GUESTS) {
    const fly = n === 7 && t > YANK ? Math.min(1, (t - YANK) * 3) : 0;      /* one chair goes over */
    c.save(); c.translate(x, SEAT); c.rotate(-fly * 0.5);
    new Pen(c, 5020 + n).m(-26, 0).l(-24, -126).q(0, -144, 24, -126).l(26, 0).z().fill('#4A1E1E').ink(2.2);
    new Pen(c, 5030 + n).m(-16, -12).l(-15, -110).q(0, -124, 15, -110).l(16, -12).z().fill('#7A2A2A').ink(1.6);
    c.restore();
  }
}
/* the guests, seated; at the yank they go, every one */
function guests(c, t, ta) {
  for (const [n, x] of GUESTS) {
    if (n === 4) continue;
    const h = PIN_H * 1.12, o = Object.assign({ id: 5100 + n, legs: 0 }, look(n));
    o.talk = t < YANK && n !== 5 ? Math.max(0, Math.sin(ta * 18 + n * 2)) * (t > 1.3 ? 1 : 0.6) : null;
    o.look = [lerp(-0.3, 0.3, rnd(n, 1, 5101)), 0.1];
    if (n === 5) {                                                           /* Murray: "Please." The glass up. */
      o.look = [-0.6, 0]; o.brows = 'up'; o.mouth = t > 1.1 ? 'smile' : 'flat';
      o.arms = { r: [-0.02, -0.04, -0.02, lerp(0.02, -0.18, E.back(seg(t, 1.05, 1.3))), true] };
      o.hold = { r: (cc, hx, hy, hh) => wine(cc, hx, hy - 0.04 * hh, hh * 0.32, 5150, t) };
    }
    if (t > LEAN && t < YANK) { o.look = [-1, 0]; o.talk = null; o.brows = 'up'; }
    if (t < YANK) { pin(c, x, SEAT, h, o); continue; }
    const u = t - YANK, vx = -300 + rnd(n, 2, 5102) * 700, vy = 900 + rnd(n, 3, 5102) * 500;
    o.take = 0.9; o.rot = (rnd(n, 4, 5102) - 0.5) * 18 * u; o.arms = { l: [0.1, -0.3, 0.2, -0.62, true], r: [0.1, -0.3, 0.2, -0.62, true] }; o.hold = null; o.talk = null; o.mouth = 'o'; o.legs = 0.12;
    [o.sx, o.sy] = squash(-0.6 * (1 - seg(u, 0, 0.3)));
    const y = SEAT - vy * u + 1300 * u * u;
    if (y > -h * 1.5) { smear(c, 2, 0.3, (j) => pin(c, x + vx * (u - (1 - j) * 0.03), SEAT - vy * (u - (1 - j) * 0.03), h, o)); pin(c, x + vx * u, y, h, o); }
  }
}
/* Gloria, at the middle of the table, hosting: she goes last, with her lashes */
function host(c, t, ta) {
  const x = 322, h = PIN_H * 1.16, o = Object.assign({ id: 5104, legs: 0 }, look(4));
  o.look = [0.7, -0.1]; o.mouth = t > ASK && t < 1.25 ? 'open' : 'smile'; o.talk = t > ASK && t < 1.25 ? Math.max(0, Math.sin(ta * 30)) : null; o.brows = 'up';
  o.arms = { r: [0.12, -0.04, 0.26, -0.12, true] };
  o.hold = { r: (cc, hx, hy, hh) => bottle(cc, hx, hy, hh * 0.42) };
  if (t > LEAN && t < YANK) { o.look = [-1, 0]; o.talk = null; o.mouth = 'flat'; }
  if (t < YANK + 0.04) { pin(c, x, SEAT, h, o); return; }
  const u = t - YANK - 0.04;
  o.take = 1; o.rot = -9 * u; o.mouth = 'o'; o.hold = null; o.arms = { l: [0.1, -0.3, 0.2, -0.62, true], r: [0.1, -0.3, 0.2, -0.62, true] }; o.legs = 0.12;
  const y = SEAT - 1150 * u + 1300 * u * u;
  if (y > -h * 1.5) pin(c, x - 160 * u, y, h, o);
}
/* the table: the cloth, then no cloth; the dishes, which do not move; the ball at the head with the cloth in its holes */
function table(c, t, ta) {
  const lean = antic(t, LEAN, YANK + 0.01) * 0.6 + (t >= YANK ? E.out2(seg(t, YANK, YANK + 0.08)) * 0.4 * (1 - seg(t, YANK + 0.2, YANK + 0.6)) : 0);
  const gone = t >= YANK;
  /* the table, bare under it all along */
  new Pen(c, 5200).m(80, TOP - 6).l(604, TOP - 6).l(604, TOP + 10).l(80, TOP + 10).z().fill('#6A3A22').ink(2.2);
  for (const x of [100, 584]) new Pen(c, 5201 + x).m(x - 9, TOP + 10).l(x + 9, TOP + 10).l(x + 7, 452).l(x - 7, 452).z().fill('#4A2416').ink(2);
  new Pen(c, 5205).m(86, TOP + 10).l(598, TOP + 10).l(598, TOP + 30).l(86, TOP + 30).z().fill('#5A2E1A').ink(1.8);
  /* the cloth, before */
  if (!gone) {
    const pull = lean * 16;
    new Pen(c, 5210).m(80 - pull, TOP - 7).l(604 - pull * 0.4, TOP - 7).l(606 - pull * 0.4, HEM).q(590, HEM + 10, 574, HEM).q(558, HEM + 10, 542, HEM).l(84 - pull, HEM).z().fill('#F6F2E8').ink(2.2);
    for (let i = 0; i < 9; i++) { const x = 120 + i * 56 - pull * (1 - i / 9); curve(c, x, TOP + 6, x - 4 - pull * 0.3, (TOP + HEM) / 2, x - 2, HEM - 4, 1.2, 5211 + i, 'rgba(120,110,100,0.35)'); }
    /* the corner, up to the ball */
    new Pen(c, 5225).m(80 - pull, TOP - 7).q(70 - pull, TOP - 14, BX + 14 - lean * 14, BY + 6).l(BX + 20 - lean * 14, BY + 14).q(76 - pull, TOP + 2, 84 - pull, TOP + 20).z().fill('#F6F2E8').ink(1.8);
  } else if (t < GONE + 0.1) {
    /* the cloth goes left so fast it is only a smear */
    const k = E.in2(seg(t, YANK, GONE)), x0 = 80 - 760 * k;
    c.save(); c.globalAlpha *= 1 - seg(t, GONE - 0.04, GONE + 0.1);
    new Pen(c, 5230).m(x0, TOP - 6).l(x0 + 520 * (1 - k * 0.6), TOP - 2).l(x0 + 520 * (1 - k * 0.6), TOP + 40).l(x0, HEM - 20).z().fill('#F6F2E8').ink(1.6);
    speed(c, x0 + 520 * (1 - k * 0.6) + 10, TOP + 20, 220, 30, 7, 5231, -1, 0.8);
    c.restore();
  }
  /* the dishes: exactly where they were; a shiver, and still */
  const shiver = gone ? Math.exp(-(t - YANK) * 9) : 0;
  const items = [[140, 'plate'], [170, 'glass'], [214, 'candles'], [262, 'plate'], [292, 'glass'], [330, 'roast'], [380, 'plate'], [408, 'glass'], [452, 'candles'], [500, 'plate'], [530, 'glass'], [574, 'bread']];
  items.forEach(([x, kind], i) => {
    const j = gone ? Math.sin((t - YANK) * (60 + i * 7) + i) * shiver : 0;
    c.save(); c.translate(x, TOP - 6); c.rotate(j * 0.08); c.translate(0, -Math.abs(j) * 2);
    dish(c, kind, t, i);
    c.restore();
  });
  /* the ball, at the head: the anticipation, the yank, the cloth left hanging from its holes */
  const bx = BX - lean * 16, [sx, sy] = squash(-lean * 0.5 + (t >= YANK ? land(t, YANK + 0.05, 0.3) * 0.5 : 0));
  new Pen(c, 5240).m(BX - 30, SEAT - 10).l(BX + 22, SEAT - 10).l(BX + 20, 452).l(BX - 28, 452).z().fill('#4A1E1E').ink(2);
  c.save(); c.translate(bx, BY); c.rotate(-lean * 0.25); c.scale(sx, sy); ball(c, 0, 0, 34, 0.4, 5241); c.restore();
  const eyesAt = t > LOOK && t < LEAN ? [0, 0] : t >= YANK + 0.3 ? [1, 0] : [1, 0.1];
  for (const s of [-1, 1]) { oval(c, bx - 8 + s * 10, BY - 12, 7, 8, 5242 + s).fill('#FFFFFF').ink(1.4); c.fillStyle = INK; c.beginPath(); c.arc(bx - 8 + s * 10 + eyesAt[0] * 2.5, BY - 12 + eyesAt[1] * 3, 2.6, 0, Math.PI * 2); c.fill(); }
  if (gone) new Pen(c, 5245).m(bx + 14, BY + 6).q(bx + 4, BY + 40, bx - 22, BY + 58).l(bx - 34, BY + 52).q(bx - 8, BY + 34, bx + 8, BY + 2).z().fill('#F6F2E8').ink(1.6);
}
function dish(c, kind, t, i) {
  if (kind === 'plate') { oval(c, 0, -3, 20, 5, 5300 + i).fill('#FFFFFF').ink(1.6); oval(c, 0, -4, 11, 2.6, 5320 + i).fill('#E8E2D6'); return; }
  if (kind === 'glass') { wine(c, 0, -2, 34, 5340 + i, t); return; }
  if (kind === 'roast') { oval(c, 0, -3, 30, 6, 5360).fill('#E8E2D6').ink(1.6); new Pen(c, 5361).m(-24, -5).q(-22, -34, 0, -36).q(22, -34, 24, -5).z().fill('#A8542A').ink(1.8); line(c, 18, -20, 30, -32, 3, 5362, '#F4EEDD'); return; }
  if (kind === 'bread') { new Pen(c, 5370).m(-20, -2).l(20, -2).l(16, -16).l(-16, -16).z().fill('#B8862E').ink(1.6); oval(c, -6, -18, 9, 6, 5371).fill('#E8B060').ink(1.2); oval(c, 7, -19, 8, 6, 5372).fill('#E8B060').ink(1.2); return; }
  /* candles: three, and their flames, which lean when the cloth goes and come back */
  line(c, 0, -2, 0, -40, 3, 5380 + i, '#B8862E'); line(c, -18, -40, 18, -40, 3, 5381 + i, '#B8862E');
  oval(c, 0, -2, 12, 3, 5382 + i).fill('#B8862E').ink(1.2);
  for (const dx of [-18, 0, 18]) {
    const top = dx ? -62 : -70;
    new Pen(c, 5390 + i * 3 + dx).m(dx - 4, -40).l(dx + 4, -40).l(dx + 4, top).l(dx - 4, top).z().fill('#F6F2E8').ink(1.2);
    const blow = t >= YANK ? Math.exp(-(t - YANK) * 4) * Math.cos((t - YANK) * 14) : 0, fl = Math.sin(t * 17 + dx + i) * 0.08 - blow * 0.9;
    c.save(); c.translate(dx, top); c.rotate(fl); new Pen(c, 5399 + i * 3 + dx).m(0, -16).q(6, -6, 0, 0).q(-6, -6, 0, -16).z().fill('#FFC24A').ink(1); c.restore();
  }
}
function wine(c, x, y, s, id, t) {
  new Pen(c, id).m(x - 0.2 * s, y - 0.62 * s).q(x - 0.22 * s, y - 0.3 * s, x, y - 0.28 * s).q(x + 0.22 * s, y - 0.3 * s, x + 0.2 * s, y - 0.62 * s).z().fill('rgba(214,232,240,0.55)').ink(1.4);
  new Pen(c, id + 1).m(x - 0.17 * s, y - 0.48 * s).q(x, y - 0.3 * s, x + 0.17 * s, y - 0.48 * s).z().fill('#8A1E2E');
  line(c, x, y - 0.28 * s, x, y, 1.6, id + 2); line(c, x - 0.13 * s, y, x + 0.13 * s, y, 1.8, id + 3);
}
function bottle(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.9);
  new Pen(c, 5450).m(-0.1 * s, 0.1 * s).l(-0.1 * s, -0.4 * s).q(-0.1 * s, -0.5 * s, -0.04 * s, -0.55 * s).l(-0.04 * s, -0.72 * s).l(0.04 * s, -0.72 * s).l(0.04 * s, -0.55 * s).q(0.1 * s, -0.5 * s, 0.1 * s, -0.4 * s).l(0.1 * s, 0.1 * s).z().fill('#2A4A2A').ink(1.6);
  new Pen(c, 5451).m(-0.1 * s, -0.24 * s).l(0.1 * s, -0.24 * s).l(0.1 * s, -0.04 * s).l(-0.1 * s, -0.04 * s).z().fill('#F4EEDD').ink(1.1);
  c.restore();
}
