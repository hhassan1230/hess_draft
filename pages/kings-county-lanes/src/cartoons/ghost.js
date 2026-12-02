/* ---------- No. 105 · Ghost (the miss pool) · take seven ----------
   Nothing fell, so in the Deck's account the ball went through them. The leave it missed braces: down low, eyes shut,
   Vic holding his cap on. The ball goes into the first of them and through, like a ghost (pale, a sheet, eyeholes and
   an O), every pin it passes wobbling like a reflection in a pond, and out through the pit curtain. One eye opens, then
   the rest; a pat-down; nobody fell. Then the take, straight up, eyes out on stalks, Vic's cap a beat behind him. Rose
   comes down in Sal's arms; their eyes meet; he drops her and they turn their backs (without the two of them, the
   nearest two let go of each other, embarrassed; a pin alone hugs itself). The Sleeper, who slept through all of it,
   wakes: "Did I miss anything?" Every eye goes to him. Card: THE DECK IS HAUNTED.
   The leave is the game's (o.left), all ten on a first ball or from the menu; the ones already down watch over the
   pit's edge, and duck. */
import { W, H, COL, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, pin, ball, bubble, zee, squash, land, antic, stay, PLAY } from './kit.js';
import { DY, EDGE, VIC_H, PIN_H, BALL_R, CAST, spot, deckSet, intertitle } from './sets.js';

const IN = 0.5, OUT = 1.3, OPEN = 1.46, DIP = 1.9, JUMP = 2.02, TOP = 2.2, DOWN = 2.3, LAND = 2.42;
const MEET = 2.86, DROP = 3.06, HUFF = 3.24, TURN = 3.42, WAKE = 3.62, SAY = 3.86, GLARE = 4.1, CARD = 4.9;
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], THETA = -1.15;
/* arms, as pin() takes them: [elbow x, elbow y, hand x, hand y, in front] in h from the shoulder */
const A = (l, r) => ({ l, r: r || l });
const FISTS = A([0.06, 0.08, -0.1, -0.22, true]), CAPHOLD = A([0.13, -0.28, -0.08, -0.55, true]), UP = A([0.14, -0.3, 0.17, -0.62, true]);
const PAT = (p) => A([0.08, 0.1, -0.1, 0.14 + p, true], [0.08, 0.1, -0.1, 0.18 - p, true]);
const STRETCH = A([0.05, -0.33, 0.01, -0.7, true]), FOLD = A([0.05, 0.03, -0.27, -0.07, true], [0.05, 0.06, -0.27, -0.03, true]);
const SELF = A([0.02, 0.1, -0.29, -0.02, true], [0.02, 0.12, -0.29, 0.0, true]), CARRY = A([0.04, 0.08, -0.12, -0.03, true], [0.08, 0.1, 0.11, 0.0, true]);
const LETGO = A([0.14, 0.0, 0.3, -0.1, true]);

export const GHOST = {
  id: 'ghost', no: 105, title: 'Ghost', pool: 'miss', len: 6.3,
  get cues() {
    const P = plan(), q = [[0, 'rumble', 0.5], [0.14, 'gulp'], [IN, 'oooo', 0.9], [1.18, 'flutter', 0.4], [OPEN + 0.04, 'blink'], [1.62, 'pat'], [1.76, 'pat'],
      [JUMP, 'take'], [LAND, 'bonk'], [LAND + 0.06, 'chatter', 0.8], [WAKE, 'blink'], [SAY, 'mumble', 0.7], [GLARE, 'blink'], [CARD, 'sting']];
    if (P.up.includes(1)) q.push([JUMP + 0.1, 'boing'], [LAND + 0.2, 'tap']);
    if (P.pair) q.push([MEET, 'blink'], [DROP, P.pair.feud ? 'whoosh' : 'fwip'], [DROP + 0.14, P.pair.feud ? 'bonk' : 'tap'], [P.pair.feud ? HUFF : TURN, P.pair.feud ? 'fwip' : 'grunt'], [TURN + 0.04, 'grunt']);
    return q.sort((a, b) => a[0] - b[0]);
  },
  draw(c, t) {
    if (t >= CARD) { boil(0, 0); return intertitle(c, t, CARD, 'THE DECK IS HAUNTED.'); }
    const ta = twos(t), P = plan();
    let [zs, zx, zy] = P.cam;
    /* in on the two of them for the hug, and out again for the Sleeper */
    if (P.pair) {
      const a = slot(P.pair.a), b = slot(P.pair.b), mx = P.pair.feud ? a[0] + 14 : (a[0] + b[0]) / 2, k = stay(E.io(seg(t, LAND - 0.1, LAND + 0.25)) - E.io(seg(t, TURN + 0.05, WAKE + 0.05)));
      zs = lerp(zs, Math.max(zs, 1.8), k); zx = lerp(zx, mx, k); zy = lerp(zy, DY - 66, k);
    }
    c.save(); c.translate(W / 2, H / 2); c.scale(zs, zs); c.translate(-zx, -zy);
    boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
    curtain(c, t);
    peekers(c, t, ta, P);
    const S = P.up.map((n) => state(t, ta, n, P)).sort((a, b) => a.y - b.y);
    for (const s of S) if (!s.late) drawPin(c, s);
    for (const s of S) if (s.late) drawPin(c, s);           /* Rose, in Sal's arms, over him */
    theGhost(c, t, ta, P.x0);
    const vic = S.find((s) => s.n === 1); if (vic) flyingCap(c, t, vic);
    sleeperBits(c, t, ta, P, S);
    c.restore();
  },
};

/* ---- who is where ---- */
function plan() {
  const o = PLAY.o, up = o && o.left && o.left.length ? o.left.filter((n) => n >= 1 && n <= 10) : ALL.slice();
  const down = ALL.filter((n) => !up.includes(n)), awake = up.filter((n) => n !== 8);
  let pair = null, solo = null;
  if (up.includes(7) && up.includes(10)) pair = { a: 7, b: 10, feud: true };
  else if (awake.length >= 2) {
    let best = null;
    for (let i = 0; i < awake.length; i++) for (let j = i + 1; j < awake.length; j++) {
      const p = slot(awake[i]), q = slot(awake[j]), d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (!best || d < best.d) best = p[0] <= q[0] ? { a: awake[i], b: awake[j], d } : { a: awake[j], b: awake[i], d };
    }
    pair = { a: best.a, b: best.b, feud: false };
  } else if (awake.length === 1) solo = awake[0];
  const rank = {}; up.slice().sort((a, b) => slot(a)[0] - slot(b)[0]).forEach((n, i) => { rank[n] = i; });
  const x0 = Math.min(...up.map((n) => slot(n)[0] - 0.2 * hOf(n))) - BALL_R * 0.6;
  /* the ones down, over the pit's edge: two ranks, a crowd */
  const m = down.length, gap = m > 1 ? Math.min(26, 96 / (m - 1)) : 0, px0 = 528 - gap * (m - 1) / 2;
  const pit = down.map((n, i) => { const back = i % 2 === 1, h = (n === 1 ? VIC_H : PIN_H) * (back ? 0.72 : 0.8); return { n, x: px0 + i * gap, y: DY - 42 + 0.8 * h - (back ? 8 : 0), h, back }; });
  /* the shot: the leave, and the pit when anybody is in it; closer for a small leave */
  const xs = up.map((n) => slot(n)[0]), xmin = Math.min(...xs) - 95, xmax = down.length ? 600 : Math.max(...xs) + 70;
  const zs = clamp(600 / (xmax - xmin), 1.3, 1.9), cam = [zs, (xmin + xmax) / 2, 262];
  return { up, down, pair, solo, rank, x0, pit, cam };
}
/* this one's deck: the ten in a staggered line by number, odd in front, even a step behind, so every face reads (the
   ball comes in from the left, so Vic first) */
const slot = (n) => (n % 2 ? [160 + (n - 1) * 34, DY + 8, 1] : [160 + (n - 1) * 34, DY - 16, 0.93]);
const hOf = (n) => (n === 1 ? VIC_H : PIN_H) * slot(n)[2];
function base(n) {
  if (n === 1) return { id: 1, cap: true, brows: 'flat', mouth: 'flat' };
  const r = CAST.find((q) => q[0] === n); return Object.assign({ id: n }, r[3], { look: [0, 0] });
}
/* the ghost's path: in fast along the deck, then a float that gathers speed, up and away into the curtain */
function ghostX(t, x0) {
  if (t < IN) return lerp(-110, x0, t / IN);
  const k = seg(t, IN, OUT); return lerp(x0, 560, 0.45 * k + 0.55 * k * k);
}
function crossAt(x, x0) { for (let t = 0; t <= OUT; t += 0.01) if (ghostX(t, x0) >= x) return t; return 99; }
/* where the Sleeper is, and his head: on the deck, or standing up in the pit to talk */
function sleeperAt(t, P) {
  if (P.up.includes(8)) { const [x, y, k] = slot(8), h = PIN_H * k, st = t >= WAKE ? antic(t, WAKE + 0.04, SAY + 0.15) : 0; return { x, y, head: y - h * (1 + 0.12 * st), h }; }
  const p = P.pit.find((q) => q.n === 8); if (!p) return null;
  const rise = t >= WAKE ? E.out2(seg(t, WAKE, WAKE + 0.25)) * 0.42 * p.h : 0;
  return { x: p.x, y: p.y - rise, head: p.y - rise - p.h, h: p.h };
}

/* ---- the deck's pins, as one state each: then drawn far to near ---- */
function state(t, ta, n, P) {
  const [x0, y0, k] = slot(n), h = hOf(n), o = base(n), rank = P.rank[n];
  let x = x0, y = y0, sx = 1, sy = 1, rot = 0, late = false;
  const sleeper = n === 8, open = OPEN + rank * 0.06, tc = crossAt(x0, P.x0);
  o.cap = n === 1 && !(t >= JUMP && t < LAND + 0.2);
  if (!sleeper) {
    if (t < open) {
      /* the brace: down low, eyes screwed shut, fists to the chin; Vic holds his cap on */
      const b = E.out2(seg(t, 0.12, 0.36));
      [sx, sy] = squash(0.42 * b);
      o.open = b > 0.4 ? 0 : 1; o.brows = 'worried'; o.mouth = b > 0.4 ? 'grit' : 'o'; o.look = [-0.8, 0];
      if (b > 0.2) o.arms = n === 1 ? CAPHOLD : FISTS;
    } else if (t < DIP) {
      /* eyes open, one by one; down at themselves, a pat-down; then round at each other */
      const u = E.out2(seg(t, open, open + 0.12));
      [sx, sy] = squash(0.42 * (1 - u));
      o.brows = 'up'; o.mouth = 'flat';
      o.look = t < 1.8 ? [0, 0.85] : [rank % 2 ? 0.9 : -0.9, -0.1];
      if (t < 1.84) o.arms = PAT(Math.abs(Math.sin((t - open) * 22)) * 0.05);
    } else if (t < LAND) {
      /* the take: a dip, then straight up, eyes out on stalks */
      o.brows = 'up'; o.mouth = 'o';
      if (t < JUMP) [sx, sy] = squash(0.35 * antic(t, DIP, JUMP + 0.02));
      else {
        const J = 58 * k; y -= J * (E.out2(seg(t, JUMP, TOP)) - E.in2(seg(t, DOWN, LAND)));
        [sx, sy] = squash(-0.45 * (1 - seg(t, JUMP, TOP)) - 0.2 * seg(t, DOWN, LAND));
        o.take = antic(t, JUMP, LAND); o.arms = UP;
      }
    } else {
      /* down again, and shaking, teeth going */
      const l = land(t, LAND, 0.34); [sx, sy] = squash(0.55 * l);
      o.brows = 'up'; o.mouth = 'grit'; o.look = [rnd(n, 31, 1) - 0.5, -0.1]; o.arms = FISTS;
      if (t < TURN) x += (rnd(n, Math.floor(t * 24), 7) - 0.5) * 2.6;
    }
  } else {
    /* the Sleeper: through all of it, asleep */
    o.open = 0; o.mouth = 'o'; o.brows = 'flat'; o.look = [0, 0];
    if (t >= WAKE) {
      o.open = seg(t, WAKE, WAKE + 0.1); o.look = [0.2, -0.3];
      const st = antic(t, WAKE + 0.04, SAY + 0.15); [sx, sy] = squash(-0.4 * st);
      if (st > 0.08) o.arms = STRETCH;
      o.mouth = t < SAY ? 'o' : t < SAY + 0.75 ? (Math.floor(t * 9) % 2 ? 'open' : 'flat') : 'smile';
    }
  }
  /* the ghost goes through: a wobble, like a reflection in a pond */
  const j = land(t, tc, 0.45); if (j) { sx *= 1 + 0.16 * j; sy *= 1 - 0.16 * j; rot += 0.08 * j; }
  /* the hug */
  const pr = P.pair;
  if (pr && (n === pr.a || n === pr.b) && t >= JUMP) {
    if (pr.feud) ({ x, y, sx, sy, rot, late } = feud(t, ta, n, o, x, y, sx, sy, rot, h));
    else ({ x, y, sx, sy, rot } = hug(t, n, o, pr, x, y, sx, sy, rot, h));
  }
  if (n === P.solo && t >= LAND && t < GLARE) { o.arms = SELF; x += (rnd(n, Math.floor(t * 24), 9) - 0.5) * 2; }
  /* and the look, once he has said it */
  if (t >= GLARE && !sleeper) {
    const z = sleeperAt(t, P); if (z) { o.look = [clamp((z.x - x) / 40, -1, 1) * 0.9, z.head + 40 < y - 0.8 * h ? -0.4 : 0.2]; }
    o.brows = 'flat'; o.mouth = 'flat'; o.open = 0.62; o.take = 0;
  }
  return { n, x, y, h, sx, sy, rot, late, o };
}
function drawPin(c, s) { pin(c, s.x, s.y, s.h, Object.assign(s.o, { sx: s.sx, sy: s.sy, rot: s.rot })); }

/* Sal and Rose: she comes down in his arms; their eyes meet; he drops her; backs */
function feud(t, ta, n, o, x, y, sx, sy, rot, h) {
  const sal = slot(7), hs = hOf(7), hr = hOf(10), late = n === 10 && t < DROP + 0.16;
  /* where she lies in his arms, from where he stands */
  const up = [Math.sin(THETA), -Math.cos(THETA)], cx = sal[0] - 0.02 * hs, cy = sal[1] - 0.42 * hs, fx = cx - up[0] * hr / 2, fy = cy - up[1] * hr / 2;
  const shake = t < MEET ? (rnd(7, Math.floor(t * 24), 11) - 0.5) * 2.4 : 0;
  if (n === 7) {
    if (t >= LAND && t < DROP) { o.arms = CARRY; o.look = t < MEET ? [0.3, -0.1] : [-0.6, 0.5]; o.brows = t < MEET + 0.1 ? 'up' : 'angry'; o.mouth = t < MEET ? 'grit' : 'flat'; x = sal[0] + shake; }
    else if (t >= DROP && t < TURN) { o.arms = LETGO; o.look = [-0.6, 0.6]; o.brows = 'angry'; o.mouth = 'flat'; x = sal[0]; }
    else if (t >= TURN) { o.arms = FOLD; o.look = [-1, -0.2]; o.brows = 'angry'; o.mouth = 'flat'; rot = -0.04; x = sal[0]; }
    return { x, y, sx, sy, rot, late };
  }
  /* Rose: the leap, the ride, the drop, the landing, her back to him */
  const [rx, ry] = slot(10), floorX = sal[0] + 0.36 * hs, floorY = sal[1] - 3;
  if (t < LAND) {
    const k = E.io(seg(t, JUMP, LAND));
    x = lerp(rx, fx, k); y = lerp(ry, fy, k) - Math.sin(k * Math.PI) * 92; rot = THETA * k;
    o.take = antic(t, JUMP, LAND) * 0.8; o.arms = UP;
  } else if (t < DROP) {
    x = fx + shake; y = fy; rot = THETA; sx = 1; sy = 1; o.take = 0;
    o.arms = FISTS; o.look = t < MEET ? [0.5, -0.4] : [1, -0.1]; o.brows = t < MEET + 0.1 ? 'up' : 'angry'; o.mouth = t < MEET ? 'grit' : 'frown';
  } else if (t < DROP + 0.14) {
    const k = E.in2(seg(t, DROP, DROP + 0.14)); x = lerp(fx, floorX, k); y = lerp(fy, floorY, k); rot = THETA * (1 - k);
    o.arms = UP; o.brows = 'up'; o.mouth = 'o'; o.take = 0.3; [sx, sy] = squash(-0.3);
  } else if (t < HUFF) {
    x = floorX; y = floorY; rot = 0; [sx, sy] = squash(0.6 * land(t, DROP + 0.14, 0.3));
    o.brows = 'angry'; o.mouth = 'flat'; o.take = 0; o.look = [-0.6, 0]; o.arms = null;
  } else {
    /* back to her own place, in a huff, and her back to him */
    const k = E.io(seg(t, HUFF, HUFF + 0.16)); x = lerp(floorX, rx, k); y = lerp(floorY, ry, k) - Math.sin(k * Math.PI) * 10;
    o.brows = 'angry'; o.mouth = 'flat'; o.take = 0; o.arms = FOLD; o.look = [1, -0.2]; rot = 0.04;
    if (k > 0 && k < 1) [sx, sy] = squash(-0.2);
  }
  return { x, y, sx, sy, rot, late };
}
/* any other two: together in the air, holding on; they notice; apart, quickly, and not looking */
function hug(t, n, o, pr, x, y, sx, sy, rot, h) {
  const A0 = slot(pr.a), B0 = slot(pr.b), mx = (A0[0] + B0[0]) / 2, my = (A0[1] + B0[1]) / 2, left = n === pr.a, s = left ? 1 : -1;
  const [hx, hy] = left ? A0 : B0, tx = mx - s * 0.23 * h, ty = my;
  if (t < LAND) { const k = E.io(seg(t, JUMP, LAND)); x = lerp(hx, tx, k); y = lerp(hy, ty, k) - Math.sin(k * Math.PI) * 50; }
  else if (t < DROP) {
    x = tx + (t < MEET ? (rnd(n, Math.floor(t * 24), 13) - 0.5) * 2.4 : 0); y = ty; rot = s * 0.12;
    o.arms = left ? { r: [0.15, 0.0, 0.25, -0.07, true], l: [0.1, 0.06, 0.08, -0.04, false] } : { l: [0.15, 0.0, 0.25, -0.07, true], r: [0.1, 0.06, 0.08, -0.04, false] };
    o.look = [s * 0.8, 0]; o.brows = t < MEET + 0.1 ? 'up' : 'flat'; o.mouth = t < MEET ? 'grit' : 'gulp';
  } else {
    const k = E.out3(seg(t, DROP, DROP + 0.12)); x = lerp(tx, hx, k); y = lerp(ty, hy, k); rot = s * 0.12 * (1 - k);
    o.look = [-s * 0.9, 0.2]; o.brows = 'flat'; o.mouth = 'flat'; o.arms = null; if (k < 1) [sx, sy] = squash(-0.25);
  }
  return { x, y, sx, sy, rot };
}

/* ---- the ghost ---- */
function theGhost(c, t, ta, x0) {
  if (t >= OUT) return;
  const r = BALL_R, x = ghostX(t, x0), g = seg(t, IN - 0.03, IN + 0.1);
  const rise = E.out2(seg(t, IN, IN + 0.35)) * 46, out = seg(x, 455, 560);
  const y = DY - r - rise + Math.sin(ta * 8) * 5 * g - out * 80, s = 1 - out * 0.45;
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= 1 - seg(t, OUT - 0.14, OUT);
  if (t < IN) { c.save(); c.translate(-r * 1.2, 0); for (let i = 0; i < 5; i++) { const yy = (rnd(i, 10530, 1) - 0.5) * r * 1.3; new Pen(c, 10531 + i).m(-8, yy).l(-60 - rnd(i, 10532, 1) * 40, yy).ink(2.2); } c.restore(); }
  c.save(); c.globalAlpha *= 1 - 0.6 * g; ball(c, 0, 0, r, t < IN ? x / r : x0 / r, 10510); c.restore();
  if (g > 0) sheet(c, r, ta, g);
  c.restore();
}
function sheet(c, r, ta, g) {
  const R = r * 1.14, L = R * 2.3;
  c.save(); c.globalAlpha *= 0.8 * g;
  c.beginPath(); c.arc(0, 0, R, 0.75, -Math.PI * 0.96, true);
  for (let i = 1; i <= 6; i++) { const k = i / 6; c.lineTo(-R * 0.95 - k * L, -R * 0.3 + k * R * 0.55 + Math.sin(ta * 11 + k * 5) * 6 * k); }
  for (let i = 6; i >= 0; i--) { const k = i / 6; c.lineTo(-R * 0.55 - k * L * 0.95, R * 0.72 - k * R * 0.08 + Math.sin(ta * 11 + k * 5 + 1.4) * 7 * k + (i % 2 ? 6 : -3)); }
  c.closePath(); c.fillStyle = '#EEF6FF'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(26,20,16,0.6)'; c.lineJoin = 'round'; c.stroke();
  c.restore();
  c.save(); c.globalAlpha *= g;
  for (const s of [-1, 1]) oval(c, R * 0.24 + s * R * 0.25, -R * 0.2, R * 0.12, R * 0.19, 10520 + s).fill('#1A1014');
  oval(c, R * 0.26, R * 0.3, R * 0.13 * (1 + 0.25 * Math.sin(ta * 6)), R * 0.17, 10523).fill('#1A1014');
  c.restore();
}
/* where it went: the curtain billows */
function curtain(c, t) {
  const k = seg(t, 1.16, 1.75); if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha *= (1 - k) * 0.8;
  for (let i = -2; i <= 2; i++) { const x = 545 + i * 16 * (1 + k * 1.2), w = Math.sin(k * Math.PI * 3 + i) * 12 * (1 - k); new Pen(c, 10600 + i).m(x, 96).q(x + w, 190, x - w * 0.5, DY - 12).ink(5, 'rgba(150,110,160,0.9)'); }
  c.restore();
}
/* Vic's cap: it goes up with him, stays up a beat, and comes down where his head was */
function flyingCap(c, t, s) {
  if (t < JUMP || t >= LAND + 0.2) return;
  const lift = 46 * antic(t, JUMP + 0.02, LAND + 0.2);
  capAt(c, s.x, s.y - s.h * s.sy - lift, s.h, 0.35 * antic(t, JUMP, LAND + 0.2));
}
function capAt(c, x, y, h, rot) {
  const lw = Math.max(1.4, h * 0.022);
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 10571).m(-0.15 * h, 0.06 * h).b(-0.16 * h, -0.06 * h, 0.12 * h, -0.09 * h, 0.16 * h, 0.02 * h).b(0.13 * h, 0.06 * h, -0.05 * h, 0.08 * h, -0.15 * h, 0.06 * h).z().fill(COL.cap).ink(lw);
  new Pen(c, 10572).m(-0.17 * h, 0.06 * h).b(-0.12 * h, 0.115 * h, 0.06 * h, 0.11 * h, 0.12 * h, 0.05 * h).b(0.04 * h, 0.075 * h, -0.08 * h, 0.08 * h, -0.17 * h, 0.06 * h).z().fill(COL.capDk).ink(lw * 0.9);
  c.fillStyle = COL.ember; c.beginPath(); c.arc(0.02 * h, -0.015 * h, 0.018 * h, 0, Math.PI * 2); c.fill();
  c.restore();
}

/* ---- the ones already down, over the pit's edge ---- */
function peekers(c, t, ta, P) {
  if (!P.pit.length) return;
  const z = sleeperAt(t, P);
  c.save(); c.beginPath(); c.rect(EDGE + 4, -300, 700, DY - 16 + 300); c.clip();
  for (const p of P.pit.slice().sort((a, b) => (b.back ? 1 : 0) - (a.back ? 1 : 0))) {
    const o = base(p.n); let y = p.y, sy = 1, arms = null;
    const sleeper = p.n === 8;
    o.look = [-0.9, 0.1]; o.brows = 'worried'; o.mouth = 'o';
    if (!sleeper) {
      const duck = Math.max(seg(t, 1.0, 1.1) - seg(t, 1.5, 1.72), seg(t, LAND, LAND + 0.08) - seg(t, 2.95, 3.25));
      y += duck * 0.42 * p.h;
      if (t >= JUMP && t < LAND) { y -= antic(t, JUMP, LAND) * 0.36 * p.h; o.take = antic(t, JUMP, LAND); }
      if (t >= GLARE && z) { o.look = [clamp((z.x - p.x) / 30, -1, 1) * 0.9, -0.3]; o.brows = 'flat'; o.mouth = 'flat'; o.open = 0.62; }
    } else {
      o.open = 0; o.mouth = 'o'; o.brows = 'flat'; o.look = [0, 0];
      if (t >= WAKE) {
        y = z.y; o.open = seg(t, WAKE, WAKE + 0.1); o.look = [-0.3, -0.3];
        const st = antic(t, WAKE + 0.1, SAY + 0.2); sy = 1 + 0.12 * st; if (st > 0.08) arms = STRETCH;
        o.mouth = t < SAY ? 'o' : t < SAY + 0.75 ? (Math.floor(t * 9) % 2 ? 'open' : 'flat') : 'smile';
      }
    }
    pin(c, p.x, y, p.h, Object.assign(o, { sy, arms }));
  }
  c.restore();
}
/* his zees, and his line */
function sleeperBits(c, t, ta, P) {
  const z = sleeperAt(t, P); if (!z) return;
  if (t < WAKE) for (let k = 0; k < 2; k++) { const ph = (t * 0.7 + k * 0.5) % 1; zee(c, z.x + 12 + ph * 20, z.head - 8 - ph * 34, 13 + ph * 8, Math.sin(ph * Math.PI), 10580 + k); }
  if (t >= SAY && t < SAY + 0.9) {
    const bx = clamp(z.x - 20, 230, 470);
    bubble(c, bx, z.head - 52, 'Did I miss anything?', z.x + 4, z.head + 0.26 * z.h, 21, 10590, false, seg(t, SAY, SAY + 0.12));
  }
}
