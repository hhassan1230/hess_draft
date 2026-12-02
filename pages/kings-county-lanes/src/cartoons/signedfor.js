/* ---------- No. 6 · Signed For (a messenger: a pin that crossed the deck for the corner, a special play) ----------
   A bike messenger in a helmet, the bag across him, comes through traffic and over the hood of a cab. A brownstone, a
   10 on the transom. He buzzes; Rose opens the door in her curlers. "Sign here." "And here." "Initial here." He hands
   her a box (FRAGILE, THIS SIDE UP) and is gone. She opens it: a boxing glove on a spring. She folds up like an
   accordion, wheezes back out, and tips over stiff; the box lands the right way up. Card: FRAGILE. THIS SIDE UP. NOT
   YOU. The messenger is whichever pin went across, the door whichever corner it went for: Sal for the 7. (The room's:
   the three signatures, the hop over the cab, the box landing right.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, bubble, speed, bang, star, puff, shake, PLAY } from './kit.js';
import { PIN_H, CAST, intertitle } from './sets.js';

const CUT = 1.2, BUZZ = 1.27, OPEN = 1.45, BOX = 2.95, GONE = 3.25, FLAPS = 3.4, POW = 3.55, SQ = 3.62, UP = 4.05, TIP = 4.42, CARD = 4.8;
const DX = 232, DY2 = 394, MX = 432;                           /* the doorway; the top step; where he stands */
const SIGN = [[1.62, 1.98, 'Sign here.'], [2.06, 2.42, 'And here.'], [2.5, 2.9, 'Initial here.']];
/* who: the corner the messenger went for, and the pin that went across (from the menu, Sal brings Rose hers) */
const who = () => {
  const o = PLAY.o, to = o && o.corner === 7 ? 7 : 10;
  let by = o && o.messenger != null ? o.messenger + 1 : (to === 10 ? 7 : 10);
  if (by === to) by = to === 10 ? 7 : 10;
  const look = (n) => (n === 1 ? { cap: true, brows: 'flat', mouth: 'flat' } : Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]));
  return { to, by, toLook: look(to), byLook: look(by) };
};

export const SIGNEDFOR = {
  id: 'signedfor', no: 6, title: 'Signed For', pool: 'messenger', len: 6.2,
  cues: [[0.05, 'whoosh'], [0.5, 'honk'], [0.7, 'fwip'], [0.97, 'clank'], [BUZZ, 'buzz'], [OPEN, 'creak'], [1.68, 'scribble', 0.28], [2.12, 'scribble', 0.28], [2.57, 'scribble', 0.2],
    [BOX, 'fwip'], [GONE, 'whoosh'], [FLAPS, 'rustle', 0.2], [POW, 'boing'], [POW + 0.01, 'bonkBig'], [SQ, 'flatten'], [UP, 'wheeze'], [TIP + 0.24, 'bonk'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'FRAGILE. THIS SIDE UP.', 'NOT YOU.', CARD + 0.45); return; }
    const P = who(), ta = twos(t);
    if (t < CUT) { street(c, t, ta, P); return; }
    stoop(c, t, ta, P);
  },
};

/* ---- the messenger's kit: a helmet, the bag across him ---- */
const kit = (vic) => (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 80); c.clip();
  new Pen(c, id + 81).m(-0.24 * h, -0.56 * h).l(-0.15 * h, -0.62 * h).l(0.26 * h, -0.14 * h).l(0.17 * h, -0.08 * h).z().fill('#2A3A4A').ink(lw * 0.7);
  c.restore();
  new Pen(c, id + 82).m(0.1 * h, -0.24 * h).l(0.36 * h, -0.26 * h).l(0.38 * h, -0.02 * h).l(0.12 * h, 0).z().fill('#E2B23A').ink(lw * 0.9);
  new Pen(c, id + 83).m(0.1 * h, -0.24 * h).l(0.36 * h, -0.26 * h).l(0.35 * h, -0.14 * h).l(0.11 * h, -0.12 * h).z().fill('#C8962A').ink(lw * 0.8);
  if (vic) return;
  new Pen(c, id + 84).m(-0.2 * h, -0.9 * h).q(-0.21 * h, -1.13 * h, 0, -1.14 * h).q(0.21 * h, -1.13 * h, 0.2 * h, -0.9 * h).z().fill('#2FA88C').ink(lw);
  for (let i = -1; i <= 1; i++) line(c, i * 0.07 * h, -1.08 * h, i * 0.08 * h, -0.98 * h, lw * 0.9, id + 86 + i, '#14302A');
  line(c, -0.19 * h, -0.9 * h, -0.13 * h, -0.7 * h, lw * 0.6, id + 89);
};
/* the house's own, for the door: curlers, and a robe with a belt */
const robe = (k) => (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 80); c.clip();
  c.fillStyle = '#D98FB0'; c.fillRect(-0.3 * h, -0.62 * h, 0.6 * h, 0.64 * h);
  new Pen(c, id + 81).m(-0.09 * h, -0.6 * h).l(0.09 * h, -0.6 * h).l(0.02 * h, -0.36 * h).z().fill(COL.pin);
  line(c, -0.09 * h, -0.6 * h, 0.04 * h, -0.34 * h, lw * 0.8, id + 82);
  c.fillStyle = '#B86A90'; c.fillRect(-0.3 * h, -0.3 * h, 0.6 * h, 0.05 * h);
  /* the accordion: folds across her while she is squashed */
  if (k > 0.01) for (let i = 0; i < 9; i++) { const y = -0.98 * h + i * 0.11 * h; c.fillStyle = 'rgba(40,20,30,' + (0.28 * k) + ')'; c.fillRect(-0.3 * h, y, 0.6 * h, 0.05 * h); line(c, -0.3 * h, y, 0.3 * h, y, lw * 0.7, id + 90 + i); }
  c.restore();
  pinBody(c, 0, 0, h, id + 80).ink(lw);
  for (let i = 0; i < 5; i++) { const x = (-0.14 + i * 0.07) * h, y = -0.98 * h - Math.sin((i / 4) * Math.PI) * 0.03 * h; c.save(); c.translate(x, y); c.rotate(Math.PI / 2); new Pen(c, id + 100 + i).m(-0.035 * h, -0.025 * h).l(0.035 * h, -0.025 * h).l(0.035 * h, 0.025 * h).l(-0.035 * h, 0.025 * h).z().fill(['#F2A6C8', '#9AD0E8', '#F2E07A'][i % 3]).ink(lw * 0.7); c.restore(); }
};

/* ---- the street: brownstones, the cab, the bike ---- */
function street(c, t, ta, P) {
  boil(0, 0);
  c.fillStyle = '#6A4434'; c.fillRect(0, 0, W, 340);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 170 - 20;
    c.fillStyle = i % 2 ? '#734A38' : '#664030'; c.fillRect(x0, 0, 170, 340);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { const wx = x0 + 34 + k * 66, wy = 40 + r * 110; new Pen(c, 9700 + i * 8 + r * 2 + k).m(wx, wy).l(wx + 40, wy).l(wx + 40, wy + 70).l(wx, wy + 70).z().fill('#2A2A3A').ink(2); line(c, wx + 20, wy, wx + 20, wy + 70, 1.4, 9740 + i * 4 + r * 2 + k); c.fillStyle = 'rgba(255,220,150,0.18)'; c.fillRect(wx + 2, wy + 2, 17, 66); }
    new Pen(c, 9760 + i).m(x0, 0).l(x0 + 170, 0).l(x0 + 170, 14).l(x0, 14).z().fill('#4A2E24').ink(1.6);
    new Pen(c, 9765 + i).m(x0 + 120, 340).l(x0 + 160, 340).l(x0 + 160, 260).l(x0 + 120, 260).z().fill('#2F4A3A').ink(1.6);
  }
  c.fillStyle = '#8A8A92'; c.fillRect(0, 340, W, 30); new Pen(c, 9770).m(0, 370).l(W, 370).ink(2.4);
  c.fillStyle = '#2E2C34'; c.fillRect(0, 372, W, 110);
  for (let x = 0; x < W; x += 80) { c.fillStyle = '#E2B23A'; c.fillRect(x + 10, 466, 44, 5); }
  boil(Math.floor(ta * 12));
  cab(c, t, ta);
  /* the bike: across, then up over the cab's hood, and away */
  const bx = -80 + (t - 0.08) * 820, hop = seg(t, 0.66, 0.96), by = 444 - Math.sin(hop * Math.PI) * 132 + (hop > 0 && hop < 1 ? 0 : 0);
  rider(c, bx, by, ta, P, hop > 0 && hop < 1 ? -0.2 * Math.sin(hop * Math.PI) : 0, t * 22);
  speed(c, bx - 40, by - 50, 70, 60, 5, 9771, 1, 0.8);
}
function cab(c, t, ta) {
  const fx = 740 - (t - 0.3) * 640, honk = t >= 0.5 && t < 0.75;
  if (fx > 700 || fx < -260) return;
  c.save(); c.translate(fx, 0);
  /* the driver, in the window */
  c.save(); c.beginPath(); c.rect(60, 344, 46, 30); c.clip();
  pin(c, 86, 420, 62, { id: 9780, look: [-1, 0], brows: 'angry', mouth: honk ? 'open' : 'frown' });
  c.restore();
  new Pen(c, 9781).m(0, 404).q(4, 382, 30, 378).l(52, 376).l(66, 340).l(170, 340).l(190, 376).l(222, 380).q(232, 384, 232, 404).l(232, 436).l(0, 436).z().fill('#F2C230').ink(2.4);
  new Pen(c, 9782).m(60, 376).l(70, 346).l(108, 346).l(108, 376).z().fill('rgba(170,210,230,0.45)').ink(1.8);
  new Pen(c, 9783).m(114, 376).l(114, 346).l(164, 346).l(180, 376).z().fill('rgba(170,210,230,0.45)').ink(1.8);
  for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#1A1418' : '#F2C230'; c.fillRect(20 + i * 20, 396, 20, 7); }
  new Pen(c, 9784).m(96, 340).l(140, 340).l(136, 326).l(100, 326).z().fill('#F4EEDD').ink(1.6);
  text(c, 'TAXI', 118, 333, 10, { font: FONT.cond, weight: 800, col: INK });
  for (const x of [46, 186]) { oval(c, x, 436, 21, 21, 9785 + x).fill('#1A1418').ink(2); oval(c, x, 436, 9, 9, 9786 + x).fill('#B8BCC6').ink(1.4); }
  oval(c, 6, 398, 6, 5, 9787).fill('#FFF4C4').ink(1.4);
  if (honk) { for (let i = 0; i < 3; i++) line(c, -10, 390 + (i - 1) * 12, -26, 386 + (i - 1) * 18, 2.4, 9788 + i); }
  c.restore();
}
/* the messenger on his bike: a frame, two wheels going round, him on top with his legs going */
function rider(c, x, y, ta, P, rot, ph) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (const wx of [-36, 36]) {
    oval(c, wx, 0, 23, 23, 9790 + wx).ink(3);
    for (let i = 0; i < 3; i++) { const a = ph + i * Math.PI / 3; line(c, wx - Math.cos(a) * 21, -Math.sin(a) * 21, wx + Math.cos(a) * 21, Math.sin(a) * 21, 1, 9791 + i + wx, '#6A6A72'); }
  }
  const F = '#C8262F';
  line(c, -36, 0, -2, -6, 3, 9800, F); line(c, -2, -6, -14, -44, 3, 9801, F); line(c, -14, -44, -36, 0, 3, 9802, F);
  line(c, -14, -44, 24, -46, 3, 9803, F); line(c, 24, -46, -2, -6, 3, 9804, F); line(c, 24, -46, 36, 0, 3, 9805, F);
  line(c, 24, -46, 20, -60, 3, 9806); line(c, 14, -62, 30, -58, 3, 9807);
  new Pen(c, 9808).m(-26, -48).l(-6, -50).l(-8, -44).l(-24, -43).z().fill(INK);
  const o = Object.assign({ id: 9810 + P.by }, P.byLook, { legs: 0.42, run: ph, rot: 0.3, look: [1, 0], dress: kit(P.by === 1) });
  if (P.by !== 8) o.open = 1;
  o.arms = { r: [0.22, -0.02, 0.44, 0.08, true], l: [0.2, 0.02, -0.04, 0.12, false] };
  if (o.look && P.by === 8) o.open = 0;
  pin(c, -12, -4, 92, o);
  c.restore();
}

/* ---- the stoop: the door, the house, the signing, the box ---- */
function stoop(c, t, ta, P) {
  c.save(); c.translate(W / 2, H / 2); c.scale(1.14, 1.14); c.translate(-300, -292);
  boil(0, 0); facade(c, t, P); boil(Math.floor(ta * 12));
  /* the bike against the railing, at the right */
  bikeLeaning(c);
  if (t >= OPEN) recipient(c, t, ta, P);
  door(c, t);
  if (t < GONE + 0.25) messenger(c, t, ta, P);
  for (const [a, b, s] of SIGN) if (t >= a && t < b) bubble(c, 494, 214, s, MX + 8, 262, 22, 9830 + a * 10, false, seg(t, a, a + 0.12));
  c.restore();
}
function facade(c, t, P) {
  c.fillStyle = '#6A4434'; c.fillRect(-20, -20, W + 40, H + 40);
  c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 24; y < 400; y += 30) c.fillRect(-20, y, W + 40, 2);
  /* windows either side, a light on in one */
  for (const [wx, lit] of [[28, false], [404, true]]) {
    new Pen(c, 9840 + wx).m(wx, 150).l(wx + 90, 150).l(wx + 90, 300).l(wx, 300).z().fill(lit ? '#5A4A3A' : '#2A2A3A').ink(2.2);
    if (lit) { c.fillStyle = 'rgba(255,210,140,0.35)'; c.fillRect(wx + 3, 153, 84, 144); }
    line(c, wx + 45, 150, wx + 45, 300, 1.6, 9841 + wx); line(c, wx, 225, wx + 90, 225, 1.6, 9842 + wx);
    new Pen(c, 9843 + wx).m(wx - 8, 150).l(wx + 98, 150).l(wx + 94, 140).l(wx - 4, 140).z().fill('#8A6050').ink(1.8);
  }
  /* the door's surround, the cornice, the transom and its number */
  new Pen(c, 9850).m(140, 398).l(140, 120).l(324, 120).l(324, 398).z().fill('#7A5242').ink(2.2);
  new Pen(c, 9851).m(126, 120).l(338, 120).l(330, 100).l(134, 100).z().fill('#8A6050').ink(2.2);
  new Pen(c, 9852).m(160, 128).l(304, 128).l(304, 172).l(160, 172).z().fill('#1E1A24').ink(1.8);
  text(c, String(P.to), DX, 151, 32, { font: FONT.display, weight: 900, col: '#E8C46A' });
  new Pen(c, 9853).m(160, 178).l(304, 178).l(304, 396).l(160, 396).z().fill('#231A1E').ink(2);
  c.fillStyle = 'rgba(255,200,130,0.12)'; c.fillRect(162, 180, 140, 214);
  /* the buzzer */
  new Pen(c, 9854).m(334, 246).l(352, 246).l(352, 286).l(334, 286).z().fill('#C9A24A').ink(1.6);
  for (let i = 0; i < 3; i++) oval(c, 343, 255 + i * 11, 3.5, 3.5, 9855 + i).fill(t >= BUZZ && t < BUZZ + 0.3 && i === 1 ? '#FFF4C4' : '#5A4A2A').ink(1);
  /* the stoop */
  for (let i = 0; i < 4; i++) { const y = 396 + i * 22; new Pen(c, 9860 + i).m(110 - i * 16, y).l(354 + i * 16, y).l(354 + i * 16, y + 22).l(110 - i * 16, y + 22).z().fill(i % 2 ? '#7E5646' : '#8A6250').ink(1.8); }
  c.fillStyle = '#6A6A72'; c.fillRect(354 + 64, 396, W, 100);
  for (const s of [-1, 1]) { const x0 = s < 0 ? 104 : 360; line(c, x0, 340, x0 + s * 70, 470, 3, 9870 + s, '#1A1418'); for (let i = 0; i <= 4; i++) line(c, x0 + s * i * 17, 340 + i * 32, x0 + s * i * 17, 396 + i * 22, 2, 9872 + s * 6 + i, '#1A1418'); }
}
function bikeLeaning(c) {
  c.save(); c.translate(560, 448); c.rotate(-0.08);
  for (const wx of [-36, 36]) oval(c, wx, 0, 23, 23, 9880 + wx).ink(3);
  const F = '#C8262F';
  line(c, -36, 0, -2, -6, 3, 9881, F); line(c, -2, -6, -14, -44, 3, 9882, F); line(c, -14, -44, -36, 0, 3, 9883, F);
  line(c, -14, -44, 24, -46, 3, 9884, F); line(c, 24, -46, -2, -6, 3, 9885, F); line(c, 24, -46, 36, 0, 3, 9886, F);
  line(c, 24, -46, 20, -60, 3, 9887); line(c, 14, -62, 30, -58, 3, 9888);
  new Pen(c, 9889).m(-26, -48).l(-6, -50).l(-8, -44).l(-24, -43).z().fill(INK);
  c.restore();
}
/* the door: shut, then swung in to a sliver against its hinge */
function door(c, t) {
  const k = E.out2(seg(t, OPEN, OPEN + 0.14)), xr = lerp(304, 178, k), sk = k * 8;
  new Pen(c, 9890).m(160, 178).l(xr, 178 + sk).l(xr, 396 - sk).l(160, 396).z().fill('#2F4A3A').ink(2);
  if (k < 0.9) {
    const w = xr - 160;
    for (const [y0, y1] of [[194, 278], [292, 380]]) new Pen(c, 9891 + y0).m(160 + w * 0.12, y0 + sk * 0.5).l(160 + w * 0.88, y0 + sk * 0.5).l(160 + w * 0.88, y1 - sk * 0.5).l(160 + w * 0.12, y1 - sk * 0.5).z().ink(1.6, '#1E3226');
    oval(c, 160 + w * 0.84, 290, 5 * (1 - k * 0.6), 5, 9895).fill('#D9B24A').ink(1.2);
  }
}
/* the messenger at the door: buzzes, holds out the clipboard, hands over the box, tips his helmet, gone */
function messenger(c, t, ta, P) {
  const h = 118, o = Object.assign({ id: 9900 + P.by }, P.byLook, { legs: 0.12, look: [-1, 0.1], dress: kit(P.by === 1) });
  if (P.by === 8) o.open = 0;
  const talking = SIGN.some(([a, b]) => t >= a && t < b - 0.08);
  if (talking) { o.talk = Math.sin(ta * 34) > 0 ? 1 : 0; }
  let x = MX;
  if (t < OPEN) o.arms = { l: [0.1, -0.3, 0.075, -0.585, true] };                                     /* on the buzzer */
  else if (t < BOX) o.arms = { l: [0.16, -0.06, 0.4, -0.04, true] };                                  /* the clipboard out */
  else if (t < GONE - 0.1) o.arms = { l: [0.16, -0.06, 0.38, 0.02, true] };
  else o.arms = { r: [0.12, -0.3, 0.02, -0.66, true] };                                               /* the helmet, tipped */
  if (t >= GONE) { const u = t - GONE; x = MX + u * 1200; o.run = ta * 30; o.legs = 0.16; o.rot = 0.2; o.look = [1, 0]; }
  if (t < OPEN) x = MX - 60;
  pin(c, x, DY2 + 6, h, o);
  /* the clipboard, and what has been signed on it */
  if (t >= OPEN && t < BOX) {
    const hx = x - 0.17 * h - 0.4 * h, hy = DY2 + 6 - 0.12 * h - 0.43 * h - 0.04 * h;
    c.save(); c.translate(hx - 28, hy + 4); c.rotate(-0.08);
    new Pen(c, 9910).m(-26, -34).l(26, -34).l(26, 34).l(-26, 34).z().fill('#8A5A2B').ink(1.8);
    new Pen(c, 9911).m(-21, -27).l(21, -27).l(21, 30).l(-21, 30).z().fill('#FBF6EA').ink(1.2);
    for (let i = 0; i < 3; i++) { line(c, -16, -12 + i * 16, 16, -12 + i * 16, 1, 9912 + i, '#9AA0AA'); const a = SIGN[i][0] + 0.06, k = seg(t, a, a + 0.3); if (k > 0) scrawl(c, -16, -14 + i * 16, k, i === 2 ? 10 : 32, 9915 + i); }
    c.restore();
  }
  /* the box, from him to her */
  if (t >= BOX && t < BOX + 0.2) { const k = E.io(seg(t, BOX, BOX + 0.2)); box(c, lerp(x - 70, DX + 32, k), lerp(DY2 - 70, DY2 - 50, k), 0, 0); }
}
function scrawl(c, x, y, k, w, id) {
  const p = new Pen(c, id), n = Math.max(2, Math.floor(k * 12));
  p.m(x, y);
  for (let i = 1; i <= n; i++) { const u = i / 12; p.l(x + u * w, y + (i % 2 ? -5 : 3) * (i % 3 ? 1 : 0.5)); }
  p.ink(1.4, COL.penBlue);
}
/* the box: FRAGILE, THIS SIDE UP; flaps open; the glove on its spring */
function box(c, x, y, flaps, spring, glove) {
  c.save(); c.translate(x, y);
  if (flaps > 0) for (const s of [-1, 1]) { c.save(); c.translate(s * 30, -22); c.rotate(s * flaps * 2.2); new Pen(c, 9920 + s).m(0, 0).l(-s * 30, 0).l(-s * 30, -6).l(0, -6).z().fill('#B98A52').ink(1.6); c.restore(); }
  if (spring > 0) {
    const top = -22 - spring, n = 9, p = new Pen(c, 9923).m(0, -22);
    for (let i = 1; i <= n; i++) p.l(i % 2 ? -8 : 8, -22 - (spring * i) / n);
    p.l(0, top).ink(2.2, '#8A90A0');
    if (glove) {
      oval(c, 0, top - 14, 20, 18, 9924).fill('#C8262F').ink(2);
      oval(c, -16, top - 8, 8, 9, 9925).fill('#C8262F').ink(1.6);
      new Pen(c, 9926).m(-10, top + 2).l(10, top + 2).l(8, top - 4).l(-8, top - 4).z().fill('#F4EEDD').ink(1.4);
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(6, top - 22, 6, 3, -0.5, 0, Math.PI * 2); c.fill();
    }
  }
  new Pen(c, 9927).m(-30, -22).l(30, -22).l(30, 22).l(-30, 22).z().fill('#C9985E').ink(2);
  line(c, -30, -16, 30, -16, 1.2, 9928, '#9A6E3A');
  text(c, 'FRAGILE', -2, -3, 13, { font: FONT.cond, weight: 800, col: '#C8262F', rot: -0.12 });
  text(c, 'THIS SIDE UP ↑', 0, 13, 8.5, { font: FONT.cond, weight: 800, col: INK });
  c.restore();
}
/* the corner: at the door, signs three times, takes the box, opens it, gets it, folds, unfolds, goes over */
function recipient(c, t, ta, P) {
  const h = 124;
  const squash = t < SQ ? 0 : t < UP ? E.out3(seg(t, SQ, SQ + 0.08)) : 1 - E.io(seg(t, UP, UP + 0.34));
  const sy = 1 - 0.58 * squash, tip = E.in2(seg(t, TIP, TIP + 0.26));
  const o = Object.assign({ id: 9940 + P.to }, P.toLook, { legs: 0.1, look: [1, 0], brows: 'angry', mouth: 'flat', sy, sx: 1 + 0.08 * squash, dress: robe(squash) });
  o.rot = -tip * 1.52 + (t >= TIP + 0.26 ? Math.sin(seg(t, TIP + 0.26, TIP + 0.4) * Math.PI) * 0.06 : 0);
  /* signing: her hand to the clipboard, going */
  const signing = SIGN.some(([a, b]) => t >= a + 0.06 && t < a + 0.36);
  if (t < BOX) o.arms = signing ? { r: [0.3, -0.02, 0.62 + Math.sin(ta * 50) * 0.03, -0.02 + Math.cos(ta * 50) * 0.02, true] } : { r: [0.1, 0.08, 0.16, 0.2, true] };
  else if (t < POW + 0.06) o.arms = { l: [-0.1, 0.12, -0.24, 0.24, true], r: [0.08, 0.12, 0.33, 0.24, true] };
  else if (t < TIP) o.arms = { l: [0.1, -0.2, 0.2, -0.42, true], r: [0.1, -0.2, 0.2, -0.42, true] };
  else o.arms = { l: [-0.04, 0.06, -0.04, 0.24, false], r: [0.04, 0.06, 0.06, 0.24, false] };
  if (t >= BOX && t < FLAPS) o.mouth = 'frown';
  if (t >= FLAPS && t < POW) { o.look = [0.4, 0.8]; o.brows = 'up'; }
  if (t >= POW && t < UP) { o.cross = true; o.mouth = 'o'; o.brows = null; }
  if (t >= UP && t < TIP) { o.open = 0.5; o.mouth = 'gulp'; o.brows = 'worried'; o.look = [0, 0]; }
  if (t >= TIP) { o.open = 0.4; o.mouth = 'flat'; o.brows = 'flat'; o.look = [0, 0]; }
  pin(c, DX, DY2, h, o);
  /* the box: in her hands, then down onto the step the right way up */
  if (t >= BOX + 0.2) {
    const chest = DY2 - 0.1 * h - (0.43 - 0.24) * h;
    const drop = E.in2(seg(t, POW + 0.06, POW + 0.22));
    const bx = lerp(DX + 0.26 * h, DX + 0.26 * h + 26, drop), by = lerp(chest, DY2 - 22, drop) - (drop >= 1 ? Math.sin(seg(t, POW + 0.22, POW + 0.34) * Math.PI) * 6 : 0);
    const flaps = E.back(seg(t, FLAPS, FLAPS + 0.12));
    const reach = chest - (DY2 - 0.1 * h - 0.74 * h) - 22;
    const sp = t < POW ? 0 : t < POW + 0.06 ? reach * E.out3(seg(t, POW, POW + 0.05)) : lerp(reach, 40, E.out2(seg(t, POW + 0.06, POW + 0.22))) + Math.sin((t - POW) * 24) * 9 * Math.exp(-(t - POW) * 2.4);
    box(c, bx, by, flaps, sp, t >= POW);
    if (t >= POW && t < POW + 0.14) bang(c, DX + 0.26 * h, DY2 - 0.1 * h - 0.76 * h, 34, 9960, '#FFF6D6');
  }
  /* stars, while she is folded */
  if (t >= SQ + 0.06 && t < UP) for (let i = 0; i < 3; i++) { const a = (t - SQ) * 8 + i * 2.1; star(c, DX + Math.cos(a) * 30, DY2 - 0.1 * h - 0.9 * h * sy - 10 + Math.sin(a) * 6, 7, a, 9965 + i); }
  if (t >= TIP + 0.24) puff(c, DX - 120, DY2 - 6, 30, seg(t, TIP + 0.24, TIP + 0.6), 9970, 6);
}
