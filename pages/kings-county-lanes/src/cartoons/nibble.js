/* ---------- No. 109 · A Nibble (the one-or-two-down pool) ----------
   The ball rolls up to Big Vic at the front of the Deck and stops. It looks up at him. It takes one bite out of him,
   like an apple, with a loud crunch, and chews. He is maple inside. Card: A NIBBLE. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, ball, bang, shake, cut } from './kit.js';
import { DY, VIC_H, PIN_H, BALL_R, CAST, at, deckSet } from './sets.js';

const VX = 205, STOP = 150, BITE = 1.32, CARD = 3.95;

export const NIBBLE = {
  id: 'nibble', no: 109, title: 'A Nibble', pool: 'few', len: 5.2,
  cues: [[0, 'rumble', 0.7], [0.72, 'squeak'], [1.0, 'blink'], [1.32, 'crunch'], [1.62, 'chew', 0.8], [2.5, 'gulp'], [2.7, 'whoosh'], [3.0, 'slide', 0.4], [3.4, 'bonk'], [3.95, 'stamp']],
  draw(c, t) {
    if (t >= CARD) return card(c, t);
    const ta = twos(t);
    const push = cut(E.io(seg(t, 0.8, 1.2))), zoom = lerp(1.5, 1.85, push), cx = lerp(300, 215, push), cy = lerp(262, 268, push);
    const sh = shake(t >= BITE && t < BITE + 0.16 ? (1 - seg(t, BITE, BITE + 0.16)) * 4 : 0);
    c.save(); c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-cx + Math.sin(ta * 90) * sh, -cy);
    boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
    /* the Deck behind him, watching */
    const order = CAST.slice().sort((a, b) => b[2] - a[2]);
    for (const [n, rx, d, o] of order) {
      const [x, y, k] = at(rx, d), oo = Object.assign({ id: n }, o);
      if (t > BITE && n !== 8) { oo.look = [-1, 0.3]; oo.mouth = 'o'; oo.brows = 'up'; }
      if (n === 8) oo.open = 0;
      pin(c, x, y, PIN_H * k, oo);
    }
    vic(c, t, ta);
    theBall(c, t, ta);
    c.restore();
  },
};

/* Vic: looks down at it; is bitten; looks at the bite; looks at us; goes over, slowly */
function vic(c, t, ta) {
  const o = { id: 1, cap: true, legs: 0.1, look: [0.3, 0], brows: 'flat', mouth: 'flat' };
  if (t > 0.72) { o.look = [-0.7, 0.9]; o.brows = 'up'; }
  if (t >= BITE) { o.take = t < BITE + 0.3 ? 0.55 * E.back(seg(t, BITE, BITE + 0.12)) : 0; o.mouth = 'o'; o.look = t < 1.9 ? [-0.6, 1] : [0, 0]; }
  if (t >= 1.9 && t < 2.9) { o.brows = 'sad'; o.mouth = 'frown'; }
  const fall = E.in2(seg(t, 3.0, 3.4)), rot = -fall * 1.5;
  if (t >= 2.9) { o.look = [0, -0.3]; o.brows = 'up'; o.mouth = 'o'; }
  c.save(); c.translate(VX + 18, DY); c.rotate(rot); c.translate(-18, 0);
  pin(c, 0, 0, VIC_H, o);
  /* the bite: a scallop out of his side, maple inside, tooth marks round it */
  if (t >= BITE) {
    const bx = -VIC_H * 0.17, by = -VIC_H * 0.1 - VIC_H * 0.3;
    const p = new Pen(c, 7001).m(bx - 6, by - 26);
    for (let i = 0; i < 5; i++) { const a0 = -1.2 + i * 0.6; p.q(bx + 16 + Math.cos(a0 + 0.3) * 14, by - 26 + i * 13 + 6, bx + 2 + (i % 2) * 3, by - 26 + (i + 1) * 13); }
    p.l(bx - 6, by + 39).z().fill(COL.mapleLt).ink(2);
    for (let i = 0; i < 4; i++) line(c, bx + 4 + (i % 2) * 2, by - 18 + i * 13, bx + 9 + (i % 2) * 2, by - 14 + i * 13, 1, 7010 + i, COL.mapleDk);
  }
  c.restore();
  if (t >= 3.4 && t < 3.64) { const k = seg(t, 3.4, 3.64); c.save(); c.globalAlpha = 1 - k; bang(c, VX - 104, DY - 12, 18 + k * 16, 7020, '#FFE9A8'); c.restore(); }
}
/* the ball: in, a stop, eyes up; the mouth; the chew; the gulp; and off the way it came, backwards */
function theBall(c, t, ta) {
  let x;
  if (t < 0.72) x = lerp(-80, STOP, E.out2(seg(t, 0, 0.72)));
  else if (t < 2.7) x = STOP;
  else x = lerp(STOP, -120, E.in2(seg(t, 2.7, 3.1)));
  if (x < -100) return;
  const r = BALL_R, y = DY - r, sq = t >= 0.72 && t < 0.86 ? lerp(0.82, 1, seg(t, 0.72, 0.86)) : 1;
  c.save(); c.translate(x, y + r); c.scale(1 / sq, sq); c.translate(0, -r);
  ball(c, 0, 0, r, t < 0.72 ? x / r : 0, 7100);
  if (t >= 0.72) {
    /* the finger holes are its eyes: a glint each, and they look up at him */
    const lk = t < BITE ? [0.3, -0.5] : t < 2.5 ? [0.1, -0.2] : [0, 0];
    const happy = t >= 2.5;
    for (const s of [-1, 1]) {
      const ex = s * 0.16 * r * 1.6, ey = -0.12 * r * 1.6;
      if (happy) { line(c, ex - 5, ey + 2, ex, ey - 3, 2, 7110 + s); line(c, ex, ey - 3, ex + 5, ey + 2, 2, 7112 + s); }
      else { oval(c, ex + lk[0] * 2, ey + lk[1] * 2, 2.4, 2.4, 7114 + s).fill('#FFFFFF'); }
    }
    /* the thumb hole is its mouth: closed, wide (teeth), shut on the bite, chewing */
    const mx = 0, my = 0.18 * r * 1.6;
    const open = t >= 1.02 && t < BITE ? E.out2(seg(t, 1.02, 1.2)) : t >= 1.62 && t < 2.42 ? 0.35 + 0.35 * Math.abs(Math.sin(ta * 14)) : 0;
    if (open > 0.05) {
      const mw = r * (0.36 + 0.3 * open), mh = r * (0.12 + 0.42 * open);
      oval(c, mx, my, mw, mh, 7120).fill('#3A1A1E').ink(1.8);
      c.save(); oval(c, mx, my, mw, mh, 7120); c.clip(); c.fillStyle = '#FFFFFF';
      for (let i = -3; i <= 3; i++) { c.fillRect(mx + i * mw * 0.27 - mw * 0.12, my - mh, mw * 0.22, mh * 0.34); c.fillRect(mx + i * mw * 0.27 - mw * 0.12, my + mh * 0.68, mw * 0.22, mh * 0.34); }
      c.fillStyle = COL.tongue; c.beginPath(); c.ellipse(mx, my + mh * 0.6, mw * 0.5, mh * 0.3, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (t >= BITE && t < 2.5) {
      /* cheeks full */
      for (const s of [-1, 1]) oval(c, s * r * 0.5, my - 2, r * 0.2, r * 0.16, 7130 + s).fill(COL.ball2).ink(1.4);
      line(c, mx - 7, my, mx + 7, my, 2.2, 7134);
    } else if (happy) { new Pen(c, 7135).m(mx - 10, my - 2).q(mx, my + 9, mx + 10, my - 2).ink(2.4); }
  }
  c.restore();
  /* crumbs of maple, while it chews */
  if (t >= 1.62 && t < 2.5) for (let i = 0; i < 5; i++) { const k = ((t - 1.62) * 1.8 + i / 5) % 1, sx = (i % 2 ? 1 : -1) * (6 + i * 3); oval(c, x + sx + k * sx, y + r * 0.35 + k * k * 42, 2.4, 1.8, 7140 + i).fill(COL.mapleLt).ink(0.8); }
}
/* the card */
function card(c, t) {
  boil(0, 0);
  c.fillStyle = '#0E0A0C'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#E9DDC2'; c.lineWidth = 3; c.strokeRect(34, 34, W - 68, H - 68); c.lineWidth = 1.2; c.strokeRect(44, 44, W - 88, H - 88);
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#E9DDC2'; c.fillRect(-6, -6, 12, 12); c.restore(); }
  c.save(); c.globalAlpha = seg(t, CARD, CARD + 0.12);
  text(c, 'A NIBBLE.', W / 2, H / 2 - 4, 64, { font: FONT.display, weight: 800, col: '#F2E6CF' });
  c.restore();
}
