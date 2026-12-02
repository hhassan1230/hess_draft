/* ---------- No. 111 · Witness Protection (one or two down) ----------
   The pins you knocked down are chalk outlines on the deck. A detective in a trench coat asks if anybody saw anything.
   Every pin still standing snaps on the same fake nose and glasses, one after another, and whistles at the ceiling; one
   reads a newspaper with two eyeholes in it. The detective looks at the camera. He walks the line. The last witness in
   it, in the same nose and glasses, whistling, is the ball. He writes NO LEADS. Card: WE DIDN'T SEE ANYTHING.
   (The room's: the detective, the newspaper and the last witness.) */
import { W, H, INK, COL, FONT, PLAY, MOTION, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, bubble, squash, land } from './kit.js';
import { DY, PIN_H, VIC_H, CAST, deckSet, intertitle } from './sets.js';

const WALK0 = 0.4, WALK1 = 1.05, ASK = 1.15, SNAP = 2.02, GAP = 0.055, WHIS = 2.58, PAPER = 2.62, LOOKC = 3.02, PROWL = 3.55, END = 4.55, NOTE = 5.0, CARD = 5.72;
const ZS = 1.3, ZX = 300, ZY = 296, DET_Y = DY + 12, X_IN = 118, X_END = 426, BX = 466, LINE_Y = DY - 14, LH = 92, L0 = 152, L1 = 432;
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]));
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const WITNESS = {
  id: 'witness', no: 111, title: 'Witness Protection', pool: 'few', len: 6.9,
  get cues() {
    const q = [[0.05, 'sting'], [WALK0, 'legs', 0.6], [WALK1, 'tap'], [ASK - 0.05, 'fwip'], [ASK, 'mumble', 0.7]];
    standing().forEach((n, i) => q.push([SNAP + i * GAP, 'click']));
    q.push([WHIS, 'whistle', 0], [PAPER, 'rustle', 0.2], [LOOKC, 'blink'], [PROWL, 'legs', 0.95], [PROWL + 0.6, 'whistle', 0], [END + 0.05, 'blink'], [END + 0.25, 'whistle', 0], [NOTE, 'scribble', 0.45], [NOTE + 0.5, 'tap'], [CARD, 'ding']);
    return q;
  },
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, "WE DIDN'T SEE ANYTHING."); return; }
    const ta = twos(t);
    if (t >= NOTE) { notepad(c, t, ta); return; }
    c.save();
    c.translate(W / 2, H / 2); c.scale(ZS, ZS); c.translate(-ZX, -ZY);
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    scene(c, t);
    const dx = detX(t);
    witnesses(c, t, ta, dx);
    theBall(c, t, ta, dx);
    detective(c, t, ta, dx);
    tape(c);
    c.restore();
    if (t >= ASK && t < SNAP + 0.05) { const p = seg(t, ASK, ASK + 0.12); bubble(c, 250, 52, 'Anybody see anything?', W / 2 + (detX(t) + 10 - ZX) * ZS, H / 2 + (DET_Y - PIN_H * 1.08 * 0.92 - ZY) * ZS, 26, 11100, false, p); }
  },
};
/* the pins you knocked down (the 9 from the menu), and the ones still standing */
const fell = () => { const o = PLAY.o; return o && o.fell && o.fell.length ? o.fell : [9]; };
const standing = () => { const f = fell(); return ALL.filter((n) => !f.includes(n)); };
/* the lineup: in number order across the back of the deck */
const slot = (i, n) => [lerp(L0, L1, n > 1 ? i / (n - 1) : 0.5), LINE_Y];
const paperPin = () => { const s = standing(); return s.includes(5) ? 5 : s.includes(8) ? 8 : s[Math.floor(s.length / 2)]; };
const detX = (t) => (t < WALK1 ? lerp(-60, X_IN, E.out2(seg(t, WALK0, WALK1))) : t < PROWL ? X_IN : lerp(X_IN, X_END, E.io(seg(t, PROWL, END))));
/* the height chart behind the lineup; the chalk outlines where they went down, out front, each with its marker */
function scene(c, t) {
  c.save(); c.globalAlpha *= 0.85;
  new Pen(c, 11105).m(L0 - 40, LINE_Y - LH * 1.32).l(BX + 34, LINE_Y - LH * 1.32).l(BX + 34, LINE_Y - 4).l(L0 - 40, LINE_Y - 4).z().fill('#4A3A50');
  for (let i = 0; i <= 8; i++) { const y = LINE_Y - 8 - i * LH * 0.155; line(c, L0 - 40, y, BX + 34, y, i % 2 ? 1 : 2.2, 11106 + i, 'rgba(246,238,219,0.55)'); if (i % 2 === 0) text(c, String(i / 2), L0 - 30, y - 6, 11, { font: FONT.cond, weight: 800, col: 'rgba(246,238,219,0.8)' }); }
  c.restore();
  fell().forEach((n, i) => {
    const h = n === 1 ? VIC_H : PIN_H, x = 196 + i * 128, y = DY + 4;
    c.save(); c.translate(x, y); c.scale(1, 0.3); c.rotate(-Math.PI / 2 + (i ? 0.25 : -0.15)); c.translate(0, h * 0.5);
    c.setLineDash([6, 5]);
    new Pen(c, 11110 + n).m(-0.12 * h, 0).b(-0.21 * h, -0.18 * h, -0.2 * h, -0.42 * h, -0.09 * h, -0.6 * h).b(-0.18 * h, -0.72 * h, -0.17 * h, -1.0 * h, 0, -1.0 * h)
      .b(0.17 * h, -1.0 * h, 0.18 * h, -0.72 * h, 0.09 * h, -0.6 * h).b(0.2 * h, -0.42 * h, 0.21 * h, -0.18 * h, 0.12 * h, 0).z().ink(3.6, 'rgba(255,255,255,0.95)');
    c.setLineDash([]);
    c.restore();
    const mx = x + h * 0.56, my = y + 6;
    new Pen(c, 11120 + n).m(mx - 10, my).l(mx, my - 20).l(mx + 10, my).z().fill('#FFD84A').ink(1.8);
    text(c, String(n), mx, my - 7, 11, { font: FONT.cond, weight: 900, col: INK });
  });
}
/* POLICE LINE across the front of the deck */
function tape(c) {
  for (const px of [-40, 500]) { line(c, px, DY + 12, px, DY + 70, 5, 11130 + px, '#3A2A22'); }
  new Pen(c, 11132).m(-40, DY + 30).q(230, DY + 40, 500, DY + 28).l(500, DY + 44).q(230, DY + 56, -40, DY + 46).z().fill('#FFD84A').ink(1.6);
  c.save(); c.beginPath(); c.rect(-40, DY + 20, 540, 40); c.clip();
  for (let i = 0; i < 3; i++) text(c, 'POLICE LINE · DO NOT CROSS', 40 + i * 190, DY + 39 + Math.sin(i) * 2, 12, { font: FONT.cond, weight: 900, col: INK });
  c.restore();
}
/* the ones still standing: nervous; the nose and glasses on, one after another; whistling at the ceiling */
function witnesses(c, t, ta, dx) {
  const S = standing(), pp = paperPin();
  S.forEach((n, i) => {
    const [x, y] = slot(i, S.length), h = n === 1 ? LH * 1.08 : LH, o = Object.assign({ id: 11150 + n }, look(n));
    delete o.tag;
    const on = SNAP + i * GAP, worn = t >= on, pop = E.back(seg(t, on, on + 0.1));
    o.brows = 'worried'; o.mouth = 'gulp'; o.look = [(dx - x) / 160, 0];
    if (!worn && Math.sin(t * 5 + n) > 0.6) o.look = [-(dx - x) / 160, 0];
    if (worn) { o.mouth = 'o'; o.brows = 'flat'; o.look = [x < dx ? -0.8 : 0.8, -0.8]; if (Math.abs(dx - x) < 40 && t > PROWL) o.look = [x < dx ? -1 : 1, -0.3]; }
    if (worn && t < on + 0.1) { const [sx, sy] = squash(0.4 * (1 - seg(t, on, on + 0.1))); o.sx = sx; o.sy = sy; }
    const paper = n === pp && t >= PAPER;
    if (paper) { o.arms = { l: [0.14, -0.06, 0.16, -0.32, true], r: [0.14, -0.06, 0.16, -0.32, true] }; o.look = [0, 0]; }
    pin(c, x, y, h, o);
    if (worn) disguise(c, x, y, h, pop, 11160 + n);
    if (paper) newspaper(c, x, y, h, t);
    if (worn && t >= WHIS && t < NOTE) notes(c, x + h * 0.14, y - h * 0.72, h, t, n);
  });
}
/* the novelty disguise: glasses, eyebrows, a big nose, a mustache */
function disguise(c, x, y, h, k, id) {
  c.save(); c.translate(x, y - 0.75 * h); c.scale(k, k); c.translate(0, 0.75 * h);
  const lw = Math.max(1.6, h * 0.022);
  for (const s of [-1, 1]) { oval(c, s * 0.066 * h, -0.8 * h, 0.072 * h, 0.07 * h, id + s).ink(lw * 1.3, '#141014'); new Pen(c, id + 3 + s).m(s * 0.02 * h, -0.9 * h).q(s * 0.07 * h, -0.95 * h, s * 0.13 * h, -0.89 * h).ink(lw * 2.4, '#141014'); }
  line(c, -0.01 * h, -0.81 * h, 0.01 * h, -0.81 * h, lw * 1.3, id + 6, '#141014');
  oval(c, 0, -0.735 * h, 0.048 * h, 0.05 * h, id + 7).fill('#E8A0A0').ink(lw);
  new Pen(c, id + 8).m(-0.09 * h, -0.68 * h).q(-0.05 * h, -0.72 * h, 0, -0.695 * h).q(0.05 * h, -0.72 * h, 0.09 * h, -0.68 * h).q(0.05 * h, -0.66 * h, 0, -0.675 * h).q(-0.05 * h, -0.66 * h, -0.09 * h, -0.68 * h).z().fill('#141014');
  c.restore();
}
/* THE DAILY PIN, held up, two eyeholes in it */
function newspaper(c, x, y, h, t) {
  const up = E.back(seg(t, PAPER, PAPER + 0.12)), w = 0.56 * h, hh = 0.42 * h, cy = -0.8 * h + 0.06 * h;
  c.save(); c.translate(x, y + (1 - up) * 0.3 * h);
  const p = new Pen(c, 11190); p.m(-w / 2, cy - hh / 2).l(w / 2, cy - hh / 2 + 2).l(w / 2 - 2, cy + hh / 2).l(-w / 2 + 2, cy + hh / 2 - 2).z();
  for (const s of [-1, 1]) { c.moveTo(s * 0.066 * h + 0.04 * h, -0.8 * h); c.arc(s * 0.066 * h, -0.8 * h, 0.04 * h, 0, Math.PI * 2, true); }
  c.fillStyle = '#F2ECDD'; c.fill('evenodd'); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
  text(c, 'THE DAILY PIN', 0, cy - hh * 0.36, h * 0.05, { font: FONT.display, weight: 900, col: INK });
  line(c, -w * 0.42, cy - hh * 0.27, w * 0.42, cy - hh * 0.27, 1.2, 11191);
  text(c, 'NOTHING', 0, cy + hh * 0.12, h * 0.085, { font: FONT.cond, weight: 900, col: INK });
  text(c, 'HAPPENED', 0, cy + hh * 0.33, h * 0.085, { font: FONT.cond, weight: 900, col: INK });
  c.restore();
}
/* whistled notes, going up */
function notes(c, x, y, h, t, n) {
  for (let i = 0; i < 2; i++) {
    const ph = ((t - WHIS) * 0.9 + i * 0.5 + n * 0.17) % 1, nx = x + Math.sin(ph * 6 + n) * 6 + ph * 14, ny = y - ph * h * 0.5, a = Math.sin(ph * Math.PI);
    c.save(); c.globalAlpha *= a; note8(c, nx, ny, h * 0.05, 11200 + n * 2 + i); c.restore();
  }
}
function note8(c, x, y, s, id) {
  c.save(); c.translate(x, y); c.rotate(-0.25);
  oval(c, 0, 0, s * 0.9, s * 0.65, id).fill(INK);
  line(c, s * 0.8, 0, s * 0.8, -s * 2.6, Math.max(1.4, s * 0.3), id + 1);
  new Pen(c, id + 2).m(s * 0.8, -s * 2.6).q(s * 1.8, -s * 2.1, s * 1.6, -s * 1.3).ink(Math.max(1.4, s * 0.3));
  c.restore();
}
/* the ball, at the end of the line, in the same nose and glasses, whistling */
function theBall(c, t, ta, dx) {
  const r = 25, x = BX, y = LINE_Y - r, peek = t >= END && t < END + 0.25;
  ball(c, x, y, r, 0.4, 11210);
  const lx = peek ? -0.9 : t >= END + 0.25 ? 0.8 : 0.5, ly = t >= END + 0.25 ? -0.7 : -0.5;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.3, ey = y - r * 0.22;
    oval(c, ex, ey, r * 0.2, r * 0.25, 11211 + s).fill('#FFFFFF').ink(1.4);
    oval(c, ex + lx * r * 0.08, ey + ly * r * 0.1, r * 0.09, r * 0.11, 11213 + s).fill(INK);
    oval(c, ex, ey, r * 0.24, r * 0.24, 11215 + s).ink(3, '#141014');
    new Pen(c, 11217 + s).m(ex - r * 0.22, ey - r * 0.34).q(ex, ey - r * 0.46, ex + r * 0.22, ey - r * 0.34).ink(4.4, '#141014');
  }
  oval(c, x, y + r * 0.08, r * 0.17, r * 0.15, 11219).fill('#E8A0A0').ink(1.6);
  new Pen(c, 11220).m(x - r * 0.34, y + r * 0.3).q(x - r * 0.16, y + r * 0.18, x, y + r * 0.26).q(x + r * 0.16, y + r * 0.18, x + r * 0.34, y + r * 0.3).q(x, y + r * 0.38, x - r * 0.34, y + r * 0.3).z().fill('#141014');
  if (t >= WHIS) notes(c, x + r * 0.4, y - r * 0.2, PIN_H, t, 11);
}
/* the detective: in, the question, the look at the camera, down the line, the ball */
function detective(c, t, ta, x) {
  const h = PIN_H * 1.08, walking = (t >= WALK0 && t < WALK1) || (t >= PROWL && t < END);
  const o = { id: 11230, legs: 0.12, brows: 'flat', mouth: 'flat', open: 0.62, look: [1, 0] };
  if (walking) { o.run = ta * 18; o.rot = Math.sin(o.run) * 0.03; }
  if (t >= ASK && t < SNAP + 0.1) { o.talk = Math.abs(Math.sin(t * 14)) > 0.4 ? 1 : 0; o.look = [1, -0.1]; }
  if (t >= LOOKC && t < PROWL) { o.look = [0, 0.15]; o.open = 0.42; }
  if (t >= PROWL && t < END) { o.brows = 'angry'; o.open = 0.4; o.look = [Math.sin(t * 7) > 0 ? 0.6 : -0.6, -0.3]; o.rot = (o.rot || 0) - 0.08; }
  if (t >= END) { o.look = [1, -0.1]; o.brows = 'angry'; o.open = 0.38 + (t > END + 0.25 ? 0.3 : 0); if (t > END + 0.25) { o.brows = 'up'; o.open = 0.95; } }
  const pad = t >= ASK - 0.05;
  o.arms = { l: [0.1, 0.06, 0.2, -0.06, true], r: pad ? [0.14, 0.02, 0.24, -0.12, true] : [0.06, 0.12, 0.08, 0.26, false] };
  o.hold = { l: (cc, px, py, hh) => { new Pen(cc, 11240).m(px - hh * 0.05, py - hh * 0.12).l(px + hh * 0.07, py - hh * 0.13).l(px + hh * 0.08, py + hh * 0.02).l(px - hh * 0.04, py + hh * 0.03).z().fill('#F6F0DC').ink(1.4); line(cc, px - hh * 0.04, py - hh * 0.12, px + hh * 0.07, py - hh * 0.13, 2.4, 11241, '#9A9AA6'); } };
  if (pad) o.hold.r = (cc, px, py, hh) => line(cc, px, py, px - hh * 0.06, py - hh * 0.1, 2.2, 11242, '#E8C04A');
  o.dress = (cc, hh, id, lw) => {
    /* the trench coat, the belt, the lapels; the fedora */
    new Pen(cc, id + 1).m(-0.19 * hh, -0.02 * hh).q(-0.24 * hh, -0.3 * hh, -0.12 * hh, -0.6 * hh).l(0.12 * hh, -0.6 * hh).q(0.24 * hh, -0.3 * hh, 0.19 * hh, -0.02 * hh).z().fill('#B99A6A').ink(lw);
    line(cc, -0.2 * hh, -0.3 * hh, 0.2 * hh, -0.3 * hh, lw * 2.4, id + 2, '#8A6A40');
    new Pen(cc, id + 3).m(-0.12 * hh, -0.6 * hh).l(0, -0.42 * hh).l(0.12 * hh, -0.6 * hh).ink(lw, '#6A4A28');
    line(cc, 0, -0.42 * hh, 0, -0.04 * hh, lw * 0.8, id + 4, '#6A4A28');
    new Pen(cc, id + 5).m(-0.25 * hh, -0.95 * hh).q(0, -1.02 * hh, 0.25 * hh, -0.95 * hh).q(0, -0.92 * hh, -0.25 * hh, -0.95 * hh).z().fill('#5A4632').ink(lw);
    new Pen(cc, id + 6).m(-0.14 * hh, -0.97 * hh).l(-0.12 * hh, -1.14 * hh).q(0, -1.08 * hh, 0.12 * hh, -1.14 * hh).l(0.14 * hh, -0.97 * hh).z().fill('#5A4632').ink(lw);
    cc.fillStyle = '#2A2024'; cc.fillRect(-0.135 * hh, -1.02 * hh, 0.27 * hh, 0.04 * hh);
  };
  const stop = t >= WALK1 && t < WALK1 + 0.3 ? land(t, WALK1, 0.3) : 0;
  if (stop) { const [sx, sy] = squash(stop * 0.5); o.sx = sx; o.sy = sy; }
  pin(c, x, DET_Y, h, o);
}
/* the notepad, close: NO LEADS. */
function notepad(c, t, ta) {
  boil(Math.floor(ta * 12));
  c.fillStyle = '#2A1E24'; c.fillRect(0, 0, W, H);
  new Pen(c, 11250).m(150, 60).l(500, 54).l(506, 440).l(146, 446).z().fill('#F6F0DC').ink(3);
  for (let i = 0; i < 8; i++) line(c, 160, 130 + i * 40, 494, 128 + i * 40, 1.6, 11251 + i, 'rgba(70,110,180,0.45)');
  line(c, 196, 64, 194, 440, 1.6, 11260, 'rgba(200,60,60,0.45)');
  for (let i = 0; i < 9; i++) { oval(c, 176 + i * 38, 58, 8, 12, 11261 + i).ink(3, '#8A8A96'); }
  text(c, 'CASE: THE DECK', 214, 116, 26, { font: FONT.hand, weight: 700, col: '#22305A', align: 'left' });
  text(c, 'WITNESSES: ' + standing().length, 214, 170, 26, { font: FONT.hand, weight: 700, col: '#22305A', align: 'left' });
  /* the words come out of the pencil */
  const k = seg(t, NOTE + 0.05, NOTE + 0.45);
  c.save(); c.beginPath(); c.rect(200, 200, 40 + k * 280, 120); c.clip();
  text(c, 'NO LEADS.', 214, 262, 62, { font: FONT.hand, weight: 700, col: '#22305A', align: 'left' });
  c.restore();
  if (t >= NOTE + 0.5) line(c, 210, 296, lerp(210, 470, E.out2(seg(t, NOTE + 0.5, NOTE + 0.62))), 300, 4, 11270, '#22305A');
  /* the hand, the pencil */
  const px = 240 + k * 270 + Math.sin(t * 40) * 3 * (k < 1 ? 1 : 0), py = 262 + Math.sin(t * 26) * 6 * (k < 1 ? 1 : 0);
  new Pen(c, 11271).m(px, py).l(px + 70, py + 90).l(px + 84, py + 80).l(px + 14, py - 10).z().fill('#E8C04A').ink(2.4);
  new Pen(c, 11272).m(px, py).l(px + 6, py - 6).l(px + 14, py - 10).ink(2);
  oval(c, px + 96, py + 104, 40, 34, 11273).fill(COL.glove).ink(3);
  oval(c, px + 72, py + 84, 16, 12, 11274).fill(COL.glove).ink(2.6);
}
