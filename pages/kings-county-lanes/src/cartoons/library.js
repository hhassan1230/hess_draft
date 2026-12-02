/* ---------- No. 31 · The Library (a focus throw that struck: a special play) ----------
   The Deck is a reading room: shelves, a sign that says QUIET PLEASE, the rack with its noses in books. Miss Pearl at
   the desk, a white bob, a cardigan, her glasses on a chain, looks up over them at us: "SHHH." The ball comes in on
   tiptoe. As it passes each pin, the pin lies down, quietly, front to back, still reading. Then only Rose is up, and she
   goes down slowly, and creaks the whole way. Everyone on the floor looks at her. Pearl: "SHHH!" Card: SHHH. Almost
   nothing on the soundtrack. (The room's: the hush on us, the reading on the floor, Rose's creak.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, ball, bubble } from './kit.js';
import { DY, VIC_H, PIN_H, BALL_R, CAST, at, deckSet, intertitle } from './sets.js';

const SH1 = 0.55, TIP0 = 1.2, TIP1 = 2.0, EDGE_T = 3.2, LAST = 3.45, THUD = 3.86, GLARE = 3.95, SH2 = 4.12, CARD = 4.7;
const PX = 92, PY = 394, VX = 206;
/* the ball: on tiptoe from the left to the rack, through it, and off the edge */
const bx = (t) => (t < TIP1 ? lerp(-50, 186, seg(t, TIP0, TIP1)) : lerp(186, 492, seg(t, TIP1, EDGE_T)));
/* the rack, front to back as the ball reaches them; Rose last of all, by herself */
const RACK = [[1, VX, 0, { cap: true, brows: 'flat', mouth: 'flat' }]].concat(CAST.map(([n, x, d, o]) => [n, x, d, o]));
const downAt = (n, x) => (n === 10 ? LAST : TIP1 + (x - 196) / (492 - 186) * (EDGE_T - TIP1));

export const LIBRARY = {
  id: 'library', no: 31, title: 'The Library', pool: 'focus', len: 6.2,
  cues: [[0.05, 'tape', 0.6], [SH1 + 0.05, 'shh', 0.45], [1.32, 'blink'], [1.52, 'blink'], [1.72, 'blink'], [1.92, 'blink'], [LAST + 0.02, 'creak'], [LAST + 0.22, 'creak'], [THUD, 'bonk'], [SH2 + 0.04, 'shh', 0.7], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'SHHH.'); return; }
    const ta = twos(t);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.12, 1.12); c.translate(-300, -246);
    boil(0, 0); deckSet(c, t); shelves(c); boil(Math.floor(ta * 12));
    rack(c, t, ta);
    if (t >= TIP0 && t < EDGE_T + 0.4) tiptoe(c, t, ta);
    desk(c, t, ta);
    if (t >= SH1 && t < 1.15) bubble(c, 190, 210, 'SHHH.', 112, 296, 26, 9560, false, seg(t, SH1, SH1 + 0.12));
    if (t >= SH2) bubble(c, 200, 200, 'SHHH!', 116, 296, 40, 9561, false, seg(t, SH2, SH2 + 0.12));
    c.restore();
  },
};

/* the reading room: shelves along the back wall, a sign hung from the masking unit */
function shelves(c) {
  c.fillStyle = '#3A2418'; c.fillRect(-160, 74, 590, DY - 94);
  const cols = ['#6A1E26', '#24402E', '#2A2F4A', '#5A3A1E', '#4A2A40', '#7A5A2A', '#1E3A3A'];
  for (let r = 0; r < 4; r++) {
    const y0 = 84 + r * 56;
    let x = -150, i = 0;
    while (x < 420) {
      const w = 9 + rnd(r, i, 9500) * 9, h = 34 + rnd(r, i, 9501) * 14;
      c.fillStyle = cols[Math.floor(rnd(r, i, 9502) * cols.length)]; c.fillRect(x, y0 + 46 - h, w - 1, h);
      c.fillStyle = 'rgba(233,221,194,0.35)'; c.fillRect(x + 2, y0 + 46 - h + 6, w - 5, 2);
      x += w; i++;
    }
    c.fillStyle = '#5A3A22'; c.fillRect(-160, y0 + 46, 590, 7);
    new Pen(c, 9510 + r).m(-160, y0 + 53).l(430, y0 + 53).ink(1.6);
  }
  /* the sign */
  line(c, 196, 74, 196, 84, 2, 9520, '#9A8A6A'); line(c, 304, 74, 304, 84, 2, 9521, '#9A8A6A');
  new Pen(c, 9522).m(180, 84).l(320, 84).l(320, 112).l(180, 112).z().fill('#2A1A12').ink(2);
  text(c, 'QUIET PLEASE', 250, 99, 17, { font: FONT.cond, weight: 800, col: '#E8C46A' });
}
/* an open book, in both hands, at the chest */
const book = (col) => (c, hx, hy, h) => {
  const cx = hx + 0.1 * h, cy = hy - 0.02 * h, w = 0.17 * h, d = 0.12 * h;
  new Pen(c, 9530).m(cx - w - 3, cy - d + 2).l(cx, cy - d + 6).l(cx + w + 3, cy - d + 2).l(cx + w + 3, cy + d).l(cx, cy + d + 4).l(cx - w - 3, cy + d).z().fill(col).ink(1.4);
  new Pen(c, 9531).m(cx - w, cy - d).l(cx, cy - d + 5).l(cx, cy + d + 1).l(cx - w, cy + d - 3).z().fill('#FBF6EA').ink(1);
  new Pen(c, 9532).m(cx + w, cy - d).l(cx, cy - d + 5).l(cx, cy + d + 1).l(cx + w, cy + d - 3).z().fill('#FBF6EA').ink(1);
  for (let i = 0; i < 3; i++) { line(c, cx - w + 4, cy - d + 8 + i * 6, cx - 4, cy - d + 10 + i * 6, 0.8, 9533 + i, '#9AA0AA'); line(c, cx + 4, cy - d + 10 + i * 6, cx + w - 4, cy - d + 8 + i * 6, 0.8, 9536 + i, '#9AA0AA'); }
};
const READ = { l: [-0.04, 0.1, -0.07, 0.13, true], r: [-0.04, 0.1, -0.07, 0.13, true] };
const BOOKS = ['#6A1E26', '#24402E', '#2A2F4A', '#7A5A2A', '#4A2A40'];
/* the rack: reading; lying down as the ball goes by, still reading; then all eyes on Rose */
function rack(c, t, ta) {
  const order = RACK.slice().sort((a, b) => b[2] - a[2]);
  for (const [n, x0, d, look] of order) {
    const [x, y, k] = at(x0, d), h = (n === 1 ? VIC_H : PIN_H * 0.92) * k, t0 = downAt(n, x);
    const o = Object.assign({ id: 9540 + n, legs: 0.08 }, look, { look: [0, 0.7], open: 0.65, mouth: 'flat', brows: null, arms: READ, hold: { l: book(BOOKS[n % 5]) } });
    if (n === 1) { o.cap = true; o.brows = 'flat'; }
    /* the ball goes by: a look at it, over the book */
    const near = Math.abs(bx(t) - x) < 60 && t < t0;
    if (near) { o.look = [-0.8, 0.2]; o.open = 1; o.brows = 'up'; }
    if (n === 10) {
      if (t >= EDGE_T && t < LAST) { o.look = [Math.sin(ta * 9) > 0 ? -1 : 0.2, 0]; o.open = 1; o.brows = 'worried'; o.mouth = 'gulp'; }
      if (t >= LAST) {
        /* down by herself, in jerks, the creak in every one of them */
        const k2 = seg(t, LAST, THUD), steps = Math.floor(k2 * 7) / 7, jerk = E.in2(steps * 0.7 + k2 * 0.3);
        o.rot = jerk * 1.48; o.open = 1; o.brows = 'worried'; o.mouth = 'grit'; o.look = [0, 0];
        if (t >= THUD) { o.rot = 1.48; o.mouth = 'gulp'; o.open = t >= GLARE ? 0.8 : 1; o.look = [0, -1]; }
        if (t >= THUD) o.hold = null, o.arms = null;
      }
    } else if (t >= t0) {
      o.rot = E.io(seg(t, t0, t0 + 0.42)) * 1.48;
      if (t >= GLARE) { o.look = [-0.4, -1]; o.brows = 'angry'; o.open = 1; o.mouth = 'flat'; }
    }
    pin(c, x, y, h, o);
  }
  /* Rose's book, off across the floor at the thud */
  if (t >= THUD) { const k2 = E.out2(seg(t, THUD, THUD + 0.3)); c.save(); c.translate(lerp(470, 498, k2), DY - 6); c.rotate(k2 * 2); book('#24402E')(c, -14, 0, 90); c.restore(); }
}
/* the ball on tiptoe: little legs, high knees, the shoes set down with care; off the edge at the end */
function tiptoe(c, t, ta) {
  const x = bx(t), ph = (t - TIP0) * 10, r = BALL_R * 0.82;
  let y = DY - r - 30 - Math.abs(Math.sin(ph * 0.5 * Math.PI)) * 6;
  if (t >= EDGE_T) { const k = seg(t, EDGE_T, EDGE_T + 0.4); y += E.in2(k) * 260; }
  for (const s of [-1, 1]) {
    const lift = Math.max(0, Math.sin(ph * 0.5 * Math.PI + (s > 0 ? Math.PI : 0)));
    const fx = x + s * 12 + lift * 10, fy = y + r + 30 - lift * 16;
    curve(c, x + s * 8, y + r * 0.8, x + s * 18 + lift * 14, y + r + 8 - lift * 14, fx, fy - 4, 4.4, 9570 + s);
    new Pen(c, 9572 + s).m(fx - 6, fy - 7).q(fx + 14, fy - 12, fx + 16, fy - 2).l(fx - 6, fy).z().fill(COL.shoe).ink(1.6);
  }
  ball(c, x, y, r, 0.2, 9575);
  /* its eyes: shifty */
  for (const s of [-1, 1]) { oval(c, x + 6 + s * 8, y - 6, 5, 6, 9576 + s).fill('#FFFFFF').ink(1.2); c.fillStyle = INK; c.beginPath(); c.arc(x + 8 + s * 8 + Math.sin(ta * 5) * 1.5, y - 5, 2.2, 0, Math.PI * 2); c.fill(); }
}
/* Miss Pearl, at the desk: a white bob, a cardigan, glasses on a chain; over them, at us; at the ball; at Rose */
const pearlDress = (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 80); c.clip();
  c.fillStyle = '#6A3A8A'; c.fillRect(-0.3 * h, -0.62 * h, 0.6 * h, 0.64 * h);
  new Pen(c, id + 81).m(-0.08 * h, -0.6 * h).l(0.08 * h, -0.6 * h).l(0, -0.42 * h).z().fill(COL.pin);
  c.restore();
  pinBody(c, 0, 0, h, id + 80).ink(lw);
  for (let i = 0; i < 3; i++) oval(c, 0.01 * h, -0.38 * h + i * 0.09 * h, 0.014 * h, 0.014 * h, id + 82 + i).fill('#E8C46A').ink(0.8);
  /* the bob: over the top of the head and down to the jaw, the fringe straight across */
  new Pen(c, id + 86).m(-0.2 * h, -0.68 * h).q(-0.27 * h, -1.0 * h, -0.08 * h, -1.07 * h).q(0.06 * h, -1.11 * h, 0.17 * h, -1.02 * h).q(0.27 * h, -0.92 * h, 0.2 * h, -0.68 * h)
    .q(0.18 * h, -0.8 * h, 0.15 * h, -0.9 * h).l(-0.15 * h, -0.9 * h).q(-0.18 * h, -0.8 * h, -0.2 * h, -0.68 * h).z().fill('#F4F2EE').ink(lw);
  curve(c, -0.12 * h, -0.98 * h, 0, -1.04 * h, 0.12 * h, -0.98 * h, lw * 0.5, id + 87, '#B8B4AC');
};
function desk(c, t, ta) {
  const h = 116;
  const o = { id: 9580, legs: 0, look: [0.6, 0.6], open: 0.7, brows: 'flat', mouth: 'flat', dress: pearlDress, arms: { r: [0.1, 0.12, 0.2, 0.18, true] } };
  if (t >= SH1 - 0.15 && t < 1.2) { o.look = [0.1, -0.2]; o.open = 1; o.brows = 'angry'; o.mouth = t >= SH1 && t < 1.05 ? 'o' : 'flat'; o.arms = { r: [0.08, -0.12, -0.06, -0.24, true] }; }
  if (t >= TIP0 && t < EDGE_T) { o.look = [lerp(-0.2, 1, seg(bx(t), 0, 300)), 0.2]; o.open = 0.55; o.brows = 'flat'; }
  if (t >= EDGE_T && t < GLARE) { o.look = [1, 0]; o.open = 0.8; }
  if (t >= GLARE) { o.look = [1, -0.1]; o.open = 1; o.brows = 'angry'; o.mouth = t >= SH2 && t < 4.6 ? 'o' : 'flat'; o.arms = { r: [0.08, -0.12, -0.06, -0.24, true] }; }
  pin(c, PX, PY, h, o);
  /* her glasses, low on the nose, and their chain */
  const ey = PY - 0.8 * h + 0.035 * h, low = t >= SH1 - 0.15 && t < 1.2 || t >= GLARE ? 0.03 * h : 0;
  for (const s of [-1, 1]) oval(c, PX + s * 0.066 * h, ey + low, 0.052 * h, 0.04 * h, 9590 + s).ink(1.6, '#8A6A2A');
  line(c, PX - 0.01 * h, ey + low - 2, PX + 0.01 * h, ey + low - 2, 1.6, 9592, '#8A6A2A');
  curve(c, PX - 0.125 * h, ey + low, PX - 0.18 * h, PY - 0.45 * h, PX - 0.02 * h, PY - 0.42 * h, 1.2, 9593, '#C9A24A');
  curve(c, PX + 0.125 * h, ey + low, PX + 0.18 * h, PY - 0.45 * h, PX + 0.02 * h, PY - 0.42 * h, 1.2, 9594, '#C9A24A');
  /* the desk in front of her */
  new Pen(c, 9595).m(0, 374).l(180, 374).l(180, 470).l(0, 470).z().fill('#7A5032').ink(2.4);
  new Pen(c, 9596).m(-6, 366).l(186, 366).l(186, 376).l(-6, 376).z().fill('#8A6040').ink(2.2);
  new Pen(c, 9597).m(14, 388).l(166, 388).l(166, 458).l(14, 458).z().ink(1.6, '#5A3A22');
  new Pen(c, 9598).m(54, 410).l(130, 410).l(130, 430).l(54, 430).z().fill('#D9B24A').ink(1.4);
  text(c, 'MISS PEARL', 92, 420, 10, { font: FONT.cond, weight: 800, col: INK });
  /* on the desk: the lamp, books, the date stamp */
  line(c, 24, 366, 24, 340, 2.4, 9603, '#C9A24A');
  new Pen(c, 9604).m(4, 342).q(24, 320, 44, 342).z().fill('#2E7A4A').ink(1.8);
  c.save(); c.globalAlpha = 0.3; const g = c.createRadialGradient(24, 356, 2, 24, 356, 40); g.addColorStop(0, '#FFE9A0'); g.addColorStop(1, 'rgba(255,233,160,0)'); c.fillStyle = g; c.fillRect(-20, 330, 90, 40); c.restore();
  for (let i = 0; i < 3; i++) new Pen(c, 9599 + i).m(132, 366 - i * 8).l(174 - i * 3, 366 - i * 8).l(174 - i * 3, 359 - i * 8).l(132, 359 - i * 8).z().fill(BOOKS[i]).ink(1.2);
  new Pen(c, 9605).m(144, 342).l(156, 342).l(154, 332).l(146, 332).z().fill('#2A2A30').ink(1.2); line(c, 150, 332, 150, 324, 2, 9606); oval(c, 150, 322, 4, 3, 9607).fill('#8A1E26').ink(1);
}
