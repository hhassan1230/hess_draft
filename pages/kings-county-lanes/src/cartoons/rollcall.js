/* ---------- No. 123 · Roll Call (the open-frame pool) · take seven ----------
   Big Vic takes attendance with a clipboard, and does not look up once. The first name is one still up, who answers
   in character. The next is in the pit, which groans, and a glove comes up over the edge and flops. The next hauls
   itself up out of the pit with a bandage round its head and a star going round it, staggers into line and salutes:
   "Here." Then it goes over backwards. Nothing. CRASH, and a puff. Vic makes a note. "VIC?" He looks round. "…Here."
   He ticks himself off. Insert: the sheet, HERE in blue, AT THE PIT in red, HERE (BRIEFLY) for the one that climbed
   out, and VIC: HERE going on in pencil (HERE (TECHNICALLY) if the headpin went down).
   Who is up and who is in the pit is the game's (o.left, o.fell); from the menu, the 4-5-6 up and Gary down. */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, text, pin, bubble, star, puff, squash, land, antic, PLAY } from './kit.js';
import { DY, EDGE, VIC_H, PIN_H, CAST, deckSet, clipboard } from './sets.js';

const VX = 140, PH = PIN_H * 0.92, CX = 466;
const CALL_A = 0.2, ANS_A = 0.6, CALL_B = 1.12, ANS_B = 1.5, CALL_C = 2.1, GRIP = 2.5, HAUL = 2.62, STEP = 2.9, SALUTE = 3.2, OVER = 3.72, CRASH = 4.3;
const NOTE = 4.4, CALL_V = 4.62, ROUND = 5.0, SELF = 5.38, TICK = 5.85, INSERT = 6.0, WRITE = 6.3;
const NAME = { 1: 'VIC', 2: 'DEUCE', 3: 'TREY', 4: 'GLORIA', 5: 'MURRAY', 6: 'BEV', 7: 'SAL', 8: 'SLEEPER', 9: 'GARY', 10: 'ROSE' };
const HERE = { 2: 'Here!', 3: 'Here.', 4: 'Here, darling.', 5: 'Here. Unfortunately.', 6: 'Here? Is that bad?', 7: 'Yeah.', 8: 'Zzz.', 9: 'HERE! PRESENT!', 10: 'Here.' };
const GROAN = ['uuuhhh…', 'mmrrgh.', 'nnngh…'];

export const ROLLCALL = {
  id: 'rollcall', no: 123, title: 'Roll Call', pool: 'open', len: 7.3,
  get cues() {
    const R = roster();
    return [[CALL_A, 'pip', 0], [ANS_A, R.a.up ? 'pip' : 'groan', R.a.up ? 1 : 0.6], [CALL_B, 'pip', 0], [ANS_B, R.b.up ? 'pip' : 'groan', R.b.up ? 1 : 0.7],
      [CALL_C, 'pip', 0], [GRIP, 'clank'], [HAUL, 'grunt'], [STEP, 'legs', 0.3], [SALUTE, 'pip', 1], [OVER, 'creak'], [CRASH, 'crash'], [NOTE, 'scribble', 0.3],
      [CALL_V, 'pip', 0], [ROUND, 'blink'], [5.18, 'blink'], [SELF, 'pip', 1], [TICK, 'tap'], [INSERT, 'fwip'], [WRITE, 'scribble', 0.45]];
  },
  draw(c, t) {
    if (t >= INSERT) return sheet(c, t, roster());
    const ta = twos(t), R = roster();
    c.save(); c.translate(W / 2, H / 2); c.scale(1.32, 1.32); c.translate(-322, -250);
    boil(0, 0); deckSet(c, t); boil(Math.floor(t * 12));
    pitGlove(c, t, R);
    for (const n of R.up.slice().sort((a, b) => slot(a)[1] - slot(b)[1])) upPin(c, t, ta, n, R);
    climber(c, t, ta, R);
    vic(c, t, ta);
    talk(c, t, R);
    c.restore();
  },
};

/* ---- who is called: the first one up, one in the pit, and the one that climbs out (Gary, if he is down) ---- */
function roster() {
  const o = PLAY.o, upAll = o && o.left && o.fell ? o.left.slice() : [4, 5, 6], downAll = o && o.left && o.fell ? o.fell.slice() : [2, 3, 7, 8, 9, 10];
  const up = upAll.filter((n) => n !== 1).sort((a, b) => a - b), down = downAll.filter((n) => n !== 1).sort((a, b) => a - b);
  const cn = down.includes(9) ? 9 : down[0];
  const a = up.length ? { n: up[0], up: true } : { n: down.find((n) => n !== cn), up: false };
  const restDown = down.filter((n) => n !== cn && n !== a.n), restUp = up.filter((n) => n !== a.n);
  const b = restDown.length ? { n: restDown[0], up: false } : restUp.length ? { n: restUp[0], up: true } : { n: a.n, up: a.up };
  const vicDown = !!(o && o.fell && o.fell.includes(1));
  return { up, down, a, b, c: { n: cn }, vicDown };
}
/* the line: two to ten by number, odd in front, even a step behind, so the gaps show who is missing */
const slot = (n) => (n % 2 ? [210 + (n - 2) * 28, DY + 6, 1] : [210 + (n - 2) * 28, DY - 12, 0.93]);
function look(n) { const r = CAST.find((q) => q[0] === n); return Object.assign({ id: 80 + n }, r[3]); }

/* ---- Vic ---- */
const calling = (t) => [CALL_A, CALL_B, CALL_C, CALL_V].some((c0) => t >= c0 && t < c0 + 0.32) || (t >= SELF && t < SELF + 0.3);
function vic(c, t, ta) {
  const writing = (t >= NOTE && t < NOTE + 0.35) || (t >= TICK && t < TICK + 0.2);
  let lk = writing ? [0.4, 0.9] : [0.6, 0.5];
  if (t >= ROUND && t < SELF) lk = t < 5.18 ? [-1, 0] : [1, 0];
  pin(c, VX, DY, VIC_H, { id: 1, cap: true, legs: 0.12, look: lk, brows: 'flat', mouth: calling(t) ? 'open' : 'flat',
    arms: { l: [0.1, 0.0, 0.2, -0.1, true], r: writing ? [0.06, 0.02, 0.04 + Math.sin(ta * 40) * 0.02, -0.08, true] : [0.08, 0.1, 0.1, 0.24, true] },
    hold: { l: (cc, hx, hy, h) => clipboard(cc, hx + 6, hy, h) } });
}

/* ---- the ones up, in line ---- */
function upPin(c, t, ta, n, R) {
  const [x, y, k] = slot(n), h = PH * k, o = look(n);
  o.look = [-1, 0.1]; if (n !== 8) { o.brows = o.brows === 'angry' ? 'angry' : 'flat'; o.mouth = 'flat'; }
  let yy = y, sx = 1, sy = 1;
  const answering = (R.a.up && R.a.n === n && t >= ANS_A && t < ANS_A + 0.55) || (R.b.up && R.b.n === n && t >= ANS_B && t < ANS_B + 0.55);
  if (answering && n !== 8) {
    o.mouth = n === 9 ? 'open' : n === 5 ? 'flat' : 'smile';
    if (n === 9) { const a = Math.sin(ta * 30) * 0.06; o.brows = 'up'; o.arms = { l: [0.08, -0.22, 0.12 + a, -0.5, true], r: [0.08, -0.22, 0.12 - a, -0.5, true] }; yy -= Math.abs(Math.sin(ta * 15)) * 10; }
    else if (n === 3) o.arms = { l: [0.06, -0.16, 0.04, -0.36, true] };
    else o.arms = { r: [0.06, -0.16, 0.04, -0.36, true] };
    if (n === 6) { o.brows = 'worried'; o.mouth = 'o'; }
  }
  /* the climber goes over: they all wince; the crash: they all jump */
  if (t >= OVER + 0.1 && t < CRASH) { o.look = [1, 0.3]; o.brows = 'up'; }
  if (t >= CRASH && t < CRASH + 0.3) { const l = land(t, CRASH, 0.3); [sx, sy] = squash(-0.3 * l); o.open = 1; o.brows = 'up'; o.mouth = 'o'; }
  if (t >= ROUND && t < SELF + 0.6) { o.look = [-1, 0]; o.open = 0.62; o.brows = 'flat'; o.mouth = 'flat'; }      /* and at Vic, calling himself */
  if (n === 8) { o.open = 0; o.mouth = 'o'; }
  pin(c, x, yy, h, Object.assign(o, { sx, sy }));
}

/* ---- the pit, answering: a glove comes up over the edge and flops ---- */
function pitGlove(c, t, R) {
  if (R.b.up || t < ANS_B - 0.05 || t >= ANS_B + 0.75) return;
  const k = seg(t, ANS_B - 0.05, ANS_B + 0.2), flop = seg(t, ANS_B + 0.4, ANS_B + 0.6), x = EDGE + 34, y = DY - 6 - E.out2(k) * 34 + E.in2(flop) * 50;
  c.save(); c.beginPath(); c.rect(EDGE + 2, -300, 700, DY - 16 + 300); c.clip();
  line(c, x + 6, DY + 60, x, y + 10, 7, 6301, '#E9DDC2'); line(c, x + 6, DY + 60, x, y + 10, 3.5, 6304);
  c.restore();
  oval(c, x, y, 13, 11, 6302).fill(COL.glove).ink(2);
  for (let f = 0; f < 3; f++) oval(c, x - 9 + f * 9, y - 10, 4, 6, 6303 + f).fill(COL.glove).ink(1.4);
}

/* ---- the one that climbs out: two gloves on the edge; up; a step onto the deck; a salute; over backwards ---- */
function climber(c, t, ta, R) {
  if (t < GRIP || t >= OVER + 0.5) return;
  const n = R.c.n, o = look(n), h = PH;
  o.legs = 0.12; o.brows = 'flat'; o.mouth = 'flat'; o.open = 0.7; o.look = [-0.8, 0];
  o.dress = bandage;
  let x = 500, y = DY + 60, rot = 0, clip = true;
  if (t < HAUL) {
    /* the gloves on the edge, nothing else yet */
    for (const s of [-1, 1]) { oval(c, 500 + s * 22, DY - 22, 11, 9, 6320 + s).fill(COL.glove).ink(1.8); for (let f = 0; f < 3; f++) oval(c, 500 + s * 22 - 7 + f * 7, DY - 30, 3.5, 5, 6322 + f + (s > 0 ? 3 : 0)).fill(COL.glove).ink(1.2); }
    return;
  }
  if (t < STEP) {
    /* hauling up: the head first, then the rest */
    y = lerp(DY + 60, DY - 16, E.out2(seg(t, HAUL, STEP))); o.arms = { l: [0.14, -0.3, 0.08, -0.6, true], r: [0.14, -0.3, 0.08, -0.6, true] }; o.brows = 'worried'; o.mouth = 'grit';
  } else if (t < SALUTE) {
    /* a step over onto the deck, wobbling */
    const k = E.io(seg(t, STEP, SALUTE)); x = lerp(500, CX, k); y = lerp(DY - 16, DY + 10, k) - Math.sin(k * Math.PI) * 8; rot = Math.sin(t * 16) * 0.12; o.run = t * 10; clip = x > EDGE - 10;
  } else if (t < OVER) {
    /* the salute */
    x = CX; y = DY + 10; rot = Math.sin(t * 7) * 0.06; clip = false;
    o.arms = { r: [0.04, -0.3, -0.13, -0.42, true] }; o.open = 0.8; o.look = [-1, 0]; o.mouth = n === 9 ? 'open' : 'flat'; o.brows = n === 9 ? 'up' : 'flat';
    if (t < SALUTE + 0.12) { const [a, b] = squash(0.3 * land(t, SALUTE, 0.2)); o.sx = a; o.sy = b; }
  } else {
    /* over backwards, stiff as a board, off the edge and down */
    const k = E.in2(seg(t, OVER, OVER + 0.2)), drop = E.in2(seg(t, OVER + 0.16, OVER + 0.34));
    x = lerp(CX, EDGE + 22, k); y = DY + 10 + drop * 160; rot = k * 1.55; clip = true;
    o.open = 1; o.brows = 'up'; o.mouth = 'o'; o.look = [0, -1]; o.arms = { r: [0.04, -0.3, -0.13, -0.42, true] };
  }
  if (clip) { c.save(); c.beginPath(); c.rect(-300, -300, W + 600, DY - 16 + 300); c.rect(-300, -300, EDGE + 300, H + 600); c.clip(); }
  pin(c, x, y, h, Object.assign(o, { rot }));
  if (clip) c.restore();
  /* the star going round */
  if (t < OVER) { const hx = x + Math.sin(rot) * h, hy = y - o.legs * h - h * 1.08; for (let j = 0; j < 2; j++) { const a = ta * 5 + j * Math.PI; star(c, hx + Math.cos(a) * 18, hy + Math.sin(a) * 5, 5.5, a, 6340 + j, '#F2C14E'); } }
}
/* the bandage, round the head, a tail at the side */
function bandage(c, h, id, lw) {
  const y = -0.93 * h;
  new Pen(c, id + 90).m(-0.16 * h, y - 0.035 * h).q(0, y - 0.06 * h, 0.16 * h, y - 0.035 * h).l(0.17 * h, y + 0.035 * h).q(0, y + 0.01 * h, -0.17 * h, y + 0.035 * h).z().fill('#FBF6EA').ink(lw * 0.8);
  new Pen(c, id + 91).m(0.15 * h, y).l(0.25 * h, y - 0.05 * h).l(0.24 * h, y + 0.02 * h).z().fill('#FBF6EA').ink(lw * 0.7);
  line(c, -0.04 * h, y - 0.04 * h, -0.04 * h, y + 0.02 * h, lw * 0.5, id + 92, '#C42A2A'); line(c, -0.07 * h, y - 0.01 * h, -0.01 * h, y - 0.01 * h, lw * 0.5, id + 93, '#C42A2A');
}

/* ---- the bubbles, and the crash's puff ---- */
function talk(c, t, R) {
  const vx = VX + 64, vy = DY - VIC_H - 64, mouth = [VX + 10, DY - 0.12 * VIC_H - 0.68 * VIC_H];
  const call = (at, s) => { if (t >= at && t < at + 0.42) bubble(c, vx, vy, s, mouth[0], mouth[1], 24, 6400 + Math.round(at * 10), false, seg(t, at, at + 0.1)); };
  call(CALL_A, NAME[R.a.n] + '?'); call(CALL_B, NAME[R.b.n] + '?'); call(CALL_C, NAME[R.c.n] + '?'); call(CALL_V, 'VIC?');
  if (t >= SELF && t < SELF + 0.48) bubble(c, vx, vy, '…Here.', mouth[0], mouth[1], 24, 6450, false, seg(t, SELF, SELF + 0.1));
  for (const [ans, at, gi] of [[R.a, ANS_A, 0], [R.b, ANS_B, 1]]) {
    if (t < at || t >= at + 0.55) continue;
    if (ans.up) { const [x, y, k] = slot(ans.n), s = HERE[ans.n]; bubble(c, Math.min(x, 420), y - PH * k - 66, s, x, y - PH * k * 0.95, s.length > 12 ? 21 : 24, 6600 + ans.n, false, seg(t, at, at + 0.1)); }
    else bubble(c, EDGE + 30, DY - 150, GROAN[gi], EDGE + 40, DY - 26, 23, 6500 + gi, true, seg(t, at, at + 0.1));
  }
  if (t >= SALUTE && t < SALUTE + 0.5) bubble(c, CX - 60, DY - PH - 76, R.c.n === 9 ? 'HERE! PRESENT!' : '…Here.', CX - 4, DY + 10 - 0.12 * PH - PH * 0.72, 22, 6460, false, seg(t, SALUTE, SALUTE + 0.1));
  if (t >= CRASH) puff(c, EDGE + 60, DY - 20, 30, seg(t, CRASH, CRASH + 0.5), 6470, 7);
}

/* ---- the insert: the sheet on the clipboard, the last line going on in pencil ---- */
function sheet(c, t, R) {
  boil(0, 0);
  c.fillStyle = '#7A4F2A'; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 12; i++) line(c, 0, 20 + i * 40, W, 26 + i * 40, 1.4, 6700 + i, '#3E2412'); c.restore();
  boil(Math.floor(t * 12));
  const L = 100, Rt = 540, T = 66, B = 456;
  c.save(); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(L + 10, T + 10, Rt - L, B - T); c.restore();
  new Pen(c, 6720).m(L, T).l(Rt, T + 2).l(Rt - 2, B).l(L + 2, B - 1).z().fill('#FBF6EA').ink(2.4);
  new Pen(c, 6721).m(260, T - 26).l(380, T - 26).l(372, T + 18).l(268, T + 18).z().fill('#C9CDD3').ink(2.2);
  text(c, 'ROLL CALL · LANE 3', 320, T + 46, 30, { font: FONT.cond, weight: 800, col: INK });
  line(c, L + 26, T + 72, Rt - 26, T + 72, 2, 6722);
  const blue = COL.penBlue, red = '#B8262F', st = (x) => (x.up ? (x.n === 8 ? 'HERE (ASLEEP)' : 'HERE') : 'AT THE PIT');
  const rows = [[NAME[R.a.n], st(R.a), R.a.up ? blue : red], [NAME[R.b.n], st(R.b), R.b.up ? blue : red], [NAME[R.c.n], 'HERE (BRIEFLY)', red], ['VIC', R.vicDown ? 'HERE (TECHNICALLY)' : 'HERE', blue]];
  rows.forEach(([n, s, col], i) => {
    const y = T + 118 + i * 72;
    c.save(); c.globalAlpha = 0.35; line(c, L + 26, y + 24, Rt - 26, y + 24, 1, 6730 + i, '#7FA3C8'); c.restore();
    text(c, n, L + 36, y, n.length > 6 ? 30 : 34, { font: FONT.hand, weight: 700, col: INK, align: 'left' });
    const last = i === rows.length - 1, k = last ? seg(t, WRITE, WRITE + 0.45) : 1;
    if (k > 0) {
      c.save(); c.beginPath(); c.rect(L + 196, y - 32, (Rt - L - 206) * k, 64); c.clip();
      const size = s.length > 16 ? 22 : s.length > 14 ? 26 : s.length > 10 ? 29 : 34;
      if (i === 2) {
        /* the one that climbed out: HERE, and then, in red, (BRIEFLY) */
        text(c, 'HERE', L + 200, y, size, { font: FONT.hand, weight: 700, col: blue, align: 'left', rot: -0.02 });
        c.font = '700 ' + size + 'px ' + FONT.hand; const w = c.measureText('HERE ').width;
        text(c, '(BRIEFLY)', L + 200 + w, y - 1, size, { font: FONT.hand, weight: 700, col: red, align: 'left', rot: -0.04 });
      } else text(c, s, L + 200, y, size, { font: FONT.hand, weight: 700, col, align: 'left', rot: -0.02 });
      c.restore();
    }
  });
  if (t < WRITE + 0.6) {
    const k = seg(t, WRITE, WRITE + 0.45), px = L + 206 + (Rt - L - 216) * k * 0.8 + Math.sin(twos(t) * 50) * 4, py = T + 118 + 3 * 72 - 4;
    c.save(); c.translate(px, py); c.rotate(-0.7);
    new Pen(c, 6740).m(0, 0).l(8, -10).l(70, -10).l(70, 10).l(8, 10).z().fill('#F2C14E').ink(2);
    new Pen(c, 6741).m(0, 0).l(8, -10).l(8, 10).z().fill('#E8C9A0').ink(1.4);
    oval(c, 74, 0, 6, 10, 6742).fill('#E58FA0').ink(1.6);
    c.restore();
  }
}
