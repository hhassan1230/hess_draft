/* ---------- the sets and props the cartoons share ----------
   The Deck seen from the side, a stage with a pit at the end of it (the back wall, the masking unit with Local 10's
   plaque, the pit curtain, the maple deck and its front edge); the cast as it stands on it; Big Vic's clipboard. */
import { W, H, INK, COL, FONT, Pen, oval, line, text, seg, E, MOTION, PLAY } from './kit.js';

export const DY = 340, EDGE = 470, VIC_H = 128, PIN_H = 116, BALL_R = 36;
/* the Deck, in side view: [number, row x, depth (far is up and right), what makes them them] */
export const CAST = [
  [2, 267, -0.5, { brows: 'up', mouth: 'smile' }],                         /* Deuce */
  [3, 267, 0.5, { sling: true, brows: 'worried', mouth: 'flat' }],          /* Trey, in the sling */
  [4, 329, -1, { lashes: true, mouth: 'smile', look: [0.4, -0.2] }],        /* Gloria, finding her light */
  [5, 329, 0, { brows: 'angry', mouth: 'flat', look: [-0.3, 0] }],          /* Murray, in the middle where nobody can see him */
  [6, 329, 1, { brows: 'worried', mouth: 'frown' }],                        /* Bev */
  [7, 391, -1.5, { brows: 'angry', mouth: 'frown', look: [-1, 0] }],        /* Sal, facing away from Rose */
  [8, 391, -0.5, { open: 0, mouth: 'o' }],                                  /* the Sleeper */
  [9, 391, 0.5, { brows: 'up', mouth: 'smile', tag: '$4.99' }],             /* Gary, the new guy */
  [10, 391, 1.5, { brows: 'angry', mouth: 'flat', look: [1, 0] }],          /* Rose, facing away from Sal */
];
export const at = (x, d) => [x + d * 16, DY - d * 9, 1 - d * 0.035];
/* where pin n (1 to 10) stands on the deck, as at() gives it: the cast's spots, and Big Vic, the 1, at the front */
export function spot(n) { if (n === 1) return at(205, 0); const r = CAST.find((q) => q[0] === n); return at(r[1], r[2]); }
/* the pins a spare has to pick up: the leave the game handed over (outcomes.js o.left), or a stand-in from the menu;
   farthest first, so they draw in order */
export function leave(def) {
  const o = PLAY.o, l = (o && o.left && o.left.length ? o.left : def).slice();
  return l.sort((a, b) => spot(a)[1] - spot(b)[1]);
}
export function clipboard(c, x, y, h) {
  c.save(); c.translate(x - h * 0.02, y - h * 0.1); c.rotate(-0.12);
  const w = h * 0.2, hh = h * 0.26;
  new Pen(c, 61).m(-w / 2, -hh / 2).l(w / 2, -hh / 2).l(w / 2, hh / 2).l(-w / 2, hh / 2).z().fill('#8A5A2B').ink(1.8);
  new Pen(c, 62).m(-w * 0.38, -hh * 0.36).l(w * 0.38, -hh * 0.36).l(w * 0.38, hh * 0.42).l(-w * 0.38, hh * 0.42).z().fill('#FBF6EA').ink(1.2);
  for (let i = 0; i < 4; i++) line(c, -w * 0.28, -hh * 0.18 + i * hh * 0.15, w * 0.28, -hh * 0.18 + i * hh * 0.15, 1, 63 + i, '#9AA0AA');
  new Pen(c, 68).m(-w * 0.18, -hh * 0.56).l(w * 0.18, -hh * 0.56).l(w * 0.14, -hh * 0.4).l(-w * 0.14, -hh * 0.4).z().fill('#C9CDD3').ink(1.2);
  c.restore();
}

/* the set: the back wall, the masking unit with Local 10's plaque, the pit curtain, the deck, the pit */
export function deckSet(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1E1226'); g.addColorStop(0.65, '#3C2240'); g.addColorStop(1, '#22132A');
  c.fillStyle = g; c.fillRect(-160, -160, W + 320, H + 320);
  const r = c.createRadialGradient(300, 310, 20, 300, 310, 380); r.addColorStop(0, 'rgba(255,179,71,0.3)'); r.addColorStop(1, 'rgba(255,179,71,0)');
  c.fillStyle = r; c.fillRect(-160, -160, W + 320, H + 320);
  /* the pit curtain, dark folds behind the back of the deck and the pit */
  c.fillStyle = '#140B16'; c.fillRect(430, 70, 400, DY - 60);
  for (let x = 436; x < 820; x += 24) { c.fillStyle = 'rgba(70,40,72,0.55)'; c.fillRect(x, 74, 7, DY - 66); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 12, 74, 5, DY - 66); }
  new Pen(c, 801).m(430, 74).l(830, 74).ink(2.2);
  /* the masking unit across the top */
  c.fillStyle = '#2E1B12'; c.fillRect(-160, -160, W + 320, 234);
  c.fillStyle = '#5A3A22'; c.fillRect(-160, 66, W + 320, 8);
  new Pen(c, 802).m(-160, 74).l(W + 160, 74).ink(2.4);
  /* Local 10's plaque: the background joke */
  new Pen(c, 803).m(96, 16).l(322, 14).l(324, 58).l(98, 60).z().fill('#EFE2C4').ink(2.2);
  text(c, 'PIN WORKERS LOCAL 10', 196, 28, 14, { font: FONT.cond, weight: 800, col: '#7A2E2E' });
  text(c, 'DAYS WITHOUT AN ACCIDENT', 196, 46, 12, { font: FONT.cond, weight: 700, col: INK });
  oval(c, 296, 37, 17, 17, 804).fill('#FFFFFF').ink(1.6);
  text(c, '0', 296, 39, 24, { font: FONT.display, weight: 900, col: '#B8262F' });
  /* the lane's number */
  oval(c, 540, 36, 22, 22, 805).fill(COL.ember).ink(2.4);
  text(c, '3', 540, 38, 28, { font: FONT.display, weight: 900, col: COL.cream });
  /* the deck: a maple top seen from a little above, the front edge under it; the pit past the edge */
  c.fillStyle = '#0B0608'; c.fillRect(EDGE, DY - 18, 400, H + 200);
  const pg = c.createLinearGradient(0, DY, 0, H); pg.addColorStop(0, 'rgba(40,16,22,0.9)'); pg.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = pg; c.fillRect(EDGE, DY - 18, 400, H + 200);
  new Pen(c, 806).m(-160, DY - 20).l(EDGE, DY - 20).l(EDGE + 6, DY + 14).l(-160, DY + 14).z().fill(COL.maple);
  c.fillStyle = 'rgba(156,110,56,0.55)'; for (let i = 0; i < 5; i++) c.fillRect(-160, DY - 14 + i * 6.5, EDGE + 160, 1.2);
  new Pen(c, 807).m(-160, DY + 14).l(EDGE + 6, DY + 14).l(EDGE + 6, DY + 38).l(-160, DY + 38).z().fill(COL.mapleDk);
  c.fillStyle = '#1A0F14'; c.fillRect(-160, DY + 38, EDGE + 166, H + 200);
  new Pen(c, 808).m(-160, DY - 20).l(EDGE, DY - 20).l(EDGE + 6, DY + 14).l(EDGE + 6, DY + 38).ink(2.6);
  new Pen(c, 809).m(-160, DY + 14).l(EDGE + 6, DY + 14).ink(1.8);
  new Pen(c, 810).m(-160, DY + 38).l(EDGE + 6, DY + 38).ink(2.2);
}


/* the silent-film card: black, a double rule, diamonds at the corners; the main line fades up at t0 and an aside pops
   in under it at subAt */
export function intertitle(c, t, t0, main, sub, subAt) {
  c.fillStyle = '#0E0A0C'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#E9DDC2'; c.lineWidth = 3; c.strokeRect(34, 34, W - 68, H - 68); c.lineWidth = 1.2; c.strokeRect(44, 44, W - 88, H - 88);
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#E9DDC2'; c.fillRect(-6, -6, 12, 12); c.restore(); }
  const lines = Array.isArray(main) ? main : [main];
  c.save(); c.globalAlpha = seg(t, t0, t0 + 0.12);
  let size = 54; c.font = '800 ' + size + 'px ' + FONT.display;
  const widest = Math.max(...lines.map(s => c.measureText(s).width)); if (widest > 520) size *= 520 / widest;
  const top = H / 2 - (sub ? 26 : 4) - (lines.length - 1) * size * 0.56;
  lines.forEach((s, i) => text(c, s, W / 2, top + i * size * 1.12, size, { font: FONT.display, weight: 800, col: '#F2E6CF' }));
  c.restore();
  if (sub && t >= subAt) {
    const p = MOTION.calm ? 1 : E.back(seg(t, subAt, subAt + 0.15));
    c.save(); if (MOTION.calm) c.globalAlpha = seg(t, subAt, subAt + 0.15);
    c.translate(W / 2, top + (lines.length - 1) * size * 1.12 + 66); c.scale(p, p);
    text(c, sub, 0, 0, 30, { font: FONT.display, weight: 700, col: '#C9B999' });
    c.restore();
  }
}
