/* ---------- No. 27 · Doors Closing (a split picked up: a special play) ----------
   A subway car at a station whose tile tablet says 7–10. Car cards: LEFT STANDING? CALL THE LAW OFFICES OF SPARE &
   SPARE; LEARN TO BOWL IN 30 DAYS OR YOUR PINS BACK; the strip map of the 7–10 LOCAL. The 7 and the 10 at either end
   of the car, as far apart as they can get, each with a pole and a look the other way; the Sleeper on the bench. Ding
   dong. "Stand clear of the closing doors, please." The doors close; the ball dives through them sideways, in slow
   motion, lands, rolls into the 7, and the 7 goes the length of the car into the 10. "Next stop: the pit." The train
   lurches off. Card: STAND CLEAR OF THE CLOSING DOORS. The station, the line and the two at the ends are whatever split
   was made. (The room's: the car cards, the Sleeper, the slow-motion dive.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, bubble, speed, star, zee, shake, PLAY } from './kit.js';
import { CAST, intertitle } from './sets.js';

const CHIME = 0.42, SHUT0 = 1.3, SHUT = 2.3, RUN = 1.62, DIVE = 1.9, THRU = 1.95, LAND = 2.36, HIT1 = 2.62, HIT2 = 2.92, PA2 = 3.5, LURCH = 4.28, CARD = 4.6;
const FLOOR = 422, DL = 214, DR = 426, DM = 320, PL = 150, PR = 466, RH = 110;
const COLS = { 1: 0, 2: -1, 3: 1, 4: -2, 5: 0, 6: 2, 7: -3, 8: -1, 9: 1, 10: 3 };
/* the split: its name, and the pins at its two ends (from the menu, the 7–10) */
const split = () => {
  const l = PLAY.o && PLAY.o.left && PLAY.o.left.length >= 2 ? PLAY.o.left.slice().sort((a, b) => a - b) : [7, 10];
  const byCol = l.slice().sort((a, b) => COLS[a] - COLS[b] || a - b);
  const look = (n) => Object.assign({}, (CAST.find((r) => r[0] === n) || [0, 0, 0, {}])[3]);
  return { name: l.join('–'), a: byCol[0], b: byCol[byCol.length - 1], la: look(byCol[0]), lb: look(byCol[byCol.length - 1]) };
};
const bx = (t) => (t < LAND ? lerp(470, DM, E.io(seg(t, DIVE, LAND))) : t < HIT1 ? lerp(DM, 146, E.in2(seg(t, LAND, HIT1)) * 0.4 + seg(t, LAND, HIT1) * 0.6) : 146 + Math.min(1, (t - HIT1) * 2) * 22);

export const DOORS = {
  id: 'doors', no: 27, title: 'Doors Closing', pool: 'splitmade', len: 6.0,
  cues: [[0.05, 'roller', 0.4], [CHIME, 'chime'], [0.56, 'pa', 0.75], [SHUT0, 'slide', 0.5], [DIVE, 'whoosh'], [SHUT, 'clank'], [LAND, 'bonk'], [LAND + 0.04, 'rumble', 0.25],
    [HIT1, 'crash'], [HIT1 + 0.03, 'whoosh'], [HIT2, 'bonkBig'], [3.1, 'groan', 0.5], [PA2 - 0.1, 'chime'], [PA2 + 0.1, 'pa', 0.6], [LURCH, 'roller', 0.6], [LURCH + 0.02, 'clank'], [CARD, 'ding']],
  draw(c, t) {
    const S = split();
    if (t >= CARD) { intertitle(c, t, CARD, ['STAND CLEAR OF', 'THE CLOSING DOORS.']); return; }
    const ta = twos(t), lk = seg(t, LURCH, LURCH + 0.3);
    c.save();
    if (t >= LURCH && t < LURCH + 0.3) c.translate(shake(Math.sin(lk * Math.PI) * -8), shake(Math.sin(t * 60) * 2 * (1 - lk)));
    else if (t >= HIT2 && t < HIT2 + 0.2) c.translate(shake(Math.sin(t * 90) * 4), 0);
    boil(0, 0); outside(c, t, S); boil(Math.floor(ta * 12));
    if (t >= RUN && t < THRU) diving(c, t);                                  /* out on the platform, behind the doors */
    doors(c, t);
    boil(0, 0); car(c, S); boil(Math.floor(ta * 12));
    if (t >= THRU && t < LAND) diving(c, t);                                 /* through the gap, and in, in slow motion */
    sleeper(c, t, ta);
    riders(c, t, ta, S);
    if (t >= LAND) { const x = bx(t) + slide(t); ball(c, x, FLOOR - 4 - 28, 28, -x / 28, 9640); if (t < HIT1) speed(c, x + 30, FLOOR - 32, 50, 40, 4, 9641, -1, 0.8); }
    if (t >= 0.56 && t < 1.32) bubble(c, 320, 120, 'Stand clear of the closing doors, please.', 320, 30, 18, 9650, false, seg(t, 0.56, 0.68));
    if (t >= PA2 + 0.1 && t < LURCH + 0.25) bubble(c, 320, 120, 'Next stop: the pit.', 320, 30, 22, 9651, false, seg(t, PA2 + 0.1, PA2 + 0.22));
    c.restore();
  },
};
/* the train pulls out: what is loose inside slides back toward the left */
const slide = (t) => -E.out2(seg(t, LURCH, LURCH + 0.4)) * 26;

/* outside: the platform and its tile wall, the tablet with the station's name; moving once the train goes */
function outside(c, t, S) {
  const go = t >= LURCH ? (t - LURCH) * (t - LURCH) * 900 : 0;
  c.fillStyle = '#EDE6D4'; c.fillRect(0, 96, W, 300);
  c.save(); c.translate(-(go % 210), 0);
  c.strokeStyle = 'rgba(120,110,90,0.35)'; c.lineWidth = 1;
  for (let x = 0; x < W + 640; x += 20) { c.beginPath(); c.moveTo(x, 96); c.lineTo(x, 360); c.stroke(); }
  for (let y = 100; y < 360; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W + 640, y); c.stroke(); }
  c.fillStyle = '#7A2E2E'; c.fillRect(0, 126, W + 640, 8); c.fillStyle = '#1F7F8C'; c.fillRect(0, 134, W + 640, 4);
  for (let k = -1; k < 5; k++) tablet(c, 30 + k * 210, 168, S.name);
  c.restore();
  /* the platform */
  c.fillStyle = '#9A968E'; c.fillRect(0, 352, W, 50);
  c.fillStyle = '#E2B23A'; c.fillRect(0, 392, W, 8);
}
function tablet(c, x, y, name) {
  new Pen(c, 9600).m(x, y).l(x + 160, y).l(x + 160, y + 60).l(x, y + 60).z().fill('#7A2E2E').ink(1.6);
  c.fillStyle = '#1F7F8C'; for (let i = 0; i < 16; i++) { c.fillRect(x + 4 + i * 10, y + 4, 5, 5); c.fillRect(x + 4 + i * 10, y + 51, 5, 5); }
  new Pen(c, 9601).m(x + 12, y + 12).l(x + 148, y + 12).l(x + 148, y + 48).l(x + 12, y + 48).z().fill('#F4EEDD').ink(1.2);
  c.font = '800 34px ' + FONT.cond; const fs = Math.min(34, 34 * 120 / c.measureText(name).width);
  text(c, name, x + 80, y + 31, fs, { font: FONT.cond, weight: 800, col: INK });
}
/* the doors: two panels sliding shut on the middle, each with its window and its sticker */
function doors(c, t) {
  const k = E.io(seg(t, SHUT0, SHUT)), open = 104 * (1 - k);
  const bounce = t >= SHUT && t < SHUT + 0.12 ? Math.sin(seg(t, SHUT, SHUT + 0.12) * Math.PI) * 3 : 0;
  c.save(); c.beginPath(); c.rect(DL, 100, DR - DL, 306); c.clip();          /* open, they are in their pockets in the wall */
  for (const s of [-1, 1]) {
    const inner = DM + s * (open + bounce), outer = inner + s * 106;
    const x0 = Math.min(inner, outer), x1 = Math.max(inner, outer);
    new Pen(c, 9610 + s).m(x0, 104).l(x1, 104).l(x1, 402).l(x0, 402).z().fill('#B8BCC6').ink(2);
    const wx0 = x0 + 16, wx1 = x1 - 16;
    new Pen(c, 9612 + s).m(wx0, 140).l(wx1, 140).l(wx1, 262).l(wx0, 262).z().fill('rgba(170,200,215,0.28)').ink(2.2, '#2A2A30');
    c.save(); c.globalAlpha = 0.5; line(c, wx0 + 10, 250, wx0 + 34, 152, 3, 9614 + s, '#FFFFFF'); c.restore();
    new Pen(c, 9616 + s).m(x0 + 22, 290).l(x1 - 22, 290).l(x1 - 22, 318).l(x0 + 22, 318).z().fill('#F2C230').ink(1.2);
    text(c, 'DO NOT LEAN', (x0 + x1) / 2, 299, 9, { font: FONT.cond, weight: 800, col: INK });
    text(c, 'ON DOOR', (x0 + x1) / 2, 310, 9, { font: FONT.cond, weight: 800, col: INK });
    line(c, inner, 104, inner, 402, 5, 9618 + s, '#1A1418');
  }
  c.restore();
}
/* the car around the doors and the windows; the cards; the poles; the benches; the floor */
function car(c, S) {
  c.fillStyle = '#C9C4B8'; c.fillRect(0, 0, W, 40);
  for (const x of [40, 250, 460]) { c.fillStyle = '#FFFBEA'; c.fillRect(x, 14, 140, 8); }
  oval(c, 320, 30, 16, 6, 9620).fill('#5A5A62').ink(1.4); for (let i = -2; i <= 2; i++) line(c, 320 + i * 5, 26, 320 + i * 5, 34, 1, 9621 + i, '#2A2A30');
  /* the wall, with holes for the windows and the doorway */
  c.beginPath(); c.rect(0, 96, W, 306); c.rect(26, 112, 170, 124); c.rect(444, 112, 170, 124); c.rect(DL, 104, DR - DL, 298);
  c.fillStyle = '#DCD6C8'; c.fill('evenodd');
  c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, 266, DL, 4); c.fillRect(DR, 266, W - DR, 4);
  for (const [x0, x1] of [[26, 196], [444, 614]]) {
    new Pen(c, 9625 + x0).m(x0, 112).l(x1, 112).l(x1, 236).l(x0, 236).z().ink(5, '#2A2A30');
    c.save(); c.globalAlpha = 0.35; line(c, x0 + 20, 228, x0 + 60, 118, 4, 9626 + x0, '#FFFFFF'); line(c, x0 + 40, 228, x0 + 70, 150, 2, 9627 + x0, '#FFFFFF'); c.restore();
  }
  new Pen(c, 9630).m(DL, 104).l(DR, 104).l(DR, 402).l(DL, 402).z().ink(4, '#2A2A30');
  /* the car cards */
  c.fillStyle = '#B8B2A4'; c.fillRect(0, 40, W, 56); new Pen(c, 9631).m(0, 96).l(W, 96).ink(2);
  card(c, 14, 'LEFT STANDING?', 'CALL THE LAW OFFICES OF', 'SPARE & SPARE', '#F4EEDD', '#7A2E2E');
  card(c, 222, 'LEARN TO BOWL IN 30 DAYS', 'OR YOUR', 'PINS BACK', '#FFE9A0', INK);
  stripMap(c, 430, S.name);
  /* poles */
  line(c, -10, 104, W + 10, 104, 8, 9639, INK); line(c, -10, 104, W + 10, 104, 5, 9638, '#D6DCE6');
  for (const x of [PL, PR]) { line(c, x, 104, x, 402, 9, 9640 + x, INK); line(c, x, 104, x, 402, 6, 9641 + x, '#D6DCE6'); line(c, x - 1, 108, x - 1, 400, 1.5, 9642 + x, '#FFFFFF'); }
  /* benches under the windows */
  for (const [x0, n] of [[14, 3], [442, 3]]) for (let i = 0; i < n; i++) {
    const x = x0 + i * 62;
    new Pen(c, 9650 + x).m(x + 2, 300).q(x + 30, 292, x + 58, 300).l(x + 58, 352).q(x + 30, 360, x + 2, 352).z().fill(i % 2 ? '#F2C230' : '#E8862A').ink(1.8);
  }
  c.fillStyle = '#6A6A72'; c.fillRect(14, 352, 186, 50); c.fillRect(442, 352, 186, 50);
  /* the floor */
  c.fillStyle = '#8E8A86'; c.fillRect(0, 402, W, 80);
  c.fillStyle = 'rgba(40,36,34,0.35)'; for (let i = 0; i < 90; i++) c.fillRect(rnd(i, 1, 9660) * W, 404 + rnd(i, 2, 9660) * 76, 2, 2);
  new Pen(c, 9661).m(0, 402).l(W, 402).ink(2.4);
}
function card(c, x, a, b, d, bg, col) {
  new Pen(c, 9670 + x).m(x, 46).l(x + 196, 46).l(x + 196, 90).l(x, 90).z().fill(bg).ink(1.6);
  text(c, a, x + 98, 56, 12, { font: FONT.cond, weight: 800, col });
  text(c, b, x + 98, 69, 9.5, { font: FONT.cond, weight: 700, col: INK });
  text(c, d, x + 98, 82, 13, { font: FONT.cond, weight: 800, col });
}
/* the strip map of the line: the stops, this one lit */
function stripMap(c, x, name) {
  new Pen(c, 9680).m(x, 46).l(x + 196, 46).l(x + 196, 90).l(x, 90).z().fill('#F4EEDD').ink(1.6);
  oval(c, x + 14, 58, 8, 8, 9681).fill('#2E9A4A').ink(1.2); text(c, 'S', x + 14, 59, 11, { font: FONT.cond, weight: 800, col: '#FFFFFF' });
  text(c, name + ' LOCAL', x + 26, 58, 12, { font: FONT.cond, weight: 800, col: INK, align: 'left' });
  line(c, x + 12, 74, x + 184, 74, 3, 9682, '#2E9A4A');
  const stops = ['FOUL LINE', 'ARROWS', 'POCKET', name, 'THE PIT'];
  stops.forEach((s, i) => { const sx = x + 16 + i * 41; oval(c, sx, 74, i === 3 ? 4.5 : 3, i === 3 ? 4.5 : 3, 9683 + i).fill(i === 3 ? '#E8506A' : '#FFFFFF').ink(1.2); text(c, s, sx, 84, 6.5, { font: FONT.cond, weight: 800, col: INK }); });
}
/* the ball: down the platform, a leap at the gap, and through it in slow motion, turning over, landing */
function diving(c, t) {
  let x, y, r, rot;
  if (t < DIVE) { x = lerp(520, 360, seg(t, RUN, DIVE)); y = 372; r = 22; rot = -x / 22; }
  else { const k = seg(t, DIVE, LAND); x = lerp(360, DM, E.io(k)); y = lerp(372, FLOOR - 32, k) - Math.sin(k * Math.PI) * 90; r = lerp(22, 28, k); rot = -16 - t * 2; }
  if (t >= THRU) speed(c, x + r + 4, y, 50, r * 1.4, 5, 9690, -1, 0.7);
  ball(c, x, y, r, rot, 9691);
}
/* the Sleeper, on the bench under the left window, asleep through all of it */
function sleeper(c, t, ta) {
  const o = Object.assign({ id: 9700 }, (CAST.find((r) => r[0] === 8) || [0, 0, 0, {}])[3], { open: 0, mouth: 'o', rot: -0.16 + Math.sin(ta * 2) * 0.02 });
  pin(c, 52 + slide(t) * 0.3, 352, 92, o);
  zee(c, 80, 256 - (t * 24 % 10), 16, 0.85, 9701); zee(c, 96, 246 - (t * 24 % 10), 11, 0.6, 9702);
}
/* the two ends of the split: each by a pole, a look the other way. The ball takes the left one, which goes the
   length of the car into the right one; then both on the floor */
function riders(c, t, ta, S) {
  const h = RH, sway = Math.sin(ta * 3) * 0.02, AX = 112, BX = 500;
  const A = Object.assign({ id: 9710 + S.a, legs: 0.12 }, S.la, { look: [-1, 0], rot: sway, arms: { r: [0.14, -0.2, 0.06 + (PL - AX) / h - 0.17, -0.5, true] } });
  const B = Object.assign({ id: 9720 + S.b, legs: 0.12 }, S.lb, { look: [1, 0], rot: -sway, arms: { l: [0.14, -0.2, 0.06 + (BX - PR) / h - 0.17, -0.5, true] } });
  if (S.a === 8) A.open = 0; if (S.b === 8) B.open = 0;
  if (t >= SHUT && t < HIT1) { A.look = [0.6, 0.3]; B.look = [-0.6, 0.3]; A.brows = 'up'; B.brows = 'up'; A.mouth = 'o'; B.mouth = 'o'; }
  const down = { arms: null, mouth: 'gulp', brows: 'worried', look: [0, 0] };
  /* the right one: hit, and over to the right */
  if (t < HIT2) pin(c, BX, FLOOR, h, B);
  else {
    const k = E.out2(seg(t, HIT2, HIT2 + 0.24));
    pin(c, BX + slide(t), FLOOR, h, Object.assign(B, down, { rot: lerp(0, 1.52, k), take: t < HIT2 + 0.3 ? 0.8 : 0, open: t >= HIT2 + 0.3 ? 0.4 : 1 }));
  }
  /* the left one: taken by the ball, head first the length of the car, into the right one, and down */
  if (t < HIT1) pin(c, AX, FLOOR, h, A);
  else if (t < HIT2) {
    const k = seg(t, HIT1, HIT2), x = lerp(AX, 366, k), y = FLOOR - 14 - Math.sin(k * Math.PI) * 110;
    speed(c, x - 6, y - 10, 70, 36, 5, 9730, 1, 0.8);
    pin(c, x, y, h, Object.assign(A, { take: 0.9, rot: 1.5, legs: 0.16, arms: { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] } }));
  } else {
    const k = E.out2(seg(t, HIT2, HIT2 + 0.2));
    pin(c, lerp(366, 380, k) + slide(t), lerp(FLOOR - 14, FLOOR - 2, k), h, Object.assign(A, down, { rot: 1.54, legs: 0.12, take: t < HIT2 + 0.3 ? 0.8 : 0, open: t >= HIT2 + 0.3 ? 0.4 : 1 }));
  }
  if (t >= HIT2 + 0.3 && t < LURCH) for (let i = 0; i < 3; i++) { const a = (t - HIT2) * 7 + i * 2.1; star(c, 508 + Math.cos(a) * 30, 386 + Math.sin(a) * 6, 6, a, 9735 + i); }
}
