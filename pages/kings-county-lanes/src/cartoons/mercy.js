/* ---------- No. 63 · Mercy (the spare pool) · take seven ----------
   The leave on its knees, hands together, under a sign on a stick: SPARE US, and under it, small, (please). The ball
   comes in fast and screeches to a stop an inch short. It sits. Half-moon reading glasses come down onto it, and it
   reads the fine print, line by line, while they hold their breath. The glasses fold away. They peek at each other:
   it worked. They weep, squirting, and hug. Behind them the ball backs up, and up, out of the picture, and one of them
   sees it over a shoulder. Then a smear and BANG, held a beat, and they go every which way. The sign rocks down like a
   leaf onto an empty deck; in close, the stamp: REQUEST DENIED, right across the (please).
   The leave is the game's (o.left, the pins the spare picked up); from the menu, the 4-7-10. */
import { W, H, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, ball, sign, puff, speed, bang, squash, land, antic, smear, shake, flash, stay } from './kit.js';
import { DY, VIC_H, BALL_R, CAST, leave, deckSet } from './sets.js';

const KH = 112, S = 56;                                 /* a kneeling pin's height; the space between them */
const ROLL = 0.45, BRAKE = 0.95, PEEK = 1.12, SPECS = 1.35, READ = 1.55, SPECS_OFF = 2.25, LOOK = 2.45, JOY = 2.65;
const BACK = 2.92, SEEN = 3.3, GO = 3.5, HIT = 3.62, FLY = 3.74, SIGN_DOWN = 4.6, INS = 4.72;

export const MERCY = {
  id: 'mercy', no: 63, title: 'Mercy', pool: 'spare', len: 6.4,
  cues: [[0.08, 'mumble', 0.5], [ROLL, 'rumble', 0.5], [BRAKE, 'screech'], [PEEK, 'blink'], [SPECS, 'tink'], [1.95, 'twinkle'], [SPECS_OFF, 'fwip'], [LOOK, 'blink'],
    [JOY, 'chime'], [JOY + 0.08, 'sniff'], [2.98, 'sniff'], [BACK, 'roller', 0.45], [SEEN, 'gulp'], [3.36, 'rumble', 0.3], [GO, 'whoosh'], [HIT, 'crash'], [HIT + 0.02, 'bonkBig'],
    [FLY + 0.06, 'flutter', 0.7], [SIGN_DOWN, 'tap'], [INS + 0.18, 'stamp'], [INS + 0.38, 'ding']],
  draw(c, t) {
    if (t >= INS) return insert(c, t);
    const ta = twos(t), G = group(), held = t >= HIT && t < FLY;
    const sh = shake(t >= HIT && t < FLY + 0.12 ? (1 - seg(t, HIT, FLY + 0.12)) * 7 : 0);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.45, 1.45); c.translate(-300 + (sh ? Math.sin(ta * 80) * sh : 0), -262);
    boil(0, 0); deckSet(c, t); boil(held ? Math.floor(HIT * 12) : Math.floor(t * 12));
    const b = theBall(t, G);
    if (held) bang(c, b.x + BALL_R * 0.9, DY - BALL_R - 10, 74, 4060, '#FFF6D6');
    kneelers(c, t, ta, G);
    if (t < HIT) holdSign(c, t, G); else fallingSign(c, t, G);
    drawBall(c, t, ta, b);
    c.restore();
    /* the hit, one white frame */
    if (t >= HIT && t < HIT + 0.05) { c.save(); c.globalAlpha = flash(0.55); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H); c.restore(); }
  },
};

/* ---- the leave, on its knees: one row, or two for a big one; the middle of the front row holds the sign ---- */
function group() {
  const L = leave([4, 7, 10]).slice().sort((a, b) => a - b), n = L.length;
  const front = n <= 5 ? L : L.filter((_, i) => i % 2 === 0), back = n <= 5 ? [] : L.filter((_, i) => i % 2 === 1);
  const row = (list, y, k, dx) => list.map((p, i) => ({ n: p, x: 330 + dx + (i - (list.length - 1) / 2) * S, y, k }));
  const F = row(front, DY, 1, 0), B = row(back, DY - 18, 0.9, back.length === front.length ? S / 2 : 0);   /* the back row in the gaps */
  const holder = F[Math.floor((F.length - 1) / 2)];
  const stop = Math.min(...F.map((p) => p.x)) - 0.21 * KH - BALL_R - 6;
  return { all: B.concat(F), front: F, holder, stop, n };
}
function look(n) {
  if (n === 1) return { id: 1, cap: true };
  const r = CAST.find((q) => q[0] === n); return Object.assign({ id: n }, r[3]);
}
function kneelers(c, t, ta, G) {
  G.all.forEach((p, i) => {
    const o = Object.assign(look(p.n), { id: 80 + p.n, legs: 0.05, sy: 0.86 }), h = (p.n === 1 ? VIC_H * 0.9 : KH) * p.k, hold = p === G.holder;
    let x = p.x, y = p.y, rot = 0;
    const side = x < 330 ? -1 : x > 330 ? 1 : (i % 2 ? 1 : -1);
    if (t >= FLY) {
      /* gone, every which way, turning */
      const tau = t - FLY, vx = 260 + (x - G.stop) * 3.2 + rnd(i, 4001, 1) * 260, vy = -1050 - rnd(i, 4002, 1) * 650, spin = (rnd(i, 4003, 1) > 0.5 ? 1 : -1) * (7 + rnd(i, 4004, 1) * 6);
      const px = x + vx * tau, py = y + vy * tau + 1500 * tau * tau;
      if (py > -300 && px < 800 && py < H + 300) {
        const oo = Object.assign(o, { rot: spin * tau, take: 0.7, mouth: 'open', brows: 'up', look: [0, -1], legs: 0.05, sy: 1 });
        smear(c, 2, 0.3, (k) => pin(c, px - vx * 0.02 * (1 - k), py - (vy + 3000 * tau) * 0.02 * (1 - k), h, Object.assign({}, oo, { rot: spin * (tau - 0.02 * (1 - k)) })));
        pin(c, px, py, h, oo);
      }
      return;
    }
    if (t >= HIT) {
      /* the held frame: all of them squashed away from it, eyes out */
      o.sx = 0.78; o.sy = 0.86 * 1.18; o.take = 1; o.look = [-1, 0]; rot = 0.12;
      pin(c, x + 6, y, h, Object.assign(o, { rot }));
      return;
    }
    const beg = t < LOOK, joy = t >= JOY;
    o.look = [-0.7, 0.2]; o.brows = 'worried'; o.mouth = 'o';
    if (beg) {
      y += Math.sin(ta * 10 + i) * 1.6 * (t < BRAKE ? 1 : 0);
      if (t >= BRAKE - 0.04 && t < PEEK) { o.open = 0; o.mouth = 'grit'; }                 /* the flinch */
      if (t >= PEEK) { o.open = t < SPECS ? 0.45 : 1; o.look = [-1, 0.5]; }                /* one eye, then both: on the ball */
      if (t >= READ && t < SPECS_OFF) { o.mouth = 'flat'; o.sx = 1.06; o.brows = 'worried'; }  /* holding their breath */
      if (t >= SPECS_OFF) { o.mouth = 'o'; o.brows = 'up'; }
      o.arms = hold ? { l: [0.08, -0.1, 0.16, -0.38, true], r: [0.08, -0.1, 0.16, -0.38, true] } : { l: [-0.02, 0.04, -0.12, -0.08, true], r: [-0.02, 0.04, -0.12, -0.08, true] };
    } else if (!joy) {
      /* it worked? a look at each other */
      o.look = [side * -0.9, 0]; o.brows = 'up'; o.mouth = 'o'; o.open = 1;
      o.arms = { l: [-0.02, 0.04, -0.12, -0.08, true], r: [-0.02, 0.04, -0.12, -0.08, true] };
    } else {
      /* joy: tears, and a hug all round; then the one at the end sees it */
      const lean = E.out2(seg(t, JOY, JOY + 0.18));
      rot = -side * 0.14 * lean; x -= side * 10 * lean;
      o.look = [0, 0]; o.open = 0.08; o.brows = 'sad'; o.mouth = 'smile';
      o.arms = { l: [0.14, -0.06, 0.24, -0.06, true], r: [0.14, -0.06, 0.24, -0.06, true] };
      const first = p === G.front[0];
      if (first && t >= SEEN) { o.open = 1; o.look = [-1, 0.2]; o.brows = 'up'; o.mouth = t < GO ? 'gulp' : 'o'; o.take = 0.3 * seg(t, SEEN, SEEN + 0.1); }
      if (!first && t >= GO) { o.open = 1; o.look = [-1, 0]; o.brows = 'up'; o.mouth = 'o'; }
    }
    pin(c, x, y, h, Object.assign(o, { rot }));
    /* the tears: fountains, both ways */
    if (joy && t < GO) for (const s of [-1, 1]) for (let d = 0; d < 4; d++) {
      const k = ((t - JOY) * 2.6 + d / 4) % 1, ex = x + s * h * 0.075 + s * (6 + k * 38), ey = y - h * 0.86 * 0.8 - 4 - k * 12 + k * k * 46;
      oval(c, ex, ey, 2.6, 3.4, 4100 + i * 10 + d + (s > 0 ? 5 : 0)).fill('#9FD8F2').ink(1);
    }
  });
}

/* ---- the ball: in, the brakes, the glasses, back, back, and through ---- */
function theBall(t, G) {
  const st = G.stop;
  let x, sx = 1, ang;
  if (t < BRAKE) { x = lerp(-120, st, E.out2(seg(t, ROLL, BRAKE))); ang = x / BALL_R; }
  else if (t < BACK) { x = st; ang = st / BALL_R; if (t < BRAKE + 0.14) sx = lerp(0.78, 1, E.out2(seg(t, BRAKE, BRAKE + 0.14))); }
  else if (t < GO) { x = st - E.io(seg(t, BACK, GO - 0.06)) * 260; ang = x / BALL_R; sx = t > GO - 0.12 ? 0.86 : 1; }   /* backing up, out of the picture; the wind-up */
  else if (t < HIT) { x = lerp(st - 260, st + 4, seg(t, GO, HIT)); ang = x / BALL_R; sx = 1.2; }
  else if (t < FLY) { x = st + 4; ang = st / BALL_R; sx = 0.84; }
  else { x = st + 4 + (t - FLY) * 2600; ang = x / BALL_R; }
  return { x, sx, ang };
}
function drawBall(c, t, ta, b) {
  if (t < ROLL || b.x > 760 || b.x < -200) return;
  const y = DY - BALL_R;
  if ((t < BRAKE && t > ROLL) || (t >= GO && t < HIT)) speed(c, b.x - BALL_R, y, t >= GO ? 160 : 90, BALL_R * 1.3, 6, 4000 + Math.floor(ta * 12) % 3, 1, 1);
  if (t >= BRAKE && t < BRAKE + 0.3) { c.save(); puff(c, b.x - BALL_R * 0.9, DY - 6, 16, seg(t, BRAKE, BRAKE + 0.35), 4010, 5); c.restore(); }
  if (t >= GO && t < HIT) smear(c, 3, 0.45, (k) => { c.translate(-(1 - k) * 70, 0); ball(c, b.x, y, BALL_R, b.ang, 4020); });
  c.save(); c.translate(b.x, y + BALL_R); c.scale(b.sx, 1 / b.sx); ball(c, 0, -BALL_R, BALL_R, b.ang, 4020); c.restore();
  specs(c, t, b.x, y);
}
/* the reading glasses: down out of nowhere, a bounce; along the lines; a glint; folded and gone */
function specs(c, t, bx, by) {
  if (t < SPECS || t >= SPECS_OFF + 0.16) return;
  const r = BALL_R, drop = E.out2(seg(t, SPECS, SPECS + 0.12)), bounce = land(t, SPECS + 0.12, 0.25) * 4;
  const scan = t >= READ ? [0, 5, 10, 2, 7, 12][Math.min(5, Math.floor((t - READ) / 0.115))] : 0;
  const off = seg(t, SPECS_OFF, SPECS_OFF + 0.16), fold = 1 - off;
  const gx = bx + r * 0.16, gy = by - r * 0.36 - (1 - drop) * 90 - bounce - off * 30;
  c.save(); c.translate(gx, gy); c.rotate(t >= READ ? -0.16 : 0); c.scale(fold, 1); c.globalAlpha *= 1 - off;
  const L = r * 0.3, D = r * 0.28;
  for (const s of [-1, 1]) {
    const lx = s * r * 0.36;
    /* an eye behind each lens, on the sign: along the lines as it reads */
    if (drop > 0.9) { oval(c, lx, D * 0.42, L * 0.5, L * 0.58, 4506 + s).fill('#FFFFFF').ink(1.4); oval(c, lx + (t >= READ ? (scan / 12 - 0.4) * L * 0.5 : 0.1 * L), D * 0.24, L * 0.22, L * 0.26, 4508 + s).fill('#1A1014'); }
    new Pen(c, 4500 + s).m(lx - L, 0).l(lx + L, 0).q(lx + L, D * 1.1, lx, D * 1.1).q(lx - L, D * 1.1, lx - L, 0).z().fill('rgba(225,242,255,0.35)').ink(3, '#F2C14E');
  }
  new Pen(c, 4503).m(-r * 0.06, 0).q(0, -r * 0.08, r * 0.06, 0).ink(3, '#F2C14E');
  new Pen(c, 4504).m(-r * 0.66, 0).l(-r * 0.9, -r * 0.1).ink(3, '#F2C14E');
  if (t >= 1.9 && t < 2.04) { const k = seg(t, 1.9, 2.04); c.save(); c.globalAlpha *= 1 - k; line(c, r * 0.2, r * 0.26, r * 0.56, -r * 0.02, 3.4, 4505, '#FFFFFF'); c.restore(); }
  c.restore();
}

/* ---- the sign ---- */
const SW = 132, SH = 64;
function board(c, x, y, o) {
  sign(c, x, y, SW, SH, ['SPARE US', ' '], o);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.scale != null) c.scale(o.scale, o.scale);
  text(c, '(please)', 0, SH * 0.2, 15, { font: FONT.hand, weight: 700, col: '#3A3028' });
  c.restore();
}
function holdSign(c, t, G) {
  const p = G.holder, h = KH * p.k, up = E.back(seg(t, 0.02, 0.18));
  board(c, p.x, p.y - h * 1.5, { id: 4200, scale: up, hx: p.x + 2, hy: p.y - h * 0.86 * 0.88, rot: Math.sin(t * 3) * 0.04 });
}
/* knocked up off its stake, and down like a leaf */
function fallingSign(c, t, G) {
  const p = G.holder, h = KH * p.k, y0 = p.y - h * 1.5;
  if (t < FLY) { board(c, p.x + 4, y0 - 6, { id: 4200, rot: 0.1 }); return; }
  const k = seg(t, FLY, SIGN_DOWN), pop = Math.sin(Math.min(1, k * 3) * Math.PI) * 50;
  const x = p.x + 30 * k + Math.sin(t * 8) * 34 * (1 - k), y = lerp(y0, DY - 18, E.in2(k)) - pop * (1 - k);
  board(c, x, y, { id: 4200, rot: Math.sin(t * 8) * 0.55 * (1 - k) + k * 0.05, scale: lerp(1, 0.9, k) });
}

/* ---- the insert: in close on the sign, face up on the maple; the stamp comes down out of the sky, bang, and lifts
   off: REQUEST DENIED in red, across the (please) ---- */
const SX = 320, SY = 214, IW = 360, IH = 172, SR = 0.05, MY = 40;
function insert(c, t) {
  const ta = twos(t), down = seg(t, INS + 0.12, INS + 0.18), lift = seg(t, INS + 0.36, INS + 0.54);
  const hit = shake(t >= INS + 0.18 && t < INS + 0.38 ? (1 - seg(t, INS + 0.18, INS + 0.38)) * 5 : 0);
  c.save(); if (hit) c.translate(Math.sin(ta * 90) * hit, Math.cos(ta * 70) * hit * 0.6);
  boil(0, 0);
  c.fillStyle = COL.maple; c.fillRect(-20, -20, W + 40, H + 40);
  for (let i = 0; i < 9; i++) {
    const y = -10 + i * 62;
    c.save(); c.globalAlpha *= 0.55; line(c, -20, y, W + 20, y + 6, 2, 4400 + i, COL.mapleDk); c.restore();
    c.save(); c.globalAlpha *= 0.35; line(c, -20, y + 22, W + 20, y + 25, 1.2, 4420 + i, COL.mapleLt); line(c, -20, y + 41, W + 20, y + 42, 1, 4440 + i, COL.mapleLt); c.restore();
  }
  const g = c.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H / 2, 460); g.addColorStop(0, 'rgba(255,235,190,0.22)'); g.addColorStop(1, 'rgba(40,14,0,0.5)'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
  c.save(); c.translate(SX + 12, SY + 14); c.rotate(SR); c.fillStyle = 'rgba(40,16,0,0.32)'; c.fillRect(-IW / 2, -IH / 2, IW, IH); c.restore();
  boil(Math.floor(t * 12));
  sign(c, SX, SY, IW, IH, ['SPARE US', ' '], { id: 4200, rot: SR, size: 66 });
  c.save(); c.translate(SX, SY); c.rotate(SR); text(c, '(please)', 0, IH * 0.24, 36, { font: FONT.hand, weight: 700, col: '#3A3028' }); c.restore();
  if (t >= INS + 0.18) {
    c.save(); c.translate(SX, SY); c.rotate(SR); c.translate(6, MY); c.rotate(-0.1);
    c.globalCompositeOperation = 'multiply'; c.globalAlpha *= 0.92;
    new Pen(c, 4310).m(-126, -31).l(126, -31).l(126, 31).l(-126, 31).z().ink(5, '#C42A2A');
    new Pen(c, 4311).m(-118, -23).l(118, -23).l(118, 23).l(-118, 23).z().ink(1.8, '#C42A2A');
    text(c, 'REQUEST DENIED', 0, 2, 37, { font: FONT.cond, weight: 800, col: '#C42A2A' });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.55; c.fillStyle = COL.board;
    for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((rnd(i, 4320, 1) - 0.5) * 240, (rnd(i, 4321, 1) - 0.5) * 56, 1 + rnd(i, 4322, 1) * 3, 0.8 + rnd(i, 4323, 1) * 1.6, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  if (lift < 1 && t >= INS) {
    const mx = SX + 6 - Math.sin(SR) * MY, my = SY + Math.cos(SR) * MY;
    const yy = my - 64 - (1 - E.in2(down)) * 430 - E.in2(lift) * 470, sq = t >= INS + 0.18 && t < INS + 0.26 ? 0.9 : 1;
    c.save(); c.translate(mx, yy + 95); c.scale(1.25 / sq, 1.25 * sq); c.translate(0, -76);
    new Pen(c, 4300).m(-128, 40).l(128, 40).l(118, 64).l(-118, 64).z().fill('#3A3A44').ink(3);
    new Pen(c, 4301).m(-112, 64).l(112, 64).l(112, 76).l(-112, 76).z().fill('#C42A2A').ink(2.4);
    new Pen(c, 4302).m(-26, -40).l(26, -40).l(20, 40).l(-20, 40).z().fill('#7A4A2A').ink(3);
    oval(c, 0, -60, 46, 26, 4303).fill('#8A2E3A').ink(3);
    c.restore();
  }
  c.restore();
}
