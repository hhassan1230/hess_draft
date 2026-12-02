/* ---------- No. 2 · The Side Door (a Brooklyn: the special play) ----------
   The deck is a club, THE POCKET in neon over the door, and Big Vic, the headpin, works the velvet rope in dark glasses:
   "You're not on the list." The ball rolls away. Round the back, past the dumpsters and a cat, in through the door marked
   DELIVERIES; inside, the whole rack goes up like popcorn. Vic checks his clipboard: at the bottom of the list, in a
   different pen, THE BALL. Card: "…he's on the list now." (The room's: the neon's name, NO STREET SHOES, the pen.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, puff, bubble, speed, stay } from './kit.js';
import { DY, VIC_H, PIN_H, CAST, at, deckSet, clipboard, intertitle } from './sets.js';

const BACK = 1.95, INSIDE = 2.95, LIST = 3.95, CARD = 4.95, GY = 380;
export const SIDEDOOR = {
  id: 'sidedoor', no: 2, title: 'The Side Door', pool: 'brooklyn', len: 6.2,
  cues: [[0, 'club', 1.9], [0.48, 'squeak'], [0.6, 'rustle', 0.2], [1.62, 'slide', 0.4], [BACK, 'whoosh'], [2.22, 'meow'], [2.6, 'clank'], [2.66, 'club', 0.3],
    [INSIDE, 'club', 1.0], [3.08, 'crash'], [3.1, 'popcorn', 0.7], [LIST, 'fwip'], [4.45, 'blink'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, '"…he\'s on the list now."'); return; }
    if (t >= LIST) { list(c, t); return; }
    if (t >= INSIDE) { inside(c, t); return; }
    if (t >= BACK) { alley(c, t); return; }
    front(c, t);
  },
};

/* brick, laid in courses: the background of the outside shots (not boiled: it is the wall, not the drawing) */
function brick(c, x0, y0, x1, y1, base, dark) {
  c.fillStyle = base; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = dark;
  for (let r = 0, y = y0; y < y1; r++, y += 18) {
    c.fillRect(x0, y, x1 - x0, 2);
    for (let x = x0 + (r % 2 ? 0 : 22); x < x1; x += 44) c.fillRect(x, y, 2, 18);
  }
  c.save(); c.globalAlpha = 0.12; for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#FFFFFF' : '#000000'; c.fillRect(x0 + rnd(i, 1, 9100) * (x1 - x0), y0 + rnd(i, 2, 9100) * (y1 - y0), 42, 16); } c.restore();
}
function neon(c, s, x, y, size, col, on) {
  c.save(); c.font = '700 ' + size + 'px ' + FONT.hand; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (on) { c.shadowColor = col; c.shadowBlur = 22; c.fillStyle = col; c.fillText(s, x, y); c.shadowBlur = 8; c.fillText(s, x, y); }
  c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = on ? '#FFE6F4' : '#5A2A44'; c.strokeText(s, x, y);
  c.restore();
}
/* the front: the club's door, its neon, the rope, Vic in dark glasses; the ball rolls up and is turned away */
function front(c, t) {
  const ta = twos(t), beat = Math.floor(t * 4) % 2;
  boil(0, 0);
  brick(c, 0, 0, W, GY, '#5E2A26', '#3E1A18');
  c.fillStyle = '#2A2226'; c.fillRect(0, GY, W, H - GY); c.fillStyle = '#3A3036'; c.fillRect(0, GY, W, 8);
  for (let x = 40; x < W; x += 120) { c.fillStyle = '#1E181C'; c.fillRect(x, GY + 8, 2, H - GY); }
  /* the door: dark red, a light under it, rattling on the beat */
  const dy = beat ? 1 : 0;
  c.fillStyle = '#140A0C'; c.fillRect(424, 196, 102, GY - 196);
  boil(Math.floor(t * 12));
  new Pen(c, 9101).m(430, 202 + dy).l(520, 202 + dy).l(520, GY).l(430, GY).z().fill('#7A1E26').ink(2.6);
  new Pen(c, 9102).m(462, 222 + dy).l(488, 222 + dy).l(488, 246 + dy).l(462, 246 + dy).z().fill('#E86AA8').ink(1.6);
  oval(c, 504, 300, 5, 5, 9103).fill(COL.honey).ink(1.2);
  c.save(); c.globalAlpha = 0.55 + 0.25 * beat; c.fillStyle = '#FF5FB0'; c.fillRect(432, GY - 3, 86, 3); c.restore();
  neon(c, 'The Pocket', 475, 160, 40, '#FF5FB0', !(t > 1.2 && t < 1.28));
  /* NO STREET SHOES, by the door */
  new Pen(c, 9104).m(548, 262).l(618, 262).l(618, 298).l(548, 298).z().fill('#F2E6CF').ink(1.8);
  text(c, 'NO STREET', 583, 273, 12, { font: FONT.cond, weight: 800, col: '#7A2E2E' }); text(c, 'SHOES', 583, 288, 12, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  /* the rope: two brass posts and a velvet sag */
  for (const x of [300, 372]) { line(c, x, 326, x, GY - 4, 5, 9110 + x, '#C9A24A'); oval(c, x, 324, 6, 6, 9112 + x).fill('#E3C066').ink(1.4); oval(c, x, GY - 3, 13, 4, 9114 + x).fill('#C9A24A').ink(1.4); }
  curve(c, 300, 330, 336, 352, 372, 330, 6, 9120, '#9A1E36'); curve(c, 300, 330, 336, 352, 372, 330, 2, 9121, '#D0506A');
  /* Vic: arms folded; down at the list; then the line */
  const checking = t >= 0.55 && t < 0.85, talking = t >= 0.9 && t < 1.55;
  const o = { id: 1, cap: true, legs: 0.12, brows: 'flat', mouth: talking ? (Math.sin(ta * 34) > 0 ? 'open' : 'flat') : 'flat', look: checking ? [0.3, 0.9] : [-1, 0.2],
    arms: checking ? { l: [0.1, 0.0, 0.2, -0.12, true], r: [0.1, 0.1, -0.05, 0.04, true] } : { l: [0.12, 0.12, -0.25, 0.1, true], r: [0.12, 0.12, -0.25, 0.1, true] } };
  if (checking) o.hold = { l: (cc, hx, hy, h) => clipboard(cc, hx + 6, hy, h) };
  pin(c, 405, GY, VIC_H, o);
  shades(c, 405, GY, VIC_H);
  /* the ball: up to the rope, a wait, turned away, rolling off the way it came */
  let x;
  if (t < 0.5) x = lerp(-50, 248, E.out2(seg(t, 0, 0.5)));
  else if (t < 1.6) x = 248;
  else x = 248 - 520 * E.in2(seg(t, 1.6, 1.95));
  ball(c, x, GY - 30, 30, x / 30, 9130);
  if (t >= 1.75) speed(c, x + 30, GY - 30, 40, 40, 4, 9131, -1, 0.7);
  if (talking) bubble(c, 300, 196, "You're not on the list.", 384, 262, 24, 9140, false, seg(t, 0.9, 1.02));
}
/* dark glasses on the headpin, over the eyes */
function shades(c, x, y, h) {
  const legs = 0.12 * h, ey = y - legs - 0.8 * h;
  new Pen(c, 9150).m(x - 0.12 * h, ey - 0.05 * h).l(x + 0.12 * h, ey - 0.05 * h).l(x + 0.11 * h, ey + 0.03 * h).q(x + 0.07 * h, ey + 0.07 * h, x + 0.02 * h, ey + 0.03 * h).l(x - 0.02 * h, ey + 0.03 * h).q(x - 0.07 * h, ey + 0.07 * h, x - 0.11 * h, ey + 0.03 * h).z().fill('#141218').ink(1.8);
  line(c, x - 0.09 * h, ey - 0.03 * h, x - 0.05 * h, ey - 0.03 * h, 1.6, 9151, '#6A6A80');
}
/* round the back: the dumpster, the cat, DELIVERIES; the door gives, the ball goes in, the door swings to */
function alley(c, t) {
  const ta = twos(t);
  boil(0, 0);
  brick(c, 0, 0, W, 390, '#3E2A2A', '#24181A');
  c.fillStyle = '#1C1A1E'; c.fillRect(0, 390, W, H - 390);
  oval(c, 380, 420, 60, 8, 9200).fill('#2C3440');
  boil(Math.floor(t * 12));
  /* DELIVERIES →, on the wall */
  new Pen(c, 9201).m(300, 214).l(420, 214).l(420, 244).l(300, 244).z().fill('#F2E6CF').ink(1.8);
  text(c, 'DELIVERIES →', 360, 229, 17, { font: FONT.cond, weight: 800, col: INK });
  /* the dumpster and the cat on its lid, whose head follows the ball */
  new Pen(c, 9210).m(120, 300).l(290, 300).l(282, 390).l(128, 390).z().fill('#2F5A3A').ink(2.4);
  new Pen(c, 9211).m(112, 288).l(298, 288).l(296, 302).l(114, 302).z().fill('#244830').ink(2.2);
  for (const x of [150, 260]) oval(c, x, 392, 8, 8, 9212 + x).fill('#141214').ink(1.4);
  text(c, 'NO DUMPING', 205, 340, 14, { font: FONT.cond, weight: 800, col: '#9AC2A2' });
  const bxx = lerp(-40, 486, seg(t, BACK, 2.6)), look = Math.max(-1, Math.min(1, (bxx - 250) / 160));
  cat(c, 250, 288, look, t);
  /* the door, and the light from inside once it opens */
  const open = E.out2(seg(t, 2.6, 2.7)) * (1 - E.in2(seg(t, 2.8, 2.92)));
  c.fillStyle = '#0C0A0E'; c.fillRect(470, 236, 92, 154);
  if (open > 0.02) {
    c.save(); c.globalAlpha = open; const g = c.createLinearGradient(470, 0, 562, 0); g.addColorStop(0, '#FF5FB0'); g.addColorStop(0.5, '#57E6C9'); g.addColorStop(1, '#FFB347'); c.fillStyle = g; c.fillRect(470, 236, 92, 154);
    c.fillStyle = 'rgba(255,95,176,0.35)'; c.beginPath(); c.moveTo(470, 390); c.lineTo(562, 390); c.lineTo(600, 470); c.lineTo(430, 470); c.closePath(); c.fill(); c.restore();
  }
  /* the ball */
  if (t < 2.8) {
    const x = t < 2.6 ? bxx : lerp(486, 540, seg(t, 2.6, 2.78)), a = t < 2.6 ? 1 : 1 - seg(t, 2.66, 2.78);
    c.save(); c.globalAlpha = a; ball(c, x, 362, 28, x / 28, 9220); c.restore();
    if (t < 2.55) speed(c, x - 28, 362, 50, 36, 5, 9221, 1, 0.8);
  }
  const w = 92 * (1 - open * 0.78);
  new Pen(c, 9230).m(470, 236).l(470 + w, 236 + open * 10).l(470 + w, 390 - open * 10).l(470, 390).z().fill('#7E8690').ink(2.4);
  if (open < 0.5) { text(c, 'DELIVERIES', 470 + w / 2, 300, 16 * (1 - open), { font: FONT.cond, weight: 800, col: '#2A2A30' }); line(c, 470 + w - 14, 318, 470 + w - 14, 330, 3, 9231); }
  /* the cage lamp over the door */
  oval(c, 516, 222, 9, 7, 9232).fill('#FFE9A8').ink(1.6);
  c.save(); c.globalAlpha = 0.18; c.fillStyle = '#FFE9A8'; c.beginPath(); c.moveTo(506, 226); c.lineTo(526, 226); c.lineTo(580, 390); c.lineTo(452, 390); c.closePath(); c.fill(); c.restore();
}
function cat(c, x, y, look, t) {
  const tail = Math.sin(t * 4) * 0.4;
  curve(c, x + 18, y - 6, x + 40, y - 20 + tail * 10, x + 34, y - 44, 4, 9240, '#141214');
  oval(c, x, y - 18, 22, 18, 9241).fill('#141214').ink(1.6);
  const hx = x - 4 + look * 6, hy = y - 42;
  oval(c, hx, hy, 15, 13, 9242).fill('#141214').ink(1.6);
  for (const s of [-1, 1]) new Pen(c, 9243 + s).m(hx + s * 5, hy - 10).l(hx + s * 13, hy - 22).l(hx + s * 14, hy - 6).z().fill('#141214').ink(1.4);
  for (const s of [-1, 1]) { oval(c, hx + s * 6, hy - 1, 4.5, 4, 9246 + s).fill('#E8E04A'); c.fillStyle = INK; c.fillRect(hx + s * 6 + look * 2 - 0.9, hy - 4, 1.8, 6); }
}
/* inside: the deck as a club, beams going round; the ball comes in from the side and the rack goes up like popcorn */
function inside(c, t) {
  const ta = twos(t), bxx = lerp(600, -80, seg(t, 3.02, 3.62));
  c.save(); c.translate(W / 2, H / 2); c.scale(1.2, 1.2); c.translate(-318, -250);
  boil(0, 0); deckSet(c, t);
  c.fillStyle = 'rgba(16,6,26,0.55)'; c.fillRect(-160, -160, W + 320, H + 320);
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(t * 2.2 + i * 2.1) * 0.6, col = ['rgba(255,95,176,0.22)', 'rgba(87,230,201,0.2)', 'rgba(255,179,71,0.2)'][i];
    c.save(); c.translate(320, 70); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.lineTo(90, 420); c.lineTo(-90, 420); c.closePath(); c.fill(); c.restore();
  }
  boil(Math.floor(t * 12));
  oval(c, 320, 92, 16, 16, 9300).fill('#C9CDD3').ink(1.8);
  for (let i = 0; i < 6; i++) { c.fillStyle = (i + Math.floor(t * 8)) % 2 ? '#FFFFFF' : '#8A90A0'; c.fillRect(310 + (i % 3) * 7, 84 + Math.floor(i / 3) * 8, 5, 5); }
  line(c, 320, 74, 320, 76, 2, 9301);
  const order = CAST.slice().sort((a, b) => a[2] - b[2]);
  for (const [n, x0, d, look] of order) {
    const [x, y, k] = at(x0, d), hit = 3.02 + (600 - x) / 1130;
    const o = Object.assign({ id: 9310 + n, legs: 0.1, mouth: 'smile', brows: 'up' }, look);
    if (n === 8) { o.open = 1; o.mouth = 'smile'; }
    if (t < hit) {
      const bob = Math.abs(Math.sin(ta * 9 + n)) * 6, a = Math.sin(ta * 9 + n) * 0.08;
      o.arms = { l: [0.1, -0.2, 0.16 + a, -0.5, true], r: [0.1, -0.2, 0.16 - a, -0.5, true] }; o.rot = Math.sin(ta * 4.5 + n) * 0.06;
      pin(c, x, y - bob, PIN_H * 0.92 * k, o);
    } else {
      const u = t - hit; o.take = 0.8; o.legs = 0.16; o.rot = (rnd(n, 1, 9320) - 0.5) * 10 * u;
      o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] };
      pin(c, x + (rnd(n, 2, 9320) - 0.5) * 180 * u, y - (1150 * u - 900 * u * u), PIN_H * 0.92 * k, o);
      puff(c, x, y - 20, 34, seg(t, hit, hit + 0.4), 9330 + n, 6);
    }
  }
  if (bxx > -70) { speed(c, bxx + 34, DY - 34, 60, 46, 6, 9340, -1, 0.9); ball(c, bxx, DY - 32, 34, -bxx / 34, 9341); }
  c.restore();
}
/* the list on Vic's clipboard: everybody in marker, and at the bottom, in a different pen, the ball */
function list(c, t) {
  boil(0, 0);
  brick(c, 0, 0, W, H, '#4A2220', '#2E1414');
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, H);
  boil(Math.floor(t * 12));
  const z = 1 + stay(E.io(seg(t, 4.3, 4.85))) * 0.12;
  c.save(); c.translate(320, 300); c.scale(z, z); c.translate(-320, -300);
  const L = 150, R = 490, T = 50, B = 470;
  new Pen(c, 9400).m(L - 16, T - 10).l(R + 16, T - 10).l(R + 16, B + 10).l(L - 16, B + 10).z().fill('#8A5A2B').ink(2.6);
  new Pen(c, 9401).m(L, T + 8).l(R, T + 8).l(R - 2, B).l(L + 2, B - 2).z().fill('#FBF6EA').ink(2);
  new Pen(c, 9402).m(270, T - 22).l(370, T - 22).l(362, T + 20).l(278, T + 20).z().fill('#C9CDD3').ink(2);
  text(c, 'THE POCKET', 320, T + 44, 28, { font: FONT.cond, weight: 800, col: '#B8262F' });
  text(c, 'GUEST LIST', 320, T + 70, 15, { font: FONT.cond, weight: 700, col: INK });
  const names = ['GLORIA', 'DEUCE', 'TREY', 'MURRAY', 'BEV', 'SAL', 'ROSE', 'GARY (+0)'];
  names.forEach((n, i) => {
    const y = T + 104 + i * 32;
    c.save(); c.globalAlpha = 0.3; line(c, L + 20, y + 13, R - 20, y + 13, 1, 9410 + i, '#7FA3C8'); c.restore();
    text(c, n, L + 36, y, 25, { font: FONT.hand, weight: 700, col: INK, align: 'left' });
    new Pen(c, 9420 + i).m(R - 58, y - 2).l(R - 50, y + 6).l(R - 36, y - 10).ink(2.4, '#2E7D4A');
  });
  /* the last line: blue ballpoint, small, uphill, and a little drawing of a ball */
  const y = T + 104 + names.length * 32 + 4;
  text(c, 'THE BALL', L + 40, y, 22, { font: FONT.hand, weight: 500, col: '#2440B8', align: 'left', rot: -0.07 });
  oval(c, L + 172, y - 8, 11, 11, 9430).ink(1.6, '#2440B8');
  for (const [dx, dy] of [[-4, -3], [3, -3], [0, 4]]) { c.fillStyle = '#2440B8'; c.beginPath(); c.arc(L + 172 + dx, y - 8 + dy, 1.6, 0, Math.PI * 2); c.fill(); }
  /* Vic's thumb on the board, which taps the new line */
  const tap = t >= 4.45 && t < 4.75 ? Math.abs(Math.sin((t - 4.45) * 20)) * 8 : 0;
  oval(c, R - 30, B - 20 - tap, 26, 22, 9440).fill(COL.glove).ink(2.2);
  oval(c, R - 52, B - 34 - tap, 12, 9, 9441).fill(COL.glove).ink(1.8);
  c.restore();
}
