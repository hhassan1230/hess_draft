/* ---------- No. 23 · Chain of Events (the ninth strike in a row: the streak's fifth) ----------
   The ball taps Big Vic, who kicks a rental shoe, which flips a pickle out of the snack bar's jar, which lands on a
   bodega cat. The cat goes out the door after a pigeon, over the rooftops and the bridge, while a calendar sheds four
   pages. The pigeon comes back in the window and taps Rose, who is reading LOCAL PIN STILL STANDING; the paper spins up
   into the lens with the news. Card: DELIVERY TIME: 4 TO 6 WEEKS. (The room's: the pigeon, and the headline staying
   true until the last second.) */
import { W, H, INK, COL, FONT, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, speed, puff, zee, shake, stay, MOTION } from './kit.js';
import { DY, PIN_H, VIC_H, BALL_R, CAST, at, deckSet, intertitle } from './sets.js';

const TAP = 0.42, TIP = 0.6, KICK = 0.66, S2 = 1.25, HITJAR = 1.4, LANDS = 1.66, COO = 1.86, GO = 1.98, S3 = 2.2,
  S4 = 4.5, PAGE = [4.68, 4.9, 5.12, 5.34], S5 = 5.7, S6 = 6.0, PERCH = 6.22, PECK = 6.34, TOPPLE = 6.48, DROP = 6.7,
  S7 = 7.05, SLAM = 7.3, CARD = 7.6;
const VX = 205, BX = 146, ROSE = at(415, 1.5), FALL = { 2: 0.76, 3: 0.76, 4: 0.9, 5: 0.9, 6: 0.9, 7: 1.04, 8: 1.04, 9: 1.04 };
const FLAIL = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] };
export const CHAIN = {
  id: 'chain', no: 23, title: 'Chain of Events', pool: 'streak', len: 8.9,
  cues: [[0.02, 'roller', 0.4], [TAP, 'tap'], [KICK, 'fwip'], [0.82, 'bonk'], [0.96, 'bonk'], [1.1, 'bonk'], [1.23, 'pat'],
    [S2 + 0.04, 'whoosh'], [HITJAR, 'clank'], [HITJAR + 0.04, 'fwip'], [LANDS, 'pat'], [LANDS + 0.05, 'meow'], [COO, 'coo'], [GO, 'flutter', 0.3], [GO + 0.05, 'whoosh'],
    [S3 + 0.1, 'flutter', 0.5], [S3 + 0.52, 'horn'], [S3 + 1.14, 'whoosh'], [S3 + 1.62, 'slide', 0.25], [S3 + 1.9, 'flutter', 0.3], [S3 + 2.06, 'screech'], [S3 + 2.2, 'meow'],
    [PAGE[0], 'fwip'], [PAGE[1], 'fwip'], [PAGE[2], 'fwip'], [PAGE[3], 'fwip'], [4.98, 'rustle', 0.2],
    [S5 + 0.04, 'coo'], [S6 + 0.02, 'flutter', 0.22], [PECK, 'tap'], [PECK + 0.1, 'blink'], [TOPPLE + 0.06, 'fwip'], [DROP + 0.06, 'crash'], [6.94, 'coo'],
    [S7, 'whoosh'], [SLAM, 'stamp'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, ['DELIVERY TIME:', '4 TO 6 WEEKS.']); return; }
    const ta = twos(t);
    c.save();
    if (t < S2) deck(c, t, ta, false);
    else if (t < S3) snack(c, t, ta);
    else if (t < S4) brooklyn(c, t - S3, ta);
    else if (t < S5) weeks(c, t, ta);
    else if (t < S6) transom(c, t - S5, ta);
    else if (t < S7) deck(c, t, ta, true);
    else headline(c, t - S7, ta);
    c.restore();
  },
};

/* ---- the Deck: first the tap and the dominoes; weeks later, the pigeon ---- */
function deck(c, t, ta, late) {
  c.translate(W / 2, H / 2); c.scale(1.3, 1.3); c.translate(-320, -270);
  const hk = late ? seg(t, DROP + 0.08, DROP + 0.34) : 0;
  if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 5 * (1 - hk)), shake(Math.cos(t * 70) * 3 * (1 - hk)));
  boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
  /* the rest of the rack goes over a row at a time; weeks later they are where they fell */
  const order = CAST.filter((r) => r[0] !== 10).sort((a, b) => b[2] - a[2]);
  for (const [n, x0, d, look] of order) {
    const [x, y, k] = at(x0, d), o = Object.assign({ id: 9700 + n, legs: 0.06 }, look);
    if (late || t >= FALL[n]) {
      o.rot = lie(t, FALL[n], n, late);
      if (late) { o.open = n === 8 ? 0 : 0.45; o.mouth = n === 8 ? 'o' : 'flat'; o.brows = 'flat'; }
      else { o.take = 0.5 * (1 - seg(t, FALL[n] + 0.2, FALL[n] + 0.5)); o.mouth = 'o'; o.brows = 'up'; o.arms = FLAIL; }
    } else if (t >= TAP) { o.look = [-1, 0]; o.brows = 'worried'; o.mouth = 'gulp'; }
    pin(c, x, y, PIN_H * k, o);
    if (late && n === 8) { const r = o.rot, hx = x + Math.sin(r) * PIN_H * k * 0.9, hy = y - Math.cos(r) * PIN_H * k * 0.9; const z = (t * 1.4) % 1; zee(c, hx + 8 + z * 14, hy - 18 - z * 26, 14 + z * 6, 1 - z, 9790); }
  }
  /* the ball: slow, and it stops against Vic, and stays */
  const bx = late ? BX : lerp(-90, BX, E.out2(seg(t, 0, TAP)));
  ball(c, bx, DY - BALL_R + 4, BALL_R, bx / BALL_R, 9721);
  vic(c, t, late);
  if (!late) {
    if (t < KICK) shoe(c, 174, DY + 13, 42, 0, 9725);
    else { const k = t - KICK; if (k < 0.5) { speed(c, 174 - 560 * k + 22, DY + 13 - 820 * k + 700 * k * k, 40, 18, 3, 9727, -1, 0.7); shoe(c, 174 - 560 * k, DY + 13 - 820 * k + 700 * k * k, 42, -k * 14, 9725); } }
    rose(c, t, false);
    return;
  }
  web(c, BX + 4, DY - BALL_R - 26, 44, 0.5, 2.6, 1, 9730);
  web(c, 330, 292, 48, 0.25, 2.9, 1, 9740);
  rose(c, t, true);
  /* weeks: webs on the ball and over the pile */
  pigeonLate(c, t);
  puff(c, 506, DY + 6, 54, seg(t, DROP + 0.16, DROP + 0.62), 9760, 8);
}
function lie(t, t0, n, late) {
  const flat = 1.36 + (rnd(n, 1, 9705) - 0.5) * 0.14;
  if (late) return flat;
  const k = seg(t, t0, t0 + 0.2), u = t - t0 - 0.2;
  return E.in2(k) * flat - (u > 0 ? Math.sin(u * 34) * 0.08 * Math.max(0, 1 - u * 5) : 0);
}
function vic(c, t, late) {
  const o = { id: 1, cap: true, legs: 0.08, look: [-1, 0.3], brows: 'worried', mouth: 'gulp' };
  if (late) { o.rot = 1.36; o.open = 0.45; o.look = [0, 0]; o.brows = 'flat'; o.mouth = 'flat'; }
  else if (t >= TIP) {
    const k = seg(t, TIP, TIP + 0.22), u = t - TIP - 0.22;
    o.rot = E.in2(k) * 1.36 - (u > 0 ? Math.sin(u * 34) * 0.08 * Math.max(0, 1 - u * 5) : 0);
    o.take = 0.6 * (1 - seg(t, TIP + 0.3, TIP + 0.6)); o.mouth = 'o'; o.brows = 'up'; o.arms = FLAIL;
  } else if (t >= TAP) { o.rot = -Math.sin((t - TAP) * 28) * 0.07; o.look = [-0.6, 0.8]; o.brows = 'up'; o.mouth = 'o'; o.take = 0.3; }
  pin(c, VX, DY, VIC_H, o);
}
/* Rose, reading at the back; weeks later the pigeon, and then the pit */
function rose(c, t, late) {
  const [x0, y0, k0] = ROSE, h = PIN_H * k0;
  let x = x0, y = y0;
  const o = { id: 10, legs: 0.06, brows: 'angry', mouth: 'flat', look: [-0.3 + Math.sin(t * 5) * 0.25, 0.7] };
  if (!late && t > 1.02 && t < 1.2) o.look = [-1, 0.2];                                   /* a look at the pile; back to the paper */
  if (late && t >= PECK + 0.06) { o.look = [0, -1]; o.brows = 'up'; o.mouth = 'o'; }
  if (late && t >= TOPPLE) {
    o.rot = 1.5 * E.in2(seg(t, TOPPLE, DROP)) + 0.5 * seg(t, DROP, DROP + 0.2); o.take = 0.6; o.arms = FLAIL;
    x += 70 * E.in2(seg(t, DROP, DROP + 0.12)); y += 330 * E.in2(seg(t, DROP + 0.04, DROP + 0.3));
  }
  pin(c, x, y, h, o);
  const px = x0, py = y0 - 0.43 * h, pk = late ? seg(t, TOPPLE + 0.04, TOPPLE + 0.4) : 0;
  if (pk <= 0) { frontPage(c, px, py, 0.115, 0, 9745, 0); mitt(c, px - 31, py, 6, -1, 9746); mitt(c, px + 31, py, 6, 1, 9748); }
  else if (pk < 1) frontPage(c, px - 60 * pk, py - 420 * pk, 0.115 + 0.12 * pk, pk * 9, 9745, 0);
}
function pigeonLate(c, t) {
  const flap = Math.floor(t * 16) % 2 ? 'up' : 'down', s = 40, foot = 0.38 * s;
  const tx = ROSE[0], ty = ROSE[1] - 1.06 * PIN_H * ROSE[2] - foot;                      /* standing on Rose's head */
  if (t < PERCH) { const k = E.out2(seg(t, S6, PERCH)); pigeon(c, lerp(-40, tx, k), lerp(96, ty, k) - Math.sin(k * Math.PI) * 50, s, 1, flap, 9750, 0); return; }
  if (t < TOPPLE) { pigeon(c, tx, ty, s, 1, 'fold', 9750, t >= PECK && t < PECK + 0.1 ? 1 : 0); return; }
  const k = E.out2(seg(t, TOPPLE, TOPPLE + 0.2)), hx = tx + 24 * k, hy = ty - 64 * k;
  if (t < DROP + 0.12) { pigeon(c, hx, hy, s, 1, flap, 9750, 0); return; }
  const l = E.in2(seg(t, DROP + 0.12, 6.92)), lx = 446, ly = 300 - foot;                    /* it lands on the pile, where she stood */
  if (l < 1) pigeon(c, lerp(hx, lx, l), lerp(hy, ly, l), s, -1, flap, 9750, 0);
  else pigeon(c, lx, ly, s, -1, 'fold', 9750, 0);
}

/* ---- the snack bar: the shoe, the jar, the pickle, the cat, the pigeon at the door ---- */
const CATX = 380, BAR = 455, DOOR = 400;
function snack(c, t, ta) {
  boil(0, 0);
  c.fillStyle = '#E9B85A'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.14)'; for (let x = 0; x < W; x += 48) c.fillRect(x, 0, 24, 296);
  new Pen(c, 9600).m(36, 24).l(332, 20).l(334, 136).l(38, 140).z().fill('#1F3A2A').ink(3);
  text(c, 'SNACK BAR', 185, 44, 22, { font: FONT.cond, weight: 800, col: '#FFE9A0' });
  [['HOT DOG', '2.50'], ['PRETZEL', '2.00'], ['NACHOS', '3.00'], ['PICKLE', '.50']].forEach(([a, b], i) => {
    text(c, a, 58, 72 + i * 18, 17, { col: '#F4EEDD', align: 'left' }); text(c, b, 312, 72 + i * 18, 17, { col: '#F4EEDD', align: 'right' });
  });
  doorway(c);
  new Pen(c, 9610).m(-10, 296).l(BAR, 296).l(BAR, 312).l(-10, 312).z().fill('#D9DCE0').ink(2.4);
  new Pen(c, 9611).m(-10, 312).l(BAR - 5, 312).l(BAR - 5, H + 10).l(-10, H + 10).z().fill('#C8262F').ink(2.4);
  c.fillStyle = '#F4EEDD'; c.fillRect(-10, 342, BAR + 5, 12);
  for (const sx of [120, 330]) { line(c, sx, 466, sx, H + 10, 8, 9614 + sx, '#9AA0AA'); new Pen(c, 9612 + sx).m(sx - 42, 456).q(sx, 438, sx + 42, 456).l(sx + 42, 470).l(sx - 42, 470).z().fill('#9A1E26').ink(2.4); }
  boil(Math.floor(ta * 12));
  roller(c, ta);
  new Pen(c, 9675).m(288, 264).l(332, 264).l(332, 296).l(288, 296).z().fill('#C9CDD3').ink(2);
  new Pen(c, 9676).m(296, 264).q(310, 250, 324, 264).z().fill('#FFFFFF').ink(1.4);
  jar(c, 214, 296, t < HITJAR, 9620);
  if (t >= HITJAR && t < HITJAR + 0.5) { const k = t - HITJAR; lid(c, 214 + 320 * k, 156 - 480 * k + 900 * k * k, k * 16, 9650); }
  /* the cat: asleep; the pickle; up like a Halloween cat; gone after the pigeon */
  const hy = 296 - 0.2 * 84;
  if (t < LANDS + 0.03) cat(c, CATX, 296, 84, 'sleep', 0, 9660, t >= LANDS);
  else if (t < GO) { const j = Math.sin(seg(t, LANDS + 0.03, LANDS + 0.25) * Math.PI) * 24; cat(c, CATX, 296 - j, 84, 'startle', 0, 9660, true, 0, t >= COO + 0.04 ? 1 : 0); }
  else { const x = CATX + (t - GO) * 1700, y = x < BAR ? 296 : Math.min(DOOR, 296 + (x - BAR) * 1.4); speed(c, x - 50, y - 26, 70, 30, 5, 9664, 1, 0.8); cat(c, x, y, 84, 'run', ta * 26, 9660, true); }
  const pk = seg(t, HITJAR + 0.03, LANDS);
  if (pk > 0 && pk < 1) pickle(c, lerp(214, CATX + 0.4 * 84 - 1.6, pk), lerp(150, hy - 16.3, pk) - Math.sin(pk * Math.PI) * 170, 36, pk * 12.57 - 0.18 * pk, 9668);
  /* the pigeon at the door, at the popcorn, until the cat looks at it */
  if (t < GO) pigeon(c, 548, DOOR - 0.38 * 46, 46, -1, 'fold', 9670, t < COO ? Math.max(0, Math.sin(ta * 16)) : 0);
  else { const k = t - GO; if (k < 0.3) pigeon(c, 548 + 900 * k, DOOR - 17 - 700 * k, 46, 1, Math.floor(t * 16) % 2 ? 'up' : 'down', 9670, 0); }
  /* the shoe, in from the Deck; off the lid; down behind the counter */
  if (t < HITJAR) { const k = seg(t, S2, HITJAR), x = lerp(690, 246, k), y = lerp(20, 136, k) - Math.sin(k * Math.PI) * 30; speed(c, x + 22, y, 50, 18, 4, 9680, -1, 0.8); shoe(c, x, y, 40, -k * 9, 9682); }
  else { const k = t - HITJAR; c.save(); c.beginPath(); c.rect(-20, -20, W + 40, 316); c.clip(); shoe(c, 246 - 240 * k, 136 - 260 * k + 1500 * k * k, 40, -9 - k * 14, 9682); c.restore(); }
}
function doorway(c) {
  c.save(); c.beginPath(); c.rect(472, 112, 140, DOOR - 112); c.clip();
  c.fillStyle = '#CFE9F2'; c.fillRect(472, 112, 140, DOOR - 112);
  c.fillStyle = '#9A6A50'; c.fillRect(484, 150, 140, 240);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) new Pen(c, 9683 + i * 3 + j).m(500 + i * 56, 168 + j * 70).l(532 + i * 56, 168 + j * 70).l(532 + i * 56, 212 + j * 70).l(500 + i * 56, 212 + j * 70).z().fill('#3A4A5A').ink(1.6);
  c.fillStyle = '#BDB5A6'; c.fillRect(472, 352, 140, 48); line(c, 472, 370, 612, 370, 1.6, 9690, '#8A8276');
  c.restore();
  new Pen(c, 9691).m(460, 102).l(624, 102).l(624, DOOR).l(612, DOOR).l(612, 112).l(472, 112).l(472, DOOR).l(460, DOOR).z().fill('#4A2A1E').ink(2.4);
  new Pen(c, 9692).m(472, 112).l(512, 98).l(512, DOOR + 14).l(472, DOOR).z().fill('#6A3A26').ink(2.4);
  new Pen(c, 9693).m(479, 130).l(505, 121).l(505, 300).l(479, 306).z().fill('rgba(200,230,240,0.6)').ink(1.6);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#1A1410' : '#F4EEDD'; c.fillRect(450 + i * 24, DOOR + j * 20, 24, 20); }
  for (let i = 0; i < 5; i++) oval(c, 516 + i * 13, DOOR + 5 + (i % 2) * 5, 3, 2.6, 9694 + i).fill('#FFF4C4').ink(1);   /* popcorn */
}
function roller(c, ta) {
  new Pen(c, 9695).m(52, 236).l(184, 236).l(184, 241).l(52, 241).z().fill('rgba(220,240,255,0.5)').ink(1.4);
  line(c, 56, 241, 56, 262, 2, 9696); line(c, 180, 241, 180, 262, 2, 9697);
  new Pen(c, 9698).m(56, 262).l(180, 262).l(180, 296).l(56, 296).z().fill('#AEB4BE').ink(2);
  for (let i = 0; i < 4; i++) {
    const x = 84 + i * 23; c.save(); c.translate(x, 272);
    new Pen(c, 9700 + i * 3).m(-15, -5).l(15, -5).q(20, 0, 15, 5).l(-15, 5).q(-20, 0, -15, -5).z().fill('#B5502E').ink(1.4);
    const off = ((ta * 30 + i * 9) % 24) - 12; line(c, off - 2, -3, off + 2, 3, 1.4, 9701 + i * 3, '#E08A5A');
    c.restore();
  }
}
function jar(c, x, y, lidOn, id) {
  const w = 116, h = 148, l = x - w / 2, r = x + w / 2, tp = y - h;
  new Pen(c, id).m(l + 12, y).q(l, y, l, y - 14).l(l, tp + 26).q(l, tp + 12, l + 14, tp + 8).l(r - 14, tp + 8).q(r, tp + 12, r, tp + 26).l(r, y - 14).q(r, y, r - 12, y).z().fill('rgba(170,200,100,0.85)').ink(2.6);
  for (let i = 0; i < 12; i++) {
    const px = l + 20 + (i % 4) * 25 + (Math.floor(i / 4) % 2) * 10, py = y - 20 - Math.floor(i / 4) * 34;
    c.save(); c.translate(px, py); c.rotate(0.6 + rnd(i, 1, id) * 2.2); oval(c, 0, 0, 19, 8, id + 1 + i).fill('#4E7A22').ink(1.2); c.restore();
  }
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(l + 8, tp + 30, 7, h - 50);
  new Pen(c, id + 20).m(l + 14, y - 96).l(r - 14, y - 96).l(r - 14, y - 52).l(l + 14, y - 52).z().fill('#F4EEDD').ink(1.8);
  text(c, 'PICKLES', x, y - 83, 17, { font: FONT.cond, weight: 800, col: '#2E6A1E' });
  text(c, '50¢', x, y - 64, 16, { font: FONT.cond, weight: 800, col: '#B8262F' });
  if (lidOn) lid(c, x, tp + 8, 0, id + 30);
}
function lid(c, x, y, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, id).m(-50, 0).l(50, 0).l(47, -18).l(-47, -18).z().fill('#C8262F').ink(2.2);
  for (let i = -3; i <= 3; i++) line(c, i * 13, -15, i * 13, -3, 1.2, id + 4 + i, '#8A1A20');
  c.restore();
}
function pickle(c, x, y, len, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, id).m(-len / 2, 0).q(-len / 2, -len * 0.2, -len * 0.2, -len * 0.21).l(len * 0.25, -len * 0.19).q(len / 2, -len * 0.18, len / 2, 0)
    .q(len / 2, len * 0.18, len * 0.25, len * 0.19).l(-len * 0.2, len * 0.21).q(-len / 2, len * 0.2, -len / 2, 0).z().fill('#5E8A26').ink(Math.max(1.4, len * 0.05));
  c.fillStyle = '#A8C858'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-len * 0.32 + i * len * 0.13, (i % 2 ? -1 : 1) * len * 0.07, len * 0.03, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
/* a rental shoe, toe to the right: red, white and blue, an 11 on the heel */
function shoe(c, x, y, s, rot, id) {
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, id).m(-0.5 * s, 0).l(0.46 * s, 0).q(0.56 * s, -0.02 * s, 0.5 * s, -0.09 * s).l(-0.5 * s, -0.09 * s).z().fill('#3A2A22').ink(1.6);
  new Pen(c, id + 1).m(-0.5 * s, -0.09 * s).l(-0.48 * s, -0.42 * s).q(-0.3 * s, -0.48 * s, -0.12 * s, -0.38 * s).q(0.1 * s, -0.31 * s, 0.3 * s, -0.25 * s).q(0.52 * s, -0.19 * s, 0.5 * s, -0.09 * s).z().fill('#F4EEDD').ink(1.8);
  new Pen(c, id + 2).m(0.2 * s, -0.27 * s).q(0.5 * s, -0.2 * s, 0.5 * s, -0.09 * s).l(0.2 * s, -0.09 * s).z().fill('#C8262F').ink(1.4);
  new Pen(c, id + 3).m(-0.5 * s, -0.09 * s).l(-0.48 * s, -0.42 * s).q(-0.38 * s, -0.46 * s, -0.27 * s, -0.44 * s).l(-0.28 * s, -0.09 * s).z().fill('#2E5FA8').ink(1.4);
  for (let i = 0; i < 3; i++) line(c, -0.12 * s + i * 0.09 * s, -0.39 * s + i * 0.035 * s, -0.05 * s + i * 0.09 * s, -0.31 * s + i * 0.035 * s, 1.4, id + 4 + i);
  text(c, '11', -0.39 * s, -0.24 * s, 0.17 * s, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  c.restore();
}

/* ---- the bodega cat, an orange tabby, feet at (x, y), facing right: 'sleep' 'startle' 'run' 'leap' 'swipe' 'perch' ---- */
const FUR = '#E8923A', FUR2 = '#B4621E', BELLY = '#F7DDB0';
function leg(c, x1, y1, x2, y2, s, id) { line(c, x1, y1, x2, y2, s * 0.1, id); line(c, x1, y1, x2, y2, s * 0.065, id + 1, FUR); oval(c, x2 + s * 0.02, y2 - s * 0.015, s * 0.05, s * 0.03, id + 2).fill(BELLY).ink(1.2); }
function spikes(c, pts, s, id) { pts.forEach(([x, y, nx, ny], i) => line(c, x, y, x + nx * s * 0.08, y + ny * s * 0.08, Math.max(1.2, s * 0.025), id + i)); }
function cat(c, x, y, s, pose, ph, id, pickled, rot, glance) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  const lw = Math.max(1.4, s * 0.03);
  let hx, hy, r = s * 0.19, eyes = 'open', mouth = null;
  if (pose === 'sleep') {
    new Pen(c, id).m(-0.46 * s, -0.08 * s).q(-0.1 * s, 0.08 * s, 0.34 * s, -0.02 * s).ink(s * 0.1).ink(s * 0.065, FUR);
    oval(c, -0.04 * s, -0.22 * s, 0.46 * s, 0.22 * s, id + 1).fill(FUR).ink(lw);
    for (let i = 0; i < 3; i++) curve(c, -0.3 * s + i * 0.15 * s, -0.42 * s, -0.25 * s + i * 0.15 * s, -0.32 * s, -0.3 * s + i * 0.15 * s, -0.22 * s, lw * 1.2, id + 2 + i, FUR2);
    hx = 0.4 * s; hy = -0.2 * s; eyes = 'shut';
  } else if (pose === 'run' || pose === 'leap') {
    const p = pose === 'leap' ? 0 : ph;
    for (const [hipx, sgn, off] of [[0.28, 1, 0.5], [-0.3, -1, 0.5], [0.28, 1, 0], [-0.3, -1, 0]]) {
      const a = p + off, fx = hipx * s + sgn * Math.cos(a) * 0.24 * s, fy = -0.02 * s - Math.max(0, Math.sin(a)) * 0.1 * s;
      leg(c, hipx * s, -0.26 * s, fx, pose === 'leap' ? -0.12 * s : fy, s, id + 10 + Math.round(off * 2) + (sgn > 0 ? 4 : 0));
    }
    new Pen(c, id + 20).m(-0.42 * s, -0.33 * s).q(-0.72 * s, -0.52 * s, -0.9 * s, -0.4 * s).ink(s * 0.1).ink(s * 0.065, FUR);
    oval(c, 0, -0.32 * s, 0.46 * s, 0.15 * s, id + 21).fill(FUR).ink(lw);
    for (let i = 0; i < 3; i++) curve(c, -0.24 * s + i * 0.14 * s, -0.46 * s, -0.2 * s + i * 0.14 * s, -0.38 * s, -0.24 * s + i * 0.14 * s, -0.3 * s, lw * 1.1, id + 22 + i, FUR2);
    hx = 0.52 * s; hy = -0.42 * s; r = s * 0.17;
  } else if (pose === 'perch') {
    /* hunched on the top of the tower, every hair up; the tail down the side */
    const sh = stay(Math.sin(ph * 9) * s * 0.015);
    c.translate(sh, 0);
    new Pen(c, id + 30).m(-0.16 * s, -0.08 * s).q(-0.34 * s, 0.1 * s, -0.3 * s, 0.4 * s).ink(s * 0.12).ink(s * 0.08, FUR);
    oval(c, 0, -0.3 * s, 0.24 * s, 0.3 * s, id + 31).fill(FUR).ink(lw);
    const pts = []; for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.95 / 8 - 0.1; pts.push([Math.cos(a) * 0.24 * s, -0.3 * s + Math.sin(a) * 0.3 * s, Math.cos(a), Math.sin(a)]); }
    spikes(c, pts, s, id + 40);
    for (const fx of [-0.1, 0.1]) oval(c, fx * s, -0.02 * s, 0.07 * s, 0.035 * s, id + 50 + fx * 10).fill(BELLY).ink(1.2);
    hx = 0.06 * s; hy = -0.68 * s; eyes = 'wide'; mouth = 'o';
  } else {
    /* 'startle' and 'swipe': up on its toes in an arch, the tail a bottle brush */
    for (const lx of [-0.32, -0.22, 0.18, 0.28]) leg(c, lx * s, -0.32 * s, lx * s, 0, s, id + 60 + Math.round(lx * 50));
    new Pen(c, id + 70).m(-0.38 * s, -0.36 * s).l(-0.46 * s, -0.96 * s).ink(s * 0.16).ink(s * 0.11, FUR);
    const tp = []; for (let i = 0; i < 6; i++) { const yy = -0.44 * s - i * 0.1 * s, xx = -0.39 * s - i * 0.013 * s; tp.push([xx - 0.05 * s, yy, -1, 0], [xx + 0.05 * s, yy, 1, -0.2]); }
    spikes(c, tp, s * 0.8, id + 72);
    const P0 = [-0.44 * s, -0.3 * s], C = [-0.04 * s, -1.02 * s], P1 = [0.38 * s, -0.3 * s];
    new Pen(c, id + 90).m(P0[0], P0[1]).q(C[0], C[1], P1[0], P1[1]).q(0, -0.44 * s, P0[0], P0[1]).z().fill(FUR).ink(lw);
    const pts = []; for (let i = 1; i < 10; i++) { const k = i / 10, bx = (1 - k) * (1 - k) * P0[0] + 2 * (1 - k) * k * C[0] + k * k * P1[0], by = (1 - k) * (1 - k) * P0[1] + 2 * (1 - k) * k * C[1] + k * k * P1[1]; const tx = 2 * (1 - k) * (C[0] - P0[0]) + 2 * k * (P1[0] - C[0]), ty = 2 * (1 - k) * (C[1] - P0[1]) + 2 * k * (P1[1] - C[1]), n = Math.hypot(tx, ty); pts.push([bx, by, ty / n, -tx / n]); }
    spikes(c, pts, s, id + 100);
    if (pose === 'swipe') { leg(c, 0.3 * s, -0.5 * s, 0.56 * s, -0.98 * s, s, id + 110); for (let i = 0; i < 3; i++) line(c, 0.58 * s, -1.0 * s, 0.6 * s + i * 0.03 * s, -1.08 * s, 1.4, id + 114 + i); }
    hx = 0.44 * s; hy = -0.52 * s; eyes = 'wide'; mouth = 'o';
  }
  head(c, hx, hy, r, eyes, mouth, glance || 0, id + 120, lw);
  if (pickled) pickle(c, hx - r * 0.1, hy - r * 1.02, r * 2.2, -0.18, id + 140);
  c.restore();
}
function head(c, x, y, r, eyes, mouth, glance, id, lw) {
  for (const s of [-1, 1]) new Pen(c, id + (s > 0 ? 1 : 0)).m(x + s * 0.85 * r, y - 0.35 * r).l(x + s * 0.62 * r, y - 1.22 * r).l(x + s * 0.12 * r, y - 0.82 * r).z().fill(FUR).ink(lw);
  oval(c, x, y, r, r * 0.9, id + 2).fill(FUR).ink(lw);
  for (let i = -1; i <= 1; i++) line(c, x + i * 0.22 * r, y - 0.86 * r, x + i * 0.18 * r, y - 0.56 * r, lw * 0.9, id + 4 + i, FUR2);
  oval(c, x, y + 0.38 * r, 0.46 * r, 0.3 * r, id + 6).fill(BELLY);
  for (const s of [-1, 1]) {
    const ex = x + s * 0.4 * r, ey = y - 0.12 * r;
    if (eyes === 'shut') curve(c, ex - 0.18 * r, ey, ex, ey + 0.12 * r, ex + 0.18 * r, ey, lw, id + 8 + s);
    else if (eyes === 'wide') { oval(c, ex, ey, 0.3 * r, 0.32 * r, id + 10 + s).fill('#FFFFFF').ink(lw * 0.9); c.fillStyle = INK; c.beginPath(); c.arc(ex + glance * 0.12 * r, ey, 0.07 * r, 0, Math.PI * 2); c.fill(); }
    else { oval(c, ex, ey, 0.2 * r, 0.22 * r, id + 12 + s).fill('#C8E05A').ink(lw * 0.8); line(c, ex, ey - 0.16 * r, ex, ey + 0.16 * r, lw * 0.9, id + 14 + s); }
    for (let i = -1; i <= 1; i++) line(c, x + s * 0.3 * r, y + 0.36 * r + i * 0.08 * r, x + s * 1.25 * r, y + 0.3 * r + i * 0.18 * r, 1, id + 16 + i + s * 3);
  }
  new Pen(c, id + 24).m(x - 0.1 * r, y + 0.2 * r).l(x + 0.1 * r, y + 0.2 * r).l(x, y + 0.32 * r).z().fill('#E8738A').ink(1);
  if (mouth === 'o') oval(c, x, y + 0.52 * r, 0.12 * r, 0.13 * r, id + 25).fill('#3A1A1E').ink(1);
}

/* ---- the pigeon: s its length; dir 1 faces right; wing 'up' 'down' or 'fold'; peck 0..1 ---- */
function pigeon(c, x, y, s, dir, wing, id, peck) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const lw = Math.max(1.2, s * 0.035);
  new Pen(c, id).m(-0.3 * s, -0.05 * s).l(-0.72 * s, -0.13 * s).l(-0.7 * s, 0.07 * s).z().fill('#5E6472').ink(lw);
  if (wing === 'fold') { line(c, -0.04 * s, 0.18 * s, -0.07 * s, 0.38 * s, 2, id + 1, '#D9707E'); line(c, 0.08 * s, 0.18 * s, 0.11 * s, 0.38 * s, 2, id + 2, '#D9707E'); }
  else if (wing === 'down') { new Pen(c, id + 3).m(-0.12 * s, -0.08 * s).q(-0.34 * s, -0.5 * s, -0.48 * s, -0.66 * s).q(-0.16 * s, -0.42 * s, 0.08 * s, -0.1 * s).z().fill('#6E7586').ink(lw); }
  oval(c, 0, 0, 0.42 * s, 0.24 * s, id + 4).fill('#9AA1B0').ink(lw);
  const pk = peck || 0, hx = 0.36 * s + pk * 0.1 * s, hy = -0.2 * s + pk * 0.3 * s;
  new Pen(c, id + 5).m(0.16 * s, -0.14 * s).q(0.28 * s, -0.3 * s, hx - 0.02 * s, hy - 0.06 * s).l(hx + 0.06 * s, hy + 0.08 * s).q(0.36 * s, 0.06 * s, 0.24 * s, 0.08 * s).z().fill('#6F9A8C').ink(lw);
  oval(c, hx, hy, 0.13 * s, 0.12 * s, id + 6).fill('#7A8292').ink(lw);
  new Pen(c, id + 7).m(hx + 0.11 * s, hy - 0.02 * s).l(hx + 0.26 * s, hy + 0.03 * s).l(hx + 0.11 * s, hy + 0.06 * s).z().fill('#3A3036').ink(1);
  oval(c, hx + 0.04 * s, hy - 0.03 * s, 0.04 * s, 0.04 * s, id + 8).fill('#F08A24');
  c.fillStyle = INK; c.beginPath(); c.arc(hx + 0.047 * s, hy - 0.03 * s, 0.02 * s, 0, Math.PI * 2); c.fill();
  if (wing === 'fold') {
    new Pen(c, id + 9).m(-0.3 * s, -0.08 * s).q(0, -0.2 * s, 0.2 * s, -0.04 * s).q(0, 0.14 * s, -0.3 * s, 0.04 * s).z().fill('#858CA0').ink(lw);
    line(c, -0.12 * s, -0.08 * s, -0.03 * s, 0.05 * s, s * 0.04, id + 10, '#3A3A44'); line(c, -0.22 * s, -0.06 * s, -0.13 * s, 0.05 * s, s * 0.04, id + 11, '#3A3A44');
  } else {
    const up = wing === 'up';
    new Pen(c, id + 12).m(-0.16 * s, -0.08 * s).l(0.14 * s, -0.1 * s).q(0.04 * s, up ? -0.5 * s : 0.34 * s, -0.3 * s, up ? -0.74 * s : 0.52 * s).q(-0.22 * s, up ? -0.3 * s : 0.2 * s, -0.16 * s, -0.08 * s).z().fill('#858CA0').ink(lw);
  }
  c.restore();
}

/* ---- Brooklyn: the chase over the roofs and up the bridge, the camera with the cat ---- */
const L0 = [1215, 302], LC = [1400, 300], L1 = [1478, 104], R0 = [1612, 104], RC = [1900, 420], R1 = [2260, 300];
const quad = (s, a, b, d) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * b[0] + s * s * d[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * b[1] + s * s * d[1]];
function catPath(u) {
  if (u < 0.5) return [lerp(-60, 340, u / 0.5), 250, 'run', 0];
  if (u < 0.72) { const k = (u - 0.5) / 0.22; return [lerp(340, 470, k), lerp(250, 285, k) - Math.sin(k * Math.PI) * 55, 'leap', 0]; }
  if (u < 1.12) return [lerp(470, 790, (u - 0.72) / 0.4), 285, 'run', 0];
  if (u < 1.32) { const k = (u - 1.12) / 0.2; return [lerp(790, 900, k), lerp(285, 265, k) - Math.sin(k * Math.PI) * 50, 'leap', 0]; }
  if (u < 1.6) return [lerp(900, 1150, (u - 1.32) / 0.28), 265, 'run', 0];
  if (u < 1.72) { const k = (u - 1.6) / 0.12; return [lerp(1150, L0[0], k), lerp(265, L0[1], E.in2(k)) - Math.sin(k * Math.PI) * 16, 'leap', 0]; }
  if (u < 2.02) {
    const s = (u - 1.72) / 0.3, [x, y] = quad(s, L0, LC, L1);
    const dx = 2 * (1 - s) * (LC[0] - L0[0]) + 2 * s * (L1[0] - LC[0]), dy = 2 * (1 - s) * (LC[1] - L0[1]) + 2 * s * (L1[1] - LC[1]);
    return [x, y, 'run', Math.atan2(dy, dx)];
  }
  return [1502, 100, u < 2.14 ? 'swipe' : 'perch', 0];
}
function pigeonPath(u) {
  if (u < 0.1) return [200, 104, 1, 'fold'];
  const flap = Math.floor(u * 16) % 2 ? 'up' : 'down';
  if (u < 1.9) return [200 + (u - 0.1) * 730, 104 + 90 * E.out2(seg(u, 0.1, 0.4)) - (u - 0.1) * 20 + Math.sin(u * 10) * 10, 1, flap];
  if (u < 2.05) { const k = (u - 1.9) / 0.15; return [lerp(1514, 1545, k), lerp(160, 50, E.out2(k)), k < 0.5 ? 1 : -1, flap]; }
  return [1545 - (u - 2.05) * 1500, 50 + (u - 2.05) * 200, -1, flap];
}
function brooklyn(c, u, ta) {
  const cam = clamp(catPath(u)[0] - 270, 0, 1240);
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#3E4A8C'); g.addColorStop(0.62, '#C86A7A'); g.addColorStop(1, '#F4A46A');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  oval(c, 470, 262, 58, 58, 9800).fill('#FFD58A');
  c.save(); c.translate(-cam * 0.3, 0); skyline(c); c.restore();
  c.save(); c.translate(-cam, 0);
  roofs(c, cam); bridge(c, cam, ta);
  boil(Math.floor(ta * 12));
  const p = pigeonPath(u); pigeon(c, p[0], p[1], 40, p[2], p[3], 9850, 0);
  const k = catPath(u);
  if (k[2] === 'run' && !k[3]) speed(c, k[0] - 40, k[1] - 22, 60, 26, 4, 9858, 1, 0.7);
  cat(c, k[0], k[1], 62, k[2], ta * 26 + u * 4, 9860, true, k[3], 0);
  c.restore();
}
function skyline(c) {
  for (let i = 0; i < 40; i++) {
    const x = -100 + i * 34, far = x > 420, hh = 40 + rnd(i, 1, 9810) * 70 + (far ? 60 + rnd(i, 2, 9810) * 110 : 0);
    c.fillStyle = far ? '#7A7AB0' : '#8A6A98'; c.fillRect(x, 330 - hh, 31, hh + 30);
    c.fillStyle = 'rgba(255,230,160,0.55)';
    for (let j = 0; j < hh / 14 - 1; j++) if (rnd(i, j, 9811) > 0.6) c.fillRect(x + 6 + (j % 2) * 12, 330 - hh + 8 + j * 14, 4, 5);
  }
}
function roofs(c, cam) {
  c.fillStyle = '#1E1626'; c.fillRect(-200, 300, 1360, 300);
  for (const [x0, x1, y, col, id] of [[-200, 360, 250, '#9A4A3A', 9820], [420, 800, 285, '#7A5A48', 9830], [850, 1150, 265, '#8A3E36', 9840]]) {
    if (x1 < cam - 60 || x0 > cam + W + 60) continue;
    new Pen(c, id).m(x0, y).l(x1, y).l(x1, H + 10).l(x0, H + 10).z().fill(col).ink(2.4);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x0, y + 2, x1 - x0, 10);
    new Pen(c, id + 1).m(x0 - 6, y - 8).l(x1 + 6, y - 8).l(x1 + 6, y + 2).l(x0 - 6, y + 2).z().fill('#C9B79A').ink(2);
    for (let wx = x0 + 24; wx < x1 - 30; wx += 52) for (let wy = y + 36; wy < H; wy += 60) new Pen(c, id + 2).m(wx, wy).l(wx + 26, wy).l(wx + 26, wy + 36).l(wx, wy + 36).z().fill(rnd(wx, wy, id) > 0.5 ? '#FFD98A' : '#3A2A36').ink(1.6);
  }
  if (cam < 420) {
    /* the alley's own sign on its roof */
    for (const lx of [84, 276]) line(c, lx, 242, lx, 176, 4, 9822 + lx, '#3A3036');
    for (let i = 0; i < 2; i++) { line(c, 84, 242 - i * 33, 276, 209 - i * 33, 1.4, 9824 + i, '#3A3036'); line(c, 84, 209 - i * 33, 276, 242 - i * 33, 1.4, 9826 + i, '#3A3036'); }
    new Pen(c, 9828).m(60, 120).l(300, 120).l(300, 176).l(60, 176).z().fill('#2A1A2E').ink(2.4);
    text(c, 'KINGS COUNTY LANES', 180, 149, 22, { font: FONT.cond, weight: 800, col: '#FF7AC8', outline: 6, outlineCol: 'rgba(255,122,200,0.3)' });
  }
  if (cam < 820) {
    /* a water tower; the laundry */
    for (const lx of [608, 624, 656, 672]) line(c, lx, 283, lx + (lx < 640 ? -6 : 6), 212, 3, 9832 + lx, '#3A2A24');
    line(c, 604, 250, 676, 236, 1.4, 9831, '#3A2A24'); line(c, 604, 236, 676, 250, 1.4, 9833, '#3A2A24');
    new Pen(c, 9834).m(596, 212).l(684, 212).l(684, 146).l(596, 146).z().fill('#8A5A3A').ink(2.4);
    for (let i = 0; i < 3; i++) line(c, 596, 162 + i * 20, 684, 162 + i * 20, 1.6, 9835 + i, '#3A2A24');
    new Pen(c, 9838).m(590, 148).l(690, 148).l(640, 112).z().fill('#5A3A2A').ink(2.4);
    line(c, 450, 285, 450, 244, 3, 9839, '#3A2A24'); line(c, 560, 285, 560, 244, 3, 9845, '#3A2A24');
    curve(c, 450, 248, 505, 262, 560, 248, 1.2, 9846, '#3A2A24');
    new Pen(c, 9847).m(466, 251).l(490, 255).l(488, 284).l(470, 282).z().fill('#57E6C9').ink(1.6);
    text(c, 'KCL', 479, 268, 8, { font: FONT.cond, weight: 800, col: INK });
    new Pen(c, 9848).m(506, 256).l(516, 257).l(514, 274).l(504, 272).z().fill('#C8262F').ink(1.4);
    new Pen(c, 9849).m(526, 257).l(536, 256).l(538, 273).l(528, 274).z().fill('#C8262F').ink(1.4);
  }
  if (cam > 200) {
    /* chimneys, an antenna */
    for (const cx of [900, 1080]) new Pen(c, 9851 + cx).m(cx, 265).l(cx, 228).l(cx + 26, 228).l(cx + 26, 265).z().fill('#6A2E28').ink(2);
    line(c, 1000, 265, 1000, 186, 2.4, 9853, '#3A3036'); for (let i = 0; i < 3; i++) line(c, 984 + i * 4, 200 + i * 16, 1016 - i * 4, 200 + i * 16, 2, 9854 + i, '#3A3036');
  }
}
function bridge(c, cam, ta) {
  if (cam + W < 1140) return;
  c.fillStyle = '#2C4468'; c.fillRect(1150, 330, 1200, 200);
  for (let i = 0; i < 18; i++) { const x = 1160 + i * 62 + ((ta * 40) % 62), y = 362 + (i % 4) * 28; line(c, x, y, x + 26, y, 2, 9880 + i, 'rgba(255,200,150,0.5)'); }
  new Pen(c, 9870).m(1150, 300).l(1264, 300).l(1264, H + 10).l(1150, H + 10).z().fill('#A8987A').ink(2.4);
  for (let i = 0; i < 6; i++) line(c, 1150, 322 + i * 26, 1264, 322 + i * 26, 1.2, 9871 + i, 'rgba(60,40,30,0.4)');
  /* the tower: stone, two pointed arches through it */
  const p = new Pen(c, 9877).m(1470, 112).l(1620, 112).l(1628, H + 10).l(1462, H + 10).z();
  for (const ax of [1490, 1556]) p.m(ax, 326).l(ax, 196).q(ax, 156, ax + 22, 140).q(ax + 44, 156, ax + 44, 196).l(ax + 44, 326).z();
  c.fillStyle = '#B8A88A'; c.fill('evenodd'); p.ink(2.4);
  new Pen(c, 9878).m(1462, 100).l(1628, 100).l(1628, 114).l(1462, 114).z().fill('#CDBF9F').ink(2.2);
  new Pen(c, 9879).m(1150, 326).l(2300, 326).l(2300, 342).l(1150, 342).z().fill('#4A3C34').ink(2.2);
  line(c, 1150, 318, 2300, 318, 1.6, 9881, '#2A2024');
  new Pen(c, 9882).m(L0[0], L0[1]).q(LC[0], LC[1], L1[0], L1[1]).ink(4.5, '#3A3036');
  new Pen(c, 9883).m(R0[0], R0[1]).q(RC[0], RC[1], R1[0], R1[1]).ink(4.5, '#3A3036');
  for (let i = 1; i < 14; i++) { const [x, y] = quad(i / 14, L0, LC, L1); if (y < 318 && x > 1264) line(c, x, y, x, 326, 1.2, 9884 + i, '#3A3036'); }
  for (let i = 1; i < 16; i++) { const [x, y] = quad(i / 16, R0, RC, R1); if (y < 318) line(c, x, y, x, 326, 1.2, 9900 + i, '#3A3036'); }
  for (const [x0, x1] of [[1478, 1300], [1478, 1360], [1478, 1420], [1612, 1680], [1612, 1740], [1612, 1800]]) line(c, x0, 124, x1, 326, 1, 9920 + (x1 % 97), 'rgba(58,48,54,0.7)');
}

/* ---- the weeks: Rose behind her paper, the calendar going, the webs coming ---- */
const DATES = [['NOV', '22'], ['NOV', '29'], ['DEC', '6'], ['DEC', '13'], ['DEC', '20']];
function weeks(c, t, ta) {
  boil(0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#24142C'); g.addColorStop(1, '#3C2240'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#140B16'; c.fillRect(470, 0, 170, H);
  for (let x = 478; x < W; x += 30) { c.fillStyle = 'rgba(70,40,72,0.55)'; c.fillRect(x, 0, 9, H); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 14, 0, 6, H); }
  const lg = c.createRadialGradient(330, 330, 40, 330, 330, 420); lg.addColorStop(0, 'rgba(255,179,71,0.28)'); lg.addColorStop(1, 'rgba(255,179,71,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
  calendar(c, t, 118, 170);
  boil(Math.floor(ta * 12));
  const camera = t > 5.42;
  pin(c, 360, 600, 400, { id: 10, brows: 'angry', mouth: 'flat', look: camera ? [0, 0] : [Math.sin(t * 5) * 0.4, 0.7] });
  const jig = t >= 4.98 && t < 5.1 ? stay(Math.sin(t * 120) * 3) : 0, age = seg(t, PAGE[0], PAGE[3] + 0.3);
  frontPage(c, 360 + jig, 422, 0.6, -0.02, 9970, age);
  mitt(c, 202 + jig, 420, 17, -1, 9971); mitt(c, 518 + jig, 424, 17, 1, 9973);
  const w = seg(t, PAGE[1], PAGE[3] + 0.3);
  web(c, 520, 316, 110, -Math.PI * 0.96, -Math.PI * 0.56, w, 9975);
  web(c, 0, 0, 130, 0.12, 1.45, w, 9985);
  for (let i = 0; i < 12; i++) {
    const x = (rnd(i, 1, 9990) * W + t * 12 * ((i % 3) + 1)) % W, y = rnd(i, 2, 9990) * H * 0.7 + Math.sin(t * 2 + i) * 6;
    c.fillStyle = 'rgba(255,240,200,0.45)'; c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill();
  }
}
function calendar(c, t, x, y) {
  line(c, x, y - 100, x, y - 84, 2.4, 9960);
  new Pen(c, 9961).m(x - 66, y - 84).l(x + 66, y - 84).l(x + 66, y + 84).l(x - 66, y + 84).z().fill('#E9DDC2').ink(2.4);
  let n = 0; for (let i = 0; i < 4; i++) if (t >= PAGE[i]) n = i + 1;
  page(c, x, y + 8, DATES[n], 9962);
  for (let i = 0; i < 4; i++) {
    const k = t - PAGE[i]; if (k < 0 || k > 0.55) continue;
    c.save(); c.translate(x - 150 * k + Math.sin(k * 11) * 14, y + 8 + 60 * k + 1300 * k * k); c.rotate(-k * 3.2 + Math.sin(k * 9) * 0.3); page(c, 0, 0, DATES[i], 9964 + i); c.restore();
  }
  new Pen(c, 9969).m(x - 66, y - 84).l(x + 66, y - 84).l(x + 66, y - 64).l(x - 66, y - 64).z().fill('#B8262F').ink(2);
  text(c, 'KINGS COUNTY LANES', x, y - 74, 11, { font: FONT.cond, weight: 800, col: '#FFE9A0' });
}
function page(c, x, y, d, id) {
  new Pen(c, id).m(x - 62, y - 70).l(x + 62, y - 70).l(x + 62, y + 72).l(x - 62, y + 72).z().fill('#FFFDF6').ink(1.6);
  text(c, d[0], x, y - 46, 24, { font: FONT.cond, weight: 800, col: '#B8262F' });
  text(c, d[1], x, y + 16, 74, { font: FONT.display, weight: 900, col: INK });
}

/* ---- the window: the pigeon comes back ---- */
function transom(c, u, ta) {
  boil(0, 0);
  c.fillStyle = '#3A2234'; c.fillRect(0, 0, W, H);
  for (let row = 0; row < 17; row++) for (let col = -1; col < 12; col++) { c.fillStyle = (row * 7 + col * 3) % 5 ? '#4A2A3E' : '#56324A'; c.fillRect(col * 60 + (row % 2) * 30 + 2, row * 30 + 2, 56, 26); }
  const g = c.createLinearGradient(0, 70, 0, 350); g.addColorStop(0, '#3E4A8C'); g.addColorStop(1, '#F4A46A'); c.fillStyle = g; c.fillRect(180, 70, 280, 280);
  c.fillStyle = '#2A1E30'; c.fillRect(180, 286, 280, 64);
  for (const lx of [302, 314, 338, 350]) line(c, lx, 288, lx, 236, 2.4, 9991 + lx, '#2A1E30');
  new Pen(c, 9992).m(296, 236).l(356, 236).l(356, 196).l(296, 196).z().fill('#2A1E30'); new Pen(c, 9993).m(292, 198).l(360, 198).l(326, 172).z().fill('#2A1E30');
  /* the upper sash, glass over the sky; the lower one pushed up and open */
  c.fillStyle = 'rgba(190,220,240,0.25)'; c.fillRect(180, 70, 280, 140);
  new Pen(c, 9994).m(180, 70).l(460, 70).l(460, 350).l(180, 350).z().ink(10, '#2A1A14');
  line(c, 180, 210, 460, 210, 8, 9995, '#2A1A14'); line(c, 320, 70, 320, 210, 5, 9996, '#2A1A14');
  new Pen(c, 9997).m(168, 350).l(472, 350).l(480, 366).l(160, 366).z().fill('#5A3A2A').ink(2.4);
  boil(Math.floor(ta * 12));
  const k = E.in2(seg(u, 0, 0.3));
  pigeon(c, lerp(300, 560, k), lerp(268, 430, k), lerp(18, 160, k), 1, Math.floor(u * 16) % 2 ? 'up' : 'down', 9998, 0);
}

/* ---- the paper spins up into the lens ---- */
function headline(c, u, ta) {
  boil(0, 0);
  c.fillStyle = '#120C14'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.rotate(stay(u * 0.6));
  for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.fillStyle = i % 2 ? 'rgba(255,220,150,0.1)' : 'rgba(255,220,150,0.03)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -100); c.lineTo(900, 100); c.closePath(); c.fill(); }
  c.restore();
  boil(Math.floor(ta * 12));
  const k = seg(u, 0, SLAM - S7);
  if (MOTION.calm) { c.save(); c.globalAlpha = k; frontPage(c, W / 2, H / 2, 1, -0.04, 9999, 0.3); c.restore(); return; }
  const e = E.back(k);
  frontPage(c, W / 2, H / 2, lerp(0.06, 1, e), (1 - e) * Math.PI * 6 - 0.04, 9999, 0.3);
}

/* ---- the paper itself: The Kings County Pin, late edition; sc 1 is 520 by 360 ---- */
function fit(c, s, font, weight, size, max) { c.font = weight + ' ' + size + 'px ' + font; const w = c.measureText(s).width; return w > max ? size * max / w : size; }
function frontPage(c, cx, cy, sc, rot, id, age) {
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  new Pen(c, id).m(-260, -180).l(260, -180).l(260, 180).l(-260, 180).z().fill('#F3EEDC').ink(Math.max(3, 1.6 / sc));
  if (sc > 0.2) {
    text(c, 'THE KINGS COUNTY PIN', 0, -146, fit(c, 'THE KINGS COUNTY PIN', FONT.display, 800, 40, 470), { font: FONT.display, weight: 800, col: INK });
    line(c, -236, -118, 236, -118, 2.4, id + 1); line(c, -236, -111, 236, -111, 1.2, id + 2);
    text(c, 'LATE EDITION', -236, -99, 14, { font: FONT.cond, weight: 700, col: '#5A5048', align: 'left' });
    text(c, 'FIVE CENTS', 236, -99, 14, { font: FONT.cond, weight: 700, col: '#5A5048', align: 'right' });
    line(c, -236, -88, 236, -88, 1.2, id + 3);
    const hs = Math.min(fit(c, 'STILL STANDING', FONT.cond, 800, 72, 470), fit(c, 'LOCAL PIN', FONT.cond, 800, 72, 470));
    text(c, 'LOCAL PIN', 0, -46, hs, { font: FONT.cond, weight: 800, col: INK });
    text(c, 'STILL STANDING', 0, 18, hs, { font: FONT.cond, weight: 800, col: INK });
    new Pen(c, id + 4).m(-236, 58).l(-70, 58).l(-70, 164).l(-236, 164).z().fill('#C9C2B0').ink(1.6);
    pin(c, -153, 156, 88, { id: 9940, brows: 'angry', mouth: 'flat', look: [1, 0] });
    for (let i = 0; i < 9; i++) line(c, -52, 64 + i * 12, 236, 64 + i * 12, 4, id + 10 + i, '#B3AA98');
  } else {
    /* too small to read: the shape of it */
    for (let i = 0; i < 2; i++) new Pen(c, id + 1 + i).m(-200, -60 + i * 64).l(200, -60 + i * 64).l(200, -20 + i * 64).l(-200, -20 + i * 64).z().fill(INK);
    new Pen(c, id + 3).m(-236, -160).l(236, -160).l(236, -130).l(-236, -130).z().fill('#5A5048');
    for (let i = 0; i < 4; i++) new Pen(c, id + 4 + i).m(-236, 70 + i * 26).l(236, 70 + i * 26).l(236, 84 + i * 26).l(-236, 84 + i * 26).z().fill('#B3AA98');
  }
  if (age) { c.fillStyle = 'rgba(190,150,60,' + (0.3 * age).toFixed(3) + ')'; c.fillRect(-260, -180, 520, 360); }
  c.restore();
}
function mitt(c, x, y, r, s, id) {
  const lw = Math.max(1.2, r * 0.18);
  oval(c, x + s * r * 0.5, y + r * 0.2, r * 0.45, r * 0.6, id + 3).fill(COL.glove).ink(lw * 0.8);
  oval(c, x, y, r * 0.8, r, id).fill(COL.glove).ink(lw);
  line(c, x - s * r * 0.15, y - r * 0.55, x - s * r * 0.1, y + r * 0.1, lw * 0.6, id + 1);
}
/* a cobweb from a corner: threads out between angles a0 and a1, the rings in as k comes up */
function web(c, x, y, r, a0, a1, k, id) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= 0.8 * Math.min(1, k * 2);
  const n = 5, rr = r * Math.min(1, k * 1.4), ends = [];
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (n - 1)); ends.push(a); line(c, x, y, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.1, id + i, '#EDEAF6'); }
  for (let j = 1; j <= 3; j++) {
    if (k < j / 3.2) break;
    const d = (rr * j) / 3.3, p = new Pen(c, id + 10 + j);
    ends.forEach((a, i) => { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!i) p.m(px, py); else { const m = (ends[i - 1] + a) / 2; p.q(x + Math.cos(m) * d * 0.84, y + Math.sin(m) * d * 0.84, px, py); } });
    p.ink(1, '#EDEAF6');
  }
  c.restore();
}
