/* ---------- No. 142 · Operators Are Standing By (the open-frame pool, reel two) ----------
   The machine's GOOD TRY!, and an infomercial cuts in. In black and white: a ball bouncing off a pin that won't go
   down. In colour: the PIN-B-GONE 2000. It flattens the host. But wait, there's more: an anvil. And more: a
   steamroller. "Operators are standing by!" The phone bank: the pins left standing, in headsets, not answering.
   Card: OPERATORS ARE STANDING BY. THAT'S THE PROBLEM. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, shake, MOTION } from './kit.js';
import { factory } from './factory.js';

const CUT = 1.0, COLOR = 2.0, SWING = 2.42, ANVIL = 2.95, ROLL = 3.55, BANK = 4.3, CARD = 5.2;
const HX = 230, HY = 380, HH = 150;                                  /* the host */

export const OPERATORS = {
  id: 'operators', no: 142, title: 'Operators Are Standing By', pool: 'open', len: 6.6,
  cues: [[0, 'factory'], [CUT, 'tape', 0.12], [1.25, 'bonk'], [1.55, 'bonk'], [1.8, 'slide', 0.3], [COLOR, 'sting'], [SWING + 0.1, 'flatten'], [ANVIL, 'fwip'], [ANVIL + 0.24, 'clang'], [ROLL, 'roller', 0.6], [ROLL + 0.42, 'flatten'], [BANK, 'ring', 0.9], [CARD, 'kaching']],
  draw(c, t) {
    if (t < CUT) { factory(c, t, { word: 'GOOD TRY!', size: 104 }); return; }
    if (t < CUT + 0.08) { snow(c, t); return; }
    if (t < COLOR) { problem(c, t); return; }
    if (t < BANK) { pitch(c, t); return; }
    if (t < CARD) { bank(c, t); return; }
    endSlate(c, t);
  },
};

function snow(c, t) { for (let i = 0; i < 300; i++) { const v = Math.floor(rnd(i, Math.floor(t * 60), 7901) * 255); c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect((i % 20) * 32, Math.floor(i / 20) * 32, 32, 32); } }
/* the caption strip infomercials talk in */
function caption(c, s, y, size, col, bg) {
  c.save(); c.font = '800 ' + size + 'px ' + FONT.cond; const w = c.measureText(s).width + 36;
  c.fillStyle = bg || '#C8102E'; c.fillRect(W / 2 - w / 2, y - size * 0.7, w, size * 1.4);
  c.restore();
  text(c, s, W / 2, y + 1, size, { font: FONT.cond, weight: 800, col: col || '#FFE14A', outline: 3, outlineCol: '#3A0710' });
}
/* black and white: the problem */
function problem(c, t) {
  const ta = twos(t);
  boil(0, 0);
  c.fillStyle = '#D8D2C2'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#A9A291'; c.fillRect(0, 330, W, H);
  line(c, 0, 330, W, 330, 2.4, 7910);
  boil(Math.floor(t * 12));
  /* the ball goes at it, and off it, and at it again */
  const u = (t - CUT) % 0.3 / 0.3, hits = Math.floor((t - CUT) / 0.3);
  const smug = { id: 150, legs: 0.08, brows: 'flat', mouth: 'smile', look: [-0.6, 0.2], rot: 0 };
  if (u < 0.2 && hits < 3) smug.rot = -0.08;
  pin(c, 400, 330, 140, smug);
  const bx = u < 0.5 ? lerp(120, 352, E.in2(u / 0.5)) : lerp(352, 160, E.out2((u - 0.5) / 0.5)), by = 330 - 38 - (u > 0.5 ? Math.sin((u - 0.5) * Math.PI) * 40 : 0);
  ball(c, bx, by, 38, -u * 4, 7911);
  if (u > 0.48 && u < 0.62) { c.save(); c.globalAlpha = 0.7; for (let i = 0; i < 5; i++) line(c, 354, 300 + i * 9 - 18, 370 + i * 3, 296 + i * 9 - 18, 2, 7912 + i); c.restore(); }
  /* the old film: grey it, scratch it */
  c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore();
  c.fillStyle = 'rgba(30,20,10,0.12)'; c.fillRect(0, 0, W, H);
  text(c, 'TIRED OF PINS THAT JUST…', W / 2, 400, 32, { font: FONT.cond, weight: 800, col: '#FFFFFF', outline: 4, outlineCol: '#111' });
  if (t > 1.5) text(c, 'WON’T… FALL?', W / 2, 440, 32, { font: FONT.cond, weight: 800, col: '#FFFFFF', outline: 4, outlineCol: '#111' });
}
/* the set: a studio in colour, the host in a loud jacket with a headset */
function studio(c) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1C5FC4'); g.addColorStop(1, '#0B2E6E'); c.fillStyle = g; c.fillRect(-60, -60, W + 120, H + 120);
  c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(W / 2, -40); c.lineTo(i * 90 - 40, H); c.lineTo(i * 90 + 5, H); c.closePath(); c.fill(); }
  c.fillStyle = '#E8E4DA'; c.fillRect(-60, HY, W + 120, H);
  line(c, -60, HY, W + 60, HY, 2.6, 7920);
}
function host(c, t, o2) {
  const o = Object.assign({ id: 151, legs: 0.1, brows: 'up', mouth: 'open', look: [0.6, -0.1], arms: { l: [0.14, -0.1, 0.22, -0.3, true], r: [0.16, -0.18, 0.34, -0.36, true] } }, o2 || {});
  const sx = o.sx || 1, sy = o.sy || 1;
  pin(c, HX, HY, HH, o);
  if (sy > 0.5) {
    /* the jacket and the headset, squashed along with him */
    c.save(); c.translate(HX, HY - 0.1 * HH); c.scale(sx, sy);
    new Pen(c, 7930).m(-HH * 0.17, -HH * 0.5).q(-HH * 0.25, -HH * 0.26, -HH * 0.15, -HH * 0.02).l(HH * 0.15, -HH * 0.02).q(HH * 0.25, -HH * 0.26, HH * 0.17, -HH * 0.5).q(0, -HH * 0.44, -HH * 0.17, -HH * 0.5).z().fill('#F2C230').ink(2.4);
    new Pen(c, 7931).m(-HH * 0.04, -HH * 0.48).l(0, -HH * 0.3).l(HH * 0.04, -HH * 0.48).z().fill('#C8102E').ink(1.8);
    c.fillStyle = '#C8102E'; for (let i = 0; i < 5; i++) c.fillRect(-HH * 0.16 + i * HH * 0.07, -HH * 0.2, HH * 0.03, HH * 0.03);
    curve(c, -HH * 0.13, -HH * 0.82, -HH * 0.13, -HH * 0.7, -HH * 0.04, -HH * 0.69, 2, 7932);
    oval(c, -HH * 0.035, -HH * 0.69, 3, 3, 7933).fill(INK);
    c.restore();
  }
}
/* the pitch: the product flattens him; but wait, there's more */
function pitch(c, t) {
  const ta = twos(t);
  boil(0, 0); studio(c); boil(Math.floor(t * 12));
  let o = {};
  /* the PIN-B-GONE 2000: a crane, a chain, a wrecking ball */
  const px = 470;
  new Pen(c, 7940).m(px - 50, HY).l(px + 50, HY).l(px + 40, HY - 26).l(px - 40, HY - 26).z().fill('#C8102E').ink(2.4);
  line(c, px + 20, HY - 26, px + 20, HY - 250, 9, 7941); line(c, px + 20, HY - 26, px + 20, HY - 250, 5, 7942, '#F2C230');
  line(c, px + 20, HY - 250, px - 110, HY - 250, 9, 7943); line(c, px + 20, HY - 250, px - 110, HY - 250, 5, 7944, '#F2C230');
  const pivot = [px - 110, HY - 250], sw = t < SWING ? -0.15 + Math.sin(t * 6) * 0.08 * (MOTION.calm ? 0 : 1) : t < SWING + 0.12 ? lerp(-0.15, 0.9, E.in2(seg(t, SWING, SWING + 0.12))) : 0.9 - 0.25 * E.out2(seg(t, SWING + 0.12, SWING + 0.6));
  const chain = 170, wx = pivot[0] - Math.sin(sw) * chain, wy = pivot[1] + Math.cos(sw) * chain;
  line(c, pivot[0], pivot[1], wx, wy, 3, 7945, '#5E6470');
  oval(c, wx, wy + 22, 30, 30, 7946).fill('#2A2730').ink(2.6);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(wx - 10, wy + 12, 8, 5, -0.5, 0, Math.PI * 2); c.fill();
  text(c, 'PIN-B-GONE 2000', px + 20, HY - 12, 15, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  /* the host: pitching, flattened, back up with a wheeze, flattened again, rolled flat */
  const flat1 = seg(t, SWING + 0.1, SWING + 0.16) * (1 - seg(t, SWING + 0.3, ANVIL));
  const flat2 = t >= ANVIL + 0.24 ? 1 : 0;
  const flat3 = t >= ROLL + 0.42 ? 1 : 0;
  if (flat3) { o = { sx: 1.9, sy: 0.08, mouth: 'flat', brows: 'flat' }; }
  else if (flat2 > 0) { const k = Math.max(flat2, 0.001); o = { sx: lerp(1, 1.5, k), sy: lerp(1, 0.35, k), mouth: 'grit', take: 0, brows: 'flat' }; }
  else if (flat1 > 0) { o = { sx: lerp(1, 1.5, flat1), sy: lerp(1, 0.4, flat1), mouth: 'grit', brows: 'flat' }; }
  else if (t >= SWING + 0.3) { const k = E.elastic(seg(t, SWING + 0.3, SWING + 0.7)); o = { sy: lerp(0.4, 1, k), sx: lerp(1.5, 1, k) }; }
  host(c, t, o);
  if (t >= SWING + 0.1 && t < SWING + 0.35) puff(c, HX, HY - 40, 60, seg(t, SWING + 0.1, SWING + 0.35), 7947, 7);
  /* the anvil, out of nowhere */
  if (t >= ANVIL && t < ROLL + 0.42) {
    const k = seg(t, ANVIL, ANVIL + 0.24), y = t >= ANVIL + 0.24 ? HY - HH * 0.1 - HH * 0.35 - 18 : lerp(-80, HY - HH * 0.1 - HH * 0.35 - 18, E.in2(k));
    new Pen(c, 7950).m(HX - 70, y - 30).l(HX + 50, y - 30).q(HX + 90, y - 30, HX + 96, y - 14).l(HX + 34, y - 12).l(HX + 26, y + 8).l(HX + 44, y + 20).l(HX - 50, y + 20).l(HX - 32, y + 8).l(HX - 40, y - 12).l(HX - 70, y - 14).z().fill('#3C3F48').ink(2.6);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(HX - 62, y - 27, 100, 4);
    new Pen(c, 7951).m(HX + 50, y - 26).l(HX + 80, y - 40).l(HX + 92, y - 26).l(HX + 62, y - 12).z().fill('#E9D7A8').ink(1.4);
    text(c, '$19.99', HX + 71, y - 26, 10, { font: FONT.cond, weight: 800, col: INK, rot: -0.4 });
  }
  /* the steamroller, across the set */
  if (t >= ROLL) {
    const k = seg(t, ROLL, ROLL + 0.75), rx = lerp(W + 160, -260, k);
    if (rx > -260) roller(c, rx, HY, ta);
  }
  if (t >= SWING + 0.45 && t < ANVIL + 0.25) caption(c, 'BUT WAIT, THERE’S MORE!', 70, 34);
  else if (t >= ANVIL + 0.3) caption(c, 'AND THERE’S MORE!', 70, 34);
  else caption(c, 'ONLY $19.99!', 70, 34);
  if (t >= ROLL + 0.55) caption(c, 'OPERATORS ARE STANDING BY!', 408, 30, '#FFFFFF', '#1A1A1A');
}
function roller(c, x, y, ta) {
  new Pen(c, 7960).m(x - 10, y - 120).l(x + 150, y - 120).l(x + 160, y - 30).l(x - 20, y - 30).z().fill('#F2C230').ink(2.6);
  new Pen(c, 7961).m(x + 30, y - 190).l(x + 120, y - 190).l(x + 120, y - 120).l(x + 30, y - 120).z().fill('#8FD3FF').ink(2.4);
  line(c, x + 20, y - 190, x + 130, y - 190, 6, 7962);
  line(c, x + 140, y - 120, x + 140, y - 168, 8, 7963);
  oval(c, x - 40, y - 50, 70, 50, 7964).fill('#5E6470').ink(2.8);
  oval(c, x + 130, y - 30, 30, 30, 7965).fill('#2A2730').ink(2.6);
  for (let i = 0; i < 3; i++) { const k = ((ta * 2 + i / 3) % 1); c.save(); c.globalAlpha = 0.6 * (1 - k); oval(c, x + 140 + k * 30, y - 176 - k * 70, 12 + k * 16, 10 + k * 12, 7966 + i).fill('#D9D2C6').ink(1.4); c.restore(); }
}
/* the phone bank: the pins left, standing, in headsets, not answering */
function bank(c, t) {
  const ta = twos(t);
  boil(0, 0);
  c.fillStyle = '#2B3A5A'; c.fillRect(0, 0, W, H);
  new Pen(c, 7970).m(150, 40).l(490, 40).l(490, 96).l(150, 96).z().fill('#C8102E').ink(2.6);
  text(c, 'OPERATORS', 320, 70, 40, { font: FONT.cond, weight: 800, col: '#FFE14A' });
  boil(Math.floor(t * 12));
  const xs = [170, 320, 470];
  xs.forEach((x, i) => {
    pin(c, x, 360, 150, { id: 160 + i, brows: 'flat', mouth: 'flat', open: 0.6, look: [i === 1 ? 0 : -0.3 + i * 0.3, 0.1], arms: { l: [-0.02, 0.02, -0.12, -0.06, true], r: [-0.02, 0.06, -0.12, -0.11, true] } });
    const hy = 360 - 0.86 * 150;
    curve(c, x - 26, hy + 6, x, hy - 34, x + 26, hy + 6, 3, 7980 + i);
    oval(c, x - 25, hy + 10, 6, 9, 7983 + i).fill('#23262E').ink(1.6);
    curve(c, x - 25, hy + 16, x - 30, hy + 40, x - 8, hy + 45, 2, 7986 + i);
  });
  /* the desk and the phones, ringing */
  new Pen(c, 7990).m(40, 352).l(600, 352).l(600, 372).l(40, 372).z().fill('#8A5A2B').ink(2.6);
  c.fillStyle = '#5A3A1B'; c.fillRect(40, 372, 560, H - 372);
  xs.forEach((x, i) => {
    const ring = MOTION.calm ? 0 : (Math.floor(t * 14 + i) % 2 ? 2 : -2);
    const px = x + 46 + ring, py = 340;
    new Pen(c, 7991 + i).m(px - 26, py + 12).l(px + 26, py + 12).l(px + 20, py - 8).l(px - 20, py - 8).z().fill('#C8102E').ink(2.2);
    for (let k = 0; k < 3; k++) { c.fillStyle = '#F2E6CF'; c.fillRect(px - 12 + k * 9, py, 5, 4); }
    new Pen(c, 7994 + i).m(px - 30, py - 8).q(px, py - 26, px + 30, py - 8).l(px + 24, py - 1).q(px, py - 15, px - 24, py - 1).z().fill('#1A1A1A').ink(2.2);
    if (Math.floor(t * 4 + i) % 2 === 0) for (const s of [-1, 1]) { line(c, px + s * 34, py - 22, px + s * 44, py - 30, 2.4, 7997 + i + (s > 0 ? 3 : 0)); line(c, px + s * 36, py - 10, px + s * 48, py - 12, 2.4, 8003 + i + (s > 0 ? 3 : 0)); }
  });
}
/* the end slate: the line, and a sticker over it */
function endSlate(c, t) {
  c.fillStyle = '#C8102E'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 12; i++) c.fillRect(0, i * 44, W, 20);
  const a = seg(t, CARD, CARD + 0.1);
  c.save(); c.globalAlpha = a;
  text(c, 'OPERATORS ARE', W / 2, 170, 58, { font: FONT.cond, weight: 800, col: '#FFE14A', outline: 5, outlineCol: '#3A0710' });
  text(c, 'STANDING BY.', W / 2, 236, 58, { font: FONT.cond, weight: 800, col: '#FFE14A', outline: 5, outlineCol: '#3A0710' });
  c.restore();
  if (t >= CARD + 0.6) {
    const k = MOTION.calm ? 1 : E.back(seg(t, CARD + 0.6, CARD + 0.78));
    c.save(); c.translate(430, 350); c.rotate(-0.14); c.scale(k, k);
    const p = new Pen(c, 8010), n = 24; for (let i = 0; i <= n; i++) { const ang = (i / n) * Math.PI * 2, r = i % 2 ? 0.82 : 1; const x = Math.cos(ang) * 170 * r, y = Math.sin(ang) * 66 * r; if (i === 0) p.m(x, y); else p.l(x, y); }
    p.z().fill('#FFFFFF').ink(3);
    text(c, 'THAT’S THE PROBLEM.', 0, 2, 30, { font: FONT.cond, weight: 800, col: '#C8102E' });
    c.restore();
  }
}
