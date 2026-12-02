/* ---------- No. 37 · Bottomless (the strike pool) ----------
   The ball takes the deck. Big Vic, the headpin and shop steward of Pin Workers Local 10, is launched off the back of
   it and stops in midair over the pit. He looks down. He looks at us. He holds up a sign. Gravity remembers. A very
   long way down, a very small puff, and a postcard comes back up. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, ball, sign, puff, speed, bang, zee, ghost, mix, MOTION, shake, flash, cut } from './kit.js';
import { DY, EDGE, VIC_H, PIN_H, BALL_R, CAST, at, deckSet, clipboard } from './sets.js';

const HANG = [520, 252];                       /* where Vic stops: his feet, over the pit */
const SIGN_AT = [408, 128], SIGN_W = 170, SIGN_H = 80;


export const BOTTOMLESS = {
  id: 'bottomless', no: 37, title: 'Bottomless', pool: 'strike', len: 6.75,
  cues: [[0, 'rumble', 0.98], [0.62, 'take'], [0.98, 'crash'], [1.0, 'whoosh'], [1.45, 'legs', 0.3], [2.0, 'blink'], [2.12, 'blink'],
    [2.18, 'fwip'], [2.74, 'gulp'], [2.96, 'slide', 1.4], [4.62, 'bonk'], [4.63, 'poof'], [4.85, 'flutter', 0.8]],
  draw(c, t) {
    if (t < 3.3) deckShot(c, t); else shaftShot(c, t);
  },
};

/* ---- shot one: the deck from the side, a stage with a pit at the end of it ---- */
function deckShot(c, t) {
  const ta = twos(t);
  /* the lens: close on the Deck, wider to follow him over, then in on the hang */
  /* with Reduce motion, two cuts: wide once the bang has gone (before Vic is out of the close shot), in on the hang */
  const k1 = MOTION.calm ? (t >= 1.12 ? 1 : 0) : E.io(seg(t, 0.98, 1.5)), k2 = cut(E.io(seg(t, 1.6, 2.3)));
  const zoom = lerp(lerp(1.45, 1.22, k1), 1.85, k2), cx = lerp(lerp(300, 420, k1), 480, k2), cy = lerp(lerp(262, 215, k1), 212, k2);
  const sh = shake(t > 0.98 && t < 1.22 ? (1 - seg(t, 0.98, 1.22)) * 7 : 0);
  const shx = sh ? Math.sin(ta * 90) * sh : 0, shy = sh ? Math.cos(ta * 70) * sh : 0;
  c.save();
  c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-cx + shx, -cy + shy);
  boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
  /* the rest of the Deck: shivering as the ball comes, then gone */
  const shiver = t > 0.3 && t < 0.98 ? 1.3 * seg(t, 0.3, 0.7) : 0, react = t > 0.7;
  const order = CAST.slice().sort((a, b) => b[2] - a[2]);
  for (const [n, rx, d, o] of order) {
    const [x, y, k] = at(rx, d), h = PIN_H * k;
    if (t < 0.98) {
      const jx = shiver ? rnd(n, Math.floor(ta * 12), 1) * shiver * 2 - shiver : 0;
      const oo = Object.assign({ id: n }, o);
      if (react && n !== 8) { oo.look = [-1, 0]; oo.mouth = 'o'; oo.brows = 'up'; oo.take = 0.45 * E.back(seg(t, 0.7, 0.8)); }
      if (n === 8) oo.open = 0;
      pin(c, x + jx, y, h, oo);
      if (n === 8) for (let i = 0; i < 3; i++) { const z = (t * 0.7 + i / 3) % 1; zee(c, x + 22 + z * 26, y - h - 6 - z * 44, 13 + z * 9, z < 0.15 ? z / 0.15 : 1 - (z - 0.15) / 0.85, 300 + i); }
    } else {
      const tau = t - 0.98;
      const vx = lerp(200, 720, rnd(n, 7, 1)), vy = -lerp(1700, 2300, rnd(n, 7, 2)), w = lerp(-16, 16, rnd(n, 7, 3));
      const px = x + vx * tau, py = y + vy * tau + 0.5 * 2600 * tau * tau;
      if (tau < 0.7 && py > -260 && px < 900) {
        const oo = Object.assign({ id: n, rot: w * tau, look: [0, -1], mouth: 'open', brows: 'up', take: n === 8 ? 0 : 0.5 }, o);
        if (n === 8) { oo.open = 0; oo.mouth = 'o'; }
        oo.take = n === 8 ? 0 : 0.5;
        pin(c, px, py, h, oo);
      }
      puff(c, x, y - 4, 22, seg(t, 0.98, 1.38), 500 + n, 5);
    }
  }
  vic(c, t, ta);
  /* the ball, the line it brings, the hit */
  const bx = t < 0.98 ? lerp(20, 150, seg(t, 0.8, 0.98)) : 150 + 1500 * (t - 0.98);
  if (t > 0.79 && bx < 760) {
    const by = DY - BALL_R + (bx > EDGE ? 3200 * Math.pow((bx - EDGE) / 1500, 2) : 0);
    if (t < 1.16) speed(c, bx - BALL_R, by, 90, BALL_R * 1.4, 6, 700 + Math.floor(ta * 12) % 3, 1, t < 0.98 ? 1 : 1 - seg(t, 0.98, 1.16));
    ball(c, bx, by, BALL_R, bx / BALL_R, 710);
  }
  if (t >= 0.98 && t < 1.07) bang(c, 182, 282, 66, 720 + (t < 1.025 ? 0 : 1));
  c.restore();
  const fl = flash(0.45); if (fl && t >= 0.98 && t < 1.02) { c.fillStyle = 'rgba(255,248,226,' + fl + ')'; c.fillRect(0, 0, W, H); }
}

/* the headpin himself: reads, hears it, takes it, flies, hangs, looks, signs, goes */
function vic(c, t, ta) {
  const x0 = 205, legsStand = 0.1;
  const clip = { r: (cc, hx, hy, h) => clipboard(cc, hx, hy, h) };
  if (t < 0.98) {
    const takeK = t > 0.62 ? E.back(seg(t, 0.62, 0.74)) : 0;
    const talking = t < 0.5, lookL = t > 0.5;
    const o = {
      id: 1, cap: true, legs: legsStand, sx: 1 - 0.08 * takeK, sy: 1 + 0.24 * takeK,
      look: lookL ? [-1, 0] : [0.15, 0.1], brows: lookL ? 'up' : 'flat', mouth: 'flat', take: takeK,
      talk: talking ? (Math.floor(ta * 8) % 2) : null,
      arms: { l: talking ? [0.06, -0.14, 0.1, -0.32, true] : [0.1, -0.12, 0.15, -0.34, true], r: [0.02, 0.1, -0.06, -0.06, true] },
      hold: clip,
    };
    pin(c, x0, DY, VIC_H, o);
    return;
  }
  if (t < 0.98 + 1 / 12) {
    /* the hit: squashed like an accordion for one drawing */
    pin(c, x0 + 10, DY, VIC_H, { id: 1, cap: true, legs: legsStand, sx: 0.5, sy: 1.18, look: [-1, 0], mouth: 'o', brows: 'up', take: 0.6,
      arms: { l: [0.12, -0.12, 0.16, -0.34, true], r: [0.12, -0.12, 0.16, -0.34, true] }, hold: clip });
    return;
  }
  if (t < 1.45) {
    /* the flight: up, over the deck, one turn backward, out over the pit, with the lines behind him */
    const k = seg(t, 0.98, 1.45), e = E.out2(k);
    const x = lerp(x0, HANG[0], e), y = lerp(DY, HANG[1], e) - Math.sin(Math.PI * k) * 100;
    if (k < 0.8) speed(c, x - 30, y - VIC_H * 0.6, 70, VIC_H * 0.8, 5, 760 + Math.floor(ta * 12) % 3, 1, 1 - k);
    pin(c, x, y, VIC_H, { id: 1, cap: true, legs: 0.14, rot: -Math.PI * 2 * e, look: [0, 0], mouth: 'open', brows: 'up', take: 0.35 * (1 - k),
      arms: { l: [0.12, -0.12, 0.16, -0.34, true], r: [0.12, -0.12, 0.16, -0.34, true] }, hold: clip });
    return;
  }
  if (t < 2.95) {
    /* the hang */
    const running = t < 1.75, ph = running ? (t - 1.45) * lerp(34, 10, seg(t, 1.45, 1.75)) * 1.0 : null;
    const lookDown = t >= 1.75 && t < 1.95, atUs = t >= 1.95;
    const blink = (t >= 2.0 && t < 2.0 + 1 / 12) || (t >= 2.12 && t < 2.12 + 1 / 12);
    const gulp = t >= 2.72 && t < 2.92;
    const signK = t >= 2.18 ? E.back(seg(t, 2.18, 2.3)) : 0;
    const o = {
      id: 1, cap: true, legs: 0.15, run: running ? ph * 6 : null, blur: running, dangle: running ? 0 : Math.sin(t * 3) * 0.5,
      rot: lookDown ? 0.05 : 0, look: lookDown ? [0, 1] : atUs ? (gulp ? [0, -0.25] : [0, 0]) : [0, 0.2],
      brows: lookDown ? 'worried' : atUs ? (gulp ? 'worried' : 'flat') : 'up', mouth: gulp ? 'gulp' : atUs ? 'flat' : 'o',
      open: blink ? 0 : 1,
      arms: { l: signK > 0 ? [0.12, 0.02, 0.22, 0.05, true] : [0.06, 0.12, 0.04, 0.26, false], r: [0.1, 0.06, 0.04, 0.0, true] },
      hold: clip,
    };
    pin(c, HANG[0], HANG[1], VIC_H, o);
    if (signK > 0) {
      /* the stake runs from the board down to his hand */
      const hand = handAt(HANG, VIC_H, 0.15, -1, [0.12, 0.02, 0.22, 0.05]);
      sign(c, SIGN_AT[0], SIGN_AT[1], SIGN_W, SIGN_H, ['THIS IS NOT IN', 'THE CONTRACT.'], { id: 950, scale: signK, hx: hand[0], hy: hand[1], rot: -0.04 });
      pinHandOver(c, hand, VIC_H);
    }
    return;
  }
  /* gravity remembers: one stretched drawing, then the dust where he was, the sign a beat behind him */
  if (t < 2.95 + 1 / 12) pin(c, HANG[0], HANG[1] + VIC_H * 1.15 * 1.2, VIC_H, { id: 1, cap: true, legs: 0.15, sx: 0.55, sy: 2.2, look: [0, -1], mouth: 'o', brows: 'up', arms: { l: [-0.05, -0.2, -0.05, -0.45, true], r: [0.05, -0.2, 0.05, -0.45, true] }, hold: clip });
  ghost(c, HANG[0], HANG[1], VIC_H, seg(t, 2.95, 3.35), 1, 0.15);
  const drop = Math.max(0, t - 3.12);
  if (drop < 0.4) sign(c, SIGN_AT[0], SIGN_AT[1] + 1600 * drop * drop, SIGN_W, SIGN_H, ['THIS IS NOT IN', 'THE CONTRACT.'], { id: 950, rot: -0.04 + drop * 2.2 });
}
/* where a pin's hand is, in the picture, for a pose given in h (the same sums pin() does) */
function handAt(foot, h, legs, s, a) {
  const baseY = foot[1] - legs * h, shx = foot[0] + s * 0.17 * h, shy = baseY - 0.43 * h;
  return [shx + a[2] * h * s, shy + a[3] * h];
}
/* the glove over the stake, so he is holding it and not standing next to it */
function pinHandOver(c, hand, h) {
  const r = h * 0.058;
  oval(c, hand[0], hand[1], r, r * 0.92, 41).fill(COL.glove).ink(Math.max(1.4, h * 0.019));
  line(c, hand[0] - r * 0.6, hand[1] - r * 0.1, hand[0] + r * 0.5, hand[1] - r * 0.15, 1.3, 42);
}
/* ---- shot two: straight down the pit ---- */
function shaftShot(c, t) {
  boil(0, 0); shaftSet(c); boil(Math.floor(t * 12));
  const tau = t - 3.3, s = 1 / (1 + 12 * tau * tau);
  if (s > 0.035) {
    const x = lerp(292, 320, 1 - s), y = lerp(232, 246, 1 - s), h = 190 * s;
    const flail = Math.floor(t * 12) % 2;
    pin(c, x, y, h, { id: 1, cap: true, legs: 0.15, dangle: 1, rot: 0.25 * Math.sin(tau * 5), look: [0, -1], mouth: 'open', brows: 'up', alpha: Math.min(1, (s - 0.035) / 0.05),
      arms: { l: [0.12, -0.12, flail ? 0.2 : 0.12, -0.38, true], r: [0.12, -0.12, flail ? 0.12 : 0.2, -0.38, true] }, hold: { r: (cc, hx, hy, hh) => clipboard(cc, hx, hy, hh) } });
  }
  const ts = t - 3.42, ss = 1 / (1 + 12 * ts * ts);
  if (ts > 0 && ss > 0.04) sign(c, lerp(430, 322, 1 - ss), lerp(110, 238, 1 - ss), SIGN_W * ss, SIGN_H * ss, ['THIS IS NOT IN', 'THE CONTRACT.'], { id: 950, rot: ts * 5, alpha: Math.min(1, (ss - 0.04) / 0.05) });
  /* a very long way down: a very small puff */
  puff(c, 321, 242, 15, seg(t, 4.62, 5.05), 610, 7);
  if (t >= 4.85) postcard(c, t);
}
function shaftSet(c) {
  c.fillStyle = '#050304'; c.fillRect(0, 0, W, H);
  const N = 12, cxs = 320, cys = 240;
  for (let i = 0; i < N; i++) {
    const s = 1 / (1 + 0.38 * i), w2 = (W / 2 + 60) * s, h2 = (H / 2 + 60) * s;
    c.fillStyle = mix('#7E4A36', '#070405', Math.pow(i / (N - 1), 0.6));
    c.fillRect(cxs - w2, cys - h2, w2 * 2, h2 * 2);
  }
  c.save(); c.globalAlpha = 0.4;
  for (let i = 0; i < N; i++) {
    const s = 1 / (1 + 0.38 * i), s2 = 1 / (1 + 0.38 * (i + 1)), w2 = (W / 2 + 60) * s, h2 = (H / 2 + 60) * s, w3 = (W / 2 + 60) * s2, h3 = (H / 2 + 60) * s2;
    new Pen(c, 820 + i).m(cxs - w2, cys - h2).l(cxs + w2, cys - h2).l(cxs + w2, cys + h2).l(cxs - w2, cys + h2).z().ink(1.4, '#1A0D0B');
    /* the joints between the courses, staggered */
    for (let j = 0; j < 6; j++) {
      const f = (j + (i % 2 ? 0.5 : 0)) / 6;
      new Pen(c, 900 + i * 10 + j).m(lerp(cxs - w2, cxs + w2, f), cys - h2).l(lerp(cxs - w3, cxs + w3, f), cys - h3).ink(1.2, '#1A0D0B');
      new Pen(c, 960 + i * 10 + j).m(lerp(cxs - w2, cxs + w2, f), cys + h2).l(lerp(cxs - w3, cxs + w3, f), cys + h3).ink(1.2, '#1A0D0B');
    }
  }
  c.restore();
  for (const [x, y] of [[-60, -60], [W + 60, -60], [W + 60, H + 60], [-60, H + 60]]) new Pen(c, 1100 + x + y).m(x, y).l(cxs, cys).ink(2, 'rgba(10,5,5,0.7)');
  const glow = c.createRadialGradient(cxs, cys, 4, cxs, cys, 90); glow.addColorStop(0, 'rgba(0,0,0,1)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow; c.fillRect(0, 0, W, H);
  /* the lip of the deck, at the top: we are looking over the edge */
  new Pen(c, 1201).m(-10, -10).l(W + 10, -10).l(W + 10, 26).l(-10, 34).z().fill(COL.maple).ink(2.6);
  c.fillStyle = 'rgba(156,110,56,0.55)'; for (let i = 0; i < 3; i++) c.fillRect(0, 4 + i * 8, W, 1.2);
}

/* ---- the postcard ---- */
function postcard(c, t) {
  /* with Reduce motion it fades in where it lands, message side up, instead of spinning up out of the dark */
  const p = seg(t, 4.85, 5.6), calm = MOTION.calm, s = calm ? 1 : lerp(0.04, 1, E.out3(p));
  const phi = calm ? 2 * Math.PI : lerp(5 * Math.PI, 2 * Math.PI, E.out2(p)), cs = Math.cos(phi), back = cs >= 0;
  const settle = !calm && t > 5.6 ? 0.022 * Math.sin((t - 5.6) * Math.PI * 1.1) : 0;
  const rot = calm ? 0 : 0.35 * Math.sin((t - 4.85) * Math.PI * 3.2) * (1 - E.out2(p)) + settle;
  const x = calm ? 320 : 320 + 34 * Math.sin((t - 4.85) * Math.PI * 2.2) * (1 - p), y = calm ? 236 : lerp(242, 236, p);
  if (p > 0.3) { c.fillStyle = 'rgba(0,0,0,' + (0.35 * seg(p, 0.3, 1)) + ')'; c.fillRect(0, 0, W, H); }
  const w = 470, h = 300;
  c.save(); if (calm) c.globalAlpha *= seg(p, 0, 0.4); c.translate(x, y); c.rotate(rot); c.scale(s * Math.max(0.03, Math.abs(cs)), s);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-w / 2 + 8, -h / 2 + 10, w, h);
  new Pen(c, 1301).m(-w / 2, -h / 2).l(w / 2, -h / 2).l(w / 2, h / 2).l(-w / 2, h / 2).z().fill(back ? '#F6EEDB' : '#15233A').ink(3);
  if (back) cardBack(c, w, h); else cardFront(c, w, h);
  c.restore();
}
function cardBack(c, w, h) {
  new Pen(c, 1302).m(-w / 2 + 10, -h / 2 + 10).l(w / 2 - 10, -h / 2 + 10).l(w / 2 - 10, h / 2 - 10).l(-w / 2 + 10, h / 2 - 10).z().ink(1.2, '#D6C49C');
  line(c, 36, -h / 2 + 30, 36, h / 2 - 30, 1.6, 1303, 'rgba(26,20,16,0.45)');
  const pen = { font: FONT.hand, weight: 700, col: COL.penBlue, align: 'left' };
  text(c, 'The pit goes down', -w / 2 + 26, -80, 33, pen);
  text(c, 'further than', -w / 2 + 26, -44, 33, pen);
  text(c, 'we thought.', -w / 2 + 26, -8, 33, pen);
  text(c, '— Vic', -w / 2 + 70, 52, 46, Object.assign({}, pen, { rot: -0.06 }));
  /* the stamp: a pin in a frame of perforations, and the postmark over it */
  const sx = w / 2 - 62, sy = -h / 2 + 56;
  c.fillStyle = COL.cream; c.fillRect(sx - 34, sy - 40, 68, 80);
  new Pen(c, 1304).m(sx - 30, sy - 36).l(sx + 30, sy - 36).l(sx + 30, sy + 36).l(sx - 30, sy + 36).z().fill(COL.ember).ink(1.4);
  c.fillStyle = COL.cream; for (let i = 0; i < 7; i++) { for (const [px, py] of [[sx - 34 + i * 11.3, sy - 40], [sx - 34 + i * 11.3, sy + 40], [sx - 34, sy - 40 + i * 13.3], [sx + 34, sy - 40 + i * 13.3]]) { c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill(); } }
  pin(c, sx, sy + 24, 46, { id: 77, mouth: 'smile', look: [0, 0] });
  text(c, '10¢', sx - 18, sy - 24, 13, { font: FONT.cond, weight: 800, col: COL.cream });
  c.save(); c.globalAlpha = 0.6;
  oval(c, sx - 70, sy + 4, 33, 33, 1305).ink(2, '#2B2B3A');
  text(c, 'KINGS CO.', sx - 70, sy - 10, 11, { font: FONT.cond, weight: 800, col: '#2B2B3A' });
  text(c, 'THE PIT', sx - 70, sy + 6, 13, { font: FONT.cond, weight: 800, col: '#2B2B3A' });
  text(c, 'N.Y.', sx - 70, sy + 21, 10, { font: FONT.cond, weight: 800, col: '#2B2B3A' });
  for (let k = 0; k < 3; k++) { const p = new Pen(c, 1306 + k); p.m(sx - 36, sy - 8 + k * 9); for (let i = 1; i <= 6; i++) p.l(sx - 36 + i * 13, sy - 8 + k * 9 + (i % 2 ? -3 : 3)); p.ink(1.6, '#2B2B3A'); }
  c.restore();
  /* the address */
  const addr = { font: FONT.hand, weight: 700, col: COL.penBlue, align: 'left' };
  [['Local 10', 26], ['The Deck · Lane 3', 66], ['Brooklyn, N.Y.', 106]].forEach(([s, y], i) => { text(c, s, 52, y - 6, 24, addr); line(c, 50, y + 8, w / 2 - 22, y + 8, 1.1, 1310 + i, 'rgba(26,20,16,0.4)'); });
}
function cardFront(c, w, h) {
  text(c, 'GREETINGS', 0, -38, 62, { font: FONT.display, weight: 900, col: COL.honey, outline: 5 });
  text(c, 'FROM THE PIT', 0, 26, 34, { font: FONT.display, weight: 800, col: COL.cream, outline: 3 });
  pin(c, 0, 116, 44, { id: 78, mouth: 'o', look: [0, -1], brows: 'up' });
}
