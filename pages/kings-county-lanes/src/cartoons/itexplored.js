/* ---------- No. 88 · It Explored (the gutter pool) ----------
   The ball takes the gutter, rolls the length of it and goes down the drainpipe at the end. Half the Deck comes down
   off the ledge and stacks up beside the pipe like a totem pole to peer in. Two yellow eyes open in the dark. The ball
   comes back out, hard, and finds the top of the pile. Big Vic goes flat; stars. Gary, at the bottom, has a sign. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, ball, sign, puff, speed, star, mix, stay } from './kit.js';

const LEDGE = 150, GUT = 428, PIPE = [205, 318, 112], BR = 30;
/* who is on the ledge (number, x, how they look) and who comes down to the pile, bottom first */
const LEDGE_CAST = [[2, 400], [3, 426], [7, 452], [8, 478], [10, 504], [9, 530], [6, 556], [5, 582], [4, 608], [1, 634]];
const PILE = [9, 5, 6, 1];
const LOOK = { 1: { cap: true, brows: 'flat' }, 2: { brows: 'up' }, 3: { sling: true, brows: 'worried' }, 4: { lashes: true }, 5: { brows: 'angry' }, 6: { brows: 'worried' },
  7: { brows: 'angry', mouth: 'frown' }, 8: { open: 0, mouth: 'o' }, 9: { tag: '$4.99', brows: 'up' }, 10: { brows: 'angry', mouth: 'flat' } };
const SH = 92, PITCH = 84, PX = 352;          /* a pile pin's height, how far up the next one stands, where the pile is */

export const ITEXPLORED = {
  id: 'itexplored', no: 88, title: 'It Explored', pool: 'gutter', len: 4.8,
  cues: [[0.1, 'rumble', 0.8], [0.84, 'bloop'], [1.36, 'pip', 0], [1.42, 'pip', 1], [1.48, 'pip', 2], [1.54, 'pip', 3], [1.6, 'pip', 4],
    [2.12, 'blink'], [2.36, 'blink'], [2.45, 'growl', 0.4], [2.86, 'whoosh'], [2.93, 'bonkBig'], [2.98, 'twinkle', 1.0], [3.5, 'fwip']],
  draw(c, t) {
    const ta = twos(t);
    boil(0, 0); pipeSet(c); boil(Math.floor(t * 12));
    const push = stay(E.io(seg(t, 1.9, 2.7))), zoom = lerp(1, 1.1, push);
    c.save(); c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-lerp(W / 2, 300, push), -lerp(H / 2, 268, push));
    if (zoom !== 1) { boil(0, 0); pipeSet(c); boil(Math.floor(t * 12)); }
    eyesInTheDark(c, t);
    /* the ball: down the gutter and into the pipe; later, back out at Vic */
    if (t < 0.98) {
      const k = seg(t, 0.12, 0.98), x = lerp(700, PIPE[0] - 10, E.io(k)), into = seg(x, PIPE[0] + 70, PIPE[0] - 10);
      const r = BR * (1 - 0.65 * into), y = GUT - BR + into * 18;
      if (into < 0.98) { c.save(); c.globalAlpha *= 1 - into * 0.85; if (k < 0.9) speed(c, x + r, y, 60, r * 1.2, 4, 3000 + Math.floor(ta * 12) % 3, -1, 0.8); ball(c, x, y, r, -x / BR, 3010); c.restore(); }
    }
    ledge(c, t, ta);
    pile(c, t, ta);
    if (t >= 2.84 && t < 3.06) {
      const k = seg(t, 2.84, 2.93), x = lerp(PIPE[0] - 10, 312, k), y = lerp(PIPE[1] + 20, 96, k), r = lerp(14, 46, k);
      if (t < 2.93) { speed(c, x - 20, y + 20, 80, r, 5, 3020, -1, 1); ball(c, x, y, r, t * 30, 3010); }
      else { const k2 = seg(t, 2.93, 3.06); ball(c, lerp(312, 700, k2), lerp(96, -120, k2), 46, t * 30, 3010); }
    }
    c.restore();
  },
};

/* the end of the gutter: a brick wall, the ledge of the deck across the top, the gutter along the bottom, the pipe */
function pipeSet(c) {
  c.fillStyle = '#3A2026'; c.fillRect(-100, -100, W + 200, H + 200);
  const g = c.createRadialGradient(330, 120, 30, 330, 200, 520); g.addColorStop(0, 'rgba(255,179,71,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = g; c.fillRect(-100, -100, W + 200, H + 200);
  c.strokeStyle = 'rgba(15,6,8,0.55)'; c.lineWidth = 2;
  for (let y = 180, row = 0; y < GUT; y += 26, row++) { c.beginPath(); c.moveTo(-100, y); c.lineTo(W + 100, y); c.stroke(); for (let x = (row % 2) * 34 - 100; x < W + 100; x += 68) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 26); c.stroke(); } }
  /* the ledge: the deck's end, a maple shelf across the top with its front edge */
  new Pen(c, 3101).m(384, LEDGE - 6).l(W + 100, LEDGE - 6).l(W + 100, LEDGE + 10).l(384, LEDGE + 10).z().fill(COL.maple).ink(2.4);
  new Pen(c, 3102).m(384, LEDGE + 10).l(W + 100, LEDGE + 10).l(W + 100, LEDGE + 30).l(384, LEDGE + 30).z().fill(COL.mapleDk).ink(2.2);
  c.fillStyle = '#1B0F12'; c.fillRect(-100, -100, W + 200, 140);
  new Pen(c, 3103).m(-100, 40).l(W + 100, 40).ink(2.4);
  /* the pipe in the wall: a concrete rim, the dark inside */
  const [px, py, pr] = PIPE;
  oval(c, px, py, pr + 18, pr + 18, 3104).fill('#7C7570').ink(3);
  oval(c, px, py, pr + 6, pr + 6, 3105).fill('#5E5752').ink(2);
  const dg = c.createRadialGradient(px - 10, py + 6, 6, px, py, pr); dg.addColorStop(0, '#000000'); dg.addColorStop(0.65, '#0B0607'); dg.addColorStop(1, '#2A1A1C');
  oval(c, px, py, pr, pr, 3106).fill(dg).ink(2.4);
  /* the gutter: a trough along the bottom running into the pipe */
  new Pen(c, 3107).m(px - 30, GUT).l(W + 100, GUT).l(W + 100, GUT + 26).l(px - 20, GUT + 26).z().fill('#4A4F58').ink(2.4);
  c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(px, GUT + 3, W + 100 - px, 3);
  c.fillStyle = '#120A0C'; c.fillRect(-100, GUT + 26, W + 200, 200);
  new Pen(c, 3108).m(-100, GUT + 26).l(W + 100, GUT + 26).ink(2.4);
}
/* the ledge: everybody watches the ball go by, then half of them are gone and the rest look down */
function ledge(c, t, ta) {
  for (const [n, x] of LEDGE_CAST) {
    const gone = PILE.indexOf(n), leaves = gone >= 0 ? 1.34 + gone * 0.06 : 99;
    if (t >= leaves) continue;
    const follow = t < 0.98 ? (seg(t, 0.15, 0.95) < 0.5 ? [1 - seg(t, 0.15, 0.95) * 4, 0.6] : [-1, 1]) : t < 1.34 ? [Math.sin(ta * 9 + n) > 0 ? -1 : 1, 0] : [-0.6, 1];
    const o = Object.assign({ id: 40 + n, look: follow, mouth: 'o' }, LOOK[n]);
    if (n === 8) { o.open = 0; o.look = [0, 0]; }
    if (t >= 2.2 && n !== 8) { o.take = 0.35 * E.back(seg(t, 2.2, 2.3)); }
    pin(c, x, LEDGE, 80, o);
  }
}
/* the pile by the pipe, bottom first: each one drops into place, they all lean in to look; then the ball comes back */
function pile(c, t, ta) {
  if (t < 1.34) return;
  const hit = t >= 2.93, wob = hit ? Math.sin((t - 2.93) * 22) * 0.12 * (1 - seg(t, 2.93, 3.7)) : 0;
  for (let i = 0; i < PILE.length; i++) {
    const n = PILE[i], start = 1.34 + i * 0.06; if (t < start) continue;
    const k = E.out2(seg(t, start, start + 0.12));
    const lean = -0.24 * E.io(seg(t, 1.7, 1.95)) + wob * (i + 1) * 0.35;
    const bx = PX + i * 4, by = GUT - i * PITCH;
    const fromX = LEDGE_CAST.find(q => q[0] === n)[1];
    const x = lerp(fromX, bx, k), y = lerp(LEDGE, by, k);
    const o = Object.assign({ id: 60 + n, rot: lean, look: t < 1.95 ? [0, 1] : [-1, 0.25], mouth: 'o' }, LOOK[n]);
    if (t >= 2.2 && t < 2.93) { o.take = 0.5 * E.back(seg(t, 2.2, 2.3)); o.mouth = 'open'; }
    if (n === 1 && hit) {
      /* flattened like an accordion, then back up on a spring, eyes crossed, stars */
      const rec = E.elastic(seg(t, 3.08, 3.9));
      o.sy = lerp(0.4, 1, rec); o.sx = lerp(1.55, 1, rec); o.cross = true; o.take = 0; o.mouth = 'gulp'; o.brows = null; o.look = [0, 0];
    }
    if (n === 9 && t >= 3.5) {
      const s = E.back(seg(t, 3.5, 3.62)); o.arms = { r: [0.12, -0.02, 0.2, -0.1, true] }; o.look = [0.4, 0]; o.mouth = 'flat'; o.brows = 'flat'; o.rot = 0;
      pin(c, x, y, SH, o);
      sign(c, x + 108, y - SH * 0.95, 170, 72, ['IT EXPLORED.'], { id: 3200, scale: s, hx: x + SH * 0.36, hy: y - SH * 0.53, rot: 0.03 });
      continue;
    }
    pin(c, x, y, SH, o);
    if (n === 1 && hit && t < 4.7) {
      /* stars round the top of his head */
      const hx = x + Math.sin(lean) * SH * 0.9, hy = y - SH * lerp(0.4, 1, E.elastic(seg(t, 3.08, 3.9))) - 12;
      for (let j = 0; j < 4; j++) { const a = (t - 2.93) * 7 + j * Math.PI / 2; star(c, hx + Math.cos(a) * 40, hy + Math.sin(a) * 11, 8 + (Math.sin(a) + 1) * 2, a, 3300 + j); }
    }
  }
}
/* two yellow eyes in the pipe: open, blink, narrow, a grin; gone once the ball is back out */
function eyesInTheDark(c, t) {
  if (t < 2.08 || t > 3.1) return;
  const open = seg(t, 2.08, 2.18) * (t > 2.34 && t < 2.42 ? 0.05 : 1) * (t > 2.6 ? 0.55 : 1) * (1 - seg(t, 2.95, 3.08));
  for (const s of [-1, 1]) {
    const x = PIPE[0] - 18 + s * 22, y = PIPE[1] - 4, rx = 14, ry = 10 * Math.max(0.06, open);
    oval(c, x, y, rx, ry, 3400 + s).fill('#E8D24A').ink(1.6);
    c.fillStyle = INK; c.beginPath(); c.ellipse(x + 2, y, 2.6, Math.max(0.5, ry * 0.9), 0, 0, Math.PI * 2); c.fill();
  }
  if (t > 2.55 && t < 2.95) { const p = new Pen(c, 3410); p.m(PIPE[0] - 50, PIPE[1] + 26); for (let i = 1; i <= 8; i++) p.l(PIPE[0] - 50 + i * 8, PIPE[1] + 26 + (i % 2 ? 7 : 0)); p.ink(2, '#F4F0E6'); }
}
