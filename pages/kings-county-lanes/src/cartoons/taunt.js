/* ---------- No. 115 · Taunt (the nine pool) · take seven ----------
   The one the ball left opens an eye among nine on the floor. Left, right: the last one standing, and a slow grin.
   It fills up with air, thumbs to its temples, and gives us the raspberry. Then it sprouts legs for a victory dance,
   a spin and all, while the floor glares. A shadow grows round its feet; it doesn't look up. CLANK: the Machine's
   table takes it mid-wiggle, legs still going, and under it the sweep rakes the nine into the pit in one pass. The
   table sets it back down on a clean, empty deck, and its legs run down like a toy's. Nobody. It looks down the lane,
   at us, and gulps. Card: THE NEXT BALL / HEARD ALL OF THAT.
   The one left is the game's (o.left[0]); from the menu, Rose. */
import { W, H, COL, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, curve, pin, star, squash, land, antic, smear, stay, PLAY } from './kit.js';
import { DY, EDGE, VIC_H, CAST, deckSet, intertitle } from './sets.js';

const X = 318, PH = 118, LEGS = 0.16;
const LOOK = 0.25, GRIN = 0.98, FILL = 1.16, BLOW = 1.36, DANCE = 2.04, SPIN = 2.42, SHADOW = 2.6, DROP = 2.94, GRAB = 3.06;
const LIFT = 3.16, BAR = 3.3, RAKE = 3.42, PIT = 3.82, LOWER = 3.92, SET = 4.16, FREE = 4.2, STILL = 4.5, AT_US = 4.78, GULP = 4.98, CARD = 5.3;
const TABLE_Y = DY - PH * (1 + LEGS) - 8;          /* the table's underside when it is down: just over its head */
/* the nine on the floor: [centre x, centre y, angle (minus: head to the left), size] */
const FLOOR = [[120, DY - 12, 1.45, 0.9], [196, DY - 12, -1.5, 0.9], [270, DY - 12, 1.55, 0.9], [372, DY - 12, -1.45, 0.9], [418, DY - 12, 1.5, 0.9],
  [160, DY + 6, -1.5, 1], [230, DY + 6, 1.48, 1], [408, DY + 6, -1.52, 1], [446, DY + 6, 1.5, 1]];
const STARRED = [5, 3];

export const TAUNT = {
  id: 'taunt', no: 115, title: 'Taunt', pool: 'nine', len: 6.8,
  cues: [[0.05, 'groan', 0.6], [LOOK + 0.06, 'blink'], [0.5, 'blink'], [0.74, 'blink'], [GRIN + 0.04, 'tink'], [FILL, 'sniff'], [BLOW, 'raspberry', 0.65],
    [DANCE - 0.04, 'pop'], [DANCE + 0.08, 'nyah'], [SPIN, 'fwip'], [2.62, 'nyah'], [DROP, 'whoosh'], [GRAB, 'clank'], [GRAB + 0.04, 'take'], [LIFT, 'winch', 0.3],
    [BAR, 'clank'], [RAKE, 'slide', 0.4], [3.64, 'bonk'], [3.72, 'bonk'], [3.8, 'bonk'], [LOWER, 'winch', 0.25], [SET, 'clank'], [FREE, 'ratchet', 0.3],
    [4.56, 'blink'], [4.68, 'blink'], [GULP, 'gulp'], [CARD, 'bong']],
  draw(c, t) {
    if (t >= CARD) { boil(0, 0); return intertitle(c, t, CARD, ['THE NEXT BALL', 'HEARD ALL OF THAT.']); }
    const ta = twos(t), n = survivor();
    /* the shot: the deck; at the end, slowly in on its face */
    const push = stay(E.io(seg(t, AT_US - 0.1, CARD))), zs = lerp(1.42, 1.9, push), zx = lerp(310, X, push), zy = lerp(246, DY - PH * 0.95, push);
    c.save(); c.translate(W / 2, H / 2); c.scale(zs, zs); c.translate(-zx, -zy);
    boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
    const floor = FLOOR.map((f, i) => [f, i, floorOne(t, f)]);
    for (const [f, i, s] of floor) if (f[3] < 1) floorPin(c, t, ta, f, i, s, n);
    survivorPin(c, t, ta, n);
    for (const [f, i, s] of floor) if (f[3] >= 1) floorPin(c, t, ta, f, i, s, n);
    shadow(c, t);
    sweepBar(c, t);
    table(c, t);
    c.restore();
  },
};

const survivor = () => { const o = PLAY.o, l = o && o.left && o.left.length ? o.left[0] : 10; return l >= 1 && l <= 10 ? l : 10; };
/* the floor: everyone but the one standing, in order */
const others = (n) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((q) => q !== n);
function look(n) {
  if (n === 1) return { id: 1, cap: true, brows: 'flat', mouth: 'flat' };
  const r = CAST.find((q) => q[0] === n); return Object.assign({ id: n }, r[3], { look: [0, 0] });
}

/* ---- the one standing ---- */
const lift = (t) => (t < LIFT ? 0 : t < LOWER ? E.out2(seg(t, LIFT, LIFT + 0.3)) * 112 : (1 - E.io(seg(t, LOWER, SET))) * 112);
const legsOf = (t) => (t < DANCE - 0.08 ? 0 : LEGS * Math.min(1, E.back(seg(t, DANCE - 0.08, DANCE + 0.04))));
/* its legs: going, going, and then running down like a toy's */
const phase = (t) => (t < FREE ? t * 15 : FREE * 15 + 15 * (Math.min(t - FREE, 0.3) - Math.min(t - FREE, 0.3) ** 2 / 0.6));
function survivorPin(c, t, ta, n) {
  const o = look(n), h = n === 1 ? VIC_H * 0.92 : PH;
  let x = X, y = DY, sx = 1, sy = 1, rot = 0, jit = 0;
  o.legs = legsOf(t);
  if (t < GRIN) {
    /* still braced from the hit; an eye; left; right */
    o.open = t < LOOK ? 0 : seg(t, LOOK, LOOK + 0.12); o.brows = 'flat'; o.mouth = 'flat';
    o.look = t < 0.5 ? [0, 0] : t < 0.74 ? [-1, 0.4] : [1, 0.4];
    o.arms = { l: [0.04, 0.08, 0.02, 0.2, true], r: [0.04, 0.08, 0.02, 0.2, true] };
  } else if (t < BLOW) {
    /* the grin comes up; it fills up with air, thumbs to the temples */
    o.look = [0, 0]; o.brows = 'angry'; o.mouth = t < GRIN + 0.08 ? 'flat' : 'smile';
    const f = E.io(seg(t, FILL, BLOW)); [sx, sy] = squash(-0.32 * f); sx *= 1 + 0.1 * f;
    o.arms = f > 0.3 ? { l: [0.1, -0.28, -0.02, -0.4, true], r: [0.1, -0.28, -0.02, -0.4, true] } : { l: [0.04, 0.08, 0.02, 0.2, true], r: [0.04, 0.08, 0.02, 0.2, true] };
  } else if (t < DANCE) {
    /* the raspberry: the whole face buzzing, going down like a balloon */
    o.look = [0, 0]; o.mouth = 'flat'; o.brows = 'up'; o.open = 0.4;
    o.arms = { l: [0.1, -0.28, -0.02, -0.4, true], r: [0.1, -0.28, -0.02, -0.4, true] };
    jit = t < DANCE - 0.06 ? (rnd(Math.floor(t * 24), 6100, 1) - 0.5) * 3 : 0;
    const k = seg(t, BLOW, DANCE); sy = lerp(1.1, 0.96, k); sx = lerp(1.04, 1.02, k);
  } else {
    /* the dance, and then the ride: legs going the whole time */
    o.run = phase(t); o.brows = 'up'; o.mouth = 'open'; o.open = 0.12; o.look = [0, 0];
    const a = Math.sin(t * 9);
    o.arms = { l: [0.1, -0.2, 0.16 + a * 0.06, -0.52, true], r: [0.1, -0.2, 0.16 - a * 0.06, -0.52, true] };
    if (t < GRAB) { rot = a * 0.18; y -= Math.abs(Math.sin(t * 9)) * 8; }
    if (t >= SPIN && t < SPIN + 0.18) sx = Math.cos(seg(t, SPIN, SPIN + 0.18) * Math.PI * 2);
    if (t >= GRAB && t < LIFT + 0.08) { o.open = 1; o.mouth = 'o'; o.look = [0, -1]; o.take = 0.45 * antic(t, GRAB, LIFT + 0.08); rot = 0; }
    if (t >= LIFT + 0.08 && t < FREE) { o.open = 0.12; o.mouth = 'open'; rot = a * 0.08; }
    y -= lift(t);
    if (t >= FREE) {
      /* down, and running down: the arms come down with it; nobody; then us */
      const run = 1 - seg(t, FREE, STILL); rot = a * 0.08 * run;
      o.arms = run > 0.3 ? o.arms : { l: [0.04, 0.08, 0.02, 0.2, true], r: [0.04, 0.08, 0.02, 0.2, true] };
      o.mouth = 'flat'; o.open = 1; o.brows = 'up';
      o.look = t < 4.56 ? [0, 0] : t < 4.68 ? [-1, 0.3] : t < AT_US ? [1, 0.3] : [0, 0.1];
      if (t >= AT_US) { o.brows = 'worried'; o.mouth = t < GULP ? 'flat' : t < GULP + 0.2 ? 'gulp' : 'frown'; o.take = 0.14 * seg(t, AT_US, AT_US + 0.25); }
      if (t >= GULP && t < GULP + 0.2) [sx, sy] = squash(0.15 * antic(t, GULP, GULP + 0.2));
      const l = land(t, SET, 0.3); if (l) { const [a2, b2] = squash(0.4 * l); sx *= a2; sy *= b2; }
    }
  }
  /* the spin's smear */
  if (t >= SPIN && t < SPIN + 0.18) smear(c, 2, 0.35, (k) => pin(c, x + (1 - k) * 16, y, h, Object.assign({}, o, { sx: Math.cos(seg(t - 0.03 * (1 - k), SPIN, SPIN + 0.18) * Math.PI * 2), sy, rot })));
  pin(c, x + jit, y, h, Object.assign(o, { sx, sy, rot }));
  const legs = o.legs * h;
  /* the tongue, the spray, the buzz */
  if (t >= BLOW && t < DANCE - 0.04) {
    const my = y - legs - h * 0.697 * sy, mx = x + jit;
    new Pen(c, 6110).m(mx - 9, my - 1).q(mx - 11, my + 22, mx, my + 24).q(mx + 11, my + 22, mx + 9, my - 1).z().fill(COL.tongue).ink(1.8);
    line(c, mx, my + 4, mx, my + 15, 1.2, 6111, '#8A2E3A');
    for (let i = 0; i < 6; i++) {
      const k = ((t - BLOW) * 3 + i / 6) % 1, s = i % 2 ? 1 : -1, ex = mx + s * (12 + k * 70) * (0.7 + rnd(i, 6120, 1) * 0.6), ey = my + 6 - k * 22 + k * k * 34 + (i % 3) * 4;
      oval(c, ex, ey, 2.2, 2.8, 6130 + i).fill('#DDF2FA').ink(0.9);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) curve(c, mx + s * (24 + i * 9), my - 8, mx + s * (30 + i * 9), my + 4, mx + s * (24 + i * 9), my + 16, 1.6, 6140 + i + (s > 0 ? 5 : 0));
    /* the fingers, waggling at the temples */
    for (const s of [-1, 1]) {
      const hx = x + jit + s * (0.17 - 0.02) * h * sx, hy = y - legs + (-0.43 - 0.4) * h * sy;
      for (let f = 0; f < 3; f++) { const a = -Math.PI / 2 + s * (0.35 + f * 0.35) + Math.sin(ta * 30 + f) * 0.18; line(c, hx + s * 4, hy - 2, hx + s * 4 + Math.cos(a) * 14, hy - 2 + Math.sin(a) * 14, 2.2, 6150 + f + (s > 0 ? 3 : 0)); }
    }
  }
  /* the sweat, at the end */
  if (t >= GULP - 0.1) {
    const k = seg(t, GULP - 0.1, CARD), dx = x + 0.2 * h, dy = y - legs - h * 0.95 + k * 30;
    new Pen(c, 6160).m(dx, dy - 7).q(dx + 6, dy + 2, dx, dy + 6).q(dx - 6, dy + 2, dx, dy - 7).z().fill('#BFE6F7').ink(1.4);
  }
}
/* the shadow growing round its feet, which it doesn't notice */
function shadow(c, t) {
  if (t < SHADOW || t >= GRAB + 0.1) return;
  const k = E.out2(seg(t, SHADOW, DROP + 0.06));
  c.save(); c.globalAlpha *= 0.55 * k; c.fillStyle = '#120812'; c.beginPath(); c.ellipse(X, DY + 4, 30 + 170 * k, 8 + 16 * k, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

/* ---- the nine on the floor ---- */
/* where the sweep has pushed one, and whether it has gone over the edge */
function floorOne(t, f) {
  const [cx, cy, ang, k] = f, half = 0.5 * PH * k, bx = barX(t);
  let x = cx, y = cy, gone = 0;
  if (t >= RAKE) { const push = Math.max(0, bx + 14 - (cx - half)); x = cx + push; }
  if (x - half * 0.6 > EDGE) { gone = x - half * 0.6 - EDGE; y = cy + gone * gone * 0.05; }
  return { x, y, gone, pushed: t >= RAKE && x > cx + 1 };
}
function floorPin(c, t, ta, f, i, s, n) {
  if (s.gone > 120) return;
  const [, , ang, k] = f, who = others(n)[i], o = look(who), h = (who === 1 ? VIC_H * 0.92 : PH) * k;
  /* the axis: centre to feet */
  const ux = Math.sin(ang), uy = -Math.cos(ang), fx = s.x - ux * h / 2, fy = s.y - uy * h / 2;
  o.open = 0.7; o.brows = 'worried'; o.mouth = 'frown';
  /* the dance: they glare at it (the look turned into the pin's own frame) */
  if (t >= DANCE && t < GRAB) {
    const dx = X - s.x, dy = DY - 70 - s.y, d = Math.hypot(dx, dy) || 1, lx = (dx * Math.cos(-ang) - dy * Math.sin(-ang)) / d, ly = (dx * Math.sin(-ang) + dy * Math.cos(-ang)) / d;
    o.look = [lx, ly]; o.brows = 'angry'; o.mouth = 'flat'; o.open = 0.8;
  }
  if (t >= GRAB && t < RAKE) { o.open = 1; o.brows = 'up'; o.mouth = 'o'; }
  if (s.pushed) { o.open = 1; o.brows = 'up'; o.mouth = 'o'; o.take = 0.3; }
  if (s.gone > 0) { c.save(); c.beginPath(); c.rect(-300, -300, W + 600, DY - 18 + 300); c.rect(-300, -300, EDGE + 300, H + 600); c.clip(); }
  pin(c, fx, fy, h, Object.assign(o, { rot: ang + (s.gone ? s.gone * 0.01 : 0) }));
  if (s.gone > 0) c.restore();
  /* stars round the two that got it worst */
  if (STARRED.includes(i) && t < RAKE && !s.gone) {
    const hx = fx + ux * h * 0.95, hy = fy + uy * h * 0.95 - 14;
    for (let j = 0; j < 3; j++) { const a = ta * 4 + j * 2.09; star(c, hx + Math.cos(a) * 16, hy + Math.sin(a) * 5, 5, a, 6170 + i * 4 + j, '#F2C14E'); }
  }
}

/* ---- the Machine: the sweep and the table ---- */
const barX = (t) => (t < RAKE ? 92 : lerp(92, 560, E.io(seg(t, RAKE, PIT))));
function sweepBar(c, t) {
  if (t < BAR - 0.02 || t > PIT + 0.3) return;
  const down = E.in2(seg(t, BAR - 0.02, RAKE)), x = barX(t), y = lerp(40, DY + 4, down), yy = y - seg(t, PIT, PIT + 0.3) * 300;
  line(c, x + 6, -160, x + 6, yy - 80, 5, 6190, '#5E6470');
  new Pen(c, 6191).m(x - 8, yy - 84).l(x + 16, yy - 84).l(x + 16, yy).l(x - 8, yy).z().fill('#2A2730').ink(2.6);
  c.fillStyle = COL.honey; c.fillRect(x - 8, yy - 84, 24, 7);
}
/* the table: down out of the dark, fast; a clamp over its head; up with it; down again; and away */
function table(c, t) {
  if (t < DROP - 0.02 || t > SET + 0.45) return;
  const down = E.in3(seg(t, DROP, GRAB - 0.04)), bump = t >= GRAB - 0.04 && t < GRAB + 0.1 ? Math.sin(seg(t, GRAB - 0.04, GRAB + 0.1) * Math.PI) * 5 : 0;
  const away = E.in2(seg(t, FREE, SET + 0.45)) * 320;
  const yb = lerp(-80, TABLE_Y, down) + bump - lift(t) - away;
  if (t < GRAB && t > DROP) { c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { const lx = 84 + i * 76 + rnd(i, 6201, 1) * 24, l = 50 + rnd(i, 6202, 1) * 70; line(c, lx, yb - 60 - l, lx, yb - 56, 2, 6203 + i, '#E9DDC2'); } c.restore(); }
  for (const rx of [120, 520]) { c.fillStyle = '#5E6470'; c.fillRect(rx - 5, -260, 10, yb - 40 + 260); new Pen(c, 6210 + rx).m(rx - 5, -260).l(rx - 5, yb - 40).ink(1.6); new Pen(c, 6211 + rx).m(rx + 5, -260).l(rx + 5, yb - 40).ink(1.6); }
  new Pen(c, 6220).m(60, yb - 46).l(580, yb - 46).l(580, yb - 16).l(60, yb - 16).z().fill('#8D939E').ink(2.6);
  for (let i = 0; i < 9; i++) oval(c, 90 + i * 58, yb - 31, 7, 5, 6230 + i).fill('#3A3F48').ink(1.2);
  for (const cxp of [140, 210, X, 426, 500]) {
    const deep = cxp === X && t < FREE ? 0.42 * PH : 26;
    new Pen(c, 6240 + cxp).m(cxp - 22, yb - 16).l(cxp + 22, yb - 16).l(cxp + 19, yb - 16 + deep).l(cxp - 19, yb - 16 + deep).z().fill(cxp === X ? '#6E7480' : '#7B818C').ink(2.2);
  }
  if (t >= GRAB - 0.04 && t < GRAB + 0.2) { const k = seg(t, GRAB - 0.04, GRAB + 0.2); c.save(); c.globalAlpha = 1 - k; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, X + s * (28 + k * 16), yb - 6 + i * 10, X + s * (44 + k * 26), yb - 10 + i * 12, 2.2, 6260 + i + (s > 0 ? 3 : 0)); c.restore(); }
}
