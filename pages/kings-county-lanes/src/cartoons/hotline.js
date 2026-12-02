/* ---------- No. 140 · The Hotline (the gutter pool, reel two) ----------
   The machine's GUTTER BALL is cut off by a psychic hotline ad, shot late at night on a set at the end of a lane. A TV
   psychic pin in a sequined blazer gazes into her crystal ball: "I see..." "...a gutter." The crystal ball has three
   finger holes. It rolls off the table and into the gutter. $3.99 A MINUTE. Card: SHE WAS RIGHT. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, bubble, puff, MOTION } from './kit.js';
import { factory, sparkle } from './factory.js';

const CUT = 1.0, SEE = 1.5, GUTTER = 2.1, TIP = 2.55, FLOOR_T = 2.85, IN_G = 3.25, WINK = 3.55, CARD = 4.35;
const PX = 290, PY = 360, PH = 170;                 /* the psychic */
const TX = 400, TY = 288, BR = 34;                  /* the table top, the crystal ball's radius */
const STAGE = 360, GY = 428;                        /* the set's floor, the gutter */

export const HOTLINE = {
  id: 'hotline', no: 140, title: 'The Hotline', pool: 'gutter', len: 5.9,
  cues: [[0, 'factory'], [CUT, 'tape', 0.12], [CUT + 0.15, 'mystic', 1.4], [SEE, 'pip', 0], [GUTTER, 'pip', 2], [TIP, 'rumble', 0.4], [FLOOR_T, 'bonk'], [IN_G, 'bloop'], [WINK, 'ding'], [WINK + 0.25, 'kaching'], [CARD, 'twinkle', 0.8]],
  draw(c, t) {
    if (t < CUT) { factory(c, t, { word: 'GUTTER BALL', size: 96 }); return; }
    if (t < CUT + 0.08) { for (let i = 0; i < 300; i++) { const v = Math.floor(rnd(i, Math.floor(t * 60), 8201) * 255); c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect((i % 20) * 32, Math.floor(i / 20) * 32, 32, 32); } return; }
    if (t < CARD) { ad(c, t); return; }
    endSlate(c, t);
  },
};

function night(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120624'); g.addColorStop(1, '#3A1250'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7) * (MOTION.calm ? 0 : 1); c.fillStyle = 'rgba(255,240,200,' + (0.3 + 0.5 * tw) + ')'; c.fillRect(rnd(i, 8210, 1) * W, rnd(i, 8211, 1) * 300, 2, 2); }
  /* a moon on a stick, the set's idea of the sky */
  new Pen(c, 8212).m(560, 60).b(520, 70, 510, 130, 548, 156).b(520, 120, 528, 82, 560, 60).z().fill('#F6E7A8').ink(2.2);
}
function ad(c, t) {
  const ta = twos(t);
  boil(0, 0); night(c, t);
  /* the stage, and at the front of it, a lane's gutter: the ad was shot at the alley */
  c.fillStyle = '#2A0F38'; c.fillRect(0, STAGE, W, H);
  line(c, 0, STAGE, W, STAGE, 2.4, 8220);
  c.fillStyle = COL.maple; c.fillRect(0, GY + 22, W, H);
  new Pen(c, 8221).m(-10, GY - 14).l(W + 10, GY - 14).l(W + 10, GY + 22).l(-10, GY + 22).z().fill('#1A1014').ink(2.4);
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, GY - 10, W, 4);
  /* smoke along the floor */
  for (let i = 0; i < 5; i++) { const x = ((ta * 30 + i * 150) % 800) - 80; c.save(); c.globalAlpha = 0.18; oval(c, x, STAGE - 6 + (i % 2) * 8, 90, 16, 8222 + i).fill('#D9C8F0'); c.restore(); }
  boil(Math.floor(t * 12));
  /* the table, its cloth */
  new Pen(c, 8230).m(TX - 70, TY + 8).q(TX - 74, STAGE - 20, TX - 84, STAGE).l(TX + 84, STAGE).q(TX + 74, STAGE - 20, TX + 70, TY + 8).z().fill('#5A1E7A').ink(2.4);
  oval(c, TX, TY + 8, 72, 12, 8231).fill('#7A2EA0').ink(2.2);
  c.fillStyle = '#F2C230'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(TX - 80 + i * 20, STAGE - 2, 3, 0, Math.PI * 2); c.fill(); }
  psychic(c, t, ta);
  crystal(c, t, ta);
  /* the ad's own lettering */
  if (t >= SEE - 0.05 && t < GUTTER - 0.05) bubble(c, 186, 128, 'I see…', 250, 184, 30, 8240, false, seg(t, SEE, SEE + 0.1));
  if (t >= GUTTER && t < TIP + 0.25) bubble(c, 196, 124, '…a gutter.', 252, 184, 30, 8241, false, seg(t, GUTTER, GUTTER + 0.1));
  const blink = MOTION.calm || Math.floor(t * 3) % 2 === 0;
  if (t < WINK) { if (blink) strip(c, 'CALL NOW!', 34); }
  else { const k = MOTION.calm ? 1 : E.back(seg(t, WINK + 0.2, WINK + 0.38)); burst(c, 470, 112, k, '$3.99', 'A MINUTE'); strip(c, 'CALL NOW!', 34); }
}
function strip(c, s, size) {
  c.save(); c.fillStyle = '#F2C230'; c.fillRect(0, 20, W, size + 14); c.restore();
  text(c, s, W / 2, 20 + (size + 14) / 2 + 1, size, { font: FONT.cond, weight: 800, col: '#3A0A4A' });
}
function burst(c, x, y, k, a, b) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.rotate(0.12); c.scale(k, k);
  const p = new Pen(c, 8250), n = 22; for (let i = 0; i <= n; i++) { const ang = (i / n) * Math.PI * 2, r = i % 2 ? 0.8 : 1; const px = Math.cos(ang) * 96 * r, py = Math.sin(ang) * 66 * r; if (i === 0) p.m(px, py); else p.l(px, py); }
  p.z().fill('#FF4FA3').ink(3);
  text(c, a, 0, -12, 40, { font: FONT.cond, weight: 800, col: '#FFFFFF', outline: 3, outlineCol: '#5A0A3A' });
  text(c, b, 0, 24, 22, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  c.restore();
}
/* the psychic: eyes shut, hands over the ball; then one eye open, at us */
function psychic(c, t, ta) {
  const wave = MOTION.calm ? 0 : Math.sin(t * 7) * 0.05;
  const o = { id: 170, lashes: true, brows: 'up', mouth: 'smile', open: 0.05, look: [0.4, 0.2] };
  o.arms = { l: [-0.15, -0.2, -0.5, -0.22 + wave, true], r: [0.3, -0.06, 0.55, -0.16 - wave, true] };
  if (t >= GUTTER - 0.1 && t < TIP) { o.mouth = 'o'; }
  if (t >= TIP && t < WINK) { o.open = 0.05; o.mouth = 'flat'; o.arms = { l: [0.14, 0.06, 0.12, 0.24, true], r: [0.14, 0.06, 0.14, 0.22, true] }; }
  if (t >= WINK) { o.open = 0.95; o.look = [-0.3, 0]; o.mouth = 'smile'; o.brows = 'flat'; o.arms = { l: [0.14, 0.06, 0.12, 0.24, true], r: [0.14, 0.06, 0.14, 0.22, true] }; }
  pin(c, PX, PY, PH, o);
  const h = PH;
  /* the blazer, sequins on it */
  new Pen(c, 8260).m(PX - h * 0.17, PY - h * 0.5).q(PX - h * 0.25, PY - h * 0.26, PX - h * 0.15, PY - h * 0.02).l(PX + h * 0.15, PY - h * 0.02).q(PX + h * 0.25, PY - h * 0.26, PX + h * 0.17, PY - h * 0.5).q(PX, PY - h * 0.44, PX - h * 0.17, PY - h * 0.5).z().fill('#6A2A9A').ink(2.4);
  for (let i = 0; i < 18; i++) { const sx = PX + (rnd(i, 8261, 1) - 0.5) * h * 0.34, sy = PY - h * 0.06 - rnd(i, 8262, 1) * h * 0.4, on = Math.floor(t * 8 + i) % 3 === 0 && !MOTION.calm; c.fillStyle = on ? '#FFFFFF' : '#F2C230'; c.beginPath(); c.arc(sx, sy, on ? 2.6 : 1.8, 0, Math.PI * 2); c.fill(); }
  /* the headband with a star, the hoops */
  new Pen(c, 8263).m(PX - h * 0.15, PY - h * 0.92).q(PX, PY - h * 0.97, PX + h * 0.15, PY - h * 0.92).l(PX + h * 0.14, PY - h * 0.88).q(PX, PY - h * 0.93, PX - h * 0.14, PY - h * 0.88).z().fill('#F2C230').ink(1.8);
  sparkle(c, PX, PY - h * 0.93, 9 + (MOTION.calm ? 0 : Math.sin(t * 9) * 3), 1);
  for (const s of [-1, 1]) { c.strokeStyle = '#F2C230'; c.lineWidth = 2.6; c.beginPath(); c.arc(PX + s * h * 0.18, PY - h * 0.7, 6, 0, Math.PI * 2); c.stroke(); }
}
/* the crystal ball: glowing, a little vision in it; then it turns, three finger holes come round, and it goes */
function crystal(c, t, ta) {
  let x = TX, y = TY - BR + 2, ang = 0;
  if (t >= TIP) {
    if (t < FLOOR_T) { const k = seg(t, TIP, FLOOR_T); x = lerp(TX, TX + 110, k); y = lerp(TY - BR + 2, STAGE - BR, E.in2(k)) - Math.sin(k * Math.PI) * 24; ang = k * 2.2; }
    else if (t < IN_G) { const k = seg(t, FLOOR_T, IN_G); x = lerp(TX + 110, TX + 90, k); y = lerp(STAGE - BR, GY - BR + 6, E.in2(k)) - Math.sin(k * Math.PI) * 30; ang = 2.2 + k * 1.5; }
    else { const k = seg(t, IN_G, IN_G + 0.9); x = lerp(TX + 90, -90, E.in2(k)); y = GY - BR + 6; ang = 3.7 - k * 9; }
  } else if (t >= GUTTER + 0.2) { ang = Math.sin((t - GUTTER) * 18) * 0.12 * (MOTION.calm ? 0 : 1); }
  if (x > W + 60 || x < -60) return;
  const g = c.createRadialGradient(x - BR * 0.35, y - BR * 0.4, BR * 0.1, x, y, BR);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, '#BFD6FF'); g.addColorStop(1, '#5A4AB0');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, BR, 0, Math.PI * 2); c.fill();
  /* the vision inside: a tiny lane, a tiny ball going wrong */
  if (t < TIP) {
    const glow = 0.4 + 0.3 * Math.sin(t * 6) * (MOTION.calm ? 0 : 1);
    c.save(); c.beginPath(); c.arc(x, y, BR - 3, 0, Math.PI * 2); c.clip();
    c.globalAlpha = glow; c.fillStyle = COL.maple; c.fillRect(x - 8, y - 20, 16, 40); c.fillStyle = '#1A1014'; c.fillRect(x - 13, y - 20, 5, 40); c.fillRect(x + 8, y - 20, 5, 40);
    const vk = ((t - CUT) * 0.8) % 1; c.fillStyle = COL.ball; c.beginPath(); c.arc(x - 10, y + 16 - vk * 34, 3.5, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /* the finger holes, round the back until it turns */
  for (const [hx, hy, hr] of [[-0.3, -0.18, 0.15], [0.02, -0.26, 0.15], [-0.12, 0.12, 0.18]]) {
    const a = ang + hx * 2.2 - 2.0, vis = Math.cos(a);
    if (vis <= 0.05) continue;
    c.save(); c.globalAlpha = Math.min(1, vis * 1.4) * 0.85; c.fillStyle = '#1A1030';
    c.beginPath(); c.ellipse(x + Math.sin(a) * BR * 0.7, y + hy * BR * 1.6, hr * BR * vis, hr * BR, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(x - BR * 0.4, y - BR * 0.45, BR * 0.2, BR * 0.1, -0.6, 0, Math.PI * 2); c.fill();
  oval(c, x, y, BR, BR, 8270).ink(2.4);
  if (t < TIP) { /* its stand */ new Pen(c, 8271).m(TX - 20, TY + 4).l(TX + 20, TY + 4).l(TX + 14, TY - 8).l(TX - 14, TY - 8).z().fill('#F2C230').ink(2); }
  if (t >= IN_G && t < IN_G + 0.3) puff(c, TX + 90, GY - 10, 34, seg(t, IN_G, IN_G + 0.3), 8272, 6, '#D9C8F0');
}
/* the card: the ad's last word, and its small print */
function endSlate(c, t) {
  night(c, t);
  const a = seg(t, CARD, CARD + 0.12);
  c.save(); c.globalAlpha = a;
  text(c, 'She was right.', W / 2 + 3, 206, 78, { font: FONT.hand, weight: 700, col: 'rgba(0,0,0,0.5)' });
  text(c, 'She was right.', W / 2, 202, 78, { font: FONT.hand, weight: 700, col: '#F2C230' });
  c.restore();
  if (!MOTION.calm) for (let i = 0; i < 5; i++) { const k = seg(t, CARD + 0.1 + i * 0.12, CARD + 0.5 + i * 0.12); sparkle(c, 150 + i * 85, 150 + (i % 2) * 110, 18 * Math.sin(k * Math.PI), 1); }
  c.save(); c.globalAlpha = 0.75;
  text(c, 'FOR ENTERTAINMENT PURPOSES ONLY. $3.99 A MINUTE. THE BALL IS NOT INCLUDED.', W / 2, 400, 13, { font: FONT.cond, weight: 700, col: '#E9DDFF' });
  c.restore();
}
