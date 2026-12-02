/* ---------- No. 36 · The Long Way Down (a strike) ----------
   The ball hits, and all ten go straight up out of the top of the frame and don't come back. The ball waits. Silence.
   The cuckoo clock on the masking unit cuckoos twice. Then they come down one at a time into the pit, each landing on
   the pile with the next note of a rising scale, Big Vic's cap a beat after Big Vic. Gary lands last, on a kazoo.
   No card: the kazoo lands it. (The room's: Vic's cap, and the kazoo on the deck from the first frame.) */
import { W, H, INK, COL, seg, lerp, E, twos, boil, rnd, Pen, oval, line, pin, ball, speed, puff, shake, squash, land, smear } from './kit.js';
import { DY, PIN_H, VIC_H, BALL_R, CAST, spot, deckSet } from './sets.js';

const HIT = 0.45, STOP = 1.0, DOOR = 1.22, CU1 = 1.3, CU2 = 1.68, SHUT = 2.1, RAIN = 2.42, STEP = 0.24, GARY = 4.74, KAZ = 5.2, END = 6.3;
const ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 10], KX = 418, KY = DY + 10, BX = 300;
const lands = (i) => RAIN + i * STEP;
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, CAST.find((r) => r[0] === n)[3]));
export const LONGWAY = {
  id: 'longway', no: 36, title: 'The Long Way Down', pool: 'strike', len: END,
  cues: [[0.04, 'rumble', 0.4], [HIT, 'crash'], [HIT + 0.04, 'whoosh'], [DOOR, 'creak'], [CU1, 'cuckoo'], [CU2, 'cuckoo'], [SHUT, 'click'],
    ...ORDER.map((n, i) => [lands(i), 'note', i]), [lands(0) + 0.27, 'pat'], [GARY, 'slide', 0.46], [KAZ, 'kazoo', 0.75]],
  draw(c, t) {
    const ta = twos(t);
    c.save();
    const hk = seg(t, HIT, HIT + 0.25);
    if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 5 * (1 - hk)), shake(Math.cos(t * 70) * 3 * (1 - hk)));
    c.translate(-120, 0);                                             /* the deck and the pit both in the frame */
    boil(0, 0); deckSet(c, t);
    clock(c, t);
    kazoo(c, t);
    boil(Math.floor(ta * 12));
    pile(c, t);
    rack(c, t);
    gary(c, t);
    theBall(c, t);
    c.restore();
  },
};

/* the rack, then straight up and out, stretched long on the way */
function rack(c, t) {
  for (const n of [10, 6, 3, 9, 5, 8, 2, 4, 7, 1].sort((a, b) => spot(a)[1] - spot(b)[1])) {
    const [x, y, k] = spot(n), h = (n === 1 ? VIC_H : PIN_H * k), go = HIT + (n === 1 ? 0 : 0.012 * n);
    const o = Object.assign({ id: 3000 + n, legs: 0.06 }, look(n));
    if (t < go) { if (t > HIT - 0.25) { o.look = [-1, 0]; o.brows = 'up'; o.mouth = 'gulp'; } pin(c, x, y, h, o); continue; }
    const u = t - go, yy = y - 2600 * u * u - 260 * u;
    if (yy + h < -40) continue;
    o.take = 0.8; o.arms = { l: [0.1, -0.3, 0.16, -0.64, true], r: [0.1, -0.3, 0.16, -0.64, true] }; o.legs = 0.12;
    [o.sx, o.sy] = squash(-1);
    speed(c, x, yy + 20, 90, h * 0.2, 3, 3040 + n, 0, 0.7);
    pin(c, x + (rnd(n, 1, 3050) - 0.5) * 40 * u, yy, h, o);
  }
}
/* the pit fills one at a time: each a little higher, each a note higher */
const PILE = ORDER.map((n, i) => [600 + (rnd(i, 1, 3060) - 0.5) * 46, 440 - i * 15, (i % 2 ? 1 : -1) * (1.3 + rnd(i, 2, 3060) * 0.34)]);
function pile(c, t) {
  ORDER.forEach((n, i) => {
    const at = lands(i), drop = 0.26;
    if (t < at - drop) return;
    const [cx, y, r] = PILE[i], h = n === 1 ? VIC_H : PIN_H, x = cx - Math.sin(r) * h * 0.5, o = Object.assign({ id: 3100 + n, legs: 0.05 }, look(n));
    if (t < at) {
      /* the fall: in from the top, stretched, arms up */
      const k = E.in2(seg(t, at - drop, at));
      o.take = 0.5; o.arms = { l: [0.1, -0.3, 0.16, -0.64, true], r: [0.1, -0.3, 0.16, -0.64, true] }; [o.sx, o.sy] = squash(-0.8);
      o.rot = r * k;
      speed(c, x, lerp(-260, y, k) - 70, 70, 20, 3, 3110 + n, 0, 0.6);
      pin(c, x, lerp(-260, y, k), h, o);
      return;
    }
    /* landed: a squash that settles, then dazed where it lies */
    const L = land(t, at, 0.34), [sx, sy] = squash(L);
    o.rot = r; o.open = 0.45; o.mouth = n === 1 ? 'grit' : 'flat'; o.brows = 'flat';
    if (n === 1 && t >= at + 0.27) o.cap = true; else if (n === 1) o.cap = false;
    c.save(); c.translate(x, y); c.scale(sx, sy); pin(c, 0, 0, h, o); c.restore();
    /* Vic's cap, a beat behind him */
    if (n === 1 && t < at + 0.27) { const k = E.in2(seg(t, at - 0.05, at + 0.27)), cx = x + Math.sin(r) * h * 0.92, cy = y - Math.cos(r) * h * 0.92; cap(c, lerp(x - 40, cx, k), lerp(-60, cy, k), h, k * 5); }
  });
}
function cap(c, x, y, h, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 3150).m(-0.17 * h, 0).q(-0.16 * h, -0.15 * h, 0, -0.16 * h).q(0.16 * h, -0.15 * h, 0.17 * h, 0).z().fill(COL.cap).ink(2);
  new Pen(c, 3151).m(0.1 * h, -0.01 * h).l(0.32 * h, 0.02 * h).l(0.1 * h, 0.04 * h).z().fill(COL.capDk).ink(2);
  c.restore();
}
/* Gary, last and alone, a long way down, onto the kazoo */
function gary(c, t) {
  const h = PIN_H * 0.97, o = Object.assign({ id: 3109, legs: 0.06 }, look(9));
  if (t < GARY) return;
  if (t < KAZ) {
    const k = E.in2(seg(t, GARY, KAZ));
    o.take = 0.7; o.arms = { l: [0.1, -0.3, 0.16, -0.64, true], r: [0.1, -0.3, 0.16, -0.64, true] }; [o.sx, o.sy] = squash(-0.9);
    speed(c, KX + 20, lerp(-300, KY, k) - 90, 110, 20, 4, 3160, 0, 0.7);
    pin(c, KX + 20, lerp(-300, KY - 6, k), h, o);
    return;
  }
  const L = land(t, KAZ, 0.4), [sx, sy] = squash(L * 1.2);
  o.rot = 1.48; o.brows = 'up'; o.mouth = t < KAZ + 0.75 ? 'o' : 'smile'; o.look = t < KAZ + 0.75 ? [0, -0.6] : [0, 0];
  c.save(); c.translate(KX - 6, KY - 18); c.scale(sx, sy); pin(c, 0, 0, h, o); c.restore();
}
function kazoo(c, t) {
  if (t >= KAZ) { const b = Math.sin((t - KAZ) * 60) * 2 * Math.max(0, 1 - (t - KAZ) / 0.75); c.save(); c.translate(KX + 70, KY - 2 + b); kz(c); c.restore(); return; }
  c.save(); c.translate(KX + 40, KY); kz(c); c.restore();
}
function kz(c) {
  c.scale(1.35, 1.35);
  new Pen(c, 3170).m(-30, -6).l(26, -9).q(34, -2, 26, 6).l(-30, 4).q(-36, -1, -30, -6).z().fill('#D23A2E').ink(1.8);
  oval(c, 2, -10, 7, 4, 3171).fill('#E8C04A').ink(1.4);
}
/* the cuckoo clock on the masking unit: the little door, the bird on its spring */
function clock(c, t) {
  c.save(); c.translate(390, 92); c.scale(1.45, 1.45); c.translate(-390, -92);
  const x = 390, y = 96;
  new Pen(c, 3180).m(x - 34, y).l(x, y - 30).l(x + 34, y).l(x + 30, y + 62).l(x - 30, y + 62).z().fill('#7A4A2A').ink(2);
  new Pen(c, 3181).m(x - 40, y + 2).l(x, y - 34).l(x + 40, y + 2).l(x + 36, y + 6).l(x, y - 26).l(x - 36, y + 6).z().fill('#4A2A18').ink(1.8);
  oval(c, x, y + 32, 17, 17, 3182).fill(COL.cream).ink(1.8);
  line(c, x, y + 32, x, y + 20, 2, 3183); line(c, x, y + 32, x + 8, y + 34, 2, 3184);
  line(c, x - 10, y + 62, x - 10, y + 92, 1.4, 3185, '#8A6A3A'); line(c, x + 10, y + 62, x + 10, y + 80, 1.4, 3186, '#8A6A3A');
  oval(c, x - 10, y + 96, 5, 8, 3187).fill('#B8862E').ink(1.2); oval(c, x + 10, y + 84, 5, 8, 3188).fill('#B8862E').ink(1.2);
  const open = seg(t, DOOR, DOOR + 0.08) * (1 - seg(t, SHUT - 0.08, SHUT));
  new Pen(c, 3189).m(x - 9, y - 16).l(x + 9, y - 16).l(x + 9, y + 2).l(x - 9, y + 2).z().fill('#1A0F0A').ink(1.4);
  if (open > 0) {
    const out = E.back(seg(t, DOOR + 0.04, CU1)) * (1 - E.in2(seg(t, SHUT - 0.3, SHUT - 0.08)));
    const bob = (t > CU1 && t < CU1 + 0.18) || (t > CU2 && t < CU2 + 0.18) ? 4 : 0;
    const bx = x + out * 26, by = y - 8 + bob;
    line(c, x, y - 8, bx - 6, by, 1.4, 3190, '#8A8A8A');
    oval(c, bx, by, 9, 7, 3191).fill('#E8C04A').ink(1.4);
    new Pen(c, 3192).m(bx + 8, by - 2).l(bx + (bob ? 17 : 15), by - (bob ? 3 : 1)).l(bx + 8, by + 2).z().fill('#E07A1A').ink(1);
    c.fillStyle = INK; c.beginPath(); c.arc(bx + 3, by - 2, 1.6, 0, Math.PI * 2); c.fill();
  }
  new Pen(c, 3193).m(x - 9, y - 16).l(x - 9 + 18 * (1 - open), y - 16).l(x - 9 + 18 * (1 - open), y + 2).l(x - 9, y + 2).z().fill('#9A6A3A').ink(1.4);
  c.restore();
}
/* the ball: it stops, and waits, and watches */
function theBall(c, t) {
  const k = seg(t, 0, HIT), roll = t < HIT ? lerp(-90, 190, E.in2(k)) : lerp(190, BX, E.out2(seg(t, HIT, STOP)));
  const y = DY - BALL_R + 4;
  if (t < HIT + 0.1) { speed(c, roll - BALL_R, y, 110, BALL_R * 1.2, 6, 3200, 1, 0.9); smear(c, 3, 0.35, (j) => ball(c, roll - (1 - j) * 60, y, BALL_R, roll / BALL_R, 3201)); }
  const ang = t < STOP ? roll / BALL_R : BX / BALL_R;
  ball(c, roll, y, BALL_R, ang, 3201);
  if (t < STOP + 0.15) return;
  /* its eyes: up at where they went, to the clock, then each one down */
  let lx = 0, ly = -1;
  if (t > DOOR && t < SHUT) { lx = 1; ly = -0.6; }
  else if (t >= RAIN - 0.2 && t < GARY) { lx = 1; ly = -0.2 + 0.6 * ((t - RAIN) % STEP) / STEP; }
  else if (t >= GARY && t < KAZ) { lx = 0.4; ly = lerp(-1, 0.5, seg(t, GARY, KAZ)); }
  else if (t >= KAZ) { lx = 0.9; ly = 0.4; }
  const blink = Math.abs(t - 1.9) < 0.04 ? 0.15 : 1;
  for (const s of [-1, 1]) {
    oval(c, roll + s * 11, y - 8, 9, 11 * blink, 3210 + s).fill('#FFFFFF').ink(1.6);
    if (blink > 0.5) { c.fillStyle = INK; c.beginPath(); c.arc(roll + s * 11 + lx * 4, y - 8 + ly * 5, 3.6, 0, Math.PI * 2); c.fill(); }
  }
}
