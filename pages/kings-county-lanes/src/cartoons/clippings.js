/* ---------- No. 114 · The Clippings (a nine that rang: a ringing 10, or 7) ----------
   Rose, the 10, teeters on the edge of the deck and stays. That night, at her kitchen table, she opens her scrapbook:
   10 PIN STAYS UP (1962). 10 PIN STAYS UP AGAIN (1977). BALL THAT MISSED ROSE RETIRES (1979). SCIENTISTS BAFFLED
   (1990). She pastes in today's, dated today: IT WOBBLED. IT STAYED. On the shelf behind her, VOL. 1 to VOL. 14.
   Card: ROSE HAS OUTLIVED EVERY BALL EVER THROWN AT HER. When the 7 rang it is Sal's scrapbook, and his. (The room's:
   three headlines, today's date, the shelf.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, curve, text, pin, cut, PLAY } from './kit.js';
import { DY, PIN_H, CAST, at, deckSet, intertitle } from './sets.js';

const HOME = 1.05, CARD = 5.0;
const MONTHS = ['JAN.', 'FEB.', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUG.', 'SEPT.', 'OCT.', 'NOV.', 'DEC.'];
const today = () => { const d = new Date(); return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
/* whose scrapbook: Rose's, unless the 7 is the one that rang */
const who = () => {
  const sal = PLAY.o && PLAY.o.corner === 7;
  const c = CAST.find((r) => r[0] === (sal ? 7 : 10));
  return { n: sal ? 7 : 10, name: sal ? 'SAL' : 'ROSE', them: sal ? 'HIM' : 'HER', cast: c };
};

export const CLIPPINGS = {
  id: 'clippings', no: 114, title: 'The Clippings', pool: 'nine', len: 6.4,
  cues: [[0.05, 'slide', 0.7], [0.78, 'poof'], [HOME, 'rustle', 0.3], [1.36, 'fwip'], [2.31, 'fwip'], [2.64, 'rustle', 0.25], [3.3, 'pat'], [3.53, 'pat'], [3.76, 'fwip'], [4.3, 'ding'], [CARD, 'ding']],
  draw(c, t) {
    const P = who();
    if (t >= CARD) { intertitle(c, t, CARD, [P.name + ' HAS OUTLIVED', 'EVERY BALL EVER', 'THROWN AT ' + P.them + '.']); return; }
    if (t < HOME) { deck(c, t, P); return; }
    kitchen(c, t, P);
  },
};

/* on the deck, alone: teetering, arms going, then still; a wipe of the brow */
function deck(c, t, P) {
  const ta = twos(t), [x, y, k] = at(P.cast[1], P.cast[2]);
  c.save(); c.translate(W / 2, H / 2); c.scale(1.75, 1.75); c.translate(-x, -(y - 70));
  boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
  const wob = 1 - seg(t, 0.05, 0.75), rot = Math.sin(ta * 16) * 0.28 * wob * wob;
  const o = Object.assign({ id: 8600 + P.n, legs: 0.1, rot, brows: 'worried', mouth: 'o', look: [0, -0.3] }, {});
  if (t < 0.75) { const a = ta * 22; o.arms = { l: [0.1 + Math.cos(a) * 0.08, -0.2, 0.22 + Math.cos(a) * 0.12, -0.45 + Math.sin(a) * 0.12, true], r: [0.1 - Math.cos(a) * 0.08, -0.2, 0.22 - Math.cos(a) * 0.12, -0.45 - Math.sin(a) * 0.12, true] }; o.take = 0.25; }
  else { o.mouth = 'flat'; o.brows = 'flat'; o.look = [0.2, 0.2]; o.arms = { r: [0.08, -0.25, -0.12, -0.42, true] }; if (t > 0.92) o.mouth = 'smile'; }
  pin(c, x, y, PIN_H * k, o);
  c.restore();
}
/* the kitchen. The camera: the room, then the left page, the right page (where she pastes), then today's, close.
   With Reduce motion each move is a cut */
const SHOTS = [[320, 240, 1], [212, 396, 1.7], [428, 396, 1.7], [382, 444, 2.6]];
const MOVES = [[1.35, 1.7], [2.3, 2.6], [3.75, 4.1]];
function shot(t) {
  let i = 0; while (i < MOVES.length && t >= MOVES[i][1]) i++;
  if (i >= MOVES.length) return SHOTS[SHOTS.length - 1];
  const k = cut(E.io(seg(t, MOVES[i][0], MOVES[i][1]))), a = SHOTS[i], b = SHOTS[i + 1];
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
const SLOT = [382, 444], PATS = [[3.3, 3.42], [3.53, 3.65]];
function kitchen(c, t, P) {
  const ta = twos(t), [cx, cy, z] = shot(t);
  boil(0, 0);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -cy);
  /* the wall: wallpaper, the lamp's glow */
  c.fillStyle = '#E9D9B4'; c.fillRect(-20, -20, W + 40, H + 60);
  c.fillStyle = 'rgba(160,110,70,0.18)';
  for (let y = 0; y < 300; y += 28) for (let x = (y / 28) % 2 ? 14 : 0; x < W; x += 28) { c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath(); c.fill(); }
  const lamp = c.createRadialGradient(320, 40, 10, 320, 120, 380); lamp.addColorStop(0, 'rgba(255,214,140,0.55)'); lamp.addColorStop(1, 'rgba(255,214,140,0)');
  c.fillStyle = lamp; c.fillRect(-20, -20, W + 40, H + 60);
  boil(Math.floor(ta * 12));
  /* the shelf, and fourteen volumes on it */
  new Pen(c, 8700).m(60, 116).l(580, 116).l(580, 126).l(60, 126).z().fill('#7A5032').ink(2);
  const spines = ['#7A2E2E', '#22305A', '#3F5D3A', '#6E4024'];
  for (let i = 0; i < 14; i++) {
    const x = 74 + i * 36, h = 70 + (i % 3) * 6;
    new Pen(c, 8701 + i).m(x, 116 - h).l(x + 32, 116 - h).l(x + 32, 116).l(x, 116).z().fill(spines[i % 4]).ink(1.6);
    text(c, 'VOL.', x + 16, 116 - h + 14, 9, { font: FONT.cond, weight: 700, col: '#E9DDC2' });
    text(c, String(i + 1), x + 16, 116 - h + 34, 17, { font: FONT.display, weight: 800, col: '#F2D58A' });
  }
  /* her, behind the table, reading glasses on, looking down at the book (her arms come after the table) */
  pin(c, 320, 404, 260, { id: 8650 + P.n, look: t < 1.4 ? [0.2, 0.2] : [0.1, 0.95], brows: 'flat', mouth: t > 3.6 ? 'smile' : 'flat' });
  glasses(c, 320, 404, 260);
  /* the table */
  new Pen(c, 8740).m(-20, 300).l(W + 20, 300).l(W + 20, H + 60).l(-20, H + 60).z().fill('#8A5A2B').ink(2.6);
  c.fillStyle = 'rgba(60,30,10,0.25)'; for (let i = 0; i < 8; i++) c.fillRect(-20, 312 + i * 30, W + 40, 2);
  /* the day's paper, the hole cut out of it, the scissors on it */
  c.save(); c.translate(588, 330); c.rotate(0.18);
  new Pen(c, 8741).m(-60, -26).l(70, -26).l(70, 60).l(-60, 60).z().fill('#EDE7D6').ink(1.8);
  text(c, 'THE DAILY PIN', 5, -15, 11, { font: FONT.display, weight: 800, col: INK });
  new Pen(c, 8742).m(-34, 4).l(30, 4).l(30, 40).l(-34, 40).z().fill('#8A5A2B').ink(1.4);
  c.restore();
  for (const s of [-1, 1]) oval(c, 612 + s * 10, 382, 9, 6, 8743 + s).ink(2.4, '#B8262F');
  line(c, 608, 376, 570, 340, 3, 8746, '#9AA0AA'); line(c, 616, 376, 578, 336, 3, 8747, '#9AA0AA');
  /* the scrapbook, open, lying at an angle */
  c.save(); c.translate(320, 396); c.scale(1, 0.78);
  new Pen(c, 8750).m(-226, -96).l(226, -96).l(232, 100).l(-232, 100).z().fill('#4A2A1A').ink(2.4);
  new Pen(c, 8751).m(-216, -90).l(-4, -84).l(-4, 94).l(-222, 94).z().fill('#E2D3AE').ink(1.8);
  new Pen(c, 8752).m(4, -84).l(216, -90).l(222, 94).l(4, 94).z().fill('#E2D3AE').ink(1.8);
  line(c, 0, -86, 0, 96, 2.4, 8753, '#6E4024');
  const N = P.n === 7 ? '7' : '10';
  clip(c, -140, -40, 1.12, -0.05, { head: N + ' PIN STAYS UP', year: '(1962)' }, false, 8760);
  clip(c, -82, 44, 1.12, 0.04, { head: N + ' PIN STAYS UP AGAIN', year: '(1977)' }, false, 8770);
  clip(c, 146, -52, 1.12, 0.03, { head: 'BALL THAT MISSED ' + P.name + ' RETIRES', year: '(1979)' }, false, 8780);
  clip(c, 150, 18, 1.0, -0.06, { head: 'SCIENTISTS BAFFLED', year: '(1990)' }, false, 8790);
  if (t >= 3.25) clip(c, SLOT[0] - 320, (SLOT[1] - 396) / 0.78, 1.12, -0.03, P, true, 8730);
  c.restore();
  /* her arms, over the table: the left holds the book open; the right brings today's in, lays it down, pats it twice */
  const pat = PATS.some(([a, b]) => t >= a && t < b) ? 4 : 0;
  let rh = [554, 400];
  if (t >= 2.62 && t < 3.25) { const k = E.io(seg(t, 2.62, 3.25)); rh = [lerp(600, SLOT[0], k), lerp(270, SLOT[1] - 4, k)]; }
  else if (t >= 3.25 && t < 3.72) rh = [SLOT[0] + 6, SLOT[1] - 4 + pat];
  else if (t >= 3.72 && t < 3.95) { const k = E.io(seg(t, 3.72, 3.95)); rh = [lerp(SLOT[0] + 6, 554, k), lerp(SLOT[1] - 4, 400, k)]; }
  arm(c, 276, 292, 150, 290, 92, 392, -1, 8800);
  if (t >= 2.62 && t < 3.25) { const k = E.io(seg(t, 2.62, 3.25)); c.save(); c.translate(rh[0], rh[1] + 8); c.scale(1, lerp(1, 0.78, k)); clip(c, 0, 0, 1.12, lerp(-0.3, -0.03, k), P, true, 8730); c.restore(); }
  const home = seg(Math.abs(rh[0] - 554) + Math.abs(rh[1] - 400), 0, 60);
  arm(c, 364, 292, lerp(476, (364 + rh[0]) / 2 + 8, home), lerp(296, (292 + rh[1]) / 2, home), rh[0], rh[1], 1, 8810);
  c.restore();
}
/* a rubber-hose arm and its glove, from the shoulder through the elbow to the hand */
function arm(c, sx, sy, ex, ey, hx, hy, s, id) {
  curve(c, sx, sy, ex, ey, hx, hy, 11, id);
  oval(c, hx - s * 2, hy + 9, 11, 6, id + 1).fill(COL.glove).ink(1.8);
  oval(c, hx, hy, 16, 14, id + 2).fill(COL.glove).ink(2);
  oval(c, hx + s * 13, hy - 3, 6, 4, id + 3).fill(COL.glove).ink(1.6);
  line(c, hx - 4, hy - 9, hx - 3, hy - 1, 1.2, id + 4); line(c, hx + 2, hy - 9, hx + 2, hy - 1, 1.2, id + 5);
}
/* a newspaper clipping: the paper's name, a headline, a little photograph, the year (or today's date, on new paper) */
function clip(c, x, y, s, r, P, fresh, id) {
  const head = fresh ? 'IT WOBBLED. IT STAYED.' : P.head, sub = fresh ? today() : P.year;
  c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s);
  new Pen(c, id).m(-60, -30).l(60, -30).l(60, 30).l(-60, 30).z().fill(fresh ? '#F7F3E8' : '#E7D59E').ink(1.4);
  if (!fresh) { c.fillStyle = 'rgba(150,110,40,0.22)'; c.beginPath(); c.arc(30, 14, 8, 0, Math.PI * 2); c.fill(); }
  text(c, 'THE DAILY PIN', -24, -23, 6.5, { font: FONT.display, weight: 800, col: '#3A2A1A' });
  c.font = '800 13px ' + FONT.cond; const fs = Math.min(13, 13 * 112 / c.measureText(head).width);
  text(c, head, 0, -11, fs, { font: FONT.cond, weight: 800, col: INK });
  new Pen(c, id + 1).m(-54, -2).l(-24, -2).l(-24, 24).l(-54, 24).z().fill('#B9B2A0').ink(1);
  c.fillStyle = '#5A5246'; c.beginPath(); c.ellipse(-39, 16, 5, 8, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(-39, 6, 3.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(60,50,40,0.45)'; for (let i = 0; i < 4; i++) c.fillRect(-18, 2 + i * 6, 70 - (i === 3 ? 26 : 0), 2);
  text(c, sub, 32, 24, fresh ? 8.5 : 11, { font: FONT.cond, weight: 800, col: fresh ? '#B8262F' : '#5A4A2A' });
  c.restore();
}
function glasses(c, x, y, h) {
  const ey = y - 0.8 * h, ex = 0.064 * h, r = 0.062 * h;
  for (const s of [-1, 1]) oval(c, x + s * ex, ey, r, r * 0.92, 8796 + s).ink(2.2, '#3A2A1A');
  curve(c, x - ex + r * 0.9, ey - 2, x, ey - 7, x + ex - r * 0.9, ey - 2, 2, 8799, '#3A2A1A');
}
