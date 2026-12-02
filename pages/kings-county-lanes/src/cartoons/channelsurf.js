/* ---------- No. 22 · Channel Surf (the eighth strike in a row: the streak's fourth) ----------
   A remote flips once a second, and the ball is on every channel. CH 3, COOKING WITH GLORIA: "First, take ten pins…"
   Crash. CH 4, PIN NEWS AT 11, Bev at the desk: "This just in—" Crash. CH 7, AS THE PINS TURN, Sal and Rose in soft
   focus, facing each other for once: "Rose, I've always—" "Don't." Crash. CH 11, THE PINS OF THE SERENGETI: "Sensing
   danger, the herd…" Crash. CH 13: the ball on a couch, holding the remote. Card: THERE'S NOTHING ON BUT THE BALL.
   (The room's: the ball holding the remote.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, ball, bubble, speed, puff, shake } from './kit.js';
import { PIN_H, CAST, intertitle } from './sets.js';

const CH = [[0, 3], [1.0, 4], [2.0, 7], [3.0, 11], [4.0, 13]], HIT = 0.58, CARD = 5.2;
const look = (n) => Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
export const CHANNELSURF = {
  id: 'channelsurf', no: 22, title: 'Channel Surf', pool: 'streak', len: 6.4,
  cues: [[0.02, 'click'], [HIT - 0.04, 'whoosh'], [HIT, 'crash'], [1.0, 'click'], [1.0, 'snow', 0.08], [1.0 + HIT - 0.04, 'whoosh'], [1.0 + HIT, 'crash'], [1.0 + HIT + 0.02, 'bonk'],
    [2.0, 'click'], [2.0, 'snow', 0.08], [2.0 + HIT, 'crash'], [2.0 + HIT + 0.03, 'take'], [3.0, 'click'], [3.0, 'snow', 0.08], [3.0 + HIT, 'crash'], [3.0 + HIT + 0.05, 'slide', 0.3],
    [4.0, 'click'], [4.0, 'snow', 0.08], [4.55, 'click'], [4.75, 'blink'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THERE’S NOTHING ON', 'BUT THE BALL.', CARD + 0.45); return; }
    const ta = twos(t);
    let i = 0; while (i + 1 < CH.length && t >= CH[i + 1][0]) i++;
    const u = t - CH[i][0], hk = seg(u, HIT, HIT + 0.25);
    c.save();
    if (i < 4 && hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 6 * (1 - hk)), shake(Math.cos(t * 70) * 4 * (1 - hk)));
    boil(0, 0);
    [cooking, news, soap, serengeti, den][i](c, u, ta);
    c.restore();
    /* the change: a blink of snow, and the set's own channel number in the corner */
    if (u < 0.06 && i > 0) snow(c, t);
    if (u < 0.7) { c.save(); c.font = '900 30px "Courier New",monospace'; c.textAlign = 'right'; c.textBaseline = 'top'; c.lineWidth = 4; c.strokeStyle = '#003300'; c.strokeText('CH ' + String(CH[i][1]).padStart(2, '0'), W - 26, 22); c.fillStyle = '#5CFF5C'; c.fillText('CH ' + String(CH[i][1]).padStart(2, '0'), W - 26, 22); c.restore(); }
  },
};
function snow(c, t) {
  for (let i = 0; i < 900; i++) { const v = (rnd(i, Math.floor(t * 60), 9500) * 255) | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect(rnd(i, 1, 9501 + Math.floor(t * 60)) * W, rnd(i, 2, 9502 + Math.floor(t * 60)) * H, 6, 4); }
}
/* the ball through the set, left to right, and what it takes with it */
function crash(c, u, y, r, id) {
  if (u < HIT - 0.12 || u > HIT + 0.35) return;
  const x = -60 + (u - (HIT - 0.12)) * 1900;
  speed(c, x - r, y, 90, r * 1.3, 6, id, 1, 0.9); ball(c, x, y, r, x / r, id + 1);
}
const fly = (c, u, x, y, h, o, n) => {
  const k = u - HIT - 0.02; if (k < 0) { pin(c, x, y, h, o); return; }
  if (k > 1) return;
  o.take = 0.9; o.rot = (rnd(n, 1, 9590) - 0.3) * 10 * k; o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] }; o.legs = 0.16;
  pin(c, x + (300 + rnd(n, 2, 9590) * 300) * k, y - (800 + rnd(n, 3, 9590) * 300) * k + 900 * k * k, h, o);
};
/* a lower third: the show's name in a bar */
function lower(c, s, col, sub) {
  new Pen(c, 9505).m(28, 400).l(372, 400).l(360, 444).l(28, 444).z().fill(col).ink(2.2);
  text(c, s, 44, 422, 24, { font: FONT.cond, weight: 800, col: '#FFFFFF', align: 'left' });
  if (sub) { new Pen(c, 9506).m(28, 444).l(300, 444).l(300, 462).l(28, 462).z().fill('#14101A'); text(c, sub, 38, 453, 11, { font: FONT.cond, weight: 800, col: '#FFE9A0', align: 'left' }); }
}
/* CH 3: the kitchen; Gloria in a toque with a spoon; the counter goes, the pots go */
function cooking(c, u, ta) {
  c.fillStyle = '#F6D7C2'; c.fillRect(-40, -40, W + 80, H + 80);
  for (let x = 0; x < W; x += 40) for (let y = 0; y < 300; y += 40) { c.fillStyle = (x + y) % 80 ? '#FFFFFF' : '#9AD8D0'; c.fillRect(x + 1, y + 1, 38, 38); }
  new Pen(c, 9510).m(470, 120).l(600, 120).l(600, 250).l(470, 250).z().fill('#BFE6F4').ink(2); line(c, 535, 120, 535, 250, 2, 9511); line(c, 470, 185, 600, 185, 2, 9512);
  boil(Math.floor(ta * 12));
  const h = PIN_H * 1.3, x = 300, y = 360;
  const o = Object.assign({ id: 9520 }, look(4), { look: [0.1, 0.2], legs: 0, talk: u > 0.08 && u < 0.52 ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null });
  o.arms = { r: [0.14, 0.04, 0.3, -0.1, true], l: [-0.1, 0.1, -0.2, 0.16, true] };
  o.hold = { r: (cc, hx, hy, hh) => { line(cc, hx, hy, hx + 0.16 * hh, hy - 0.22 * hh, 4, 9521, '#C9965A'); oval(cc, hx + 0.18 * hh, hy - 0.26 * hh, 0.04 * hh, 0.06 * hh, 9522).fill('#C9965A').ink(1.2); } };
  if (u >= HIT - 0.05) { o.take = 0.8; o.talk = null; o.look = [-1, 0]; }
  fly(c, u, x, y, h, o, 4);
  if (u < HIT + 0.02) toque(c, x, y - h, h, 0);
  else { const k = u - HIT - 0.02; toque(c, x + 200 * k, y - h - 500 * k + 700 * k * k, h, k * 8); }
  /* the counter, the stove, the pots */
  const gone = u >= HIT + 0.02, k = gone ? u - HIT - 0.02 : 0;
  new Pen(c, 9525).m(80, 300).l(560, 300).l(560, 400).l(80, 400).z().fill('#E8E2D6').ink(2.4);
  c.fillStyle = '#C8262F'; c.fillRect(80, 300, 480, 10);
  for (const [px, col, id] of [[170, '#B8262F', 9530], [430, '#3A3A44', 9535]]) {
    const dx = gone ? (200 + rnd(id, 1, 9540) * 300) * k : 0, dy = gone ? -600 * k + 900 * k * k : 0, r = gone ? k * 9 : 0;
    c.save(); c.translate(px + dx, 290 + dy); c.rotate(r);
    new Pen(c, id).m(-34, -24).l(34, -24).l(30, 10).l(-30, 10).z().fill(col).ink(2); line(c, 34, -18, 56, -22, 4, id + 1);
    if (!gone) for (let i = 0; i < 3; i++) { const s = ((ta * 2 + i / 3) % 1); oval(c, -16 + i * 16, -34 - s * 30, 6 + s * 6, 5 + s * 4, id + 2 + i).fill('rgba(255,255,255,0.7)'); }
    c.restore();
  }
  crash(c, u, 268, 34, 9545);
  lower(c, 'COOKING WITH GLORIA', '#C8262F', 'TONIGHT: TEN PINS, ONE BALL');
  if (u > 0.08 && u < 0.56) bubble(c, 470, 70, 'First, take ten pins…', 330, 150, 22, 9548, false, seg(u, 0.08, 0.18));
}
function toque(c, x, y, h, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 9549).m(-0.2 * h, 0.04 * h).l(0.2 * h, 0.04 * h).l(0.22 * h, -0.12 * h).q(0.34 * h, -0.36 * h, 0.08 * h, -0.34 * h).q(0, -0.46 * h, -0.1 * h, -0.34 * h).q(-0.36 * h, -0.34 * h, -0.22 * h, -0.12 * h).z().fill('#FFFFFF').ink(2);
  line(c, -0.21 * h, -0.04 * h, 0.21 * h, -0.04 * h, 1.4, 9550);
  c.restore();
}
/* CH 4: the newsroom; Bev at the desk; the desk goes, the papers go */
function news(c, u, ta) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0F2A5A'); g.addColorStop(1, '#081430'); c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
  for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(120,170,255,0.08)'; c.fillRect(i * 90 - 20, 0, 40, 300); }
  /* the graphic over her shoulder */
  new Pen(c, 9560).m(380, 70).l(580, 70).l(580, 196).l(380, 196).z().fill('#F4EEDD').ink(2);
  new Pen(c, 9561).m(380, 70).l(580, 70).l(580, 96).l(380, 96).z().fill('#C8262F');
  text(c, 'BREAKING', 480, 84, 16, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  oval(c, 450, 148, 22, 22, 9562).fill('#3B2350').ink(2); text(c, '?', 520, 148, 44, { font: FONT.display, weight: 900, col: '#C8262F' });
  boil(Math.floor(ta * 12));
  const h = PIN_H * 1.3, x = 250, y = 352;
  const o = Object.assign({ id: 9565 }, look(6), { legs: 0, look: [0, 0.1], talk: u > 0.08 && u < 0.5 ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null });
  o.arms = { l: [-0.04, 0.16, 0.1, 0.26, true], r: [-0.04, 0.16, 0.1, 0.26, true] };
  if (u >= HIT - 0.05) { o.take = 0.8; o.talk = null; o.look = [-1, 0]; }
  if (u < HIT + 0.02) pin(c, x, y, h, o);
  else fly(c, u, x, y, h, o, 6);
  /* the desk */
  const gone = u >= HIT + 0.02, k = gone ? u - HIT - 0.02 : 0;
  c.save(); if (gone) { c.translate(260 * k, -300 * k + 700 * k * k); c.rotate(k * 1.5); }
  new Pen(c, 9570).m(60, 300).l(470, 300).l(450, 420).l(80, 420).z().fill('#C9CDD6').ink(2.4);
  c.fillStyle = '#1F7F8C'; c.fillRect(70, 330, 380, 22);
  text(c, 'PIN NEWS AT 11', 260, 342, 15, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  c.restore();
  for (let i = 0; i < 5; i++) { const px = 200 + i * 30 + (gone ? (rnd(i, 1, 9575) - 0.3) * 600 * k : 0), py = 296 + (gone ? -500 * k * rnd(i, 2, 9575) + 600 * k * k : 0); c.save(); c.translate(px, py); c.rotate(gone ? k * (4 + i) : -0.05 + i * 0.03); new Pen(c, 9576 + i).m(-16, -2).l(16, -2).l(16, 2).l(-16, 2).z().fill('#FFFDF6').ink(1); c.restore(); }
  crash(c, u, 300, 34, 9580);
  lower(c, 'BEV, AT THE DESK', '#1F7F8C', 'THIS JUST IN');
  if (u > 0.08 && u < 0.56) bubble(c, 420, 240, 'This just in—', 300, 270, 22, 9585, false, seg(u, 0.08, 0.18));
}
/* CH 7: the soap; Sal and Rose, face to face for once, in soft focus; the ball between them */
function soap(c, u, ta) {
  const g = c.createRadialGradient(320, 220, 40, 320, 240, 420); g.addColorStop(0, '#E8A0B4'); g.addColorStop(1, '#5A2A40'); c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
  /* a window with the moon, a candle */
  new Pen(c, 9600).m(250, 60).l(390, 60).l(390, 200).l(250, 200).z().fill('#2A2050').ink(2.2); oval(c, 350, 100, 20, 20, 9601).fill('#FFF4C4'); line(c, 320, 60, 320, 200, 2, 9602); line(c, 250, 130, 390, 130, 2, 9603);
  new Pen(c, 9604).m(310, 300).l(330, 300).l(330, 344).l(310, 344).z().fill('#FFFDF6').ink(1.6);
  new Pen(c, 9605).m(320, 286).q(328, 296, 320, 302).q(312, 296, 320, 286).z().fill('#FFB347').ink(1.2);
  boil(Math.floor(ta * 12));
  const h = PIN_H * 1.4;
  const S = Object.assign({ id: 9610 }, look(7), { legs: 0.05, look: [1, 0], brows: 'worried', mouth: 'gulp', talk: u > 0.08 && u < 0.38 ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null });
  const R = Object.assign({ id: 9611 }, look(10), { legs: 0.05, look: [-1, 0], brows: 'angry', mouth: 'flat', talk: u > 0.42 && u < 0.54 ? 1 : null });
  S.arms = { r: [0.14, 0.0, 0.3, -0.08, true] };
  if (u >= HIT - 0.05) { S.take = 0.8; R.take = 0.8; S.talk = R.talk = null; }
  fly(c, u, 170, 420, h, S, 7);
  fly(c, u, 470, 420, h, R, 10);
  crash(c, u, 330, 36, 9620);
  /* soft focus: the edges go to cream */
  const v = c.createRadialGradient(320, 240, 150, 320, 240, 400); v.addColorStop(0, 'rgba(255,240,245,0)'); v.addColorStop(1, 'rgba(255,240,245,0.85)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  text(c, 'AS THE PINS TURN', 320, 452, 26, { font: FONT.display, weight: 900, col: '#7A2E4A' });
  if (u > 0.08 && u < 0.4) bubble(c, 210, 110, 'Rose, I’ve always—', 180, 190, 22, 9625, false, seg(u, 0.08, 0.18));
  if (u > 0.42 && u < 0.6) bubble(c, 470, 110, 'Don’t.', 460, 190, 26, 9626, false, seg(u, 0.42, 0.5));
}
/* CH 11: the savanna; the herd at the grass; heads up; the ball */
function serengeti(c, u, ta) {
  const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#FF8A3A'); g.addColorStop(1, '#FFD27A'); c.fillStyle = g; c.fillRect(-40, -40, W + 80, 380);
  oval(c, 470, 250, 70, 70, 9630).fill('#FFF1C4');
  c.fillStyle = '#C9963A'; c.fillRect(-40, 330, W + 80, 200); new Pen(c, 9631).m(-40, 330).l(W + 40, 330).ink(2);
  /* an acacia */
  line(c, 110, 330, 120, 210, 8, 9632, '#3A2418'); new Pen(c, 9633).m(40, 214).q(120, 170, 210, 210).q(120, 222, 40, 214).z().fill('#3A2418');
  for (let i = 0; i < 14; i++) line(c, 20 + i * 46, 352 + (i % 3) * 18, 26 + i * 46, 340 + (i % 3) * 18, 2, 9634 + i, '#8A6A2A');
  boil(Math.floor(ta * 12));
  const herd = [[5, 230], [2, 320], [3, 410], [8, 500]];
  const alert = seg(u, 0.22, 0.34);
  herd.forEach(([n, x], i) => {
    const o = Object.assign({ id: 9650 + n }, look(n), { legs: 0.1, rot: lerp(0.9, 0, alert) * (1 - (i % 2) * 0.15), look: alert > 0.5 ? [-1, 0] : [0.3, 1], open: n === 8 && alert < 0.5 ? 0 : 1 });
    if (alert > 0.5) { o.brows = 'up'; o.mouth = 'o'; }
    fly(c, u, x, 360 + (i % 2) * 8, PIN_H * 0.9, o, n);
  });
  crash(c, u, 330, 32, 9660);
  /* the narration, in the documentary's subtitle */
  if (u > 0.06) { new Pen(c, 9665).m(80, 412).l(560, 412).l(560, 448).l(80, 448).z().fill('rgba(0,0,0,0.6)'); text(c, u < 0.5 ? '“Sensing danger, the herd…”' : '“…oh dear.”', 320, 431, 20, { font: FONT.display, weight: 700, col: '#FFFDF6' }); }
  text(c, 'THE PINS OF THE SERENGETI', 320, 34, 20, { font: FONT.cond, weight: 800, col: '#5A2410' });
}
/* CH 13: the ball's den; the ball on the couch with the remote; it looks up at us */
function den(c, u, ta) {
  c.fillStyle = '#3A2A3A'; c.fillRect(-40, -40, W + 80, H + 80);
  c.fillStyle = '#4A3446'; for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 30, 330);
  c.fillStyle = '#6A4A34'; c.fillRect(-40, 330, W + 80, 200);
  /* the lamp, and its light */
  line(c, 520, 330, 520, 170, 4, 9670, '#C9A24A'); new Pen(c, 9671).m(490, 170).l(550, 170).l(536, 130).l(504, 130).z().fill('#F4D8A0').ink(2);
  const l = c.createRadialGradient(520, 190, 10, 520, 220, 220); l.addColorStop(0, 'rgba(255,220,150,0.3)'); l.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = l; c.fillRect(300, 0, 340, 480);
  /* the couch */
  new Pen(c, 9672).m(150, 230).q(150, 200, 180, 200).l(460, 200).q(490, 200, 490, 230).l(490, 360).l(150, 360).z().fill('#8A2E3A').ink(2.6);
  new Pen(c, 9673).m(130, 280).l(510, 280).l(510, 380).l(130, 380).z().fill('#A83A48').ink(2.6);
  for (const x of [130, 470]) new Pen(c, 9674 + x).m(x, 250).q(x, 236, x + 20, 236).q(x + 40, 236, x + 40, 250).l(x + 40, 380).l(x, 380).z().fill('#8A2E3A').ink(2.4);
  boil(Math.floor(ta * 12));
  /* the ball in its seat, the remote in a small glove */
  const bx = 320, by = 240, r = 58, notice = seg(u, 0.72, 0.82);
  ball(c, bx, by, r, 0.4, 9680);
  for (const s of [-1, 1]) { oval(c, bx + 6 + s * 16, by - 16, 11, 13, 9681 + s).fill('#FFFFFF').ink(1.6); c.fillStyle = INK; c.beginPath(); c.arc(bx + 6 + s * 16 + lerp(4, 0, notice), by - 14 + lerp(-4, 0, notice), 4.5, 0, Math.PI * 2); c.fill(); }
  if (notice > 0.5) curve(c, bx - 4, by + 18, bx + 8, by + 24, bx + 20, by + 18, 2.4, 9683);
  const click = u >= 0.55 && u < 0.62;
  curve(c, bx + 40, by + 20, bx + 66, by + 30, bx + 80, by + 12, 5, 9684);
  c.save(); c.translate(bx + 92, by + 2); c.rotate(-0.5 + (click ? 0.1 : 0));
  new Pen(c, 9685).m(-10, -30).l(10, -30).l(12, 30).l(-12, 30).z().fill('#2A2A30').ink(1.8);
  for (let i = 0; i < 6; i++) oval(c, -4 + (i % 2) * 8, -18 + Math.floor(i / 2) * 10, 2.5, 2.5, 9686 + i).fill(i === 0 ? '#C8262F' : '#9AA0AA');
  c.restore();
  oval(c, bx + 80, by + 12, 11, 10, 9692).fill(COL.glove).ink(1.6);
  /* the light from the set on its face */
  const s2 = c.createLinearGradient(0, 0, 0, H); s2.addColorStop(0, 'rgba(160,200,255,0.08)'); s2.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = s2; c.fillRect(0, 0, W, H);
}
