/* ---------- No. 145 · The Eulogy (one or two down) ----------
   A service on the deck: a lectern in black, the fallen pin's portrait on an easel, a wreath on a stand whose ribbon
   says GET WELL SOON, the rest of the rack in their best. Big Vic, from index cards: "He was a good pin. He went down
   doing what he loved: standing there." The pin sits up in the pit in a bandage: "I'm fine!" Vic doesn't look up: "Let
   me finish." Card: HE IS SURVIVED BY NINE PINS. With two down, two of them, and EIGHT. (New: the room's own, written
   on the floor.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin, bubble, zee, PLAY } from './kit.js';
import { DY, EDGE, VIC_H, PIN_H, at, deckSet, intertitle } from './sets.js';

const UP = 3.05, FINISH = 3.75, CARD = 5.1, VX = 136;
const two = () => !!(PLAY.o && PLAY.o.down === 2);
export const EULOGY = {
  id: 'eulogy', no: 145, title: 'The Eulogy', pool: 'few', len: 6.4,
  cues: [[0.05, 'sad', 1.6], [0.45, 'blink'], [2.95, 'honk'], [UP, 'pop'], [UP + 0.05, 'squeak'], [FINISH, 'blink'], [4.2, 'slide', 0.4], [CARD, 'ding']],
  draw(c, t) {
    const P2 = two();
    if (t >= CARD) { intertitle(c, t, CARD, P2 ? ['THEY ARE SURVIVED', 'BY EIGHT PINS.'] : ['HE IS SURVIVED', 'BY NINE PINS.']); return; }
    const ta = twos(t);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.22, 1.22); c.translate(-306, -246);
    boil(0, 0); deckSet(c, t);
    c.fillStyle = 'rgba(10,4,14,0.42)'; c.fillRect(-160, -160, W + 320, H + 320);
    const r = c.createRadialGradient(VX, DY - 90, 10, VX, DY - 60, 200); r.addColorStop(0, 'rgba(255,214,140,0.32)'); r.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = r; c.fillRect(-160, -160, W + 320, H + 320);
    boil(Math.floor(ta * 12));
    easel(c, 214, P2);
    wreath(c, 270, t);
    mourners(c, t, ta);
    vic(c, t, ta);
    lectern(c);
    pit(c, t, ta, P2);
    /* the lines */
    const B = (a, b, s, x, size, id) => { if (t >= a && t < b) bubble(c, x, 128, s, VX + 22, DY - VIC_H - 10, size, id, false, seg(t, a, a + 0.12)); };
    B(0.4, 1.25, P2 ? 'They were good pins.' : 'He was a good pin.', 210, 24, 8900);
    B(1.35, 2.2, P2 ? 'They went down doing what they loved:' : 'He went down doing what he loved:', 262, 20, 8901);
    B(2.25, 2.9, 'standing there.', 200, 24, 8902);
    B(FINISH, 4.45, 'Let me finish.', 200, 24, 8903);
    if (t >= UP + 0.1 && t < FINISH + 0.25) bubble(c, 452, 168, P2 ? "We're fine!" : "I'm fine!", 500, DY - 98, 24, 8904, false, seg(t, UP + 0.1, UP + 0.22));
    c.restore();
  },
};

/* the portrait on its easel, a black ribbon across its corner */
function easel(c, x, P2) {
  line(c, x - 20, DY, x, DY - 140, 3, 8910, '#6E4024'); line(c, x + 20, DY, x, DY - 140, 3, 8911, '#6E4024'); line(c, x, DY - 120, x + 6, DY, 3, 8912, '#5A3A22');
  line(c, x - 30, DY - 52, x + 30, DY - 52, 4, 8913, '#6E4024');
  new Pen(c, 8914).m(x - 34, DY - 138).l(x + 34, DY - 138).l(x + 34, DY - 54).l(x - 34, DY - 54).z().fill('#C9A24A').ink(2.2);
  new Pen(c, 8915).m(x - 27, DY - 131).l(x + 27, DY - 131).l(x + 27, DY - 61).l(x - 27, DY - 61).z().fill('#2E2A3A').ink(1.4);
  c.save(); c.beginPath(); c.rect(x - 27, DY - 131, 54, 70); c.clip();
  if (P2) { pin(c, x - 11, DY - 58, 52, { id: 8916, brows: 'up', mouth: 'smile', tag: '$4.99' }); pin(c, x + 13, DY - 58, 52, { id: 8917, brows: 'up', mouth: 'smile' }); }
  else pin(c, x, DY - 56, 62, { id: 8916, brows: 'up', mouth: 'smile', tag: '$4.99' });
  c.restore();
  new Pen(c, 8918).m(x + 14, DY - 138).l(x + 34, DY - 138).l(x + 34, DY - 118).z().fill('#141218').ink(1.2);
}
/* the wreath on a stand; its ribbon is the wrong one */
function wreath(c, x, t) {
  line(c, x - 14, DY, x, DY - 70, 2.4, 8920, '#3A3036'); line(c, x + 14, DY, x, DY - 70, 2.4, 8921, '#3A3036');
  const y = DY - 104;
  c.lineWidth = 15; c.strokeStyle = '#2F5A3A'; c.beginPath(); c.arc(x, y, 28, 0, Math.PI * 2); c.stroke();
  oval(c, x, y, 36, 36, 8922).ink(2); oval(c, x, y, 21, 21, 8923).ink(2);
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; oval(c, x + Math.cos(a) * 28, y + Math.sin(a) * 28, 5, 5, 8924 + i).fill(i % 2 ? COL.ember : COL.honey).ink(1.2); }
  new Pen(c, 8935).m(x - 44, y + 4).l(x + 44, y - 2).l(x + 46, y + 18).l(x - 42, y + 24).z().fill('#4A2A6A').ink(1.8);
  text(c, 'GET WELL SOON', x + 2, y + 11, 11.5, { font: FONT.cond, weight: 800, col: '#F2D58A', rot: -0.07 });
}
/* the rest of the rack, in their best: a veil, a handkerchief, a hat, someone asleep, someone checking the time */
function mourners(c, t, ta) {
  const sob = t >= 2.25 && t < 3.3, watch = t >= 4.45;
  const M = [
    [349, 1, { id: 8941, lashes: true, brows: 'sad', mouth: 'frown' }, 'veil'],
    [401, 1, { id: 8942, brows: 'angry', mouth: 'flat' }, 'hat'],
    [453, 1, { id: 8943, open: 0, mouth: 'o' }, 'sleep'],
    [366, -1, { id: 8945, brows: 'sad', mouth: 'flat' }, ''],
    [424, -1, { id: 8944, brows: 'worried', mouth: 'frown' }, 'hanky'],
  ];
  for (const [x0, d, o0, what] of M) {
    const [x, y, k] = at(x0, d), o = Object.assign({ legs: 0.08, look: [-1, 0.45] }, o0);
    if (what === 'hanky') {
      o.rot = sob ? Math.sin(ta * 40) * 0.04 : 0;
      o.arms = { l: [0.1, -0.15, 0.2, -0.36, true] };
      o.hold = { l: (cc, hx, hy) => { new Pen(cc, 8950).m(hx - 4, hy - 16).q(hx + 12, hy - 22, hx + 16, hy - 6).q(hx + 6, hy + 8, hx - 6, hy + 4).z().fill('#FFFFFF').ink(1.4); } };
      if (t >= 2.92 && t < 3.15) { o.arms.l = [0.06, -0.2, 0.0, -0.3, true]; o.sy = 1.04; }
    }
    if (what === 'hat' && watch) { o.arms = { r: [0.12, -0.1, 0.02, -0.2, true] }; o.look = [0.6, 0.7]; o.brows = 'flat'; }
    if (t >= UP && t < FINISH + 0.4 && what !== 'sleep') { o.look = [1, -0.1]; }
    pin(c, x, y, PIN_H * 0.86 * k, o);
    const hh = PIN_H * 0.86 * k, top = y - 0.08 * hh - hh;
    if (what === 'veil') { c.save(); c.globalAlpha = 0.55; new Pen(c, 8955).m(x - 0.17 * hh, top + 0.06 * hh).q(x, top - 0.08 * hh, x + 0.17 * hh, top + 0.06 * hh).l(x + 0.19 * hh, top + 0.3 * hh).l(x - 0.19 * hh, top + 0.3 * hh).z().fill('#141218'); c.restore(); new Pen(c, 8956).m(x - 0.16 * hh, top + 0.06 * hh).q(x, top - 0.1 * hh, x + 0.16 * hh, top + 0.06 * hh).ink(2); }
    if (what === 'hat') { new Pen(c, 8957).m(x - 0.22 * hh, top + 0.04 * hh).l(x + 0.22 * hh, top + 0.04 * hh).l(x + 0.13 * hh, top - 0.02 * hh).l(x + 0.12 * hh, top - 0.14 * hh).l(x - 0.12 * hh, top - 0.14 * hh).l(x - 0.13 * hh, top - 0.02 * hh).z().fill('#1A1820').ink(1.8); c.fillStyle = '#7A2E2E'; c.fillRect(x - 0.12 * hh, top - 0.04 * hh, 0.24 * hh, 0.03 * hh);
      if (watch) { const wx = x + 0.17 * hh + 0.02 * hh, wy = y - 0.08 * hh - 0.43 * hh - 0.2 * hh; oval(c, wx, wy + 6, 5, 5, 8958).fill('#F2E6CF').ink(1.4); } }
    if (what === 'sleep') { const z = (t * 0.8) % 1; zee(c, x + 18 + z * 14, top - 6 - z * 26, 16 + z * 8, Math.sin(z * Math.PI), 8960); }
  }
}
/* Vic behind the lectern, cards in both hands, reading, never looking up */
function vic(c, t, ta) {
  const talking = [[0.4, 1.25], [1.35, 2.2], [2.25, 2.9], [FINISH, 4.45], [4.6, 5.05]].some(([a, b]) => t >= a && t < b);
  const card = (cc, hx, hy) => { new Pen(cc, 8970).m(hx - 4, hy - 20).l(hx + 18, hy - 22).l(hx + 19, hy - 4).l(hx - 3, hy - 2).z().fill('#FFFDF4').ink(1.4); line(cc, hx, hy - 15, hx + 14, hy - 16, 1, 8971, '#9AA0AA'); line(cc, hx, hy - 10, hx + 12, hy - 11, 1, 8972, '#9AA0AA'); };
  pin(c, VX, DY, VIC_H, { id: 1, cap: true, legs: 0.12, look: [0.5, 0.95], brows: 'flat', mouth: 'flat', talk: talking ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null,
    arms: { l: [0.08, 0.04, 0.2, -0.02, true], r: [0.08, 0.04, 0.2, -0.02, true] }, hold: { r: card } });
  /* a black tie */
  const h = VIC_H, y0 = DY - 0.12 * h;
  new Pen(c, 8975).m(VX - 0.02 * h, y0 - 0.6 * h).l(VX + 0.02 * h, y0 - 0.6 * h).l(VX + 0.035 * h, y0 - 0.44 * h).l(VX, y0 - 0.41 * h).l(VX - 0.035 * h, y0 - 0.44 * h).z().fill('#141218').ink(1.2);
}
function lectern(c) {
  new Pen(c, 8980).m(VX - 34, DY - 56).l(VX + 34, DY - 56).l(VX + 28, DY).l(VX - 28, DY).z().fill('#1E1A22').ink(2.4);
  new Pen(c, 8981).m(VX - 40, DY - 62).l(VX + 40, DY - 62).l(VX + 38, DY - 54).l(VX - 38, DY - 54).z().fill('#2E2A34').ink(2);
  new Pen(c, 8982).m(VX - 24, DY - 54).l(VX + 24, DY - 54).l(VX + 18, DY - 18).l(VX, DY - 8).l(VX - 18, DY - 18).z().fill('#141218').ink(1.6);
}
/* the one who fell, up out of the pit in a bandage, waving; down again, slowly, when told */
function pit(c, t, ta, P2) {
  if (t < UP) return;
  const up = E.back(seg(t, UP, UP + 0.22)) * (1 - E.io(seg(t, 4.15, 4.6)));
  if (up <= 0.001) return;
  const xs = P2 ? [492, 538] : [506];
  c.save(); c.beginPath(); c.rect(EDGE, -200, 400, DY + 4 + 200); c.clip();
  xs.forEach((x, i) => {
    const y = DY + 120 - up * 120, told = t >= FINISH + 0.1, h = PIN_H * 0.9;
    const wave = Math.sin(ta * 22 + i) * 0.1;
    pin(c, x, y, h, { id: 8990 + i, brows: told ? 'sad' : 'up', mouth: told ? 'frown' : 'smile', look: [-1, 0], tag: i === 0 ? '$4.99' : null,
      arms: told ? null : { r: [0.1, -0.25, 0.14 + wave, -0.55, true] } });
    /* the bandage, round the head, with its safety pin */
    const by = y - 0.92 * h;
    new Pen(c, 8995 + i).m(x - 0.15 * h, by).q(x, by - 0.06 * h, x + 0.15 * h, by).l(x + 0.155 * h, by + 0.06 * h).q(x, by, x - 0.155 * h, by + 0.06 * h).z().fill('#FBF7EC').ink(1.4);
    line(c, x + 0.04 * h, by - 0.01 * h, x + 0.09 * h, by + 0.01 * h, 1.6, 8997 + i, '#9AA0AA');
  });
  c.restore();
}
