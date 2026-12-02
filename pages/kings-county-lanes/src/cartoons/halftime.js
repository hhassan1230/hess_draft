/* ---------- No. 125 · Halftime (an open frame) ----------
   From the press box: a marching band of pins takes the field and spells NEXT FRAME, except one of them is standing in
   the wrong spot, and it says NEXF. The drum major sees it through his binoculars and does a slow burn from the collar
   up, until his plume stands straight up. The pin notices, panics, runs to fix it, trips over the tuba, and takes the
   whole band down with it: a perfect strike, in the wrong place. Card: NEXF FRAME.
   (The room's: the slow burn and the strike.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, puff, shake, smear } from './kit.js';
import { intertitle } from './sets.js';

const SET = 1.4, BINO = 1.72, POV = 1.95, POV1 = 2.62, BURN = 2.72, BOIL = 3.42, PANIC = 3.62, TRIP = 3.98, WAVE = 4.02, STRIKE = 4.98, DEAD = 5.12, CARD = 5.72;
/* the letters, five dots by five */
const FONT5 = {
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], E: ['#####', '#....', '####.', '#....', '#####'], X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  F: ['#####', '#....', '####.', '#....', '#....'], R: ['####.', '#...#', '####.', '#..#.', '#...#'], A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
};
/* the band: every dot of NEXF over FRAME, near row bigger; who carries the tuba; where the culprit should not be */
const BAND = (() => {
  const out = [];
  [['NEXF', 13, 122, 0.86], ['FRAME', 15, 216, 1]].forEach(([word, sp, y0, s], r) => {
    const tw = word.length * 4 * sp + (word.length - 1) * 2 * sp, x0 = 366 - tw / 2;
    [...word].forEach((ch, li) => FONT5[ch].forEach((row, ry) => [...row].forEach((d, cx) => {
      if (d === '#') out.push({ x: x0 + li * 6 * sp + cx * sp, y: y0 + ry * sp * 0.8, s, r, li, ch });
    })));
  });
  out.forEach((b, i) => { b.i = i; b.from = rnd(12500, i, 1) < 0.5 ? -1 : 1; b.at = 0.35 + rnd(12500, i, 2) * 0.95; });
  return out;
})();
const TOP = BAND.filter((b) => b.r === 0), FDOT = TOP.filter((b) => b.li === 3);
const TUBA = FDOT.reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x > a.x) ? b : a));
const STRAY = { x: Math.max(...FDOT.map((b) => b.x)) + 22, y: TOP[0].y + 44 };
const TP = { x: TUBA.x + 2, y: TUBA.y + 6 };
const fallAt = (b) => WAVE + 0.04 + Math.hypot(b.x - TP.x, (b.y - TP.y) * 1.3) / 430 + rnd(12510, b.i, 1) * 0.06;
const DMX = 92, DMY = 472, DMH = 112;
export const HALFTIME = {
  id: 'halftime', no: 125, title: 'Halftime', pool: 'open', len: 6.9,
  cues: [[0.02, 'drums', 1.35], [SET, 'tweet'], [SET + 0.1, 'golfclap', 0.8], [BINO, 'fwip'], [POV, 'blink'], [POV + 0.3, 'pip', 2], [POV1, 'whoosh'], [BURN, 'steam', 0.75],
    [BOIL, 'tweet'], [PANIC, 'take'], [PANIC + 0.1, 'legs', 0.3], [TRIP, 'tuba'], [WAVE + 0.04, 'crash'], [WAVE + 0.45, 'crash'], [STRIKE, 'applause', 1.4], [STRIKE + 0.05, 'bell', 0.5], [DEAD, 'sag'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'NEXF FRAME.'); return; }
    const ta = twos(t);
    if (t >= POV && t < POV1) { binoculars(c, t, ta); return; }
    boil(0, 0); stadium(c, t, ta); boil(Math.floor(ta * 12));
    band(c, t, ta);
    culprit(c, t, ta, 1);
    drumMajor(c, t, ta);
    pressBox(c);
  },
};
/* the far stands, the scoreboard, the field and its yard lines */
function stadium(c, t, ta) {
  c.fillStyle = '#2A1E30'; c.fillRect(0, 0, W, 96);
  const cheer = t >= STRIKE ? 1 : 0;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 46; i++) {
    const x = 6 + i * 14 + (r % 2) * 7, y = 18 + r * 18 - (cheer ? Math.abs(Math.sin(t * 14 + i * 1.3 + r)) * 5 : 0);
    c.fillStyle = ['#E8C04A', '#B8262F', '#57E6C9', '#F6EEDB', '#3F8BEA'][Math.floor(rnd(12520, i, r) * 5)];
    c.beginPath(); c.arc(x, y, 4.2, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#5A3A22'; c.fillRect(0, 88, W, 8);
  /* the scoreboard */
  new Pen(c, 12530).m(474, 4).l(628, 4).l(628, 78).l(474, 78).z().fill('#141018').ink(2.4);
  if (t < STRIKE) {
    text(c, 'HOME', 512, 22, 15, { font: FONT.cond, weight: 800, col: '#E8C04A' }); text(c, 'GUESTS', 590, 22, 15, { font: FONT.cond, weight: 800, col: '#E8C04A' });
    text(c, '0', 512, 52, 30, { font: FONT.cond, weight: 900, col: COL.ember }); text(c, '7', 590, 52, 30, { font: FONT.cond, weight: 900, col: COL.ember });
  } else {
    const on = Math.floor((t - STRIKE) * 8) % 2 === 0 || t > STRIKE + 0.5;
    if (on) text(c, 'STRIKE!', 551, 42, 40, { font: FONT.display, weight: 900, col: '#FFD84A', outline: 3, outlineCol: '#B8262F' });
    for (let i = 0; i < 14; i++) { const lit = (i + Math.floor(t * 10)) % 2; c.fillStyle = lit ? '#FFD84A' : '#5A4A20'; c.beginPath(); c.arc(482 + i * 11, 9, 2.6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(482 + i * 11, 73, 2.6, 0, Math.PI * 2); c.fill(); }
  }
  /* the field */
  const g = c.createLinearGradient(0, 96, 0, H); g.addColorStop(0, '#3E8A3A'); g.addColorStop(1, '#2F7A30');
  c.fillStyle = g; c.fillRect(0, 96, W, H - 96);
  c.save(); c.globalAlpha *= 0.18; for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#000000' : '#FFFFFF'; c.fillRect(0, 96 + i * 32, W, 32); } c.restore();
  for (let i = -1; i < 12; i++) { const xb = 10 + i * 58, xt = 320 + (xb - 320) * 0.78; line(c, xt, 98, xb, H, 2.2, 12540 + i, 'rgba(255,255,255,0.75)'); }
  line(c, 0, 100, W, 100, 3, 12555, 'rgba(255,255,255,0.85)');
}
/* one band member, seen from the press box, nearly from above: the shako's top on red shoulders, a white plume; down,
   the pin lying in the grass and the hat rolled off. s is its size, fall 0..1 */
function bandie(c, x, y, s, fall, id, tuba) {
  const k = s, dir = (id % 2 ? 1 : -1) * (0.9 + rnd(12580, id, 1) * 0.5);
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(1.5 * k, 2.6 * k, 6.4 * k, 3 * k, 0, 0, Math.PI * 2); c.fill();
  if (fall < 0.5) {
    const lean = fall * 2;
    c.rotate(dir * lean * 0.6);
    c.fillStyle = '#9A1E28'; c.beginPath(); c.ellipse(0, 0.8 * k, 6.2 * k, 3.8 * k, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
    c.fillStyle = '#141018'; c.beginPath(); c.arc(0, -1.4 * k, 4.4 * k, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0.6 * k, -2.4 * k, 1.9 * k, 0, Math.PI * 2); c.fill();
    if (tuba) { c.lineWidth = 2.4 * k; c.strokeStyle = '#E8C04A'; c.beginPath(); c.arc(4.5 * k, -3.5 * k, 5.4 * k, 0, Math.PI * 2); c.stroke(); c.lineWidth = 1; c.strokeStyle = INK; c.beginPath(); c.arc(4.5 * k, -3.5 * k, 6.6 * k, 0, Math.PI * 2); c.stroke(); }
  } else {
    const d = seg(fall, 0.5, 1);
    c.rotate(dir * 1.3);
    c.fillStyle = '#9A1E28'; c.beginPath(); c.ellipse(0, 0, 3.8 * k, 7 * k, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
    c.fillStyle = COL.pin; c.beginPath(); c.arc(0, -7.6 * k, 3.2 * k, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#141018'; c.beginPath(); c.arc(d * 3 * k, -12 * k - d * 5 * k, 3.6 * k, 0, Math.PI * 2); c.fill();
    if (tuba) { c.lineWidth = 2.4 * k; c.strokeStyle = '#E8C04A'; c.beginPath(); c.arc(7 * k, 4 * k, 5.4 * k, 0, Math.PI * 2); c.stroke(); }
  }
  c.restore();
}
/* the band: marching in from both sidelines, set, then down in a wave from the tuba */
function band(c, t, ta) {
  for (const b of BAND) {
    const k = E.io(seg(t, b.at - 0.55, b.at)), ex = b.from < 0 ? -30 : W + 30;
    let x = lerp(ex, b.x, k), y = b.y - (k < 1 ? Math.abs(Math.sin(t * 16 + b.i)) * 2.4 : 0);
    if (t >= WAVE) { const f = seg(t, fallAt(b), fallAt(b) + 0.14); bandie(c, x + f * 4, y, b.s, f, b.i, b === TUBA); if (f > 0 && f < 1) puff(c, x, y - 4, 7 * b.s, f, 12600 + b.i, 4); continue; }
    bandie(c, x, y, b.s, 0, b.i, b === TUBA);
  }
}
/* the one in the wrong spot: looking around; then the take, the run and the trip, and over and over through the band */
function culprit(c, t, ta, s) {
  let x = STRAY.x, y = STRAY.y, f = 0;
  const arrive = E.io(seg(t, 0.8, 1.45));
  x = lerp(W + 30, STRAY.x, arrive);
  if (t >= PANIC) { const k = E.in2(seg(t, PANIC + 0.12, TRIP)); x = lerp(STRAY.x, TP.x + 10, k); y = lerp(STRAY.y, TP.y + 4, k) - Math.abs(Math.sin(t * 30)) * 2; }
  if (t >= TRIP) {
    const k = seg(t, TRIP, STRIKE - 0.1);
    x = lerp(TP.x + 10, TP.x - 150, E.out2(k)); y = lerp(TP.y + 4, TP.y + 110, E.out2(k)) - Math.abs(Math.sin(k * 14)) * 10 * (1 - k);
    f = 1;
    c.save(); c.translate(x, y - 8); c.rotate(-t * 22);
    smear(c, 2, 0.4, (q) => { c.rotate(q * 0.8); bandie(c, 0, 8, 1.05, 1, 1, false); });
    bandie(c, 0, 8, 1.05, 1, 1, false); c.restore();
    return;
  }
  bandie(c, x, y, 0.95, 0, 7, false);
  /* the look around before he is found out */
  if (t > SET && t < PANIC) { c.save(); c.globalAlpha *= 0.9; text(c, '?', x + 9, y - 16, 16, { font: FONT.display, weight: 900, col: '#FFFFFF', outline: 2.4 }); c.restore(); }
  if (t >= PANIC && t < TRIP) text(c, '!', x + 8, y - 16, 19, { font: FONT.display, weight: 900, col: '#FFD84A', outline: 2.6 });
}
/* the drum major, in the near corner: the mace, the salute, the binoculars, the burn, the plume */
function drumMajor(c, t, ta) {
  const h = DMH, salute = t >= SET && t < BINO ? E.out2(seg(t, SET, SET + 0.1)) : 0;
  const bino = t >= BINO && t < POV1 + 0.08 ? 1 : 0, burn = E.in2(seg(t, BURN, BOIL)), dead = t >= DEAD;
  const o = { id: 12700, legs: 0.12, look: [0.8, -0.5], brows: 'up', mouth: 'smile', open: 1 };
  if (t < SET) { o.arms = { r: [0.14, -0.02, 0.18, -0.2 + Math.sin(t * 8) * 0.12, true] }; o.look = [0.9, -0.4]; }
  if (salute) { o.arms = { r: [0.18, -0.36, -0.02, -0.5, true] }; o.look = [0, -0.2]; }
  if (bino) { o.arms = { r: [0.12, -0.2, -0.1, -0.36, true], l: [0.12, -0.2, -0.1, -0.36, true] }; o.look = [0.6, -0.4]; }
  if (t >= POV1 + 0.08) {
    o.look = [0, 0.1]; o.brows = 'angry'; o.mouth = burn > 0.6 ? 'grit' : 'flat'; o.open = lerp(1, 0.4, burn); o.arms = { r: [0.14, 0.1, 0.18, 0.2, true] };
    if (t >= PANIC) { o.look = [0.7, -0.4]; }
    if (t >= STRIKE) { o.look = [0.9, -0.5]; o.brows = 'worried'; o.mouth = 'o'; o.open = 1; }
    if (dead) { o.look = [0, 0.15]; o.brows = 'flat'; o.mouth = 'flat'; o.open = 0.5; }
  }
  const shk = burn > 0.8 && t < PANIC ? shake(Math.sin(t * 80) * 1.6) : 0;
  const pa = t < DEAD ? lerp(-0.5, 0.04, E.back(seg(t, BOIL - 0.05, BOIL + 0.12))) : lerp(0.04, -1.75, E.out2(seg(t, DEAD, DEAD + 0.35)));
  o.dress = (cc, hh, id, lw) => {
    /* the white tunic and the gold braid */
    cc.save(); pinBody(cc, 0, 0, hh, id + 1); cc.clip();
    cc.fillStyle = '#F6F2E8'; cc.fillRect(-hh * 0.3, -hh * 0.62, hh * 0.6, hh * 0.62);
    for (let i = 0; i < 4; i++) line(cc, -hh * 0.1, -hh * 0.5 + i * hh * 0.09, hh * 0.1, -hh * 0.5 + i * hh * 0.09, lw * 1.2, id + 2 + i, '#E8C04A');
    cc.restore();
    /* the burn, from the collar up */
    if (burn > 0) {
      cc.save(); cc.beginPath(); cc.ellipse(0, -0.82 * hh, 0.18 * hh, 0.2 * hh, 0, 0, Math.PI * 2); cc.rect(-0.1 * hh, -0.66 * hh, 0.2 * hh, 0.08 * hh); cc.clip();
      cc.fillStyle = 'rgba(214,40,40,' + (0.35 + burn * 0.5) + ')'; const top = -0.58 * hh - burn * 0.46 * hh; cc.fillRect(-0.3 * hh, top, 0.6 * hh, -0.58 * hh - top + 0.02 * hh);
      cc.restore();
    }
    /* the busby and its plume */
    new Pen(cc, id + 10).m(-0.15 * hh, -0.97 * hh).q(-0.2 * hh, -1.36 * hh, 0, -1.42 * hh).q(0.2 * hh, -1.36 * hh, 0.15 * hh, -0.97 * hh).z().fill('#141018').ink(lw);
    line(cc, -0.15 * hh, -0.99 * hh, 0.15 * hh, -0.99 * hh, lw * 1.4, id + 11, '#E8C04A');
    const px = 0.13 * hh, py = -1.28 * hh;
    cc.save(); cc.translate(px, py); cc.rotate(pa);
    new Pen(cc, id + 12).m(-0.03 * hh, 0).q(-0.05 * hh, -0.2 * hh, 0, -0.34 * hh).q(0.05 * hh, -0.2 * hh, 0.03 * hh, 0).z().fill('#FFFFFF').ink(lw * 0.9);
    cc.restore();
  };
  o.hold = { r: bino ? null : (cc, px, py, hh) => mace(cc, px, py, hh, t) };
  pin(c, DMX + shk, DMY, h, o);
  if (bino) binos(c, DMX, DMY - h * 0.12 - h * 0.8, h);
  /* steam out of both sides at the top of the burn */
  if (t >= BOIL - 0.1 && t < PANIC + 0.2) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const ph = ((t - BOIL) * 2.2 + i / 3) % 1;
    puff(c, DMX + s * (h * 0.2 + ph * 26), DMY - h * 0.12 - h * 0.86 - ph * 22, 9 + ph * 8, ph, 12720 + i + (s > 0 ? 5 : 0), 4, '#FFFFFF');
  }
}
function mace(c, x, y, h, t) {
  c.save(); c.translate(x, y); c.rotate(-0.5 + (t < SET ? Math.sin(t * 8) * 0.5 : 0));
  line(c, 0, h * 0.25, 0, -h * 0.4, h * 0.03, 12730, '#2A2024'); oval(c, 0, -h * 0.43, h * 0.05, h * 0.05, 12731).fill('#E8C04A').ink(1.6);
  c.restore();
}
function binos(c, x, y, h) {
  for (const s of [-1, 1]) { new Pen(c, 12740 + s).m(x + s * h * 0.07 - h * 0.05, y - h * 0.05).l(x + s * h * 0.07 + h * 0.05, y - h * 0.05).l(x + s * h * 0.07 + h * 0.06, y + h * 0.07).l(x + s * h * 0.07 - h * 0.06, y + h * 0.07).z().fill('#22222A').ink(1.8); oval(c, x + s * h * 0.07, y - h * 0.05, h * 0.05, h * 0.02, 12742 + s).fill('#6A8AB0').ink(1.4); }
}
/* the press box's own window frame, along the bottom */
function pressBox(c) {
  c.fillStyle = '#1A1410'; c.fillRect(0, H - 8, W, 8);
}
/* through his binoculars: the F, close, and the one beside it, who knows */
function binoculars(c, t, ta) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, W, H);
  const minX = Math.min(...FDOT.map((b) => b.x)), zx = (minX + STRAY.x) / 2 + 4, zy = TOP[0].y + 26, z = 3.6;
  const lens = () => { c.beginPath(); c.arc(236, 240, 168, 0, Math.PI * 2); c.moveTo(404 + 168, 240); c.arc(404, 240, 168, 0, Math.PI * 2); };
  c.save(); lens(); c.clip();
  boil(Math.floor(ta * 12));
  c.fillStyle = '#3E8A3A'; c.fillRect(0, 0, W, H);
  const sx = (x) => 320 + Math.sin(t * 3) * 6 + (x - zx) * z, sy = (y) => 250 + Math.cos(t * 2.3) * 4 + (y - zy) * z;
  for (let i = -1; i < 12; i++) { const xb = 10 + i * 58, xt = 320 + (xb - 320) * 0.78; line(c, sx(xt), sy(98), sx(xb), sy(H), 3, 12750 + i, 'rgba(255,255,255,0.7)'); }
  const crew = FDOT.slice().sort((a, b) => a.y - b.y);
  for (const b of crew) pin(c, sx(b.x), sy(b.y) + 18, 52, { id: 12780 + b.i, legs: 0.1, look: [0.3, 0], brows: 'flat', mouth: 'flat', dress: uniform, hold: b === TUBA ? { r: tubaHorn } : null, arms: b === TUBA ? { r: [0.14, 0.02, 0.1, -0.14, true] } : null });
  /* the culprit: he looks up into the lens and gives it a little wave */
  const wave = Math.sin((t - POV) * 18);
  const o = { id: 12760, look: [-0.1, -0.7], brows: 'worried', mouth: 'gulp', legs: 0.1, arms: { r: [0.18, -0.3, 0.16 + wave * 0.05, -0.62, true] }, dress: uniform };
  if (t > POV + 0.3) o.mouth = 'smile';
  pin(c, sx(STRAY.x), sy(STRAY.y) + 18, 60, o);
  c.restore();
}
function uniform(cc, hh, id, lw) {
  cc.save(); pinBody(cc, 0, 0, hh, id + 1); cc.clip(); cc.fillStyle = '#B8262F'; cc.fillRect(-hh * 0.3, -hh * 0.62, hh * 0.6, hh * 0.62);
  line(cc, -hh * 0.16, -hh * 0.5, hh * 0.16, -hh * 0.1, lw * 1.6, id + 2, '#FFFFFF'); cc.restore();
  new Pen(cc, id + 3).m(-0.12 * hh, -0.98 * hh).l(-0.11 * hh, -1.24 * hh).l(0.11 * hh, -1.24 * hh).l(0.12 * hh, -0.98 * hh).z().fill('#141018').ink(lw * 0.8);
  oval(cc, 0.02 * hh, -1.3 * hh, 0.05 * hh, 0.06 * hh, id + 4).fill('#FFFFFF').ink(lw * 0.6);
}
function tubaHorn(cc, x, y, hh) {
  oval(cc, x + hh * 0.12, y - hh * 0.3, hh * 0.2, hh * 0.2, 12790).fill('#E8C04A').ink(1.8);
  oval(cc, x + hh * 0.12, y - hh * 0.3, hh * 0.12, hh * 0.12, 12791).fill('#7A5A20');
  curve(cc, x, y, x - hh * 0.1, y - hh * 0.2, x + hh * 0.02, y - hh * 0.32, hh * 0.05, 12792, '#C9A030');
}
