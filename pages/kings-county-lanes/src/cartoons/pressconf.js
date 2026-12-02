/* ---------- No. 20 · Press Conference (the sixth strike in a row: the streak's second) ----------
   The press room of Pin Workers Local 10: blue drapes, the seal, two flags, a bank of microphones. Big Vic at the
   podium, sweating through the flashbulbs, his cards shaking; two aides in sunglasses behind him. A reporter: "Vic! Is
   it true it's six in a row?" (the real count). "We are aware… of the situation." Another strike rattles the backdrop
   and the seal comes off the wall and rolls away. "We have no further comment." Vic goes down behind the podium; a
   lawyer from Spare & Spare slides in and taps the mics. Card: THE PINS HAVE RETAINED COUNSEL. (The room's: the count,
   the seal, Spare & Spare.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, bubble, shake, flash, PLAY } from './kit.js';
import { VIC_H, PIN_H, intertitle } from './sets.js';

const ASK = 0.42, AWARE = 1.2, BOOM = 2.35, NOCOM = 2.9, DUCK = 3.65, LAW = 3.85, TAP = 4.28, CARD = 4.9;
const FLASHES = [0.12, 0.3, 0.55, 1.5, 2.38, 2.45, 3.1, 4.2, 4.55];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = () => { const n = PLAY.o && PLAY.o.streak; return WORDS[n >= 5 && n <= 12 ? n : 6]; };
export const PRESSCONF = {
  id: 'pressconf', no: 20, title: 'Press Conference', pool: 'streak', len: 6.2,
  cues: [[0.12, 'flashbulb'], [0.3, 'flashbulb'], [0.55, 'flashbulb'], [1.5, 'flashbulb'], [BOOM - 0.05, 'crash'], [BOOM, 'bonkBig'], [2.4, 'flashbulb'], [2.55, 'boing'],
    [2.7, 'roller', 0.6], [3.1, 'flashbulb'], [DUCK, 'slide', 0.25], [LAW, 'whoosh'], [TAP, 'tap'], [TAP + 0.14, 'tap'], [4.55, 'flashbulb'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE PINS HAVE', 'RETAINED COUNSEL.', CARD + 0.45); return; }
    const ta = twos(t), bk = seg(t, BOOM, BOOM + 0.45);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.18, 1.18); c.translate(-320, -262);
    if (bk > 0 && bk < 1) c.translate(shake(Math.sin(t * 85) * 7 * (1 - bk)), shake(Math.cos(t * 70) * 5 * (1 - bk)));
    boil(0, 0); room(c, t, ta); boil(Math.floor(ta * 12));
    aides(c, t, ta);
    vic(c, t, ta);
    lawyer(c, t, ta);
    podium(c, t);
    briefcase(c, t);
    press(c, t, ta);
    if (t >= ASK && t < 1.12) bubble(c, 196, 300, 'Vic! Is it true it’s ' + count() + ' in a row?', 118, 356, 20, 9580, false, seg(t, ASK, ASK + 0.12));
    if (t >= AWARE && t < 2.3) bubble(c, 452, 136, t < 1.7 ? 'We are aware…' : 'We are aware… of the situation.', 350, 190, 20, 9581, false, seg(t, AWARE, AWARE + 0.12));
    if (t >= NOCOM && t < 3.62) bubble(c, 452, 136, 'We have no further comment.', 350, 190, 20, 9582, false, seg(t, NOCOM, NOCOM + 0.12));
    c.restore();
    for (const a of FLASHES) if (t >= a && t < a + 0.07) { const al = flash(0.3 * (1 - seg(t, a, a + 0.07))); if (al) { c.fillStyle = 'rgba(255,255,245,' + al + ')'; c.fillRect(0, 0, W, H); } }
  },
};

/* the room: drapes, the seal (until it goes), the flags, the floor */
function room(c, t, ta) {
  c.fillStyle = '#1C2A4A'; c.fillRect(-40, -40, W + 80, H + 80);
  for (let x = -20; x < W + 40; x += 36) { c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x, 0, 12, 360); c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x + 20, 0, 8, 360); }
  c.fillStyle = '#5A3A22'; c.fillRect(-40, 356, W + 80, 140); new Pen(c, 9500).m(-40, 356).l(W + 40, 356).ink(2.4);
  /* the flags */
  for (const [x, col, mark] of [[118, '#B8262F', '10'], [462, '#1F7F8C', 'K']]) {
    line(c, x, 70, x, 352, 4, 9501 + x, '#C9A24A'); oval(c, x, 66, 6, 6, 9502 + x).fill('#E8C66A').ink(1.4);
    const wav = Math.sin(t * 3 + x) * 3;
    new Pen(c, 9503 + x).m(x, 78).q(x + 30, 72 + wav, x + 60, 80).l(x + 58, 132).q(x + 30, 124 - wav, x, 130).z().fill(col).ink(1.8);
    text(c, mark, x + 30, 104, 22, { font: FONT.display, weight: 900, col: COL.cream });
  }
  /* the seal: on the wall; at the boom it tips, drops and rolls off stage right */
  const fall = seg(t, BOOM + 0.05, BOOM + 0.4), roll = seg(t, BOOM + 0.4, BOOM + 1.2);
  const sx = 320 + E.in2(roll) * 420 + (fall > 0 ? Math.sin(fall * 3) * 6 : 0), sy = 112 + E.bounce(fall) * 196, rot = (fall > 0 ? -0.3 * fall : Math.sin(t * 1.5) * 0.02) + roll * 9;
  c.save(); c.translate(sx, sy); c.rotate(rot);
  oval(c, 0, 0, 58, 58, 9510).fill('#E8C66A').ink(2.6); oval(c, 0, 0, 46, 46, 9511).fill('#1C2A4A').ink(1.8);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; oval(c, Math.cos(a) * 52, Math.sin(a) * 52, 2, 2, 9512 + i).fill('#8A6A2A'); }
  pin(c, 0, 26, 50, { id: 9530, brows: 'flat', mouth: 'flat' });
  c.save(); c.font = '800 10px ' + FONT.cond; c.fillStyle = '#F4EEDD'; c.textAlign = 'center';
  const ring = 'PIN WORKERS · LOCAL 10 · EST. 1961 · ';
  for (let i = 0; i < ring.length; i++) { const a = -Math.PI * 0.95 + (i / ring.length) * Math.PI * 2; c.save(); c.rotate(a); c.translate(0, -36); c.fillText(ring[i], 0, 0); c.restore(); }
  c.restore();
  c.restore();
  if (fall <= 0) line(c, 320, 40, 320, 54, 1.6, 9535, '#9A8A6A');
}
/* two aides behind him, sunglasses, hands folded */
function aides(c, t, ta) {
  for (const [n, x, look] of [[2, 236, { brows: 'flat', mouth: 'flat' }], [3, 404, { sling: true, brows: 'flat', mouth: 'flat' }]]) {
    const h = PIN_H * 0.95, y = 322;
    const o = Object.assign({ id: 9540 + n, legs: 0.08, arms: { l: [-0.04, 0.12, 0.1, 0.2, true], r: [-0.04, 0.12, 0.1, 0.2, true] } }, look);
    if (t >= BOOM && t < BOOM + 0.3) o.take = 0.5;
    pin(c, x, y, h, o);
    const ey = y - 0.08 * h - 0.8 * h;
    new Pen(c, 9548 + n).m(x - 0.13 * h, ey - 0.04 * h).l(x + 0.13 * h, ey - 0.04 * h).l(x + 0.12 * h, ey + 0.05 * h).l(x + 0.02 * h, ey + 0.05 * h).l(x, ey).l(x - 0.02 * h, ey + 0.05 * h).l(x - 0.12 * h, ey + 0.05 * h).z().fill('#14101A').ink(1.4);
    line(c, x + 0.15 * h, ey - 0.02 * h, x + 0.2 * h, ey + 0.12 * h, 1.2, 9550 + n, '#C9CDD3');
  }
}
/* Vic: sweating, the cards shaking, the handkerchief; down behind the podium at the end, his cap showing */
function vic(c, t, ta) {
  const h = VIC_H * 1.02, base = 326;
  const down = E.in2(seg(t, DUCK, DUCK + 0.2)), y = base + down * 0.8 * h, x = lerp(320, 292, down);
  const talking = (t >= AWARE && t < 1.62) || (t >= 1.78 && t < 2.3) || (t >= NOCOM && t < 3.55);
  const o = { id: 1, cap: true, legs: 0.1, brows: 'worried', mouth: 'gulp', look: [0, 0.3], talk: talking ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null };
  const shakeC = Math.sin(ta * 55) * 0.012;
  o.arms = { l: [-0.12, 0.14, -0.16 + shakeC, 0.06, true], r: [-0.12, 0.14, -0.16 - shakeC, 0.06, true] };
  if (t >= 0.8 && t < 1.15) o.arms.r = [0.14, -0.2, 0.0, -0.4, true];                               /* the handkerchief, to his brow */
  if (t >= BOOM && t < NOCOM - 0.1) { o.take = 0.85; o.talk = null; o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] }; }
  if (t >= ASK && t < AWARE) { o.look = [-0.6, 0.3]; o.mouth = 'gulp'; }
  pin(c, x, y, h, o);
  if (t >= 0.8 && t < 1.15) { const hx = x + 0.17 * h, hy = y - 0.1 * h - 0.83 * h; new Pen(c, 9560).m(hx - 10, hy - 6).l(hx + 12, hy - 8).l(hx + 10, hy + 10).l(hx - 12, hy + 8).z().fill('#FFFDF6').ink(1.4); }
  /* the cards, in his hands */
  if (t < BOOM || t >= NOCOM - 0.1) if (t < DUCK) { const cy = y - 0.1 * h - 0.37 * h; c.save(); c.translate(x, cy); c.rotate(shakeC * 6); new Pen(c, 9561).m(-26, -16).l(26, -16).l(24, 14).l(-24, 14).z().fill('#FFFDF6').ink(1.4); for (let i = 0; i < 3; i++) line(c, -18, -8 + i * 8, 16, -8 + i * 8, 1, 9562 + i, '#9AA0AA'); c.restore(); }
  /* the sweat */
  if (t < DUCK) for (let i = 0; i < 4; i++) {
    const u = ((t * 1.6 + i / 4) % 1), s = i % 2 ? 1 : -1, sx = x + s * (0.16 * h + u * 40), sy = y - 0.1 * h - 0.9 * h - u * 18 + u * u * 60;
    new Pen(c, 9570 + i).m(sx, sy - 6).q(sx + 4, sy, sx, sy + 3).q(sx - 4, sy, sx, sy - 6).z().fill('#BFE6F4').ink(1, '#2A5A7A');
  }
}
/* the podium and its microphones */
function podium(c, t) {
  new Pen(c, 9590).m(250, 300).l(390, 300).l(380, 456).l(260, 456).z().fill('#6A4428').ink(2.6);
  new Pen(c, 9591).m(242, 292).l(398, 292).l(398, 304).l(242, 304).z().fill('#8A5A34').ink(2.2);
  oval(c, 320, 378, 30, 30, 9592).fill('#E8C66A').ink(2); oval(c, 320, 378, 22, 22, 9593).fill('#1C2A4A').ink(1.4); text(c, '10', 320, 380, 18, { font: FONT.display, weight: 900, col: '#E8C66A' });
  const mics = [[262, 'KCL', '#B8262F'], [286, 'WPIN', '#1F7F8C'], [308, '3', '#FF7A1A'], [332, 'NEWS', '#2B1B33'], [356, 'PIN-TV', '#E8C66A'], [378, '10', '#57E6C9']];
  const law = t >= TAP && t < TAP + 0.32 ? 1 : 0;
  mics.forEach(([x, lab, col], i) => {
    const tx = lerp(x, 320, 0.3), ty = 272 + (i % 2) * 5;
    line(c, x, 292, tx, ty, 2.4, 9600 + i, '#2A2A30');
    oval(c, tx, ty - 4 - (law && i === 3 ? 2 : 0), 6, 8, 9610 + i).fill('#3A3A44').ink(1.4);
    new Pen(c, 9620 + i).m(tx - 12, ty + 6).l(tx + 12, ty + 6).l(tx + 12, ty + 16).l(tx - 12, ty + 16).z().fill(col).ink(1.2);
    text(c, lab, tx, ty + 11.5, lab.length > 3 ? 6 : 8, { font: FONT.cond, weight: 800, col: col === '#E8C66A' || col === '#57E6C9' ? INK : '#FFFFFF' });
  });
}
/* the lawyer: a pinstripe suit, glasses, the hair parted, a briefcase that says who he is */
const suit = (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 80); c.clip();
  c.fillStyle = '#2E3440'; c.fillRect(-0.3 * h, -0.62 * h, 0.6 * h, 0.64 * h);
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 0.05 * h, -0.62 * h); c.lineTo(i * 0.05 * h, 0); c.stroke(); }
  new Pen(c, id + 81).m(-0.07 * h, -0.6 * h).l(0.07 * h, -0.6 * h).l(0, -0.38 * h).z().fill('#FFFDF6');
  new Pen(c, id + 82).m(-0.02 * h, -0.58 * h).l(0.02 * h, -0.58 * h).l(0.03 * h, -0.42 * h).l(0, -0.38 * h).l(-0.03 * h, -0.42 * h).z().fill('#B8262F');
  c.restore();
  pinBody(c, 0, 0, h, id + 80).ink(lw);
  new Pen(c, id + 83).m(-0.19 * h, -0.9 * h).q(-0.1 * h, -1.06 * h, 0.18 * h, -0.95 * h).q(0.04 * h, -1.0 * h, -0.19 * h, -0.9 * h).z().fill('#3A2A20');
};
function lawyer(c, t, ta) {
  if (t < LAW) return;
  const h = PIN_H * 1.0, k = E.out3(seg(t, LAW, LAW + 0.3)), x = lerp(W + 60, 344, k), y = 318;
  const o = { id: 9650, legs: 0.08, dress: suit, brows: 'flat', mouth: 'smile', look: [-0.3, 0.1], rot: k < 1 ? -0.15 * (1 - k) : 0 };
  o.arms = { r: [0.1, 0.12, 0.2, 0.24, true], l: [-0.08, 0.0, 0.18, -0.12, true] };
  if (t >= TAP && t < TAP + 0.32) o.arms.l = [-0.06, -0.04, 0.22, -0.2 + (Math.sin((t - TAP) * 40) > 0 ? 0.02 : 0), true];
  pin(c, x, y, h, o);
  const ey = y - 0.08 * h - 0.8 * h;
  for (const s of [-1, 1]) oval(c, x + s * 0.066 * h, ey, 0.055 * h, 0.05 * h, 9655 + s).ink(1.6, '#2A2A30');
  line(c, x - 0.012 * h, ey, x + 0.012 * h, ey, 1.4, 9657, '#2A2A30');
}
/* the briefcase: in his hand as he comes in, then down on the podium, the name to the room */
function briefcase(c, t) {
  if (t < LAW) return;
  const h = PIN_H, k = E.out3(seg(t, LAW, LAW + 0.3)), x = lerp(W + 60, 344, k), on = E.io(seg(t, LAW + 0.3, TAP - 0.04));
  const bx = lerp(x + 0.37 * h, 372, on), by = lerp(318 - 0.08 * h - 0.19 * h, 258, on);
  new Pen(c, 9658).m(bx - 28, by).l(bx + 28, by).l(bx + 28, by + 34).l(bx - 28, by + 34).z().fill('#5A3420').ink(1.8);
  curve(c, bx - 9, by, bx, by - 10, bx + 9, by, 2, 9659);
  new Pen(c, 9660).m(bx - 22, by + 6).l(bx + 22, by + 6).l(bx + 22, by + 28).l(bx - 22, by + 28).z().ink(1, '#8A5A34');
  text(c, 'SPARE &', bx, by + 13, 9, { font: FONT.cond, weight: 800, col: '#E8C66A' });
  text(c, 'SPARE', bx, by + 24, 9, { font: FONT.cond, weight: 800, col: '#E8C66A' });
}
/* the press, from behind: hats, press cards, a raised hand, the cameras up over their heads */
function press(c, t, ta) {
  const P = [[40, 448, 'F'], [118, 436, 'Q'], [206, 456, 'F'], [430, 452, 'C'], [520, 438, 'F'], [606, 454, 'C']];
  P.forEach(([x, y, kind], i) => {
    const s = 1 + (i % 2) * 0.06;
    new Pen(c, 9700 + i).m(x - 46 * s, y + 40).q(x - 40 * s, y - 20, x - 16 * s, y - 34).l(x + 16 * s, y - 34).q(x + 40 * s, y - 20, x + 46 * s, y + 40).z().fill(COL.pin).ink(2);
    c.fillStyle = COL.stripe; c.fillRect(x - 24 * s, y - 28, 48 * s, 5);
    oval(c, x, y - 64, 30 * s, 36 * s, 9710 + i).fill(COL.pin).ink(2);
    /* a hat with a press card in the band */
    new Pen(c, 9720 + i).m(x - 40 * s, y - 80).l(x + 40 * s, y - 80).l(x + 26 * s, y - 88).q(x, y - 116, x - 26 * s, y - 88).z().fill(i % 3 ? '#4A3A2C' : '#3A3A44').ink(1.8);
    new Pen(c, 9730 + i).m(x + 6, y - 102).l(x + 22, y - 104).l(x + 22, y - 92).l(x + 6, y - 90).z().fill('#FFFDF6').ink(1);
    text(c, 'PRESS', x + 14, y - 97, 5.5, { font: FONT.cond, weight: 800, col: INK });
    if (kind === 'Q') {
      const up = t >= ASK - 0.1 && t < 1.2 ? 1 : 0.4;
      curve(c, x + 22, y - 26, x + 40, y - 70 * up, x + 34, y - 120 * up, 5, 9740 + i);
      oval(c, x + 34, y - 124 * up, 10, 9, 9745 + i).fill(COL.glove).ink(1.6);
    }
    if (kind === 'C') {
      const firing = FLASHES.some((a) => t >= a && t < a + 0.09 && (a * 10 | 0) % 2 === i % 2);
      const cx = x - 6, cy = y - 150 + Math.sin(ta * 3 + i) * 2;
      line(c, x - 18, y - 26, cx - 4, cy + 14, 5, 9750 + i); line(c, x + 18, y - 26, cx + 8, cy + 14, 5, 9752 + i);
      new Pen(c, 9754 + i).m(cx - 18, cy - 12).l(cx + 18, cy - 12).l(cx + 18, cy + 12).l(cx - 18, cy + 12).z().fill('#2C2A30').ink(1.6);
      new Pen(c, 9756 + i).m(cx - 16, cy - 16).q(cx - 2, cy - 36, cx + 12, cy - 16).z().fill(firing ? '#FFFDE8' : '#C9CDD3').ink(1.4);
    }
  });
}
