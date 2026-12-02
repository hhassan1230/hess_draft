/* ---------- No. 144 · Five-Day Forecast (a split) ----------
   STORM CENTER 3. The weatherman, a pin in a plaid jacket and a hairpiece, at a map of the deck with the leave on it:
   "A high over here… a low over here… and in between: nothing. Absolutely nothing." He steps in front of the map and
   his green tie keys out, so the deck shows through his chest; he doesn't notice. The five-day: SPLIT, SPLIT, SPLIT,
   SPARE?, SPLIT, from today. "Back to you, Bev." Card: CHANCE OF A SPARE: 2%. (New: the room's own, written on the
   floor. The map is the split that was really left.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin, bubble, cut, MOTION, PLAY } from './kit.js';
import { chrome } from './factory.js';

const OPEN = 0.55, WALK = 3.5, STRIP = 4.1, BEV = 4.9, CARD = 5.35;
const MX0 = 262, MY0 = 62, MX1 = 622, MY1 = 392;                     /* the map's screen */
const SPOT = { 7: [330, 150], 8: [395, 150], 9: [460, 150], 10: [525, 150], 4: [362, 210], 5: [428, 210], 6: [493, 210], 2: [395, 270], 3: [460, 270], 1: [428, 330] };
const left = () => { const l = PLAY.o && PLAY.o.left; return l && l.length >= 2 ? l : [7, 10]; };
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const FORECAST = {
  id: 'forecast', no: 144, title: 'Five-Day Forecast', pool: 'split', len: 6.6,
  cues: [[0.02, 'news'], [OPEN, 'fwip'], [0.72, 'pip', 0], [1.57, 'pip', 1], [2.4, 'whoosh'], [3.0, 'pip', 2], [WALK, 'legs', 0.5], [3.95, 'blink'], [STRIP, 'fwip'], [4.25, 'pip', 0], [4.35, 'pip', 1], [4.45, 'pip', 2], [4.55, 'pip', 3], [4.65, 'pip', 4], [CARD, 'news'], [CARD + 0.3, 'ding']],
  draw(c, t) {
    if (t < OPEN) return opener(c, t);
    if (t >= CARD) return card(c, t);
    studio(c, t);
  },
};

/* STORM CENTER 3: the news's own animation, as 1994 made them */
function opener(c, t) {
  boil(0, 0);
  const g = c.createRadialGradient(320, 220, 20, 320, 240, 420); g.addColorStop(0, '#2E6AC8'); g.addColorStop(1, '#0A1640');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(320, 250); c.globalAlpha = 0.35; c.strokeStyle = '#9FD0FF'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = (t * 3 + i * 0.52) % Math.PI; c.beginPath(); c.ellipse(0, 0, Math.abs(Math.cos(a)) * 170 + 2, 170, 0, 0, Math.PI * 2); c.stroke(); }
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(0, i * 60, Math.sqrt(170 * 170 - i * i * 3600), 12, 0, 0, Math.PI * 2); c.stroke(); }
  c.restore();
  const k = seg(t, 0, 0.3), sc = MOTION.calm ? 1 : lerp(0.08, 1, E.back(k)), spin = MOTION.calm ? 1 : Math.cos(lerp(Math.PI * 2, 0, E.out3(k)));
  chrome(c, 'STORM CENTER', 320, 200, 92, sc, Math.abs(spin) < 0.04 ? 0.04 : spin, seg(t, 0.3, 0.5));
  if (t > 0.22) { const p = MOTION.calm ? 1 : E.back(seg(t, 0.22, 0.38)); c.save(); c.translate(320, 310); c.scale(p, p); oval(c, 0, 0, 40, 40, 9500).fill('#E8262F').ink(3); text(c, '3', 0, 3, 56, { font: FONT.display, weight: 900, col: '#FFFFFF' }); c.restore(); }
}
/* the deck, from above, as the map shows it: the leave as weather */
function map(c, t, L) {
  c.fillStyle = '#123B6E'; c.fillRect(MX0, MY0, MX1 - MX0, MY1 - MY0);
  c.fillStyle = COL.maple; c.fillRect(MX0 + 24, MY0 + 46, MX1 - MX0 - 48, MY1 - MY0 - 62);
  c.fillStyle = 'rgba(156,110,56,0.45)'; for (let x = MX0 + 30; x < MX1 - 24; x += 12) c.fillRect(x, MY0 + 46, 1.4, MY1 - MY0 - 62);
  c.fillStyle = '#0B2A52'; c.fillRect(MX0, MY0, MX1 - MX0, 34);
  text(c, 'DECK WEATHER · LANE 3', (MX0 + MX1) / 2, MY0 + 18, 19, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  const up = L.map((n) => SPOT[n]).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const hi = up[0], lo = up[up.length - 1];
  /* the isobars, round the high and the low */
  for (const [p, col] of [[hi, 'rgba(40,90,200,0.75)'], [lo, 'rgba(200,40,40,0.7)']]) for (let r = 34; r <= 82; r += 24) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.ellipse(p[0], p[1], r, r * 0.8, 0, 0, Math.PI * 2); c.stroke(); }
  const fx = (hi[0] + lo[0]) / 2;
  line(c, fx, MY0 + 44, fx, MY1 - 8, 3, 9530, '#2858C8');
  for (let y = MY0 + 58, i = 0; y < MY1 - 14; y += 26, i++) {
    if (i % 2) { c.fillStyle = '#D82828'; c.beginPath(); c.arc(fx, y, 8, Math.PI / 2, Math.PI * 1.5); c.closePath(); c.fill(); }
    else { c.fillStyle = '#2858C8'; c.beginPath(); c.moveTo(fx, y - 9); c.lineTo(fx + 11, y); c.lineTo(fx, y + 9); c.closePath(); c.fill(); }
  }
  for (const n in SPOT) { const [x, y] = SPOT[n]; if (L.includes(+n)) continue; c.strokeStyle = 'rgba(90,60,30,0.45)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.stroke(); }
  for (const n of L) { const p = SPOT[n]; if (!p) continue; mini(c, p[0], p[1], 9520 + n); }
  /* H and its sun, L and its rain */
  text(c, 'H', hi[0] - 30, hi[1] - 34, 46, { font: FONT.display, weight: 900, col: '#2858C8', outline: 4, outlineCol: '#FFFFFF' });
  sun(c, hi[0] + 24, hi[1] - 42, t);
  text(c, 'L', lo[0] + 30, lo[1] - 34, 46, { font: FONT.display, weight: 900, col: '#D82828', outline: 4, outlineCol: '#FFFFFF' });
  cloud(c, lo[0] - 22, lo[1] - 44, t);
  /* and between them */
  const mx = (hi[0] + lo[0]) / 2, my = Math.max(hi[1], lo[1]) + 52;
  c.fillStyle = 'rgba(244,232,207,0.9)'; c.fillRect(mx - 70, my - 14, 140, 28);
  text(c, '← NOTHING →', mx, my, 22, { font: FONT.cond, weight: 800, col: '#2A1A12' });
  c.strokeStyle = '#0B2A52'; c.lineWidth = 4; c.strokeRect(MX0, MY0, MX1 - MX0, MY1 - MY0);
}
function mini(c, x, y, id) {
  new Pen(c, id).m(x - 6, y + 9).q(x - 10, y - 2, x - 4, y - 8).q(x - 6, y - 16, x, y - 18).q(x + 6, y - 16, x + 4, y - 8).q(x + 10, y - 2, x + 6, y + 9).z().fill('#FFFFFF').ink(1.6);
  c.fillStyle = '#B8262F'; c.fillRect(x - 4, y - 6, 8, 2);
}
function sun(c, x, y, t) {
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * 1.5; line(c, x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a) * 22, y + Math.sin(a) * 22, 3, 9540 + i, '#E89A1A'); }
  oval(c, x, y, 11, 11, 9550).fill('#FFD84A').ink(2);
}
function cloud(c, x, y, t) {
  for (let i = 0; i < 4; i++) { const k = ((t * 2 + i * 0.25) % 1); line(c, x - 14 + i * 9, y + 10 + k * 22, x - 17 + i * 9, y + 16 + k * 22, 2.4, 9560 + i, '#3A7AD8'); }
  for (const [dx, dy, r] of [[-12, 0, 11], [2, -6, 14], [16, 0, 10]]) oval(c, x + dx, y + dy, r, r * 0.85, 9570 + dx).fill('#D6DCE6').ink(1.8);
}
/* the weatherman's lower body as a shape (the pin's own profile, from its base to its neck), for the jacket */
const PROF = [[-0.12, 0], [-0.175, -0.055, -0.215, -0.18, -0.205, -0.31], [-0.195, -0.43, -0.105, -0.5, -0.092, -0.6]];
function jacketPath(c, x, y, h, id) {
  const p = new Pen(c, id), s = h;
  p.m(x + PROF[0][0] * s, y);
  for (let i = 1; i < 3; i++) { const q = PROF[i]; p.b(x + q[0] * s, y + q[1] * s, x + q[2] * s, y + q[3] * s, x + q[4] * s, y + q[5] * s); }
  p.l(x + 0.092 * s, y - 0.6 * s);
  p.b(x + 0.105 * s, y - 0.5 * s, x + 0.195 * s, y - 0.43 * s, x + 0.205 * s, y - 0.31 * s).b(x + 0.215 * s, y - 0.18 * s, x + 0.175 * s, y - 0.055 * s, x + 0.12 * s, y).z();
  return p;
}
const tiePath = (c, x, y, h, id) => new Pen(c, id).m(x - 0.034 * h, y - 0.585 * h).l(x + 0.034 * h, y - 0.585 * h).l(x + 0.024 * h, y - 0.55 * h).l(x + 0.066 * h, y - 0.33 * h).l(x, y - 0.26 * h).l(x - 0.066 * h, y - 0.33 * h).l(x - 0.024 * h, y - 0.55 * h).z();
/* the studio: the map, him, and the bits of the map you can see through his tie */
function studio(c, t) {
  const ta = twos(t), L = left(), up = L.map((n) => SPOT[n]).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const hi = up[0], lo = up[up.length - 1], mid = [(hi[0] + lo[0]) / 2, Math.max(hi[1], lo[1]) + 52];
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1B2C52'); g.addColorStop(1, '#0C1530');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.04)'; for (let x = 0; x < W; x += 40) c.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 40) c.fillRect(0, y, W, 1);
  boil(Math.floor(ta * 12));
  map(c, t, L);
  /* where he stands: by the map, then (stepping across) in the middle of it */
  const wk = cut(E.io(seg(t, WALK, WALK + 0.55))), x = lerp(142, Math.min(470, Math.max(360, mid[0])), wk), y = 440 - (wk > 0 && wk < 1 ? Math.abs(Math.sin(ta * 18)) * 6 : 0), h = 300;
  /* the pointer: at the high, at the low, back and forth across the gap, and away for Bev */
  let tgt = null;
  if (t >= 0.66 && t < 1.5) tgt = hi;
  else if (t >= 1.5 && t < 2.35) tgt = lo;
  else if (t >= 2.35 && t < 3.45) { const k = 0.5 + 0.5 * Math.sin((t - 2.35) * 7); tgt = [lerp(hi[0] + 24, lo[0] - 24, k), mid[1] - 18]; }
  else if (t >= BEV) tgt = [-80, 200];
  const sx = x + 0.17 * h, sy = y - 0.43 * h;
  let hand = [sx + 0.12 * h, sy + 0.2 * h];
  if (tgt) { const dx = tgt[0] - sx, dy = tgt[1] - sy, d = Math.hypot(dx, dy), reach = Math.min(0.56 * h, Math.max(0.2 * h, d - 150)); hand = [sx + dx / d * reach, sy + dy / d * reach]; }
  const front = t >= WALK + 0.55 && t < BEV;
  const talking = [[0.7, 1.45], [1.55, 2.3], [2.4, 2.85], [2.9, 3.45], [BEV + 0.02, CARD]].some(([a, b]) => t >= a && t < b);
  const o = { id: 9600, look: front ? [0, 0.05] : tgt ? [Math.sign(tgt[0] - x) * 0.9, -0.2] : [0.5, 0], brows: 'up', mouth: front ? 'smile' : 'smile', talk: talking ? (Math.sin(ta * 36) > 0 ? 1 : 0) : null,
    arms: { l: [0.08, 0.14, 0.04, 0.3, true], r: [0.1 + (hand[0] - sx) / h * 0.4, (hand[1] - sy) / h * 0.5 + 0.05, (hand[0] - sx) / h, (hand[1] - sy) / h, true] },
    hold: { r: (cc, hx, hy) => { const a = tgt ? Math.atan2(tgt[1] - (y + hy), tgt[0] - (x + hx)) : 0.6; line(cc, hx, hy, hx + Math.cos(a) * 150, hy + Math.sin(a) * 150, 3.2, 9610, '#E9E2D2'); oval(cc, hx + Math.cos(a) * 150, hy + Math.sin(a) * 150, 3.5, 3.5, 9611).fill('#E8262F').ink(1); } } };
  pin(c, x, y, h, o);
  /* the plaid jacket, lapels, the tie and its pocket square */
  c.save(); jacketPath(c, x, y, h, 9620); c.clip();
  c.fillStyle = '#8A2E2A'; c.fillRect(x - 0.3 * h, y - 0.62 * h, 0.6 * h, 0.64 * h);
  c.fillStyle = 'rgba(201,162,74,0.55)'; for (let i = -6; i <= 6; i++) { c.fillRect(x + i * 0.045 * h, y - 0.62 * h, 0.012 * h, 0.64 * h); c.fillRect(x - 0.3 * h, y - 0.6 * h + (i + 6) * 0.05 * h, 0.6 * h, 0.012 * h); }
  c.fillStyle = 'rgba(30,10,10,0.35)'; for (let i = -6; i <= 6; i++) c.fillRect(x + i * 0.045 * h + 0.022 * h, y - 0.62 * h, 0.006 * h, 0.64 * h);
  new Pen(c, 9621).m(x - 0.1 * h, y - 0.6 * h).l(x, y - 0.36 * h).l(x - 0.12 * h, y - 0.46 * h).z().fill('#6E2420').ink(1.6);
  new Pen(c, 9622).m(x + 0.1 * h, y - 0.6 * h).l(x, y - 0.36 * h).l(x + 0.12 * h, y - 0.46 * h).z().fill('#6E2420').ink(1.6);
  c.restore();
  jacketPath(c, x, y, h, 9620).ink(Math.max(1.4, h * 0.022));
  const keyed = front && t >= WALK + 0.6;
  if (!keyed) { tiePath(c, x, y, h, 9630).fill('#2FA84F').ink(2); new Pen(c, 9631).m(x - 0.16 * h, y - 0.44 * h).l(x - 0.1 * h, y - 0.45 * h).l(x - 0.11 * h, y - 0.41 * h).z().fill('#2FA84F').ink(1.4); }
  else {
    /* chroma key: green shows what is behind it */
    c.save(); tiePath(c, x, y, h, 9630); c.clip(); map(c, t, L); c.restore(); tiePath(c, x, y, h, 9630).ink(1.2, 'rgba(26,20,16,0.35)');
    c.save(); new Pen(c, 9631).m(x - 0.16 * h, y - 0.44 * h).l(x - 0.1 * h, y - 0.45 * h).l(x - 0.11 * h, y - 0.41 * h).z(); c.clip(); map(c, t, L); c.restore();
  }
  hairpiece(c, x, y, h, t);
  /* the five-day */
  if (t >= STRIP) strip(c, t);
  /* his lines */
  const B = (a, b, s, id) => { if (t >= a && t < b) bubble(c, Math.max(150, Math.min(470, x + 40)), 64, s, x + 20, y - h - 6, 23, id, false, seg(t, a, a + 0.12)); };
  B(0.7, 1.45, 'A high over here…', 9640); B(1.55, 2.3, '…a low over here…', 9641); B(2.4, 2.85, '…and in between…', 9642);
  B(2.9, 3.45, '…nothing. Absolutely nothing.', 9643); B(BEV + 0.02, CARD, 'Back to you, Bev.', 9644);
}
function hairpiece(c, x, y, h, t) {
  const lift = t >= WALK && t < WALK + 0.55 ? Math.abs(Math.sin(t * 18)) * 0.02 * h : 0;
  new Pen(c, 9650).m(x - 0.16 * h, y - 0.92 * h).q(x - 0.15 * h, y - 1.06 * h - lift, x + 0.02 * h, y - 1.07 * h - lift).q(x + 0.16 * h, y - 1.06 * h - lift, x + 0.17 * h, y - 0.93 * h)
    .q(x + 0.08 * h, y - 0.99 * h - lift, x - 0.02 * h, y - 0.96 * h).q(x - 0.1 * h, y - 0.97 * h, x - 0.16 * h, y - 0.92 * h).z().fill('#6A3A1E').ink(2);
  curve(c, x + 0.04 * h, y - 1.04 * h - lift, x + 0.12 * h, y - 1.12 * h - lift * 2, x + 0.08 * h, y - 1.02 * h - lift, 2.4, 9651, '#6A3A1E');
}
/* SPLIT, SPLIT, SPLIT, SPARE?, SPLIT, from today */
function strip(c, t) {
  const k = cut(E.out3(seg(t, STRIP, STRIP + 0.3))), top = lerp(H + 10, 356, k), d0 = new Date().getDay();
  c.fillStyle = 'rgba(10,22,64,0.92)'; c.fillRect(0, top - 8, W, H - top + 8);
  c.fillStyle = '#E8262F'; c.fillRect(0, top - 8, W, 5);
  for (let i = 0; i < 5; i++) {
    const x = 26 + i * 120, on = t >= STRIP + 0.15 + i * 0.1, spare = i === 3;
    if (!on) continue;
    new Pen(c, 9660 + i).m(x, top + 4).l(x + 108, top + 4).l(x + 108, top + 112).l(x, top + 112).z().fill(spare ? '#2E6AC8' : '#1B3C7A').ink(2, '#9FD0FF');
    text(c, i === 0 ? 'TODAY' : DAYS[(d0 + i) % 7], x + 54, top + 20, 18, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
    if (spare) { text(c, '?', x + 54, top + 58, 44, { font: FONT.display, weight: 900, col: '#FFD84A', outline: 3 }); text(c, 'SPARE?*', x + 54, top + 96, 19, { font: FONT.cond, weight: 800, col: '#FFD84A' }); }
    else { mini(c, x + 26, top + 66, 9670 + i); mini(c, x + 82, top + 66, 9680 + i); text(c, 'SPLIT', x + 54, top + 96, 19, { font: FONT.cond, weight: 800, col: '#FFFFFF' }); }
  }
  if (t >= STRIP + 0.55) text(c, '*2%', 26 + 3 * 120 + 96, top + 8, 11, { font: FONT.cond, weight: 800, col: '#FFD84A' });
}
/* the card: the station's own graphic */
function card(c, t) {
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1F4AA0'); g.addColorStop(1, '#0A1640');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = -10; i < 20; i++) { c.beginPath(); c.moveTo(i * 60, 0); c.lineTo(i * 60 + 30, 0); c.lineTo(i * 60 - 150, H); c.lineTo(i * 60 - 180, H); c.closePath(); c.fill(); }
  c.fillStyle = '#E8262F'; c.fillRect(0, 54, W, 6);
  text(c, 'STORM CENTER 3', 320, 34, 26, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  text(c, 'CHANCE OF A SPARE:', 320, 140, 46, { font: FONT.cond, weight: 800, col: '#FFFFFF', outline: 5 });
  const p = MOTION.calm ? 1 : E.back(seg(t, CARD + 0.25, CARD + 0.45));
  if (t >= CARD + 0.25) { c.save(); if (MOTION.calm) c.globalAlpha = seg(t, CARD + 0.25, CARD + 0.4); c.translate(320, 278); c.scale(p, p); text(c, '2%', 0, 0, 170, { font: FONT.display, weight: 900, col: '#FFD84A', outline: 10 }); c.restore(); }
  if (t >= CARD + 0.6) text(c, 'SPLITS EXPECTED THROUGH THE WEEKEND.', 320, 420, 21, { font: FONT.cond, weight: 700, col: '#CFE4FF' });
}
