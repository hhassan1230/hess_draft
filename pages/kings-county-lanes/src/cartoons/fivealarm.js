/* ---------- No. 19 · Five Alarm (the fifth strike in a row: the first of the streak's five) ----------
   The deck is on fire. The bell; Bev comes down a pole from the masking unit in a helmet with a 6 on it: "Everybody
   stay calm!" Her hose stops three inches short of the fire, and a dimension line says so. One drop. The rack passes a
   bucket hand to hand from the pit; Deuce throws it, and the fire comes back bigger. Then the ball, on fire itself,
   through the lot of them: the pins and their buckets go up, the water comes down, the fire goes out. Bev looks down
   her nozzle, and now it works. Card: THIS IS A FIVE-ALARM STREAK. (The room's: the pole, the dimension line, the
   nozzle.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, ball, puff, bubble, speed, shake } from './kit.js';
import { DY, PIN_H, BALL_R, CAST, at, deckSet, intertitle } from './sets.js';

const POLE = 152, SLIDE = 0.45, LANDS = 0.95, RUN = 1.45, TAUT = 1.85, DROP = 2.22, BRIG = 2.5, THROW = 3.2, WHOOMP = 3.34, IN = 3.58, BS = 1350;
const OUT = 4.05, LOOK = 4.45, SPLOOSH = 4.8, CARD = 5.2, FX0 = 276, FX1 = 478, BX = 183;
const TIP = { x: 0, y: 0 };                                  /* where Bev's nozzle ends, this frame */
const bx = (t) => -40 + (t - IN) * BS;
const hitAt = (x) => IN + (x + 40 - 30) / BS;
/* the brigade's order: from the pit, hand to hand, to Deuce at the front */
const LINE = [10, 9, 8, 7, 5, 4, 3, 2];
const RACK = CAST.filter((r) => r[0] !== 6);
export const FIVEALARM = {
  id: 'fivealarm', no: 19, title: 'Five Alarm', pool: 'streak', len: 6.6,
  cues: [[0.04, 'bell', 0.7], [SLIDE, 'whoosh'], [LANDS, 'bonk'], [RUN, 'legs'], [TAUT, 'boing'], [DROP + 0.05, 'bloop'], [2.42, 'splash'],
    [2.6, 'fwip'], [2.8, 'fwip'], [3.0, 'fwip'], [WHOOMP - 0.02, 'splash'], [WHOOMP, 'whoomp'], [3.46, 'take'], [IN - 0.06, 'rumble', 0.35], [hitAt(259), 'crash'], [hitAt(259) + 0.02, 'bonkBig'],
    [OUT - 0.1, 'sizzle', 0.7], [SPLOOSH, 'splash'], [SPLOOSH + 0.05, 'boing'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, ['THIS IS A', 'FIVE-ALARM STREAK.']); return; }
    const ta = twos(t), hk = seg(t, hitAt(259), hitAt(259) + 0.3), fk = fireK(t);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.12, 1.12); c.translate(-300, -242);
    if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 6 * (1 - hk)), shake(Math.cos(t * 75) * 4 * (1 - hk)));
    else if (t >= WHOOMP && t < WHOOMP + 0.2) c.translate(shake(Math.sin(t * 80) * 3), 0);
    boil(0, 0); deckSet(c, t); wall(c, t, ta); boil(Math.floor(ta * 12));
    flames(c, ta, fk, DY - 20, 250, 452, 30, 0.9, 9500);
    smoke(c, t, fk);
    rack(c, t, ta, fk);
    flames(c, ta, fk, DY + 16, FX0, FX1, 24, 0.75, 9530);
    water(c, t);
    if (t >= OUT - 0.1 && t < OUT + 0.9) for (let i = 0; i < 5; i++) puff(c, FX0 + 20 + i * 44, DY - 10 - (t - OUT) * 60, 26, seg(t, OUT - 0.1 + i * 0.05, OUT + 0.7 + i * 0.05), 9560 + i, 6, '#E9E2D6');
    /* the ball, on fire */
    if (t >= IN && t < IN + 0.45) {
      const x = bx(t), y = DY - BALL_R + 2;
      for (let i = 0; i < 4; i++) flame(c, x - BALL_R * 0.6 - i * 16, y + BALL_R * 0.2, 22 - i * 3, 34 - i * 5, ta * 20 + i, 9570 + i, 1, -1.35);
      speed(c, x - BALL_R, y, 80, BALL_R * 1.2, 5, 9575, 1, 0.8);
      ball(c, x, y, BALL_R, x / BALL_R, 9576);
    }
    bev(c, t, ta);
    measure(c, t);
    if (t >= 1.0 && t < 1.62) bubble(c, 224, 176, 'Everybody stay calm!', 178, 232, 22, 9580, false, seg(t, 1.0, 1.12));
    c.restore();
  },
};
/* how much fire: all of it; more after the bucket; none once the water comes down */
const fireK = (t) => (t < WHOOMP ? 1 : t < OUT - 0.1 ? lerp(1, 1.55, E.out3(seg(t, WHOOMP, WHOOMP + 0.12))) : 1.55 * (1 - E.out2(seg(t, OUT - 0.1, OUT + 0.35))));

/* a flame: a tongue with a wobbling tip, three colours in, an ink edge */
function flame(c, x, y, w, h, ph, id, k, rot) {
  if (h * k < 2) return;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, k);
  const tip = Math.sin(ph) * w * 0.28;
  const tongue = (s, col, idd) => new Pen(c, idd).m(-w * 0.5 * s, 0).q(-w * 0.62 * s, -h * 0.5 * s, tip * s, -h * s).q(w * 0.62 * s, -h * 0.48 * s, w * 0.5 * s, 0).z().fill(col);
  tongue(1, '#E8401A', id).ink(1.6, '#6A140A');
  tongue(0.66, '#FFB347', id + 1);
  tongue(0.34, '#FFF1C4', id + 2);
  c.restore();
}
function flames(c, ta, k, y, x0, x1, step, sz, id) {
  if (k <= 0.01) return;
  for (let i = 0, x = x0; x <= x1; i++, x += step) {
    const h = (52 + rnd(i, 1, id) * 46) * sz * (0.85 + 0.15 * Math.sin(ta * 22 + i * 1.7));
    flame(c, x + (i ? (rnd(i, 2, id) - 0.5) * 8 : 0), y, 34 * sz, h, ta * 18 + i * 2.1, id + i * 3, k);
  }
}
function smoke(c, t, k) {
  if (k <= 0.05) return;
  c.save(); c.globalAlpha *= Math.min(1, k) * 0.7;
  for (let i = 0; i < 6; i++) { const u = ((t * 0.35 + i / 6) % 1); oval(c, 270 + i * 34 + Math.sin(t * 2 + i) * 8, 230 - u * 150, 22 + u * 30, 16 + u * 20, 9590 + i).fill('rgba(70,60,66,0.6)'); }
  c.restore();
}
/* the left wall: the alarm box, its bell, the hose reel; the pole down through the masking unit */
function wall(c, t, ta) {
  const ring = t < 0.75 ? Math.sin(ta * 70) * 2 : 0;
  oval(c, 92 + ring, 172, 14, 11, 9600).fill('#C8262F').ink(2); line(c, 92, 183, 92, 192, 2, 9601);
  new Pen(c, 9602).m(76, 196).l(108, 196).l(108, 236).l(76, 236).z().fill('#C8262F').ink(2);
  new Pen(c, 9603).m(81, 201).l(103, 201).l(103, 222).l(81, 222).z().fill('rgba(200,230,240,0.4)').ink(1.4);
  line(c, 84, 204, 96, 218, 1, 9604, '#FFFFFF'); line(c, 96, 204, 88, 220, 1, 9605, '#FFFFFF');
  text(c, 'FIRE', 92, 230, 9, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  new Pen(c, 9606).m(56, 242).l(128, 242).l(128, 268).l(56, 268).z().fill('#F4EEDD').ink(1.4);
  text(c, 'IN CASE OF STREAK', 92, 250, 8.5, { font: FONT.cond, weight: 800, col: '#B8262F' });
  text(c, 'BREAK GLASS', 92, 261, 8.5, { font: FONT.cond, weight: 800, col: INK });
  /* the reel */
  oval(c, 46, 300, 22, 22, 9607).fill('#B8262F').ink(2.2); oval(c, 46, 300, 7, 7, 9608).fill('#8A90A0').ink(1.4);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (t >= RUN && t < TAUT ? t * 18 : 0); line(c, 46, 300, 46 + Math.cos(a) * 18, 300 + Math.sin(a) * 18, 2, 9609 + i, '#6A1018'); }
  /* the pole */
  oval(c, POLE, 72, 12, 4, 9614).fill('#0B0608');
  line(c, POLE, 72, POLE, DY + 14, 7, 9615, INK); line(c, POLE, 72, POLE, DY + 14, 4.5, 9616, '#E8C66A');
}
/* a fire bucket: red, FIRE on it, water at the top */
function bucket(c, x, y, s, rot, full, id) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  new Pen(c, id).m(-11, -10).l(11, -10).l(8, 10).l(-8, 10).z().fill('#C8262F').ink(1.6);
  if (full) oval(c, 0, -10, 11, 3, id + 1).fill('#7FC4E8').ink(1);
  curve(c, -11, -10, 0, -22, 11, -10, 1.4, id + 2);
  text(c, 'FIRE', 0, 1, 7, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  c.restore();
}
/* the rack, Bev's spot empty: in the fire, the hot-foot; the bucket, hand to hand; everyone's for the second go; up */
function rack(c, t, ta, fk) {
  const order = RACK.slice().sort((a, b) => b[2] - a[2]);
  const holder = t >= BRIG && t < THROW ? LINE[Math.min(LINE.length - 1, Math.floor((t - BRIG) / ((THROW - BRIG) / LINE.length)))] : null;
  for (const [n, x0, d, look] of order) {
    const [x, y, k] = at(x0, d), h = PIN_H * 0.92 * k, hit = hitAt(x - 30);
    const o = Object.assign({ id: 9620 + n, legs: 0.1 }, look);
    if (n === 8) o.open = 0;
    if (t < hit) {
      const hop = fk > 0.2 ? Math.abs(Math.sin(ta * 15 + n * 1.3)) * 5 : 0;
      o.legs = 0.1 + hop / h; o.run = fk > 0.2 && t < BRIG ? ta * 20 + n : null;
      o.take = t < 0.5 ? 0.4 : 0; o.brows = 'worried'; o.mouth = n === 8 ? 'o' : 'open'; o.look = [-0.6, -0.2];
      o.arms = { l: [0.08, -0.3, 0.16, -0.62, true], r: [0.08, -0.3, 0.16, -0.62, true] };
      if (t >= BRIG && t < WHOOMP) { o.take = 0; o.mouth = n === 8 ? 'o' : 'flat'; o.brows = 'flat'; o.look = [-1, 0]; o.arms = { l: [0.06, -0.06, 0.2, -0.2, true], r: [0.06, -0.06, 0.2, -0.2, true] }; }
      if (holder === n) o.arms = { l: [0.06, -0.3, -0.06, -0.62, true], r: [0.06, -0.3, -0.06, -0.62, true] };
      if (n === 10 && t >= 2.36 && t < 2.5) { o.rot = 0.5; o.arms = { r: [0.2, 0.1, 0.36, 0.3, true] }; }
      if (n === 2 && t >= THROW - 0.06 && t < WHOOMP) { o.rot = -0.25; o.arms = { l: [0.1, -0.3, 0.3, -0.5, true], r: [0.1, -0.3, -0.1, -0.55, true] }; }
      if (t >= WHOOMP && t < WHOOMP + 0.24) { o.take = 0.75; o.mouth = 'o'; }
      if (t >= 3.42) { o.take = 0; o.brows = 'angry'; o.mouth = 'grit'; o.look = [-0.4, 0]; o.arms = { l: [0.06, -0.3, -0.04, -0.62, true], r: [0.06, -0.3, -0.04, -0.62, true] }; }
      pin(c, x, y, h, o);
      if (n === 2 && t >= WHOOMP && t < 3.42) soot(c, x, y - 0.1 * h, h);
      if (t >= 3.42) bucket(c, x, y - 0.1 * h - 1.1 * h, k * 1.1, 0, true, 9700 + n * 4);
    } else {
      const u = t - hit; if (u > 1.2) continue;
      o.take = 0.9; o.legs = 0.16; o.rot = (rnd(n, 1, 9640) - 0.4) * 11 * u;
      o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] };
      const px = x + (240 + rnd(n, 2, 9640) * 320) * u, py = y - (900 + rnd(n, 3, 9640) * 380) * u + 900 * u * u;
      pin(c, px, py, h, o);
      bucket(c, px + 30 * u, py - h * 1.2 - 200 * u, k * 1.1, u * (6 + n), u < 0.12, 9700 + n * 4);
    }
  }
  /* the bucket, on its way down the line */
  if (t >= 2.4 && t < THROW) {
    const per = (THROW - BRIG) / LINE.length, i = Math.max(0, Math.floor((t - BRIG) / per)), u = t < BRIG ? 0 : ((t - BRIG) % per) / per;
    const p = (n) => { const r = CAST.find((q) => q[0] === n), [x, y, k] = at(r[1], r[2]); return [x, y - 0.08 * PIN_H * k - 1.12 * PIN_H * 0.92 * k]; };
    let [x, y] = p(LINE[Math.min(i, LINE.length - 1)]);
    if (t < BRIG) { const r = p(10); x = r[0] + 34; y = DY + 6 - seg(t, 2.4, 2.5) * 40; }
    else if (i < LINE.length - 1 && u > 0.55) { const [x2, y2] = p(LINE[i + 1]), k = E.io(seg(u, 0.55, 1)); x = lerp(x, x2, k); y = lerp(y, y2, k) - Math.sin(k * Math.PI) * 18; }
    bucket(c, x, y, 1.1, 0, true, 9690);
  }
  /* Deuce's throw: the water over the front of the fire */
  if (t >= THROW && t < WHOOMP + 0.05) {
    const k = seg(t, THROW, WHOOMP), x = lerp(244, 304, k), y = lerp(232, DY + 2, E.in2(k)) - Math.sin(k * Math.PI) * 30;
    new Pen(c, 9695).m(x - 14, y).q(x - 4, y - 14, x + 16, y - 6).q(x + 12, y + 8, x - 14, y).z().fill('#7FC4E8').ink(1.4, '#2A5A7A');
  }
}
function soot(c, x, y, h) { c.save(); c.globalAlpha *= 0.55; oval(c, x, y - 0.78 * h, 0.2 * h, 0.16 * h, 9696).fill('#2A2020'); c.restore(); }
/* the water from the buckets, down over the fire */
function water(c, t) {
  if (t < hitAt(259) + 0.08 || t > OUT + 0.4) return;
  for (let i = 0; i < 14; i++) {
    const t0 = hitAt(259) + 0.08 + rnd(i, 1, 9720) * 0.2, u = t - t0; if (u < 0) continue;
    const x = 280 + rnd(i, 2, 9720) * 180 + u * 40, y = 140 + rnd(i, 3, 9720) * 50 + 600 * u * u;
    if (y > DY + 10) continue;
    new Pen(c, 9721 + i).m(x, y - 10).q(x + 6, y, x, y + 5).q(x - 6, y, x, y - 10).z().fill('#7FC4E8').ink(1.2, '#2A5A7A');
  }
}
/* Bev: down the pole, the hose, the stop three inches short, the drop; the nozzle to her eye; the water */
const gear = (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 80); c.clip();
  c.fillStyle = '#2A2620'; c.fillRect(-0.3 * h, -0.62 * h, 0.6 * h, 0.64 * h);
  c.fillStyle = '#E8D04A'; c.fillRect(-0.3 * h, -0.2 * h, 0.6 * h, 0.035 * h); c.fillRect(-0.3 * h, -0.42 * h, 0.6 * h, 0.035 * h);
  c.restore();
  pinBody(c, 0, 0, h, id + 80).ink(lw);
};
function helmet(c, x, y, h, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, id).m(-0.3 * h, 0.02 * h).q(-0.24 * h, -0.2 * h, 0, -0.22 * h).q(0.24 * h, -0.2 * h, 0.34 * h, 0.04 * h).l(0.38 * h, 0.08 * h).l(-0.32 * h, 0.06 * h).z().fill('#C8262F').ink(2);
  new Pen(c, id + 1).m(-0.09 * h, -0.2 * h).l(0.09 * h, -0.2 * h).l(0.08 * h, 0.0).l(-0.08 * h, 0.0).z().fill('#E8C66A').ink(1.4);
  text(c, '6', 0, -0.1 * h, 0.13 * h, { font: FONT.display, weight: 900, col: INK });
  c.restore();
}
function bev(c, t, ta) {
  const h = PIN_H * 1.04, base = DY + 14;
  let x = POLE + 0.2 * h, y = base, run = null, rot = 0;
  const o = { id: 9660, legs: 0.12, brows: 'worried', mouth: 'frown', look: [0.8, 0], dress: gear };
  if (t < LANDS) {
    const k = E.in2(seg(t, SLIDE, LANDS)); y = lerp(150, base, k);
    o.arms = { l: [-0.04, -0.3, -0.03, -0.6, true], r: [0.02, -0.28, -0.26, -0.46, true] }; o.legs = 0.16; o.look = [0, 0.4];
    if (t < SLIDE) y = 150 - 200 * (1 - seg(t, 0, SLIDE));
  } else if (t < RUN) {
    o.arms = { l: [-0.1, 0.1, -0.34, 0.06, true], r: [0.1, 0.05, 0.3, 0.02, true] };
    if (t >= 1.0 && t < 1.62) { o.talk = Math.sin(ta * 34) > 0 ? 1 : 0; o.mouth = null; }
  } else {
    const k = E.in2(seg(t, RUN, TAUT)); x = lerp(POLE + 0.2 * h, BX, k);
    run = t < 2.7 ? ta * 30 : null; o.run = run; o.legs = 0.14;
    rot = t >= TAUT ? 0.14 + Math.sin(seg(t, TAUT, TAUT + 0.25) * Math.PI * 3) * 0.06 * (1 - seg(t, TAUT, TAUT + 0.3)) : 0.06;
    o.arms = { l: [-0.1, 0.1, -0.34, 0.06, true], r: [0.1, 0.05, 0.3, 0.02, true] };
    if (t >= 2.0) { o.look = [0.6, 0.6]; o.brows = 'sad'; }
    if (t >= BRIG) { o.look = [1, -0.2]; o.brows = 'flat'; o.mouth = 'flat'; rot = 0; }
    if (t >= WHOOMP && t < 3.6) { o.take = 0.6; }
    if (t >= LOOK) { o.look = [0, -0.3]; o.brows = 'up'; o.arms = { l: [0.02, -0.2, 0.06, -0.38, true], r: [0.12, -0.2, 0.0, -0.42, true] }; }
    if (t >= SPLOOSH) { rot = -0.22 * E.out2(seg(t, SPLOOSH, SPLOOSH + 0.15)); x -= 10 * E.out2(seg(t, SPLOOSH, SPLOOSH + 0.15)); o.open = 0.1; o.mouth = 'o'; o.brows = null; }
  }
  o.rot = rot;
  /* the hose, from the reel to her hands (her right hand, turned with her) */
  const rp = (lx, ly) => [x + lx * Math.cos(rot) - ly * Math.sin(rot), y + lx * Math.sin(rot) + ly * Math.cos(rot)];
  const [hx, hy] = rp(0.47 * h, -0.53 * h);
  if (t >= LANDS) curve(c, 52, 316, (52 + hx) / 2, t >= TAUT ? hy + 8 : DY + 30, hx - 0.32 * h, hy + 6, 5, 9661, '#6A1018');
  pin(c, x, y, h, o);
  /* the helmet on her head, off at the sploosh */
  const top = [x + Math.sin(rot) * 0.98 * h, y - 0.12 * h - Math.cos(rot) * 0.98 * h];
  if (t < SPLOOSH) helmet(c, top[0], top[1] + 0.06 * h, h, rot, 9665);
  else { const u = t - SPLOOSH; helmet(c, top[0] - 90 * u, top[1] - 260 * u + 600 * u * u, h, -u * 9, 9665); }
  /* the nozzle */
  const looking = t >= LOOK;
  const nx = looking ? x + 0.12 * h : hx, ny = looking ? y - 0.12 * h - 0.8 * h : hy;
  TIP.x = nx + Math.cos(looking ? -Math.PI * 0.86 : rot) * 0.12 * h; TIP.y = ny + Math.sin(looking ? -Math.PI * 0.86 : rot) * 0.12 * h;
  if (t < LANDS) return;
  c.save(); c.translate(nx, ny); c.rotate(looking ? -Math.PI * 0.86 : rot);
  new Pen(c, 9667).m(-0.06 * h, -0.035 * h).l(0.12 * h, -0.02 * h).l(0.12 * h, 0.02 * h).l(-0.06 * h, 0.035 * h).z().fill('#E8C66A').ink(1.6);
  c.restore();
  /* one drop */
  if (t >= DROP && t < DROP + 0.3) { const k = E.in2(seg(t, DROP, DROP + 0.3)), dx = hx + 0.12 * h, dy = hy + 4 + k * (DY + 6 - hy); new Pen(c, 9668).m(dx, dy - 7).q(dx + 4, dy, dx, dy + 3).q(dx - 4, dy, dx, dy - 7).z().fill('#7FC4E8').ink(1.2, '#2A5A7A'); }
  /* the water, at last, in her face */
  if (t >= SPLOOSH && t < SPLOOSH + 0.3) {
    const k = seg(t, SPLOOSH, SPLOOSH + 0.3);
    new Pen(c, 9669).m(nx, ny).l(nx - 46 * (0.4 + k), ny - 10).l(nx - 40 * (0.4 + k), ny + 26).z().fill('rgba(127,196,232,0.85)').ink(1.4, '#2A5A7A');
  }
  if (t >= SPLOOSH + 0.15) for (let i = 0; i < 6; i++) { const u = t - SPLOOSH - 0.15, dx = x + (rnd(i, 1, 9670) - 0.5) * 0.5 * h, dy = y - 0.7 * h + 300 * u * u + i * 5; if (dy < DY + 10) new Pen(c, 9671 + i).m(dx, dy - 6).q(dx + 3, dy, dx, dy + 3).q(dx - 3, dy, dx, dy - 6).z().fill('#7FC4E8').ink(1, '#2A5A7A'); }
}
/* the dimension line: the nozzle's tip, the fire's edge, the gap between them */
function measure(c, t) {
  if (t < 1.95 || t >= BRIG + 0.3) return;
  const a = E.out2(seg(t, 1.95, 2.1)), tip = TIP.x, edge = FX0 - 34 * 0.75 * 0.5, y = TIP.y - 34;
  c.save(); c.globalAlpha *= a;
  /* drafting lines: blue, with a white edge so they read on the pins and on the dark alike */
  const dl = (x1, y1, x2, y2, id) => { line(c, x1, y1, x2, y2, 4, id, '#FFFFFF'); line(c, x1, y1, x2, y2, 1.8, id + 1, '#22305A'); };
  for (const x of [tip, edge]) dl(x, y - 10, x, y + 26, 9680 + (x | 0) * 2);
  dl(tip - 24, y, tip, y, 9690); dl(edge, y, edge + 24, y, 9692);
  for (const [x, s] of [[tip, -1], [edge, 1]]) new Pen(c, 9684 + s).m(x, y).l(x + s * 8, y - 4.5).l(x + s * 8, y + 4.5).z().fill('#22305A').ink(1.2, '#FFFFFF');
  const mx = (tip + edge) / 2, ly = y - 46;
  dl(mx, ly + 9, mx, y - 3, 9694);
  new Pen(c, 9686).m(mx - 24, ly - 9).l(mx + 24, ly - 9).l(mx + 24, ly + 9).l(mx - 24, ly + 9).z().fill('#FFFDF6').ink(1.8, '#22305A');
  text(c, '3 in.', mx, ly + 1, 13, { font: FONT.cond, weight: 800, col: '#22305A' });
  c.restore();
}
