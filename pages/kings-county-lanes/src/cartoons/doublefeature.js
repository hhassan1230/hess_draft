/* ---------- No. 10 · Double Feature (a double: two strikes running, a special play) ----------
   The drive-in on a summer night. The marquee: TONIGHT, BALL and BALL II: THIS TIME IT'S PERSONAL. Gloria at the wheel
   of a convertible, Gary and Deuce in the back with a tub of popcorn. On the screen a ball comes down a lane at the
   audience, getting bigger. Gary: "It's just like the first one." It isn't: it comes out through the screen and lands
   in the driver's seat. The pins go up, and so does the popcorn. The projector runs on: THE END? Gary comes down into
   the back seat wearing the tub: "Better than the first one." Card: NOW SHOWING: THE SAME THING TWICE. (The room's:
   the subtitle, the film that runs on with a hole in it, Gary's review.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, bubble, speed, shake } from './kit.js';
import { PIN_H, intertitle } from './sets.js';

const SX0 = 214, SX1 = 602, SY0 = 34, SY1 = 248, HX = 408, HY = 148, HR = 44;     /* the screen; the middle of the picture */
const FILM = 1.3, OUT = 2.78, LAND = 3.3, BACK = 3.95, TUB = 4.12, CARD = 4.9, GY = 448;
const PH = PIN_H * 0.84;
/* who sits where: [number, x, base y, size, look] */
const SEATS = { gloria: [4, 300, 402, 1, { lashes: true, mouth: 'smile' }], gary: [9, 168, 402, 1, { brows: 'up', mouth: 'smile', tag: '$4.99' }], deuce: [2, 190, 394, 0.93, { brows: 'up', mouth: 'smile' }] };

export const DOUBLEFEATURE = {
  id: 'doublefeature', no: 10, title: 'Double Feature', pool: 'double', len: 6.3,
  cues: [[0.05, 'projector', 4.7], [0.32, 'sting'], [0.7, 'chew', 0.6], [FILM + 0.1, 'rumble', 0.6], [2.42, 'take'], [OUT, 'crash'], [OUT + 0.04, 'whoosh'],
    [LAND, 'bonkBig'], [LAND + 0.02, 'popcorn', 1.3], [LAND + 0.05, 'boing'], [BACK, 'bonk'], [TUB, 'pop'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'NOW SHOWING:', 'THE SAME THING TWICE.', CARD + 0.45); return; }
    const ta = twos(t), hk = seg(t, LAND, LAND + 0.35);
    c.save();
    /* two cuts in to the car, for Gary */
    if ((t >= 1.4 && t < 2.32) || t >= 3.92) { c.translate(W / 2, H / 2); c.scale(1.55, 1.55); c.translate(-240, -318); }
    if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 5 * (1 - hk)), shake(Math.cos(t * 70) * 4 * (1 - hk)));
    boil(0, 0); sky(c); boil(Math.floor(ta * 12));
    marquee(c, t);
    screen(c, t, ta);
    lot(c, t);
    car(c, t, ta);
    popcorn(c, t);
    /* the ball, out of the picture and down into the front seat */
    if (t >= OUT && t < LAND) {
      const k = seg(t, OUT, LAND), x = lerp(HX, 296, E.out2(k)), y = lerp(HY, 358, k) - Math.sin(k * Math.PI) * 120, r = lerp(20, 32, k);
      speed(c, x + r * 0.6, y, 60, r * 1.3, 5, 9531, -1, 0.8);
      ball(c, x, y, r, -t * 9, 9530);
    }
    scraps(c, t);
    if (t >= 1.45 && t < 2.25) bubble(c, 196, 268, 'It’s just like the first one.', 178, 312, 20, 9540, false, seg(t, 1.45, 1.57));
    if (t >= 4.25) bubble(c, 196, 268, 'Better than the first one.', 178, 312, 20, 9541, false, seg(t, 4.25, 4.37));
    c.restore();
  },
};

function sky(c) {
  const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#080C20'); g.addColorStop(0.75, '#1E1636'); g.addColorStop(1, '#3A2340');
  c.fillStyle = g; c.fillRect(-40, -40, W + 80, 360);
  c.fillStyle = '#F6EEDB';
  for (let i = 0; i < 46; i++) { const x = rnd(i, 1, 9500) * W, y = rnd(i, 2, 9500) * 270, r = 0.6 + rnd(i, 3, 9500) * 1.2; c.globalAlpha = 0.45 + rnd(i, 4, 9500) * 0.5; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1;
  /* the ground: the lot, the screen's light on it */
  c.fillStyle = '#16121C'; c.fillRect(-40, 292, W + 80, 220);
  const r = c.createRadialGradient(HX, 300, 10, HX, 300, 300); r.addColorStop(0, 'rgba(200,210,235,0.22)'); r.addColorStop(1, 'rgba(200,210,235,0)');
  c.fillStyle = r; c.fillRect(-40, 292, W + 80, 220);
  new Pen(c, 9501).m(-40, 292).l(W + 40, 292).ink(1.6, '#2A2236');
}
/* the marquee: a board on two poles, its bulbs chasing */
function marquee(c, t) {
  for (const x of [44, 150]) { new Pen(c, 9502 + x).m(x - 4, 230).l(x + 4, 230).l(x + 4, 296).l(x - 4, 296).z().fill('#2A2530').ink(1.6); }
  new Pen(c, 9505).m(14, 54).l(180, 54).l(180, 236).l(14, 236).z().fill('#3A1E2E').ink(2.4);
  new Pen(c, 9506).m(24, 64).l(170, 64).l(170, 92).l(24, 92).z().fill('#14101A').ink(1.4);
  text(c, 'DRIVE-IN', 97, 79, 22, { font: FONT.cond, weight: 800, col: '#FF6FA8', outline: 3, outlineCol: '#5A1030' });
  new Pen(c, 9507).m(24, 100).l(170, 100).l(170, 226).l(24, 226).z().fill('#F4EEDD').ink(1.6);
  text(c, 'TONIGHT · 2 FEATURES', 97, 112, 11, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  text(c, 'BALL', 97, 138, 30, { font: FONT.cond, weight: 800, col: INK });
  text(c, 'BALL II', 97, 174, 30, { font: FONT.cond, weight: 800, col: INK });
  text(c, 'THIS TIME IT’S', 97, 200, 13, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  text(c, 'PERSONAL', 97, 215, 13, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  const step = Math.floor(t * 8);
  const bulbs = [];
  for (let i = 0; i <= 11; i++) bulbs.push([14 + i * (166 / 11), 54]);
  for (let i = 1; i <= 11; i++) bulbs.push([180, 54 + i * (182 / 11)]);
  for (let i = 10; i >= 0; i--) bulbs.push([14 + i * (166 / 11), 236]);
  for (let i = 10; i >= 1; i--) bulbs.push([14, 54 + i * (182 / 11)]);
  bulbs.forEach(([x, y], i) => { c.fillStyle = (i + step) % 3 === 0 ? '#FFE9A0' : '#7A5A30'; c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); });
}
/* the screen, and what is on it: the leader, the title, the lane with the ball coming down it; then the hole, and the
   film running on regardless */
function screen(c, t, ta) {
  for (const x of [262, 554]) { new Pen(c, 9510 + x).m(x - 7, SY1).l(x + 7, SY1).l(x + 9, 296).l(x - 9, 296).z().fill('#2A2530').ink(1.8); }
  line(c, 262, 276, 554, 276, 4, 9512, '#2A2530');
  new Pen(c, 9513).m(SX0 - 8, SY0 - 8).l(SX1 + 8, SY0 - 8).l(SX1 + 8, SY1 + 8).l(SX0 - 8, SY1 + 8).z().fill('#2A2530').ink(2.4);
  c.save(); c.beginPath(); c.rect(SX0, SY0, SX1 - SX0, SY1 - SY0); c.clip();
  if (t < 0.3) { c.fillStyle = '#E6E8F0'; c.fillRect(SX0, SY0, SX1 - SX0, SY1 - SY0); }
  else if (t < FILM) {
    c.fillStyle = '#120C0E'; c.fillRect(SX0, SY0, SX1 - SX0, SY1 - SY0);
    const k = E.back(seg(t, 0.3, 0.5));
    c.save(); c.translate(HX, HY - 14); c.scale(k, k);
    text(c, 'BALL II', 0, 0, 74, { font: FONT.display, weight: 900, col: '#F2D27A', outline: 4, outlineCol: '#5A2A10' });
    c.restore();
    if (t >= 0.62) text(c, 'THIS TIME IT’S PERSONAL', HX, HY + 52, 18, { font: FONT.cond, weight: 800, col: '#E9DDC2' });
  } else lane(c, t);
  if (t >= 3.6) {
    c.fillStyle = '#0E0A0C'; c.fillRect(SX0, SY0, SX1 - SX0, SY1 - SY0);
    text(c, 'THE END?', HX, HY, 64, { font: FONT.display, weight: 900, col: '#F2E6CF' });
  }
  /* the projector's light, a little uneven */
  const g = c.createRadialGradient(HX, HY, 20, HX, HY, 260); g.addColorStop(0, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = g; c.fillRect(SX0, SY0, SX1 - SX0, SY1 - SY0);
  c.restore();
  if (t >= OUT) hole(c, t);
}
/* the film: a lane seen from the pins' end, a bowler at the far end, the ball coming at us. At OUT it leaves */
function lane(c, t) {
  c.fillStyle = '#1A1014'; c.fillRect(SX0, SY0, SX1 - SX0, SY1 - SY0);
  new Pen(c, 9514).m(HX - 2, HY + 4).l(HX + 2, HY + 4).l(HX + 250, SY1 + 2).l(HX - 250, SY1 + 2).z().fill('#C9965A');
  for (let i = -4; i <= 4; i++) line(c, HX + i * 0.4, HY + 5, HX + i * 50, SY1, 1, 9515 + i, 'rgba(120,80,40,0.5)');
  new Pen(c, 9524).m(HX - 2, HY + 4).l(HX - 250, SY1 + 2).l(HX - 330, SY1 + 2).l(HX - 3, HY + 4).z().fill('#2A1A1E');
  new Pen(c, 9525).m(HX + 2, HY + 4).l(HX + 250, SY1 + 2).l(HX + 330, SY1 + 2).l(HX + 3, HY + 4).z().fill('#2A1A1E');
  /* the bowler at the far end, in the follow-through */
  c.fillStyle = '#2A1A22'; c.beginPath(); c.arc(HX - 1, HY - 9, 2.4, 0, Math.PI * 2); c.fill(); c.fillRect(HX - 2.5, HY - 7, 4, 8); line(c, HX, HY - 4, HX + 6, HY - 10, 1.4, 9526, '#2A1A22');
  if (t >= OUT) return;
  const k = seg(t, FILM + 0.1, OUT), z = 1 - 0.975 * k, s = 0.035 / z, r = Math.min(400, s * 112);
  ball(c, HX, HY + 4 - r * 0.15 + s * 30, r, -t * 4, 9527);
}
/* the hole the ball left: the night through it, the screen torn back around it */
function hole(c, t) {
  const k = E.out3(seg(t, OUT, OUT + 0.12)), r = HR * k;
  if (r < 1) return;
  const p = new Pen(c, 9528);
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = r * (0.78 + rnd(i, 1, 9528) * 0.36); const x = HX + Math.cos(a) * rr, y = HY + Math.sin(a) * rr; if (i === 0) p.m(x, y); else p.l(x, y); }
  p.z().fill('#120E26').ink(2);
  c.fillStyle = '#F6EEDB'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(HX - 20 + rnd(i, 5, 9528) * 40, HY - 18 + rnd(i, 6, 9528) * 36, 1.1, 0, Math.PI * 2); c.fill(); }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3, x = HX + Math.cos(a) * r * 0.9, y = HY + Math.sin(a) * r * 0.9;
    new Pen(c, 9529 + i).m(x, y).l(x + Math.cos(a + 0.5) * 14 * k, y + Math.sin(a + 0.5) * 14 * k).l(x + Math.cos(a) * 18 * k, y + Math.sin(a) * 18 * k).z().fill('#C9CCD6').ink(1.4);
  }
}
/* bits of the screen, out with the ball */
function scraps(c, t) {
  const u = t - OUT; if (u < 0 || u > 0.8) return;
  for (let i = 0; i < 6; i++) {
    const a = -2.6 + i * 0.5 + rnd(i, 1, 9535) * 0.3, v = 260 + rnd(i, 2, 9535) * 200;
    const x = HX + Math.cos(a) * v * u, y = HY + Math.sin(a) * v * u + 600 * u * u;
    c.save(); c.translate(x, y); c.rotate(u * (8 + i)); c.globalAlpha = 1 - seg(u, 0.5, 0.8);
    new Pen(c, 9536 + i).m(-7, -5).l(8, -4).l(5, 6).l(-6, 4).z().fill('#C9CCD6').ink(1.2);
    c.restore();
  }
}
/* the rest of the lot: two cars' shapes in the dark, a speaker post by ours */
function lot(c, t) {
  for (const [x, w] of [[300, 120], [470, 130]]) {
    new Pen(c, 9580 + x).m(x, 312).q(x + 6, 290, x + w * 0.3, 288).l(x + w * 0.62, 286).q(x + w * 0.9, 290, x + w, 304).l(x + w, 314).l(x, 314).z().fill('#0D0A12').ink(1.2, '#2E2842');
  }
  line(c, 470, 300, 470, 446, 5, 9590, '#3A3446');
  new Pen(c, 9591).m(456, 296).l(484, 296).l(484, 318).l(456, 318).z().fill('#4A4458').ink(1.6);
  for (let i = 0; i < 3; i++) line(c, 461, 302 + i * 6, 479, 302 + i * 6, 1, 9592 + i, '#2A2436');
}
/* the convertible, side on, nose to the screen; who is in it; the tub */
function car(c, t, ta) {
  const dip = t >= LAND ? Math.sin(seg(t, LAND, LAND + 0.7) * Math.PI * 3) * 9 * (1 - seg(t, LAND, LAND + 0.7)) : 0;
  c.save(); c.translate(0, dip);
  /* the seats */
  for (const x of [146, 272]) { new Pen(c, 9600 + x).m(x - 8, 392).q(x - 12, 336, x + 2, 330).q(x + 14, 332, x + 12, 392).z().fill('#F4EEDD').ink(1.8); curve(c, x - 4, 388, x - 6, 344, x + 4, 338, 1.4, 9602 + x, '#B8262F'); }
  /* who is in it */
  sitter(c, t, ta, 'deuce'); sitter(c, t, ta, 'gary'); sitter(c, t, ta, 'gloria');
  if (t >= LAND) ball(c, 298, 360, 32, -0.4, 9606);
  /* the windshield */
  new Pen(c, 9607).m(326, 352).l(304, 304).l(312, 302).l(336, 352).z().fill('rgba(180,220,235,0.35)').ink(2, '#D6DCE6');
  /* the body: two tones, the fin, the chrome */
  const body = new Pen(c, 9608).m(36, 360).q(40, 336, 58, 318).l(70, 318).q(82, 344, 120, 352).l(330, 352).q(380, 352, 422, 372).l(428, 400).l(428, 414)
    .l(392, 414).q(388, 384, 360, 384).q(332, 384, 328, 414).l(160, 414).q(156, 384, 130, 384).q(104, 384, 100, 414).l(40, 414).z();
  body.fill('#3FA7A0').ink(2.6);
  c.save(); body.fill('#3FA7A0'); c.clip(); c.fillStyle = '#A6DCD4'; c.fillRect(0, 340, 440, 24); c.restore();
  new Pen(c, 9608).m(36, 360).q(40, 336, 58, 318).l(70, 318).q(82, 344, 120, 352).l(330, 352).q(380, 352, 422, 372).l(428, 400).l(428, 414)
    .l(392, 414).q(388, 384, 360, 384).q(332, 384, 328, 414).l(160, 414).q(156, 384, 130, 384).q(104, 384, 100, 414).l(40, 414).z().ink(2.6);
  line(c, 50, 366, 410, 372, 3, 9609, '#E8ECF2'); line(c, 50, 366, 410, 372, 1, 9610, INK);
  line(c, 232, 356, 230, 410, 1.6, 9611); oval(c, 220, 368, 7, 2.5, 9612).fill('#D6DCE6').ink(1.2);
  new Pen(c, 9613).m(420, 380).l(436, 384).l(436, 408).l(424, 410).z().fill('#D6DCE6').ink(2);
  oval(c, 414, 376, 7, 6, 9614).fill('#FFF4C4').ink(1.6);
  new Pen(c, 9615).m(30, 384).l(46, 380).l(46, 408).l(32, 408).z().fill('#D6DCE6').ink(2);
  oval(c, 46, 330, 5, 9, 9616).fill('#C8262F').ink(1.4);
  for (const x of [130, 360]) { oval(c, x, 414, 27, 27, 9617 + x).fill('#1A1418').ink(2.2); oval(c, x, 414, 17, 17, 9618 + x).fill('#F4EEDD').ink(1.4); oval(c, x, 414, 9, 9, 9619 + x).fill('#D6DCE6').ink(1.4); }
  /* the speaker, hooked on the door */
  new Pen(c, 9620).m(330, 350).l(352, 350).l(352, 366).l(330, 366).z().fill('#4A4458').ink(1.6);
  curve(c, 352, 360, 420, 320, 470, 318, 1.6, 9621, '#2A2436');
  puff(c, 300, 336, 58, seg(t, LAND, LAND + 0.55), 9605, 9);
  c.restore();
}
function sitter(c, t, ta, who) {
  const [n, x, y, sz, look] = SEATS[who], h = PH * sz, o = Object.assign({ id: 9640 + n }, look);
  o.look = [0.8, -0.4];
  if (who === 'gary' && t < 1.4) { o.mouth = null; o.talk = Math.sin(ta * 40) > 0 ? 1 : 0; }
  if (who === 'gary' && t >= 1.45 && t < 2.25) o.talk = Math.sin(ta * 34) > 0 ? 1 : 0;
  if (t >= 2.42 && t < LAND) { o.take = Math.min(0.85, seg(t, 2.42, 2.6) * 0.85); o.rot = -0.12 * seg(t, 2.42, 2.7); o.talk = null; o.look = [0.6, -0.6]; }
  if (who === 'gary') {
    const tub = (cc, hx, hy, hh) => { const w = hh * 0.2, tt = hh * 0.22; new Pen(cc, 9650).m(hx - w * 0.6, hy - tt).l(hx + w * 0.6, hy - tt).l(hx + w * 0.45, hy + tt * 0.3).l(hx - w * 0.45, hy + tt * 0.3).z().fill('#F4EEDD').ink(1.4); for (let i = -1; i <= 1; i++) { cc.fillStyle = '#C8262F'; cc.fillRect(hx + i * w * 0.36 - w * 0.08, hy - tt, w * 0.16, tt * 1.3); } if (t < LAND) for (let i = 0; i < 5; i++) oval(cc, hx - w * 0.45 + i * w * 0.22, hy - tt - 3 - (i % 2) * 3, 5, 4, 9651 + i).fill('#FFF3C4').ink(1); };
    if (t < LAND) { o.arms = { r: [0.12, 0.0, 0.22, -0.08, true], l: [-0.06, 0.04, -0.3, -0.04, true] }; o.hold = { r: tub }; }
  }
  if (who === 'deuce' && t < 2.42) o.arms = { r: [0.12, -0.02, -0.02, -0.12 - Math.abs(Math.sin(ta * 6)) * 0.05, true] };
  if (t < LAND) { pin(c, x, y, h, o); return; }
  /* up and out; Gary comes back down */
  const u = t - LAND;
  if (who === 'gary' && t >= BACK) {
    const k = seg(t, BACK, BACK + 0.14), sq = 1 - Math.sin(k * Math.PI) * 0.12;
    const up = E.out2(seg(t, TUB, TUB + 0.12));
    o.sy = sq; o.sx = 2 - sq; o.look = [0.5, -0.2]; o.open = 0.6; o.mouth = 'smile'; o.talk = t >= 4.25 && t < 4.85 ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null; o.brows = 'flat';
    o.arms = t < TUB + 0.12 ? { l: [0.06, -0.3, 0.02, -0.62, true], r: [0.06, -0.3, 0.02, -0.62, true] } : null;
    pin(c, x, y, h, o);
    tubHat(c, x, y - h * lerp(0.78, 1.02, up) * sq, h);
    return;
  }
  const fly = { gloria: [-220, -1300, -9], gary: [-80, -1250, 7], deuce: [140, -1350, 11] }[who];
  if (u > 0.9) return;
  o.take = 0.9; o.legs = 0.16; o.rot = fly[2] * u; o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] }; o.hold = null;
  pin(c, x + fly[0] * u, y + fly[1] * u + 900 * u * u, h, o);
}
/* the tub, on Gary's head, the right way up */
function tubHat(c, x, y, h) {
  const w = h * 0.34, tt = h * 0.28;
  new Pen(c, 9660).m(x - w * 0.42, y + tt * 0.5).l(x + w * 0.42, y + tt * 0.5).l(x + w * 0.56, y - tt * 0.5).l(x - w * 0.56, y - tt * 0.5).z().fill('#F4EEDD').ink(1.6);
  c.save(); new Pen(c, 9660).m(x - w * 0.42, y + tt * 0.5).l(x + w * 0.42, y + tt * 0.5).l(x + w * 0.56, y - tt * 0.5).l(x - w * 0.56, y - tt * 0.5).z(); c.clip();
  c.fillStyle = '#C8262F'; for (let i = -2; i <= 2; i++) c.fillRect(x + i * w * 0.26 - w * 0.06, y - tt, w * 0.12, tt * 2); c.restore();
  new Pen(c, 9660).m(x - w * 0.42, y + tt * 0.5).l(x + w * 0.42, y + tt * 0.5).l(x + w * 0.56, y - tt * 0.5).l(x - w * 0.56, y - tt * 0.5).z().ink(1.6);
  text(c, 'POP', x, y + 1, h * 0.09, { font: FONT.cond, weight: 800, col: INK });
}
/* the popcorn: up out of the tub at the landing, down over everything, onto the lot */
function popcorn(c, t) {
  if (t < LAND) return;
  const u = t - LAND;
  for (let i = 0; i < 46; i++) {
    const vx = (rnd(i, 1, 9670) - 0.45) * 520, vy = -380 - rnd(i, 2, 9670) * 520, floor = 404 + rnd(i, 3, 9670) * 66;
    let x = 196 + vx * u, y = 330 + vy * u + 520 * u * u;
    if (y > floor && u > 0.3) { const tl = (-vy + Math.sqrt(vy * vy + 4 * 520 * (floor - 330))) / (2 * 520); x = 196 + vx * tl; y = floor; }
    oval(c, x, y, 4.5, 3.6, 9671 + i).fill('#FFF3C4').ink(1);
  }
}
