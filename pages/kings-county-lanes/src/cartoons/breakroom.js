/* ---------- No. 150 · The Break Room (the ball's trip home) ----------
   Behind the pit's door, which says EMPLOYEES ONLY: a dumbwaiter down to a basement break room. AMALGAMATED BALLS,
   LOCAL 16. The ball punches OUT (it has to hop for the rack: BALL), gets up on a stool, and the machine fills the
   mug that says #1 BALL. It drinks through its thumb hole, a little rounder for each pull, and lets the steam out.
   The Purple One, at the next table with a crossword and a pencil in his thumb hole, nods; it nods back. Its lids
   come down. The clock's hand creeps into the red; overhead a lump goes along the pipe, somebody else's ball. Then
   the whistle. It goes straight up, the mug with it. It sags. A waddle to the clock, IN, the dumbwaiter, and the
   dial's needle goes from B to L. Card: ONE BREAK EVERY THIRTY BALLS. IT'S IN THE CONTRACT.
   (Background: DUES ARE DUE. PICNIC: CANCELLED. A poster of a pin hanging from the deck by one glove: HANG IN THERE.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, puff, squash, land, antic, smear, shake, MOTION } from './kit.js';
import { intertitle } from './sets.js';
import { OPEN_T, OPENER_CUES, opener, lead, fit, plate } from './trip.js';

/* the floor; the ball; the dumbwaiter (its middle, the top of its door); the punch clock's face; the spot under the
   rack; the two stools; the mug */
const FLOOR = 408, R = 30, DWX = 74, DWTOP = 262, FACE = [205, 212, 32], HOPX = 292, STOOL = [358, 354], PSTOOL = [600, 354], MUG = [433, 304];
const GATE = 0.9, OUT_ = 1.05, CROUCH = 1.4, HOP1 = 1.52, BONK1 = 1.62, PUNCH1 = 1.84, TO_TABLE = 1.98, UP = 2.35, SAT = 2.6, POUR = 2.75, LEAN = 3.12, SIP = [3.26, 3.46, 3.66], BACK = 3.8, WISP = 3.84, PLOOK = 3.86, PNOD = 3.96, NOD = 4.06,
  DOZE = 4.2, LUMP = 4.6, WHISTLE = 5.4, LANDED = 5.72, SAG = 5.9, OFF = 6.5, HOP2 = 6.98, BONK2 = 7.08, PUNCH2 = 7.14, IN_ = 7.18, SHUT = 7.42, DIAL = 7.62, DING = 8.15, CARD = 8.3, END = 10.0;
const GOLD = '#E3C067', STEEL = '#6E737C', DUST = '#E6E0D2', COFFEE = '#5A3A22', VIOLET = '#9A5BE0', LILAC = '#B98AF0', CARDC = '#F6EEDB';

export const BREAKROOM = {
  id: 'breakroom', no: 150, title: 'The Break Room', pool: 'trip', len: END,
  cues: [...OPENER_CUES, [GATE, 'clank'], [BONK1, 'tap'], [PUNCH1, 'clank'], [SAT, 'tap'], [POUR, 'pour', 0.4], [SIP[0], 'slurp', 0.45], [SIP[1], 'gulp'], [SIP[2], 'gulp'], [WISP, 'shh'],
    [DOZE + 0.2, 'tick', 9], [DOZE + 0.25, 'snooze'], [LUMP, 'rumble', 0.7], [WHISTLE, 'shift', 0.5], [WHISTLE + 0.02, 'take'], [WHISTLE + 0.12, 'splash'], [SAG + 0.05, 'sag'],
    [PUNCH2, 'clank'], [SHUT + 0.03, 'clank'], [DIAL, 'winch', 0.5], [DING, 'ding'], [CARD, 'ding'], [CARD + 0.55, 'ding']],
  draw(c, t) {
    if (t < OPEN_T) return opener(c, t, 'EMPLOYEES ONLY');
    if (t >= CARD) return intertitle(c, t, CARD, ['ONE BREAK EVERY', 'THIRTY BALLS.'], "IT'S IN THE CONTRACT.", CARD + 0.55);
    const ta = twos(t), f = Math.floor(t * 12 + 1e-6), calm = MOTION.calm, blow = t >= WHISTLE && t < WHISTLE + 0.5;
    c.save();
    const sh = shake(blow ? 3 * (1 - seg(t, WHISTLE, WHISTLE + 0.5)) : 0);
    if (sh) c.translate(Math.sin(ta * 90) * sh, Math.cos(ta * 70) * sh * 0.7);
    boil(0, 0); room(c);
    boil(f);
    pipe(c, t, ta); whistle(c, t, ta, blow);
    dumbwaiter(c, t, ta, false);
    if (t < OUT_ || t >= IN_ + 0.14) theBall(c, t, ta, f);                  /* in the car: behind its gate */
    dumbwaiter(c, t, ta, true);
    clock(c, t);
    tables(c, t, ta, blow);
    purple(c, t, ta);
    if (t >= OUT_ && t < IN_ + 0.14) theBall(c, t, ta, f);
    /* the whistle's lamp on the room: one swell of red, never a strobe (and steady with Reduce motion) */
    if (blow) { const k = seg(t, WHISTLE, WHISTLE + 0.5), a = calm ? 0.08 : 0.16 * Math.sin(Math.min(1, k * 1.15) * Math.PI); c.fillStyle = 'rgba(255,60,40,' + a.toFixed(3) + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
    c.restore();
  },
};

/* the room: panelling, a tan wall, linoleum; what is on the wall */
function room(c) {
  c.fillStyle = '#C8B584'; c.fillRect(-20, -20, W + 40, 330);
  c.fillStyle = '#7A5A3C'; c.fillRect(-20, 306, W + 40, 104);
  c.strokeStyle = 'rgba(30,18,10,0.3)'; c.lineWidth = 1.6; c.beginPath(); for (let x = 8; x < W + 20; x += 38) { c.moveTo(x, 310); c.lineTo(x, FLOOR); } c.stroke();
  line(c, -20, 306, W + 20, 306, 4, 15900, '#5A3F28');
  c.fillStyle = '#A99C86'; c.fillRect(-20, FLOOR, W + 40, 100);
  c.strokeStyle = 'rgba(60,50,40,0.28)'; c.lineWidth = 1.4; c.beginPath(); for (let x = -40; x < W + 60; x += 64) { c.moveTo(x, FLOOR); c.lineTo(x - 40, 500); } c.moveTo(-20, 440); c.lineTo(W + 20, 440); c.stroke();
  line(c, -20, FLOOR, W + 20, FLOOR, 2.4, 15901);
  const g = c.createRadialGradient(380, 40, 10, 380, 120, 360); g.addColorStop(0, 'rgba(255,244,210,0.4)'); g.addColorStop(1, 'rgba(255,244,210,0)'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, 430);
  /* the local */
  plate(c, 404, 86, 264, 70, ['AMALGAMATED BALLS', 'LOCAL 16'], { id: 15904, fill: '#1F3A5C', col: GOLD, border: GOLD, size: 26 });
  /* the board */
  new Pen(c, 15906).m(328, 126).l(474, 126).l(474, 254).l(328, 254).z().fill('#B88A5A').ink(4, '#5A3F28');
  c.fillStyle = 'rgba(60,36,16,0.25)'; for (let i = 0; i < 50; i++) c.fillRect(332 + rnd(i, 1, 150) * 138, 130 + rnd(i, 2, 150) * 120, 2, 2);
  plate(c, 388, 160, 108, 58, ['DUES', 'ARE DUE'], { id: 15908, fill: CARDC, size: 24, rot: -0.03, ink: 1.6 });
  plate(c, 401, 221, 140, 58, ['PICNIC:', 'CANCELLED'], { id: 15910, fill: '#F2E38A', size: 24, rot: 0.035, ink: 1.6, col: COL.stripe });
  c.fillStyle = COL.stripe; for (const [x, y] of [[388, 135], [401, 196]]) { c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill(); }
  /* the poster */
  new Pen(c, 15912).m(478, 128).l(638, 128).l(638, 238).l(478, 238).z().fill('#8FC4E0').ink(2.4);
  c.fillStyle = '#C9A46A'; c.fillRect(479, 129, 158, 20); line(c, 479, 149, 637, 149, 2, 15913);
  pin(c, 540, 206, 52, { id: 77, legs: 0.12, dangle: 1, brows: 'worried', mouth: 'grit', look: [0, 0.8], arms: { l: [-0.02, -0.3, -0.02, -0.66, true], r: [0.06, 0.1, 0.1, 0.2, true] } });
  c.fillStyle = CARDC; c.fillRect(479, 209, 158, 28); line(c, 479, 209, 637, 209, 1.6, 15914);
  fit(c, 'HANG IN THERE', 558, 224, 24, 157, { font: FONT.cond, weight: 800, col: INK });
}
/* the return pipe overhead, and somebody else's ball going along it */
function pipe(c, t, ta) {
  const k = seg(t, LUMP, LUMP + 0.7), rattle = k > 0 && k < 1 && !MOTION.calm ? Math.sin(ta * 60) * 1.2 : 0;
  c.save(); c.translate(0, rattle);
  line(c, -20, 34, W + 20, 34, 24, 15920, INK); line(c, -20, 34, W + 20, 34, 19, 15921, '#8A8F99'); line(c, -20, 28, W + 20, 28, 3, 15922, 'rgba(255,255,255,0.35)');
  c.fillStyle = '#3A3F4A'; for (const x of [60, 220, 380, 540]) c.fillRect(x - 5, 18, 10, 32);
  if (k > 0 && k < 1) { const x = lerp(-40, W + 40, k); oval(c, x, 34, 27, 18, 15924).fill('#8A8F99').ink(2.4); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - 6, 26, 9, 3, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
/* the whistle and its lamp */
function whistle(c, t, ta, blow) {
  line(c, 596, 46, 596, 70, 7, 15930, INK); line(c, 596, 46, 596, 70, 4, 15931, '#8A8F99');
  new Pen(c, 15932).m(586, 70).l(606, 70).l(604, 108).l(588, 108).z().fill('#D9B24A').ink(2.2);
  new Pen(c, 15933).m(589, 82).l(603, 78).l(603, 86).l(589, 90).z().fill('#3A2A10');
  oval(c, 596, 112, 9, 4, 15934).fill('#B8862E').ink(1.8);
  const on = blow, lamp = on ? '#FF3B2E' : '#7A1E18';
  if (on) { const g = c.createRadialGradient(560, 92, 2, 560, 92, 44); g.addColorStop(0, 'rgba(255,70,50,0.75)'); g.addColorStop(1, 'rgba(255,70,50,0)'); c.fillStyle = g; c.fillRect(516, 48, 88, 88); }
  new Pen(c, 15936).m(548, 100).q(548, 78, 560, 78).q(572, 78, 572, 100).z().fill(lamp).ink(2.2); c.fillStyle = '#2B2F3A'; c.fillRect(544, 100, 32, 7);
  if (on) { const k = seg(t, WHISTLE, WHISTLE + 0.5); for (let i = 0; i < 4; i++) puff(c, 584 - i * 26 - k * 20, 70 - i * 13 - k * 12, 18 + i * 5, Math.min(1, k * 1.2 + i * 0.08) * 0.8 + 0.05, 15938 + i, 5, '#F4F1E8'); }
}
/* the dumbwaiter: back (its car, the frame, the dial, TO LANES) and front (the gate) */
function dumbwaiter(c, t, ta, front) {
  const open = E.io(seg(t, GATE, GATE + 0.2)) * (1 - E.io(seg(t, SHUT, SHUT + 0.16)));
  if (!front) {
    c.fillStyle = '#1B1A1F'; c.fillRect(26, DWTOP, 96, FLOOR - DWTOP);
    c.fillStyle = '#2E2B33'; c.fillRect(34, DWTOP + 8, 80, FLOOR - DWTOP - 8); c.fillStyle = 'rgba(255,220,150,0.18)'; c.fillRect(34, DWTOP + 8, 80, 30);
    new Pen(c, 15940).m(18, DWTOP - 8).l(130, DWTOP - 8).l(130, FLOOR).l(122, FLOOR).l(122, DWTOP).l(26, DWTOP).l(26, FLOOR).l(18, FLOOR).z().fill(STEEL).ink(2.4);
    plate(c, DWX, 150, 120, 34, ['TO LANES'], { id: 15942, fill: CARDC, size: 24, ink: 1.8 });
    new Pen(c, 15943).m(DWX - 7, 170).l(DWX + 7, 170).l(DWX, 160).z().fill(INK);
    /* the dial: B, where this is; L, where the work is */
    const a = lerp(-Math.PI + 0.55, -0.55, MOTION.calm ? (t >= DING ? 1 : t >= DIAL ? 0.5 : 0) : E.io(seg(t, DIAL, DING)));
    new Pen(c, 15944).m(DWX - 48, 226).q(DWX - 48, 176, DWX, 176).q(DWX + 48, 176, DWX + 48, 226).z().fill('#F6F1E4').ink(3, '#B8862E');
    new Pen(c, 15945).m(DWX - 48, 226).q(DWX - 48, 176, DWX, 176).q(DWX + 48, 176, DWX + 48, 226).z().ink(1.4);
    text(c, 'B', DWX - 30, 212, 24, { font: FONT.cond, weight: 800, col: INK }); text(c, 'L', DWX + 30, 212, 24, { font: FONT.cond, weight: 800, col: COL.stripe });
    line(c, DWX, 224, DWX + Math.cos(a) * 34, 224 + Math.sin(a) * 34, 3, 15946, COL.stripe);
    c.fillStyle = INK; c.beginPath(); c.arc(DWX, 224, 4.5, 0, Math.PI * 2); c.fill();
    return;
  }
  /* the gate: a scissor lattice that folds to the left */
  const w = lerp(96, 12, open), n = 6;
  c.save(); c.strokeStyle = '#B9BEC6'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= n; i++) { const x = 26 + (i / n) * w; c.moveTo(x, DWTOP); c.lineTo(x, FLOOR); if (i < n) { const x2 = 26 + ((i + 1) / n) * w; for (let y = DWTOP; y < FLOOR - 1; y += 36.5) { c.moveTo(x, y); c.lineTo(x2, y + 36.5); c.moveTo(x2, y); c.lineTo(x, y + 36.5); } } }
  c.stroke(); c.restore();
}
/* the punch clock, its flag, the rack and the card that is the ball's */
function clock(c, t) {
  const [fx, fy, fr] = FACE, calm = MOTION.calm;
  new Pen(c, 15950).m(160, 172).l(250, 172).l(250, 300).l(160, 300).z().fill('#3F6B5A').ink(2.6);
  c.fillStyle = '#17161A'; c.fillRect(178, 168, 54, 6);
  oval(c, fx, fy, fr, fr, 15951).fill('#F6F4EA').ink(2.4);
  c.fillStyle = '#E0483A'; c.beginPath(); c.moveTo(fx, fy); c.arc(fx, fy, fr - 4, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.12); c.closePath(); c.fill();
  for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; line(c, fx + Math.cos(q) * (fr - 7), fy + Math.sin(q) * (fr - 7), fx + Math.cos(q) * (fr - 3), fy + Math.sin(q) * (fr - 3), 1.4, 15952 + i); }
  const on = t >= PUNCH1 && t < PUNCH2, a = on ? lerp(-Math.PI - 0.85, -Math.PI / 2 - 0.3, seg(t, PUNCH1, WHISTLE)) : -Math.PI - 0.85;
  line(c, fx, fy, fx + Math.cos(a) * (fr - 9), fy + Math.sin(a) * (fr - 9), 3.4, 15965);
  c.fillStyle = INK; c.beginPath(); c.arc(fx, fy, 3, 0, Math.PI * 2); c.fill();
  /* the flag */
  const out = t >= PUNCH1 && t < PUNCH2, tf = t >= PUNCH2 ? PUNCH2 : PUNCH1, flip = calm ? 1 : seg(t, tf, tf + 0.12), sy = t >= PUNCH1 ? Math.max(0.08, Math.abs(Math.cos(flip * Math.PI))) : 1, was = t >= PUNCH2 ? 'OUT' : 'IN', now = out ? 'OUT' : 'IN', word = t >= PUNCH1 && flip < 0.5 ? was : now;
  c.save(); c.translate(fx, 270); c.scale(1, sy);
  new Pen(c, 15966).m(-36, -17).l(36, -17).l(36, 17).l(-36, 17).z().fill(word === 'OUT' ? '#F2E38A' : CARDC).ink(2);
  text(c, word, 0, 1, 26, { font: FONT.cond, weight: 800, col: word === 'OUT' ? COL.stripe : INK });
  c.restore();
  /* the rack */
  new Pen(c, 15968).m(262, 182).l(322, 182).l(322, 300).l(262, 300).z().fill('#5A3F28').ink(2.4);
  for (let i = 0; i < 4; i++) { c.fillStyle = '#2A1C10'; c.fillRect(268, 190 + i * 28, 48, 20); if (i) { c.fillStyle = '#E4DCC6'; c.fillRect(271, 186 + i * 28, 42, 14); c.fillStyle = 'rgba(40,30,20,0.5)'; c.fillRect(276, 191 + i * 28, 24 + (i * 7) % 10, 2.5); } }
  /* the ball's card: in the rack; up out of it and into the clock; and back */
  let x = 292, y = 192, rot = 0;
  const fly = (k, back) => { const u = back ? 1 - k : k; x = lerp(292, fx, E.io(u)); y = lerp(192, 164, u) - Math.sin(u * Math.PI) * 60; rot = (calm ? 0 : u * Math.PI * 2) * (back ? -1 : 1); };
  if (t >= BONK1 && t < PUNCH1) fly(seg(t, BONK1, PUNCH1), false); else if (t >= PUNCH1 && t < BONK2) { x = fx; y = 164; } else if (t >= BONK2 && t < PUNCH2 + 0.1) fly(seg(t, BONK2, PUNCH2 + 0.1), true);
  c.save(); c.translate(x, y); c.rotate(rot);
  new Pen(c, 15970).m(-30, -15).l(30, -15).l(30, 15).l(-30, 15).z().fill(CARDC).ink(2);
  text(c, 'BALL', 0, 1, 24, { font: FONT.cond, weight: 800, col: INK });
  c.restore();
  if (t >= BONK1 && t < BONK1 + 0.12) for (let j = 0; j < 4; j++) { const q = 0.5 + j * 0.7; line(c, HOPX + Math.cos(q) * 16, 304 + Math.sin(q) * 6, HOPX + Math.cos(q) * 30, 304 + Math.sin(q) * 14, 2.6, 15972 + j); }
}
/* two tables, two stools; the machine, the mug, the straw; the Purple One's crossword */
function tables(c, t, ta, blow) {
  const calm = MOTION.calm;
  for (const [sx, sy] of [STOOL, PSTOOL]) { line(c, sx, sy, sx, FLOOR - 2, 6, 15980 + sx, '#3A3F4A'); oval(c, sx, FLOOR - 1, 20, 4.5, 15981 + sx).fill('#3A3F4A').ink(1.8); oval(c, sx, sy, 27, 6.5, 15982 + sx).fill('#B8324A').ink(2.2); }
  for (const [x0, x1] of [[398, 522], [546, 664]]) { const m = (x0 + x1) / 2; line(c, m, 336, m, FLOOR - 2, 8, 15990 + x0, '#3A3F4A'); oval(c, m, FLOOR - 1, 26, 5, 15991 + x0).fill('#3A3F4A').ink(1.8); new Pen(c, 15992 + x0).m(x0, 328).l(x1, 328).l(x1, 338).l(x0, 338).z().fill('#D9D2C2').ink(2.4); }
  /* the machine */
  new Pen(c, 16000).m(472, 254).q(472, 244, 482, 244).l(510, 244).q(520, 244, 520, 254).l(520, 328).l(472, 328).z().fill('#8A8F99').ink(2.4);
  c.fillStyle = '#2B2F3A'; c.fillRect(473, 314, 46, 13); c.fillStyle = t >= POUR && t < POUR + 0.42 ? '#FF5A4E' : '#7A1E18'; c.beginPath(); c.arc(508, 258, 4, 0, Math.PI * 2); c.fill();
  new Pen(c, 16001).m(474, 258).l(440, 258).l(440, 266).ink(8, INK); new Pen(c, 16002).m(474, 258).l(440, 258).l(440, 266).ink(4.5, '#B9BEC6');
  if (t >= POUR && t < POUR + 0.42) line(c, 440, 268, 440, 286, 4, 16003, COFFEE);
  /* the mug: #1 BALL. It goes up with the whistle, and what was in it goes further */
  const jump = calm ? 0 : antic(t, WHISTLE + 0.04, WHISTLE + 0.34), [mx, my] = MUG;
  c.save(); c.translate(mx, my - jump * 30); c.rotate(-0.3 * jump);
  new Pen(c, 16004).m(29, -14).q(48, -14, 48, 2).q(48, 18, 29, 16).ink(6, INK); new Pen(c, 16005).m(29, -14).q(48, -14, 48, 2).q(48, 18, 29, 16).ink(2.5, '#F6F4EA');
  new Pen(c, 16006).m(-30, -28).l(30, -28).l(28, 24).q(27, 28, 22, 28).l(-22, 28).q(-27, 28, -28, 24).z().fill('#F6F4EA').ink(2.4);
  text(c, '#1', 0, -13, 24, { font: FONT.cond, weight: 800, col: COL.stripe }); text(c, 'BALL', 0, 11, 24, { font: FONT.cond, weight: 800, col: INK });
  oval(c, 0, -28, 30, 5, 16007).fill(t >= POUR + 0.2 && t < WHISTLE + 0.06 ? COFFEE : '#D9D2C2').ink(2);
  c.restore();
  if (t >= WHISTLE + 0.06 && t < WHISTLE + 0.5) { const k = seg(t, WHISTLE + 0.06, WHISTLE + 0.5); c.fillStyle = COFFEE; for (let i = 0; i < 9; i++) { const q = -Math.PI * (0.2 + rnd(i, 3, 150) * 0.6), v = 60 + rnd(i, 4, 150) * 80; c.beginPath(); c.arc(mx + Math.cos(q) * v * k, my - 34 + Math.sin(q) * v * k + 150 * k * k, 4.5 * (1 - k * 0.5), 0, Math.PI * 2); c.fill(); } }
  /* steam off it, while there is something in it */
  if (t >= POUR + 0.3 && t < WHISTLE) for (let i = 0; i < 2; i++) { const ph = calm ? 0.4 + i * 0.3 : (t * 0.7 + i * 0.5) % 1; c.save(); c.globalAlpha = Math.sin(ph * Math.PI) * 0.6; curve(c, mx - 8 + i * 16, my - 36 - ph * 26, mx - 14 + i * 16, my - 46 - ph * 26, mx - 6 + i * 16, my - 58 - ph * 26, 2.2, 16008 + i, '#F4F1E8'); c.restore(); }
  /* the crossword, propped on the sugar */
  new Pen(c, 16012).m(570, 300).l(586, 300).l(588, 328).l(568, 328).z().fill('#F6F4EA').ink(1.8); c.fillStyle = '#B9BEC6'; c.fillRect(570, 296, 16, 5);
  c.save(); c.translate(548, 328); c.rotate(-0.16);
  new Pen(c, 16014).m(-22, 0).l(22, 0).l(22, -44).l(-22, -44).z().fill(CARDC).ink(2);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const fill = (i * 3 + j * 5) % 7 === 0 || (i === 2 && j === 2); c.fillStyle = fill ? INK : '#FFFFFF'; c.fillRect(-18 + i * 7.4, -40 + j * 7.4, 6.4, 6.4); }
  if (t >= WHISTLE + 0.42) { c.fillStyle = COL.penBlue; c.fillRect(-18 + 7.4 + 1.4, -40 + 22.2 + 1.4, 3.6, 3.6); c.fillRect(-18 + 14.8 + 1.4, -40 + 22.2 + 1.4, 3.6, 3.6); }
  c.restore();
}
/* the Purple One: a house ball at the next table, a pencil in his thumb hole. He looks over, nods; fills in a clue
   while the whistle goes; looks up at the dial, and back down */
function purple(c, t, ta) {
  const calm = MOTION.calm, r = 34, x = PSTOOL[0], y0 = PSTOOL[1] - r, id = 16020;
  let look = [-0.7, 0.9], lids = 0.62, rot = 0, dy = 0, dx = 0;
  if (t >= PLOOK && t < NOD + 0.2) { look = [-1, 0]; lids = 0.8; dy = calm ? 0 : antic(t, PNOD, PNOD + 0.16) * 9; rot = calm ? 0 : -0.24 * antic(t, PNOD, PNOD + 0.16); }
  if (t >= WHISTLE + 0.2 && t < SAG) { const k = calm ? 1 : antic(t, WHISTLE + 0.2, SAG); rot = -0.3 * k; dx = -8 * k; dy = 5 * k + (calm ? 0 : Math.sin(ta * 40) * 1.5 * k); }
  if (t >= DIAL + 0.16 && t < DING) { look = [-1, -0.5]; lids = 0.9; }
  c.save(); c.translate(x + dx, y0 + dy + r); c.rotate(rot); c.translate(0, -r);
  oval(c, 0, 0, r, r, id).fill(VIOLET);
  c.save(); oval(c, 0, 0, r, r, id); c.clip(); c.fillStyle = LILAC; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(Math.cos(i * 1.9) * r * 0.5, Math.sin(i * 2.6) * r * 0.45, r * 0.3, r * 0.12, i * 1.3, 0, Math.PI * 2); c.fill(); } c.restore();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.44, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2); c.fill();
  oval(c, 0, 0, r, r, id).ink(2.2);
  for (const s of [-1, 1]) {
    const ex = s * 0.31 * r, ey = -0.22 * r, rx = 0.25 * r, ry = 0.31 * r;
    oval(c, ex, ey, rx, ry, id + 10 + s).fill('#FFFFFF');
    c.save(); oval(c, ex, ey, rx, ry, id + 10 + s); c.clip();
    c.fillStyle = INK; c.beginPath(); c.arc(ex + look[0] * rx * 0.45, ey + look[1] * ry * 0.42, r * 0.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = VIOLET; c.fillRect(ex - rx * 1.3, ey - ry * 1.3, rx * 2.6, ry * 0.3 + ry * 2 * (1 - lids));
    c.restore();
    oval(c, ex, ey, rx, ry, id + 10 + s).ink(1.6); line(c, ex - rx, ey - ry + ry * 2 * (1 - lids), ex + rx, ey - ry + ry * 2 * (1 - lids), 1.6, id + 12 + s);
  }
  /* the thumb hole, and the pencil in it */
  c.fillStyle = '#1A0F22'; c.beginPath(); c.arc(0, 0.29 * r, 0.13 * r, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(0, 0.29 * r); c.rotate(2.5);
  c.fillStyle = '#F2C230'; c.fillRect(0, -3, 40, 6); c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(0, -3, 40, 6);
  new Pen(c, id + 16).m(40, -3).l(49, 0).l(40, 3).z().fill('#E8CFA6').ink(1.2); c.fillStyle = INK; c.beginPath(); c.arc(48, 0, 1.4, 0, Math.PI * 2); c.fill();
  c.restore();
  c.restore();
}

/* the ball: out of the car, the card, the stool, the mug, the nap, the whistle, the card, the car */
function theBall(c, t, ta, f) {
  const id = 16040, calm = MOTION.calm, yF = FLOOR - R, ys = STOOL[1] - R, UPF = [-0.2, -1];
  const zs = (x, y) => { for (let i = 0; i < 3; i++) { const ph = calm ? 0.25 + i * 0.25 : (t * 0.8 + i / 3) % 1; c.save(); c.globalAlpha = Math.sin(ph * Math.PI); text(c, 'z', x + ph * 22 + i * 3, y - ph * 78, 26 + ph * 26, { font: FONT.hand, weight: 700, col: '#FFFFFF', outline: 4, outlineCol: INK }); c.restore(); } };
  if (t < OUT_) { lead(c, DWX, yF, R, 0, { id, eyes: 1, look: [1, 0] }); return; }
  if (t < CROUCH) {                                              /* out, to under the rack */
    const k = E.io(seg(t, OUT_, CROUCH - 0.04)), x = lerp(DWX, HOPX, k);
    if (!calm && k > 0.1 && k < 0.9) smear(c, 3, 0.3, (j) => lead(c, x - (1 - j) * 44, yF, R, 0, { id }));
    lead(c, x, yF, R, k < 1 ? (x - DWX) / R : 0, { id, eyes: k >= 1 ? 1 : 0, look: UPF }); return;
  }
  if (t < TO_TABLE) {                                            /* the crouch, the hop, the bonk; and what it did */
    const cr = antic(t, CROUCH, HOP1 + 0.02), up = seg(t, HOP1, BONK1), dn = E.in2(seg(t, BONK1, BONK1 + 0.12)), y = t < HOP1 ? yF : lerp(lerp(yF, 330, E.out2(up)), yF, dn);
    const [sx, sy] = squash(t < HOP1 ? 0.5 * cr : t < BONK1 ? -0.4 : t < BONK1 + 0.12 ? 0.25 * (1 - dn) : land(t, BONK1 + 0.12, 0.24));
    lead(c, HOPX, y, R, 0, { id, eyes: 1, look: t < BONK1 + 0.1 ? UPF : [-1, -0.8], wide: t >= PUNCH1 && t < PUNCH1 + 0.1 ? 0.4 : 0, sx, sy });
    return;
  }
  if (t < SAT) {                                                 /* to the stool, and up */
    const k = seg(t, TO_TABLE, UP - 0.05), j = seg(t, UP, SAT), x = lerp(HOPX, 318, E.io(k)) + j * (STOOL[0] - 318), y = lerp(yF, ys, j) - Math.sin(j * Math.PI) * 64;
    const [sx, sy] = squash(j > 0 && j < 1 ? -0.4 : k >= 1 ? 0.4 * antic(t, UP - 0.1, UP + 0.02) : 0);
    lead(c, x, y, R, 0, { id, eyes: 1, look: [1, k >= 1 ? -0.5 : 0.1], sx, sy }); return;
  }
  if (t < WHISTLE) {                                             /* the mug; the nap */
    const lean = E.io(seg(t, LEAN, LEAN + 0.12)) * (1 - E.io(seg(t, BACK, BACK + 0.1)));
    let n = 0, pull = 0; for (const s of SIP) { if (t >= s) n++; pull = Math.max(pull, antic(t, s, s + 0.16)); }
    const let_ = E.io(seg(t, WISP, WISP + 0.3)), big = 1 + (0.1 * n + (calm ? 0 : 0.05 * pull)) * (1 - let_);
    const nod = !calm && t >= NOD ? antic(t, NOD, NOD + 0.14) : 0, doze = E.io(seg(t, DOZE, DOZE + 0.3));
    const [qx, qy] = squash(land(t, SAT, 0.26));
    let look = [1, 0.3], lids = 1;
    if (lean > 0.5) { look = [0.8, 0.6]; lids = 0.6; }
    if (t >= BACK) { look = [0.3, -0.1]; lids = 0.55; }
    if (t >= PLOOK + 0.08 && t < DOZE) { look = [1, 0]; lids = 0.8; }
    if (doze > 0) { lids = lerp(0.8, 0.1, doze); look = [0.2, 0.6]; }
    /* the straw: out of the mug, an elbow, and to where its thumb hole comes when it leans */
    const sx0 = MUG[0] - 12, sy0 = MUG[1] - 30, ex = sx0 - 6, ey = sy0 - 28, tx = STOOL[0] + 12, ty = ys + 12;
    const straw = () => { new Pen(c, 16050).m(sx0, sy0 + 2).l(ex, ey).l(tx, ty).ink(6.5, INK); new Pen(c, 16051).m(sx0, sy0 + 2).l(ex, ey).l(tx, ty).ink(3.6, '#E0483A'); c.save(); c.setLineDash([5, 7]); new Pen(c, 16052).m(sx0, sy0 + 2).l(ex, ey).l(tx, ty).ink(3.6, '#FFFFFF'); c.setLineDash([]); c.restore(); };
    if (lean < 0.5) straw();
    lead(c, STOOL[0] + lean * 9, ys + nod * 8, R, 0, { id, eyes: 1, look, lids, rot: 0.3 * lean + 0.26 * nod - 0.1 * (t >= BACK && t < DOZE ? 1 - let_ : 0), sx: qx * big, sy: qy * big });
    if (lean >= 0.5) { straw(); if (pull > 0 && !calm) { const u = 1 - pull; oval(c, lerp(ex, tx, u), lerp(ey, ty, u), 6, 6, 16054).fill('#E0483A').ink(1.6); } }
    if (t >= WISP && t < WISP + 0.5) { const k = seg(t, WISP, WISP + 0.5); c.save(); c.globalAlpha = Math.sin(k * Math.PI) * 0.9; for (let i = 0; i < 3; i++) curve(c, STOOL[0] - 6 + i * 10, ys + 8 - k * 44, STOOL[0] - 20 + i * 10, ys - 10 - k * 54, STOOL[0] - 2 + i * 10, ys - 30 - k * 64, 3.4, 16056 + i, '#F4F1E8'); c.restore(); }
    if (doze >= 1) zs(STOOL[0] - 12, ys - 40);
    return;
  }
  if (t < SAG) {                                                 /* the whistle: straight up, and down */
    const k = seg(t, WHISTLE, LANDED), up = calm ? (k < 1 ? 46 : 0) : Math.sin(Math.min(1, k) * Math.PI) * 96, [sx, sy] = squash(k < 0.4 ? -0.6 : k < 1 ? -0.2 : land(t, LANDED, 0.26));
    if (!calm && k < 0.3) smear(c, 3, 0.3, (j) => lead(c, STOOL[0], ys - up + (1 - j) * 50, R, 0, { id }));
    lead(c, STOOL[0], ys - up, R, 0, { id, eyes: 1, look: [0.9, -0.9], wide: k < 1 ? 1 : 0.4, sx, sy }); return;
  }
  if (t < OFF) {                                                 /* it sags */
    const s = E.io(seg(t, SAG, SAG + 0.2)), [sx, sy] = squash(0.7 * s);
    lead(c, STOOL[0], ys, R, 0, { id, eyes: 1, look: [-0.9, lerp(-0.6, 0.6, s)], lids: lerp(1, 0.45, s), sx, sy });
    if (s > 0 && t < SAG + 0.4) puff(c, STOOL[0] - 34, ys + 6, 12, seg(t, SAG, SAG + 0.4), 16058, 4, DUST);
    return;
  }
  if (t < HOP2) {                                                /* off the stool, and a waddle back */
    const j = seg(t, OFF, OFF + 0.2), k = seg(t, OFF + 0.2, HOP2 - 0.06), x = lerp(STOOL[0], 322, j) + (HOPX - 322) * k, y = lerp(ys, yF, E.in2(j)) - Math.sin(j * Math.PI) * 20;
    const wad = calm || k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI * 5);
    lead(c, x, y - Math.abs(wad) * 5, R, 0, { id, eyes: 1, look: [-1, 0.3], lids: 0.5, rot: wad * 0.2, sx: 1.08, sy: 0.93 }); return;
  }
  if (t < IN_) {                                                 /* the hop, the card */
    const up = seg(t, HOP2, BONK2), dn = E.in2(seg(t, BONK2, BONK2 + 0.1)), y = lerp(lerp(yF, 330, E.out2(up)), yF, dn), [sx, sy] = squash(t < BONK2 ? -0.3 : 0.2 * (1 - dn));
    lead(c, HOPX, y, R, 0, { id, eyes: 1, look: UPF, lids: 0.6, sx, sy }); return;
  }
  /* into the car */
  const k = E.io(seg(t, IN_, IN_ + 0.22)), x = lerp(HOPX, DWX, k);
  lead(c, x, yF, R, k < 1 ? -(HOPX - x) / R : 0, { id, eyes: k >= 1 ? 1 : 0, look: [1, -0.2], lids: 0.5 });
}
