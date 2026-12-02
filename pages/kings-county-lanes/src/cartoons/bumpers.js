/* ---------- No. 98 · Bumpers (a gutter) ----------
   A chime, and the kiddie bumpers rise along both gutters under a sign: BUMPERS UP! The ball rolls up to the first one
   and stops. It looks at the bumper. It looks at the camera. Then it dives into the lane like a gopher, and a hump in
   the boards zigzags down the lane and under the bumper, which jumps. The ball comes up in the gutter, unfolds a map,
   turns it the right way up, and nods: right where it meant to be. Card: THE BUMPERS HAVE BEEN NOTIFIED.
   (The room's: the look, the map and the nod.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, ball, puff, speed, cut, squash, land, antic, smear } from './kit.js';
import { intertitle } from './sets.js';

const CHIME = 0.1, UP0 = 0.18, UP1 = 0.62, SIGN = 0.3, ROLL0 = 0.5, ROLL1 = 1.32, LOOKB = 1.46, LOOKC = 1.92, BLINK = 2.2,
  ANT0 = 2.48, DIVE = 2.66, DOWN = 2.9, UNDER = 3.82, POP = 3.98, MAP = 4.28, OPEN = 4.5, FLIP = 4.72, FLAT = 4.92, NOD = 5.08, CARD = 5.75;
/* the lane in perspective: u across (-1 and 1 are its edges), v down it (0 near, 1 the deck), ht up off it; all three
   in lane units, the lane half a lane wide at the near end */
const HZ = 58, GD = 418, LW = 300, RB = 0.24;
const P = (u, v, ht) => { const s = 1 / (1 + v * 5); return [320 + u * LW * s, HZ + (GD - (ht || 0) * LW) * s, s]; };
const STOP = [-0.72, 0.13], HOLE = STOP, OUT = [-1.13, 0.22];
/* the hump's road: the long way round, then under the bumper */
const ROAD = [HOLE, [0.1, 0.16], [0.58, 0.21], [0.05, 0.27], [-0.42, 0.31], [0.22, 0.36], [0.5, 0.33], [-0.3, 0.27], [-0.86, 0.23], [-1.06, 0.22], OUT];
export const BUMPERS = {
  id: 'bumpers', no: 98, title: 'Bumpers', pool: 'gutter', len: 6.95,
  cues: [[CHIME, 'note', 0], [CHIME + 0.08, 'note', 2], [CHIME + 0.16, 'note', 4], [CHIME + 0.24, 'note', 7], [UP0 + 0.2, 'boing'], [SIGN + 0.1, 'clank'],
    [ROLL0, 'rumble', 0.8], [ROLL1, 'tap'], [LOOKB, 'blink'], [LOOKC, 'blink'], [BLINK, 'blink'], [ANT0, 'whoosh'], [DIVE, 'drill', 0.26],
    [DOWN, 'dig', 0.9], [UNDER, 'boing'], [POP, 'pop'], [MAP, 'fwip'], [OPEN - 0.1, 'rustle', 0.25], [FLIP, 'rustle', 0.2], [NOD, 'tap'], [NOD + 0.22, 'tap'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE BUMPERS HAVE BEEN NOTIFIED.'); return; }
    const ta = twos(t);
    /* the lens: in on the ball for the looks, back out for the dig, in again for the map */
    const [bx0, by0] = ballAt(t);
    let z = 1, fx = 320, fy = 240;
    const zin = cut(E.io(seg(t, LOOKB - 0.2, LOOKB + 0.15))) * (1 - cut(E.io(seg(t, ANT0 + 0.3, DOWN + 0.2))));
    const zmap = cut(E.io(seg(t, POP + 0.1, MAP + 0.1)));
    z = 1 + 0.38 * zin + 0.62 * zmap;
    if (zin > 0) { fx = lerp(fx, bx0 + 60, zin); fy = lerp(fy, by0 - 30, zin); }
    const [ox, oy] = P(OUT[0], OUT[1], RB);
    if (zmap > 0) { fx = lerp(fx, ox + 45, zmap); fy = lerp(fy, oy - 60, zmap); }
    c.save();
    c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-fx, -fy);
    boil(0, 0); room(c); boil(Math.floor(ta * 12));
    lane(c, t);
    trail(c, t);
    for (const sd of [1, -1]) bumper(c, t, sd);
    hump(c, t, ta);
    theBall(c, t, ta);
    theMap(c, t);
    sign(c, t);
    c.restore();
  },
};
/* where the ball is, and how big */
function ballAt(t) {
  let u = STOP[0], v = STOP[1];
  if (t < ROLL1) { const k = E.out2(seg(t, ROLL0, ROLL1)); u = lerp(0.25, STOP[0], k); v = lerp(-0.1, STOP[1], k); }
  const [x, y, s] = P(u, v, RB);
  return [x, y, RB * LW * s, u, v];
}
/* the back of the house: the dark, the masking unit, the deck and its ten little pins */
function room(c) {
  c.fillStyle = '#1E1226'; c.fillRect(-200, -200, W + 400, H + 400);
  c.fillStyle = '#2E1B12'; c.fillRect(-200, -200, W + 400, HZ + 236);
  c.fillStyle = '#5A3A22'; c.fillRect(-200, HZ + 30, W + 400, 6);
  for (const [i, x] of [[0, 120], [1, 320], [2, 520]]) { oval(c, x, HZ + 4, 12, 12, 9800 + i).fill(i === 1 ? COL.ember : '#3A2A22').ink(1.6); text(c, String(i + 2), x, HZ + 5, 15, { font: FONT.display, weight: 900, col: COL.cream }); }
  const [lx, ly] = P(-1.24, 1, 0), [rx] = P(1.24, 1, 0);
  c.fillStyle = '#140B16'; c.fillRect(lx - 60, HZ + 36, rx - lx + 120, ly - HZ - 30);
  /* the pins, far away, on their spots */
  const rows = [[0], [-1, 1], [-2, 0, 2], [-3, -1, 1, 3]];
  rows.forEach((r, ri) => r.forEach((q) => {
    const [x, y, s] = P(q * 0.2, 1.02 + ri * 0.03, 0), h = 116 * s * 1.1;
    new Pen(c, 9810 + ri * 5 + q).m(x - h * 0.12, y).b(x - h * 0.2, y - h * 0.25, x - h * 0.1, y - h * 0.55, x - h * 0.07, y - h * 0.7).b(x - h * 0.16, y - h * 0.9, x + h * 0.16, y - h * 0.9, x + h * 0.07, y - h * 0.7).b(x + h * 0.1, y - h * 0.55, x + h * 0.2, y - h * 0.25, x + h * 0.12, y).z().fill(COL.pin).ink(1);
  }));
}
/* the lane, its gutters and the capping, near to far */
function lane(c, t) {
  const quad = (a, b, col, id) => { const p0 = P(a, -0.12, 0), p1 = P(b, -0.12, 0), p2 = P(b, 1, 0), p3 = P(a, 1, 0); new Pen(c, id).m(p0[0], p0[1]).l(p1[0], p1[1]).l(p2[0], p2[1]).l(p3[0], p3[1]).z().fill(col); };
  quad(-3, -1.24, '#2A1A14', 9820); quad(1.24, 3, '#2A1A14', 9821);
  for (const sd of [-1, 1]) {
    quad(sd * 1.24, sd * 1.0, '#3A2E2A', 9822 + sd);
    const a = P(sd * 1.12, -0.12, 0), b = P(sd * 1.12, 1, 0); line(c, a[0], a[1], b[0], b[1], 2, 9824 + sd, 'rgba(0,0,0,0.5)');
    const e = P(sd * 1.0, -0.12, 0), f = P(sd * 1.0, 1, 0); line(c, e[0], e[1], f[0], f[1], 2.4, 9826 + sd);
    const g = P(sd * 1.24, -0.12, 0), h = P(sd * 1.24, 1, 0); line(c, g[0], g[1], h[0], h[1], 2.4, 9828 + sd);
  }
  quad(-1, 1, COL.maple, 9830);
  c.save(); c.globalAlpha *= 0.4;
  for (let i = -9; i <= 9; i++) { const a = P(i / 10, -0.12, 0), b = P(i / 10, 1, 0); line(c, a[0], a[1], b[0], b[1], 1, 9840 + i, COL.mapleDk); }
  c.restore();
  /* the arrows */
  for (let i = -3; i <= 3; i++) {
    const v = 0.42 + Math.abs(i) * 0.03, u = i * 0.25, a = P(u, v + 0.03, 0), l = P(u - 0.04, v - 0.02, 0), r = P(u + 0.04, v - 0.02, 0);
    new Pen(c, 9860 + i).m(a[0], a[1]).l(r[0], r[1]).l(l[0], l[1]).z().fill('#5A3A22');
  }
}
/* the bumpers: up out of the gutters on the chime, a long kiddie rail each side; the left one jumps when the hump
   goes under it */
function bumper(c, t, sd) {
  const k = E.back(seg(t, UP0 + (sd > 0 ? 0.06 : 0), UP1 + (sd > 0 ? 0.06 : 0)));
  if (k <= 0) return;
  const jump = sd < 0 ? Math.exp(-Math.pow((t - UNDER) / 0.09, 2)) : 0, vj = ROAD[ROAD.length - 2][1];
  const ht = (v) => lerp(-0.1, 0.12, k) + 0.12 * jump * Math.exp(-Math.pow((v - vj) / 0.06, 2));
  const N = 24, inner = [], outer = [], base = [];
  for (let i = 0; i <= N; i++) {
    const v = -0.12 + (i / N) * 1.12, h = ht(v);
    inner.push(P(sd * 1.0, v, h)); outer.push(P(sd * 1.12, v, h)); base.push(P(sd * 1.0, v, 0));
  }
  c.save();
  /* the lane edge hides the part still down in the gutter */
  const p = new Pen(c, 9870 + sd); inner.forEach((q, i) => (i ? p.l(q[0], q[1]) : p.m(q[0], q[1]))); for (let i = N; i >= 0; i--) p.l(base[i][0], base[i][1]); p.z().fill('#2466C2').ink(2);
  const q2 = new Pen(c, 9872 + sd); inner.forEach((q, i) => (i ? q2.l(q[0], q[1]) : q2.m(q[0], q[1]))); for (let i = N; i >= 0; i--) q2.l(outer[i][0], outer[i][1]); q2.z().fill('#3F8BEA').ink(2);
  /* the stripe along the top */
  const st = new Pen(c, 9874 + sd); for (let i = 0; i <= N; i++) { const vv = -0.12 + (i / N) * 1.12, a = P(sd * 1.06, vv, ht(vv) + 0.002); if (i) st.l(a[0], a[1]); else st.m(a[0], a[1]); } st.ink(4, '#FFD84A');
  c.restore();
}
/* the trail the hump leaves: a ridge of sprung boards behind it */
function trail(c, t) {
  if (t < DOWN) return;
  const k = seg(t, DOWN, UNDER + 0.08), pts = road(k);
  if (pts.length < 2) return;
  for (const off of [-0.035, 0.035]) {
    const p = new Pen(c, 9880 + (off > 0 ? 1 : 0));
    pts.forEach((q, i) => { const a = P(q[0] + off, q[1], 0.006); if (i) p.l(a[0], a[1]); else p.m(a[0], a[1]); });
    p.ink(2, '#7A4E26');
  }
  /* splinters standing up along it */
  pts.forEach((q, i) => { if (i % 3) return; const a = P(q[0], q[1], 0.01), s = a[2]; line(c, a[0] - 4 * s, a[1], a[0] + 3 * s, a[1] - 9 * s, 1.4, 9890 + i, COL.mapleDk); });
}
/* the road as far as k along it, as points in (u, v): a Catmull-Rom through ROAD */
function road(k) {
  const n = ROAD.length - 1, out = [], steps = 90, end = Math.floor(k * steps);
  for (let s = 0; s <= end; s++) out.push(along(s / steps));
  return out;
  function along(f) {
    const x = f * n, i = Math.min(n - 1, Math.floor(x)), u = x - i;
    const p0 = ROAD[Math.max(0, i - 1)], p1 = ROAD[i], p2 = ROAD[i + 1], p3 = ROAD[Math.min(n, i + 2)];
    const cr = (a, b, c2, d) => 0.5 * ((2 * b) + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
  }
}
/* the hump itself, running under the boards, splinters flying off its top */
function hump(c, t, ta) {
  if (t < DOWN || t > UNDER + 0.1) return;
  const k = seg(t, DOWN, UNDER + 0.08), pts = road(k), q = pts[pts.length - 1], prev = pts[Math.max(0, pts.length - 4)];
  if (q[0] < -0.95) return;                                                  /* under the bumper now */
  const [x, y, s] = P(q[0], q[1], 0), w = 0.3 * LW * s, h = 0.17 * LW * s * (1 + Math.sin(ta * 40) * 0.12);
  const dir = Math.sign((q[0] - prev[0]) || 1);
  c.save(); c.translate(x, y);
  c.save(); c.globalAlpha *= 0.35; oval(c, dir * w * 0.25, -h * 0.05, w * 1.1, h * 0.25, 9899).fill('#000000'); c.restore();
  new Pen(c, 9900).m(-w, 0).b(-w * 0.7, -h * 0.2, -w * 0.45, -h, 0, -h).b(w * 0.45, -h, w * 0.7, -h * 0.2, w, 0).z().fill(COL.maple).ink(2.6);
  c.save(); new Pen(c, 9900).m(-w, 0).b(-w * 0.7, -h * 0.2, -w * 0.45, -h, 0, -h).b(w * 0.45, -h, w * 0.7, -h * 0.2, w, 0).z(); c.clip();
  c.fillStyle = 'rgba(120,70,30,0.35)'; c.fillRect(dir > 0 ? -w : 0, -h, w, h); c.fillStyle = 'rgba(255,240,200,0.45)'; c.fillRect(-w * 0.35 - dir * w * 0.2, -h, w * 0.18, h);
  c.restore();
  for (let i = -2; i <= 2; i++) curve(c, i * w * 0.3, 0, i * w * 0.22, -h * 0.75, i * w * 0.15, -h * 0.98 + Math.abs(i) * h * 0.25, 1.4, 9902 + i, COL.mapleDk);
  speed(c, -dir * w * 0.6, -h * 0.4, w * 0.9, h * 0.8, 3, 9908, dir, 0.6);
  for (let i = 0; i < 4; i++) {
    const ph = (ta * 6 + i / 4) % 1, sx = -dir * (w * 0.4 + ph * w * 1.4) + (rnd(9910, i, 1) - 0.5) * w * 0.6, sy = -h - ph * h * 2.2 + ph * ph * h * 2.4;
    line(c, sx, sy, sx + 6 * s * dir, sy - 8 * s, 1.8, 9912 + i, COL.mapleDk);
  }
  c.restore();
}
/* the ball: in, the bump against the bumper, the two looks, the dive; then up in the gutter for the map and the nod */
function theBall(c, t, ta) {
  if (t >= DIVE + 0.22 && t < POP) {                                          /* below the boards: only the hole shows */
    hole(c, t); return;
  }
  if (t >= POP) { gutterBall(c, t, ta); return; }
  const [x, y, r] = ballAt(t);
  const rolling = t < ROLL1, spin = rolling ? -seg(t, ROLL0, ROLL1) * 9 : -9;
  let sx = 1, sy = 1, lift = 0, sink = 0;
  if (t >= ROLL1) { const j = land(t, ROLL1, 0.28); [sx, sy] = squash(j * 0.6); }
  if (t >= ANT0 && t < DIVE) { const a = antic(t, ANT0, DIVE); lift = -a * r * 0.5; [sx, sy] = squash(-a * 0.5); }
  if (t >= DIVE) { sink = E.in2(seg(t, DIVE, DIVE + 0.22)); [sx, sy] = squash(-0.4); }
  if (t >= DIVE) hole(c, t);
  c.save();
  if (t >= DIVE) { c.beginPath(); c.rect(x - r * 3, y - r * 4, r * 6, r * 5); c.clip(); }
  c.translate(x, y + lift + sink * r * 2.2); c.scale(sx, sy);
  if (t >= DIVE) {
    smear(c, 3, 0.5, (k) => { c.save(); c.rotate(-k * 0.8); ball(c, 0, 0, r, spin - ta * 30 - k, 9930); c.restore(); });
    ball(c, 0, 0, r, spin - ta * 30, 9930);
  } else {
    ball(c, 0, 0, r, spin, 9930);
    let lx = 0, ly = 0.2, lid = 0.25;
    if (t >= LOOKB && t < LOOKC) { lx = -1; ly = 0.1; lid = 0.3; }
    else if (t >= LOOKC && t < ANT0) { lx = 0; ly = 0.35; lid = 0.52; if (t > BLINK && t < BLINK + 0.12) lid = 1; }
    if (rolling) { lx = -0.3; ly = -0.2; lid = 0.15; }
    eyes(c, 0, 0, r, lx, ly, lid);
  }
  c.restore();
  /* splinters out of the hole on the way down */
  if (t >= DIVE && t < DOWN + 0.2) chips(c, x, y, r, seg(t, DIVE, DOWN + 0.2), 9940);
}
function hole(c, t) {
  const [x, y, s] = P(HOLE[0], HOLE[1], 0), w = RB * LW * s * 1.05;
  const k = seg(t, DIVE, DIVE + 0.06);
  oval(c, x, y, w * k, w * 0.32 * k, 9945).fill('#1A0F0A').ink(2.2);
  for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI, px = x + Math.cos(a) * w * k, py = y + Math.sin(a) * w * 0.32 * k; line(c, px, py, px + Math.cos(a) * 7 * s, py - 6 * s, 1.6, 9946 + i, COL.mapleDk); }
}
/* the ball's eyes: on its face, looking (lx, ly), lids down by lid */
function eyes(c, x, y, r, lx, ly, lid) {
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.3, ey = y - r * 0.22, rx = r * 0.22, ry = r * 0.28;
    oval(c, ex, ey, rx, ry, 9950 + s).fill('#FFFFFF');
    c.save(); oval(c, ex, ey, rx, ry, 9950 + s); c.clip();
    oval(c, ex + lx * rx * 0.45, ey + ly * ry * 0.45, rx * 0.48, ry * 0.46, 9952 + s).fill(INK);
    c.fillStyle = COL.ball; c.fillRect(ex - rx * 1.3, ey - ry * 1.3, rx * 2.6, ry * 2.6 * lid * 0.95 + 0.5);
    c.restore();
    oval(c, ex, ey, rx, ry, 9950 + s).ink(Math.max(1.4, r * 0.05));
    if (lid > 0.05) line(c, ex - rx, ey - ry + ry * 2 * lid * 0.95, ex + rx, ey - ry + ry * 2 * lid * 0.95, Math.max(1.4, r * 0.05), 9954 + s);
  }
}
/* chips of maple thrown up from where it goes in, or comes out */
function chips(c, x, y, r, k, id) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (rnd(id, i, 1) - 0.5) * 2.4, sp = r * (1.4 + rnd(id, i, 2) * 1.6), d = sp * E.out2(k);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + k * k * r * 2.2;
    c.save(); c.globalAlpha *= 1 - seg(k, 0.6, 1); c.translate(px, py); c.rotate(rnd(id, i, 3) * 6 + k * 8);
    new Pen(c, id + i).m(-r * 0.12, -2).l(r * 0.12, -1).l(r * 0.1, 2).l(-r * 0.12, 1).z().fill(COL.mapleLt).ink(1.2);
    c.restore();
  }
}
/* up out of the gutter, the map, the nod */
function gutterBall(c, t, ta) {
  const [x, y, s] = P(OUT[0], OUT[1], RB), r = RB * LW * s, floor = P(OUT[0], OUT[1], 0)[1] + r * 0.18;
  const up = E.out3(seg(t, POP, POP + 0.14)), j = land(t, POP + 0.14, 0.32);
  let [sx, sy] = squash(t < POP + 0.14 ? -0.6 * (1 - up) : j * 0.7);
  let bob = 0;
  if (t >= NOD) { const n = seg(t, NOD, NOD + 0.5); bob = Math.max(0, Math.sin(n * Math.PI * 2)) * r * 0.16 * (1 - n * 0.4); [sx, sy] = squash(Math.max(0, Math.sin(n * Math.PI * 2)) * 0.35); }
  c.save(); c.beginPath(); c.rect(x - r * 4, y - r * 5, r * 8, floor - (y - r * 5)); c.clip();
  c.translate(x, lerp(y + r * 2.2, y, up) + bob); c.scale(sx, sy); c.translate(0, -r * (1 - sy));
  ball(c, 0, 0, r, -9, 9960);
  let lx = 0.6, ly = -0.6, lid = 0.2;
  if (t < MAP) { lx = 0; ly = 0.3; }
  if (t >= FLIP && t < NOD) { lx = 0.5; ly = -0.7; lid = 0.5; }
  if (t >= NOD) { lid = 0.75; lx = 0; ly = 0.3; }
  eyes(c, 0, 0, r, lx, ly, lid);
  if (t >= NOD) curve(c, -r * 0.2, r * 0.22, 0, r * 0.36, r * 0.2, r * 0.22, Math.max(1.6, r * 0.06), 9961);     /* satisfied */
  c.restore();
  if (t < POP + 0.5) { chips(c, x, floor - r * 0.4, r, seg(t, POP, POP + 0.5), 9970); puff(c, x, floor - r * 0.3, r * 0.9, seg(t, POP, POP + 0.4), 9980, 6, COL.mapleLt); }
}
/* the map: out of a finger hole, open upside down, turned the right way up, folded away on the nod */
function theMap(c, t) {
  if (t < MAP || t > NOD + 0.45) return;
  const [x, y, s] = P(OUT[0], OUT[1], RB), r = RB * LW * s;
  const out = E.back(seg(t, MAP, MAP + 0.16)), open = E.out2(seg(t, OPEN - 0.12, OPEN + 0.1)), fold = E.in2(seg(t, NOD + 0.1, NOD + 0.45));
  const flip = E.io(seg(t, FLIP, FLAT));
  const mx = x + r * 1.75, my = y - r * 1.95, w = r * lerp(0.7, 2.6, open) * (1 - fold * 0.85), h = r * 1.75 * (1 - fold * 0.8);
  c.save(); c.translate(lerp(x, mx, out), lerp(y - r * 0.5, my, out)); c.rotate(lerp(Math.PI, 0, flip) + Math.sin(t * 6) * 0.03); c.scale(out, out);
  if (flip > 0.05 && flip < 0.95) smear(c, 2, 0.35, (k) => { c.rotate(-k * 0.5); paper(c, w, h, 0); });
  paper(c, w, h, open);
  c.restore();
  function paper(cc, w2, h2, o) {
    new Pen(cc, 9990).m(-w2 / 2, -h2 / 2).l(w2 / 2, -h2 / 2 + 2).l(w2 / 2 - 2, h2 / 2).l(-w2 / 2 + 2, h2 / 2 - 2).z().fill('#F3E8C8').ink(2);
    if (o < 0.6) return;
    cc.save(); cc.globalAlpha *= seg(o, 0.6, 1);
    for (let i = 1; i < 3; i++) line(cc, -w2 / 2 + (w2 * i) / 3, -h2 / 2, -w2 / 2 + (w2 * i) / 3, h2 / 2, 1, 9991 + i, 'rgba(120,90,50,0.45)');
    /* the lane, drawn small, the long way round dotted on it, the X in the gutter */
    const lx0 = -w2 * 0.3, lx1 = w2 * 0.05, ly0 = -h2 * 0.36, ly1 = h2 * 0.36;
    new Pen(cc, 9994).m(lx0, ly0).l(lx1, ly0).l(lx1, ly1).l(lx0, ly1).z().fill('#E2B877').ink(1.4);
    cc.setLineDash([3, 4]); const p = new Pen(cc, 9995); p.m(lx1 - 6, ly1 - 6).q(lx0 - 30, h2 * 0.1, lx1 + 4, -h2 * 0.05).q(lx0 + 2, -h2 * 0.3, lx0 - 10, ly0 + 8); p.ink(1.6, '#B8262F'); cc.setLineDash([]);
    text(cc, 'X', lx0 - 12, ly0 + 6, h2 * 0.22, { font: FONT.display, weight: 900, col: '#B8262F' });
    text(cc, 'YOU ARE', w2 * 0.27, -h2 * 0.12, h2 * 0.17, { font: FONT.cond, weight: 800, col: INK });
    text(cc, 'HERE', w2 * 0.27, h2 * 0.1, h2 * 0.2, { font: FONT.cond, weight: 900, col: '#B8262F' });
    cc.restore();
  }
}
/* BUMPERS UP!: down on two chains, swinging */
function sign(c, t) {
  if (t < SIGN) return;
  const k = E.out3(seg(t, SIGN, SIGN + 0.22)), sw = Math.sin((t - SIGN) * 7) * 0.06 * Math.exp(-(t - SIGN) * 1.4);
  const x = 320, y = lerp(-60, 34, k);
  c.save(); c.translate(x, y - 40); c.rotate(sw); c.translate(-x, -(y - 40));
  for (const s of [-1, 1]) line(c, x + s * 110, -60, x + s * 96, y - 18, 2, 9997 + s, '#9A9AA6');
  new Pen(c, 9999).m(x - 128, y - 22).q(x, y - 34, x + 128, y - 22).l(x + 122, y + 22).q(x, y + 32, x - 122, y + 22).z().fill('#FFD84A').ink(2.6);
  text(c, 'BUMPERS UP!', x, y + 1, 30, { font: FONT.display, weight: 900, col: '#2466C2', outline: 0 });
  for (const s of [-1, 1]) { c.save(); c.translate(x + s * 146, y); c.rotate(t * 2 * s); const p = new Pen(c, 9993 + s); for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 6 : 13; if (i) p.l(Math.cos(a) * rr, Math.sin(a) * rr); else p.m(Math.cos(a) * rr, Math.sin(a) * rr); } p.z().fill('#57E6C9').ink(1.8); c.restore(); }
  c.restore();
}
