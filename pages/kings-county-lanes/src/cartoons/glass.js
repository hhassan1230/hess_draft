/* ---------- No. 51 · The Glass (a strike) ----------
   The rack goes, and Murray comes at the lens end over end, getting bigger, and splats on the inside of the screen,
   face squashed flat against the glass. A beat. He tries to look like he meant it. Then he squeaks slowly down and out
   of frame, his gloves the last to go. No card: the squeak lands it. (The room's: the attempt at dignity, which is what
   costs him his grip.) */
import { W, H, INK, COL, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, pin, ball, speed, puff, shake, flash, stay, squash, land, smear, MOTION } from './kit.js';
import { DY, PIN_H, VIC_H, BALL_R, CAST, at, deckSet } from './sets.js';

const HIT = 0.42, SPLAT = 0.98, OPEN = 1.3, WAVE = 1.78, SLIP = 2.16, SLIDE = 2.22, GONE = 4.05, OUT = 4.55, END = 5.2;
const MX = 329, FACE_Y = 214;
export const GLASS = {
  id: 'glass', no: 51, title: 'The Glass', pool: 'strike', len: END,
  cues: [[0.04, 'rumble', 0.38], [HIT, 'crash'], [HIT + 0.08, 'whoosh'], [SPLAT, 'splat'], [OPEN, 'blink'], [WAVE + 0.05, 'squeak'], [SLIP, 'take'],
    [2.3, 'squeak'], [2.62, 'squeak'], [2.9, 'squeak'], [3.14, 'squeak'], [3.36, 'squeak'], [3.56, 'squeak'], [3.74, 'squeak'], [3.9, 'squeak'], [4.04, 'squeal', 0.55]],
  draw(c, t) {
    const ta = twos(t);
    c.save();
    if (t < SPLAT) deck(c, t, ta); else glass(c, t, ta);
    c.restore();
  },
};

/* the hit: the rack goes up and back, all but one */
function deck(c, t, ta) {
  const hk = seg(t, HIT, HIT + 0.3);
  if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 80) * 6 * (1 - hk)), shake(Math.cos(t * 64) * 4 * (1 - hk)));
  boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
  const u = t - HIT;
  const rack = CAST.filter((r) => r[0] !== 5).sort((a, b) => b[2] - a[2]);
  for (const [n, x0, d, look] of rack) {
    const [x, y, k] = at(x0, d), o = Object.assign({ id: 2000 + n, legs: 0.06 }, look);
    if (u < 0) { if (t > HIT - 0.22) { o.look = [-1, 0]; o.brows = 'up'; o.mouth = 'gulp'; } pin(c, x, y, PIN_H * k, o); continue; }
    const vx = 260 + rnd(n, 1, 2050) * 520, vy = 560 + rnd(n, 2, 2050) * 420, sp = (rnd(n, 3, 2050) - 0.3) * 16;
    o.take = 0.9; o.rot = sp * u; o.arms = { l: [0.1, -0.3, 0.2, -0.62, true], r: [0.1, -0.3, 0.2, -0.62, true] }; o.legs = 0.14;
    [o.sx, o.sy] = squash(-0.5 * (1 - seg(u, 0, 0.3)));
    pin(c, x + vx * u, y - vy * u + 1500 * u * u, PIN_H * k, o);
  }
  /* Vic, at the front, goes first */
  const vo = { id: 2001, cap: true, legs: 0.08, look: [-1, 0.3], brows: 'worried', mouth: 'gulp' };
  if (u >= 0) { vo.take = 1; vo.rot = 9 * u; vo.arms = { l: [0.1, -0.3, 0.2, -0.62, true], r: [0.1, -0.3, 0.2, -0.62, true] }; }
  pin(c, 205 + (u > 0 ? 700 * u : 0), DY - (u > 0 ? 700 * u - 1500 * u * u : 0), VIC_H, vo);
  /* the ball, fast, never jumping: a smear behind it */
  const bx = lerp(-80, 260, E.in2(seg(t, 0, HIT))) + (u > 0 ? 420 * u : 0), by = DY - BALL_R + 4;
  if (t < HIT + 0.2) { speed(c, bx - BALL_R, by, 110, BALL_R * 1.2, 6, 2060, 1, 0.9); smear(c, 3, 0.35, (k) => ball(c, bx - (1 - k) * 60, by, BALL_R, bx / BALL_R, 2061)); }
  ball(c, bx, by, BALL_R, bx / BALL_R, 2061);
  if (u > 0) puff(c, 240, DY - 30, 70, seg(u, 0, 0.45), 2062, 9);
  /* Murray, at the lens: end over end, bigger and bigger, a smear on every frame */
  const [mx, my, mk] = at(MX, 0);
  if (u < 0) { pin(c, mx, my, PIN_H * mk, Object.assign({ id: 2005, legs: 0.06 }, CAST[3][3], t > HIT - 0.22 ? { look: [-1, 0], mouth: 'gulp' } : {})); return; }
  /* he turns about his middle, not his feet, so he comes at us end over end */
  const k = seg(t, HIT, SPLAT), murray = (kk) => {
    const e = E.in3(kk), h = PIN_H * Math.pow(5.3, e), cx = lerp(mx, 320, E.out2(kk)), cy = lerp(my - 0.5 * PIN_H, FACE_Y + 0.3 * h, E.io(kk)) - Math.sin(kk * Math.PI) * 90;
    c.save(); c.translate(cx, cy); c.rotate(kk * Math.PI * 4);
    pin(c, 0, 0.5 * h, h, { id: 2005, legs: 0.1, brows: 'up', take: 0.6, mouth: 'o', arms: { l: [0.12, -0.2, 0.26, -0.4, true], r: [0.12, -0.2, 0.26, -0.4, true] } });
    c.restore();
  };
  smear(c, 3, 0.4, (j) => murray(Math.max(0, k - (1 - j) * 0.06)));
  murray(k);
  c.fillStyle = 'rgba(255,255,255,' + flash(seg(t, SPLAT - 0.05, SPLAT) * 0.7).toFixed(3) + ')'; c.fillRect(-40, -40, W + 80, H + 80);
}

/* the glass: Murray pressed flat on the inside of the screen, the empty deck behind him */
function glass(c, t, ta) {
  boil(0, 0);
  c.save(); c.translate(W / 2, H / 2); c.scale(1.45, 1.45); c.translate(-330, -292); deckSet(c, t); c.restore();
  ball(c, 470, 330, 52, 0.6, 2070);
  c.fillStyle = 'rgba(16,8,22,0.38)'; c.fillRect(0, 0, W, H);
  boil(Math.floor(ta * 12));
  const imp = land(t, SPLAT, 0.42), slide = E.in2(seg(t, SLIDE, GONE)), hands = E.in2(seg(t, SLIDE + 0.28, OUT));
  /* pressed flat; the slide drags the face long */
  let sx = lerp(1.55, 1.28, slide) * (1 + 0.22 * imp), sy = lerp(0.82, 1.06, slide) * (1 - 0.14 * imp);
  const h = 560, base = FACE_Y + 0.8 * h * sy + slide * 560;
  const o = { id: 2080, sx, sy, brows: 'up', mouth: 'grit', open: 0.15, look: [0, 0] };
  if (t >= OPEN) { o.open = 1; o.mouth = 'grit'; const dart = t < OPEN + 0.2 ? [-0.9, 0.1] : t < OPEN + 0.4 ? [0.9, 0.1] : [0, 0]; o.look = dart; }
  if (t >= WAVE - 0.12) { o.brows = 'flat'; o.mouth = 'smile'; }                            /* as if he meant it */
  if (t >= SLIP) { o.brows = 'up'; o.mouth = 'o'; o.look = [0, 0.6]; o.take = 0.25 * (1 - seg(t, SLIP + 0.2, SLIP + 0.5)); }
  if (t >= SLIP + 0.5) { o.brows = 'worried'; o.mouth = 'grit'; }
  pin(c, 320, base, h, o);
  /* where his face touches the glass, a little lighter */
  if (slide < 0.9) { c.save(); c.globalAlpha = 0.22 * (1 - slide); oval(c, 320, base - 0.8 * h * sy, 0.16 * h * sx, 0.13 * h * sy, 2081).fill('#FFFFFF'); c.restore(); }
  /* the smudges he leaves: his face, and two streaks under the gloves */
  const gy0 = 300, gy = gy0 + hands * 520;
  c.save(); c.globalAlpha = 0.18 * seg(t, SLIDE, SLIDE + 0.5);
  oval(c, 320, FACE_Y, 0.16 * h * 1.55, 0.13 * h * 0.82, 2082).fill('#E8E4F0');
  for (const s of [-1, 1]) {
    /* four finger streaks a glove drags down the glass, a little wavy, thinning as they go */
    const x = 320 + s * 236;
    for (let i = 0; i < 4; i++) {
      const fx = x + s * (-0.5 + i * 0.3) * 60, top = gy0 - 70 + Math.abs(i - 1.5) * 8, bot = gy - 70;
      if (bot <= top) continue;
      new Pen(c, 2083 + i + s * 5).m(fx, top).q(fx + 6 * Math.sin(i + s), (top + bot) / 2, fx - 3, bot).ink(9 - i % 2 * 2, '#F4F0FA');
    }
  }
  c.restore();
  /* the gloves, pressed: one lifts to wave, which is what does it */
  for (const s of [-1, 1]) {
    let x = 320 + s * 236, y = gy, lift = 0;
    if (s > 0 && t >= WAVE && t < SLIP + 0.1) { lift = Math.sin(seg(t, WAVE, WAVE + 0.12) * Math.PI / 2); y -= 30 * lift; }
    if (s > 0 && t >= SLIP + 0.1 && t < SLIP + 0.2) lift = 1 - seg(t, SLIP + 0.1, SLIP + 0.2);
    const wave = s > 0 && t >= WAVE && t < SLIP ? Math.sin((t - WAVE) * 22) * 0.35 : 0;
    palm(c, x, y, 120, s, wave, lift, 2090 + (s > 0 ? 10 : 0));
  }
  /* the glass itself, in front of everything */
  c.save(); c.globalAlpha = 0.14; c.fillStyle = '#FFFFFF';
  new Pen(c, 2110).m(40, -10).l(170, -10).l(-10, 300).l(-10, 120).z().fill('#FFFFFF');
  new Pen(c, 2111).m(200, -10).l(240, -10).l(-10, 420).l(-10, 360).z().fill('#FFFFFF');
  c.restore();
  if (t >= GONE && t < OUT) { /* the last of the fingers, squeaking out at the bottom */ }
}
/* a glove pressed flat on glass: the palm, four fingers splayed, the thumb */
function palm(c, x, y, s, flip, wave, lift, id) {
  c.save(); c.translate(x, y); c.scale(flip, 1); c.rotate(wave);
  const sc = 1 - 0.12 * lift, lw = Math.max(1.6, s * 0.03);
  c.scale(sc, sc);
  if (lift > 0) { c.globalAlpha *= 1; }
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(-0.5 + i * 0.3); c.translate(0, -0.18 * s);
    new Pen(c, id + i).m(-0.075 * s, 0).l(-0.07 * s, -0.42 * s).q(0, -0.52 * s, 0.07 * s, -0.42 * s).l(0.075 * s, 0).z().fill(COL.glove).ink(lw);
    line(c, -0.035 * s, -0.3 * s, 0.035 * s, -0.3 * s, lw * 0.6, id + 5 + i, 'rgba(26,20,16,0.4)');
    c.restore();
  }
  c.save(); c.rotate(-1.35); c.translate(0, -0.2 * s);
  new Pen(c, id + 9).m(-0.08 * s, 0).l(-0.07 * s, -0.26 * s).q(0, -0.34 * s, 0.07 * s, -0.26 * s).l(0.08 * s, 0).z().fill(COL.glove).ink(lw);
  c.restore();
  oval(c, 0, 0, 0.3 * s, 0.27 * s, id + 8).fill(COL.glove).ink(lw);
  c.globalAlpha *= 0.35; oval(c, 0.02 * s, -0.02 * s, 0.18 * s, 0.15 * s, id + 7).fill('#E4E8F2');
  c.restore();
}
