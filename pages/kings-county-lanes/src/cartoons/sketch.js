/* ---------- No. 107 · The Sketch (a miss) ----------
   A police station. The pins give a statement to the sketch artist: "It was round." "Very round." "Kind of…
   ball-shaped?" The artist works like a madman and turns the pad around: a circle. Everyone nods. That's him. Cut to
   the street: the circle on a WANTED poster on a lamppost, and the ball rolling right past it.
   Card: THE SUSPECT IS STILL AT LARGE. (The room's: the third witness and the poster. The floor's: the cop on the beat
   who passes the ball under its own poster and tips his cap to it.) */
import { W, H, INK, COL, FONT, MOTION, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, bubble, smear, squash, land } from './kit.js';
import { PIN_H, CAST, intertitle } from './sets.js';

const SAY = [[0.4, 0, 'It was round.'], [1.3, 1, 'Very round.'], [2.15, 2, 'Kind of… ball-shaped?']], LONG = 0.95;
const WORK = 2.3, FLIP = 3.32, SHOWN = 3.52, NODS = 3.62, CUT = 4.28, MEET = 4.86, CARD = 5.66;
const FLOOR = 432, WX = [96, 184, 272], WHO = [4, 5, 8], AX = 476;
const look = (n) => Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
export const SKETCH = {
  id: 'sketch', no: 107, title: 'The Sketch', pool: 'miss', len: 6.85,
  cues: [[0.02, 'buzz'], [SAY[0][0], 'pip', 0], [SAY[1][0], 'pip', 1], [SAY[2][0], 'pip', 3], [WORK, 'scribble', 1.0], [WORK + 0.5, 'erase', 0.3], [FLIP, 'fwip'], [SHOWN, 'sting'],
    [NODS, 'take'], [CUT, 'whoosh'], [CUT + 0.06, 'rumble', 1.2], [CUT + 0.06, 'legs', 0.5], [MEET, 'tap'], [MEET + 0.05, 'mumble', 0.3], [MEET + 0.1, 'rustle', 0.3], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE SUSPECT IS STILL AT LARGE.'); return; }
    const ta = twos(t);
    if (t >= CUT) { street(c, t, ta); return; }
    c.save(); c.translate(300, 300); c.scale(1.22, 1.22); c.translate(-300, -300);
    boil(0, 0); station(c, t); boil(Math.floor(ta * 12));
    witnesses(c, t, ta);
    artist(c, t, ta);
    for (const [t0, i, s] of SAY) if (t >= t0 && t < t0 + LONG) bubble(c, lerp(WX[i], 300, 0.25) + (i === 2 ? 30 : 0), 150 + i * 6, s, WX[i] + 14, FLOOR - PIN_H * 1.12 * 1.0, 26, 10700 + i, false, seg(t, t0, t0 + 0.12));
    if (t >= NODS && t < CUT) bubble(c, 190, 150, "That's him!", WX[1], FLOOR - PIN_H * 1.12 * 1.0, 30, 10703, false, seg(t, NODS, NODS + 0.12));
    c.restore();
  },
};
/* the squad room: green walls, the blinds, the clock, the board */
function station(c, t) {
  c.fillStyle = '#7E8C6E'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#5E6A52'; c.fillRect(0, 300, W, 70);
  line(c, 0, 300, W, 300, 2.4, 10710);
  for (let y = 370; y < H; y += 22) for (let x = (y / 22) % 2 ? 0 : 22; x < W; x += 44) { c.fillStyle = '#C9B99A'; c.fillRect(x, y, 22, 22); }
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 370, W, H - 370);
  line(c, 0, 370, W, 370, 2.4, 10711);
  /* the window and its blinds, the stripes of light they throw */
  new Pen(c, 10712).m(28, 34).l(196, 34).l(196, 176).l(28, 176).z().fill('#C9D8E8').ink(3);
  for (let i = 0; i < 11; i++) { c.fillStyle = '#E8E2CC'; c.fillRect(30, 38 + i * 13, 164, 8); }
  c.save(); c.globalAlpha *= 0.14; for (let i = 0; i < 6; i++) { c.fillStyle = '#FFF6D0'; c.beginPath(); c.moveTo(210, 190 + i * 20); c.lineTo(420, 250 + i * 26); c.lineTo(420, 260 + i * 26); c.lineTo(210, 198 + i * 20); c.fill(); } c.restore();
  /* the clock */
  oval(c, 318, 70, 30, 30, 10715).fill('#F6F0DC').ink(3); line(c, 318, 70, 318, 50, 3, 10716); line(c, 318, 70, 332, 76, 3, 10717);
  /* the board: notices, and a WANTED somebody drew in a hurry */
  new Pen(c, 10720).m(420, 40).l(612, 40).l(612, 200).l(420, 200).z().fill('#A87A4A').ink(3);
  for (const [x, y, w, h2, r] of [[436, 54, 52, 64, -0.06], [500, 50, 46, 40, 0.05], [556, 60, 44, 56, -0.03], [446, 132, 60, 52, 0.04], [522, 112, 70, 74, -0.02]]) {
    c.save(); c.translate(x + w / 2, y + h2 / 2); c.rotate(r); new Pen(c, 10721 + x).m(-w / 2, -h2 / 2).l(w / 2, -h2 / 2).l(w / 2, h2 / 2).l(-w / 2, h2 / 2).z().fill('#F2ECDD').ink(1.6);
    for (let i = 0; i < 3; i++) line(c, -w / 2 + 6, -h2 / 2 + 12 + i * 9, w / 2 - 6, -h2 / 2 + 12 + i * 9, 1, 10730 + x + i, 'rgba(0,0,0,0.3)');
    oval(c, 0, -h2 / 2 + 4, 3, 3, 10735 + x).fill('#B8262F'); c.restore();
  }
  text(c, 'PRECINCT 10', 516, 26, 18, { font: FONT.cond, weight: 900, col: '#F2ECDD' });
}
/* the three witnesses: Gloria, Murray, the Sleeper */
function witnesses(c, t, ta) {
  WHO.forEach((n, i) => {
    const o = Object.assign({ id: 10740 + n, legs: 0.1 }, look(n)), x = WX[i];
    delete o.tag;
    o.look = [1, -0.05];
    const saying = SAY.find(([t0, j]) => j === i && t >= t0 && t < t0 + LONG);
    if (saying) o.talk = Math.abs(Math.sin(t * 14)) > 0.4 ? 1 : 0;
    if (n === 4) { o.arms = { l: [0.06, -0.1, -0.18, -0.24, true], r: saying ? [0.16, -0.24, 0.12, -0.46, true] : [0.06, 0.1, 0.08, 0.26, true] }; o.brows = 'worried'; }
    if (n === 5) { o.arms = { l: [0.1, -0.02, -0.12, -0.12, true], r: [0.1, -0.02, -0.12, -0.06, true] }; o.brows = 'angry'; }
    if (n === 8) { o.open = 0.3 + (saying ? 0.25 : 0); o.mouth = 'o'; o.look = [0.6, 0.3]; o.rot = Math.sin(t * 1.7) * 0.03; if (saying) { o.arms = { r: [0.16, -0.06, 0.24, -0.24, true] }; } }
    /* the reveal: eyes on the pad; the nod, all three together */
    if (t >= SHOWN) { o.look = [1, -0.1]; o.open = 1; o.brows = 'up'; o.mouth = 'o'; if (t < NODS + 0.1) { o.take = 0.6 * (1 - seg(t, SHOWN + 0.05, NODS + 0.1)); } }
    if (t >= NODS) { const nod = Math.max(0, Math.sin(seg(t, NODS, NODS + 0.5) * Math.PI * 2)); o.look = [0.6, 0.1 + nod * 0.6]; o.mouth = 'smile'; o.brows = 'flat'; o.take = 0; o.rot = nod * 0.05; }
    pin(c, x, FLOOR, PIN_H * 1.12, o);
  });
}
/* the sketch artist behind his pad: the pencil going like mad over the top of it; then the pad turned round */
function artist(c, t, ta) {
  const h = PIN_H * 1.12, working = t >= WORK && t < FLIP;
  const o = { id: 10760, legs: 0.1, look: [-0.7, 0.15], brows: 'flat', mouth: 'flat', open: 0.8 };
  if (t < WORK) { o.look = [-1, 0]; o.brows = 'up'; }
  if (working) { o.look = [0, 0.7]; o.brows = 'angry'; o.mouth = 'grit'; o.open = 0.5; o.rot = Math.sin(t * 30) * 0.03; }
  if (t >= FLIP) { o.look = [-0.4, 0.1]; o.brows = 'up'; o.mouth = 'smile'; o.open = 1; }
  o.dress = (cc, hh, id, lw) => {
    new Pen(cc, id + 1).m(-0.17 * hh, -0.98 * hh).q(-0.2 * hh, -1.08 * hh, 0, -1.09 * hh).q(0.24 * hh, -1.08 * hh, 0.2 * hh, -0.96 * hh).q(0, -0.94 * hh, -0.17 * hh, -0.98 * hh).z().fill('#22202A').ink(lw);
    line(cc, 0.02 * hh, -1.09 * hh, 0.03 * hh, -1.13 * hh, lw * 1.5, id + 2, '#22202A');
  };
  pin(c, AX, FLOOR, h, o);
  /* the pad, held up in front of him */
  const flip = E.io(seg(t, FLIP, SHOWN)), sx = Math.cos(flip * Math.PI), front = flip > 0.5;
  const px = AX - 4, py = FLOOR - h * 0.12 - h * 0.42, pw = 128, ph = 104;
  if (working) {
    /* the drawing hand over the top edge, a blur, crumbs off the eraser */
    const hx = px + Math.sin(t * 46) * 34, hy = py - ph / 2 - 8 + Math.cos(t * 39) * 6;
    smear(c, 3, 0.5, (k) => { c.translate(-Math.sin(t * 46) * 18 * k, 0); line(c, hx, hy, hx + 6, hy - 22, 3, 10770, '#E8C04A'); });
    line(c, hx, hy, hx + 6, hy - 22, 3, 10770, '#E8C04A');
    oval(c, hx + 4, hy - 4, 9, 8, 10771).fill(COL.glove).ink(2);
    for (let i = 0; i < 6; i++) { const ph2 = ((t - WORK) * 3 + i / 6) % 1, cx2 = px + (rnd(10772, i, 1) - 0.5) * pw * 1.6, cy2 = py - ph / 2 - ph2 * 60 + ph2 * ph2 * 120; c.save(); c.globalAlpha *= 1 - ph2; oval(c, cx2, cy2, 3, 2, 10773 + i).fill('#E89090'); c.restore(); }
    if (Math.sin(t * 5) > 0) { const sy = py - h * 0.36 + ((t * 2) % 1) * 30; new Pen(c, 10780).m(AX + h * 0.2, sy - 8).q(AX + h * 0.2 + 6, sy + 2, AX + h * 0.2, sy + 5).q(AX + h * 0.2 - 6, sy + 2, AX + h * 0.2, sy - 8).z().fill('#BFE6FF').ink(1.6); }
  }
  const jit = working ? Math.sin(t * 52) * 2.4 : 0;
  if (working) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, r0 = 74 + ((t * 9 + i * 0.37) % 1) * 30; line(c, px + Math.cos(a) * r0, py - 30 + Math.sin(a) * r0 * 0.8, px + Math.cos(a) * (r0 + 16), py - 30 + Math.sin(a) * (r0 + 16) * 0.8, 2.2, 10785 + i); }
  c.save(); c.translate(px + jit, py); c.scale(sx || 0.001, 1);
  if (flip > 0.05 && flip < 0.95) smear(c, 2, 0.35, (k) => { c.scale(1 + k * 0.15, 1); pad(c, pw, ph, front); });
  pad(c, pw, ph, front);
  c.restore();
  /* his hands at its sides */
  for (const s of [-1, 1]) oval(c, px + s * (pw / 2 + 2) * Math.abs(sx || 0.001), py + 10, 10, 9, 10790 + s).fill(COL.glove).ink(2);
}
function pad(c, w, h, front) {
  new Pen(c, 10795).m(-w / 2, -h / 2).l(w / 2, -h / 2).l(w / 2, h / 2).l(-w / 2, h / 2).z().fill(front ? '#FBF8EE' : '#A88A5E').ink(3);
  if (!front) { line(c, -w / 2 + 8, -h / 2 + 10, w / 2 - 8, -h / 2 + 10, 1.4, 10796, 'rgba(0,0,0,0.25)'); return; }
  /* a perfect circle, signed */
  oval(c, 0, -4, h * 0.34, h * 0.34, 10797).ink(3.2, '#2A2A30');
  text(c, '- R.', w * 0.32, h * 0.38, 13, { font: FONT.hand, weight: 700, col: '#2A2A30' });
}
/* the street: the lamppost with the poster; the ball rolling one way, the cop on the beat the other */
function street(c, t, ta) {
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#8FB4D8'); g.addColorStop(1, '#D8E4EE'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* the brownstones */
  for (const [x0, x1, col] of [[-10, 230, '#8A4A34'], [230, 450, '#7A4030'], [450, 660, '#8E5238']]) {
    new Pen(c, 10800 + x0).m(x0, 330).l(x0, 40).l(x1, 40).l(x1, 330).z().fill(col).ink(2.4);
    new Pen(c, 10801 + x0).m(x0, 40).l(x1, 40).l(x1, 52).l(x0, 52).z().fill('#4A2A20').ink(2);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const wx = x0 + 26 + k * ((x1 - x0 - 52) / 3 + 4), wy = 74 + r * 96; new Pen(c, 10802 + x0 + r * 9 + k).m(wx, wy).l(wx + 44, wy).l(wx + 44, wy + 64).l(wx, wy + 64).z().fill('#3A3448').ink(2); line(c, wx + 22, wy, wx + 22, wy + 64, 1.4, 10820 + x0 + r * 9 + k, '#8A7A6A'); }
  }
  c.fillStyle = '#9A9AA0'; c.fillRect(0, 330, W, 66); line(c, 0, 330, W, 330, 2.4, 10830);
  for (let x = 0; x < W; x += 80) line(c, x, 330, x - 10, 396, 1.4, 10831 + x, 'rgba(0,0,0,0.25)');
  c.fillStyle = '#4A4A52'; c.fillRect(0, 396, W, H - 396); line(c, 0, 396, W, 396, 2.6, 10840);
  boil(Math.floor(ta * 12));
  /* the hydrant */
  new Pen(c, 10841).m(560, 392).l(560, 360).q(572, 346, 584, 360).l(584, 392).z().fill('#B8262F').ink(2.4); line(c, 552, 372, 592, 372, 5, 10842, '#B8262F');
  /* the lamppost and its poster, which lifts as the ball goes by */
  line(c, 300, 392, 300, 120, 7, 10843, '#2A2A30'); new Pen(c, 10844).m(284, 120).l(316, 120).l(310, 96).l(290, 96).z().fill('#F6E8A0').ink(2.4);
  const lift = t > MEET - 0.1 ? Math.sin(seg(t, MEET - 0.1, MEET + 0.5) * Math.PI) * 0.35 : 0;
  c.save(); c.translate(300, 186); c.transform(1, 0, -lift * 0.4, 1 - lift * 0.25, 0, 0);
  new Pen(c, 10845).m(-46, 0).l(46, 0).l(46, 112).l(-46, 112).z().fill('#F2E6CF').ink(2.4);
  text(c, 'WANTED', 0, 18, 17, { font: FONT.display, weight: 900, col: '#5A2A1A' });
  oval(c, 0, 58, 24, 24, 10846).ink(2.8, '#2A2A30');
  text(c, 'REWARD $5', 0, 98, 14, { font: FONT.cond, weight: 900, col: '#5A2A1A' });
  c.restore();
  /* the ball, rolling by; the cop, walking the other way, tipping his cap */
  const k = seg(t, CUT + 0.06, CARD - 0.04), r = 30;
  const bx = lerp(-40, 700, k), slow = t > MEET - 0.15 && t < MEET + 0.3 ? 1 : 0, by = 392 - r;
  ball(c, bx, by, r, bx / r, 10850);
  for (const s of [-1, 1]) { const ex = bx + s * r * 0.3 + 6, ey = by - r * 0.22; oval(c, ex, ey, r * 0.2, r * 0.25, 10851 + s).fill('#FFFFFF').ink(1.6); oval(c, ex + r * 0.07 * (slow ? -1 : 1), ey + (slow ? -r * 0.06 : 0), r * 0.09, r * 0.11, 10853 + s).fill(INK); c.fillStyle = COL.ball; c.fillRect(ex - r * 0.22, ey - r * 0.27, r * 0.44, r * 0.12); }
  const cx = lerp(700, -60, seg(t, CUT + 0.06, CARD - 0.02)), tip = t > MEET - 0.1 && t < MEET + 0.42 ? Math.sin(seg(t, MEET - 0.1, MEET + 0.42) * Math.PI) : 0;
  const o = { id: 10860, legs: 0.12, run: ta * 16, look: [tip > 0.2 ? 0.9 : -1, 0.2], brows: 'flat', mouth: tip > 0.2 ? 'smile' : 'flat', open: 0.7,
    arms: { r: [0.14, -0.3, 0.06, -0.58, true], l: [0.06, 0.1, 0.1, 0.24, false] } };
  if (!tip) o.arms.r = [0.06, 0.1, 0.1, 0.25, false];
  o.dress = (cc, hh, id, lw) => {
    cc.save(); cc.translate(0, -tip * 0.12 * hh); cc.rotate(-tip * 0.3);
    new Pen(cc, id + 1).m(-0.16 * hh, -0.96 * hh).l(-0.18 * hh, -1.1 * hh).q(0, -1.16 * hh, 0.18 * hh, -1.1 * hh).l(0.16 * hh, -0.96 * hh).z().fill('#1E2A4A').ink(lw);
    new Pen(cc, id + 2).m(-0.17 * hh, -0.97 * hh).q(0, -0.9 * hh, 0.2 * hh, -0.95 * hh).l(0.17 * hh, -0.99 * hh).z().fill('#141820').ink(lw * 0.9);
    oval(cc, 0, -1.05 * hh, 0.03 * hh, 0.03 * hh, id + 3).fill('#E8C04A').ink(lw * 0.5);
    cc.restore();
    cc.save(); cc.beginPath(); cc.rect(-0.3 * hh, -0.62 * hh, 0.6 * hh, 0.62 * hh); cc.clip();
    new Pen(cc, id + 4).m(-0.2 * hh, 0).q(-0.24 * hh, -0.3 * hh, -0.1 * hh, -0.6 * hh).l(0.1 * hh, -0.6 * hh).q(0.24 * hh, -0.3 * hh, 0.2 * hh, 0).z().fill('#2A3A6A').ink(lw);
    oval(cc, 0.07 * hh, -0.5 * hh, 0.025 * hh, 0.03 * hh, id + 5).fill('#E8C04A').ink(lw * 0.5);
    cc.restore();
  };
  pin(c, cx, 394, PIN_H * 1.08, o);
  if (tip > 0.3) bubble(c, cx + 84, 214, 'Evening.', cx + 8, 394 - PIN_H * 1.08 * 0.9, 24, 10870, false, tip);
}
