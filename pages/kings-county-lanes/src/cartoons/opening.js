/* ---------- No. 32 · Opening Night (the first strike of the game: a special play) ----------
   GRAND OPENING, EST. 1961, pennants across the deck, a ribbon in front of the rack. Big Vic in a tux with scissors the
   size of a door, lifting them like a man lifting a door: "It is my great honor… to declare this lane…" The ball goes
   through the ribbon and the rack before he gets there. Vic, alone in the dust, snips the air. "…open." Card: KINGS
   COUNTY LANES IS NOW OPEN. (IT ALWAYS WAS.) (The room's: the speech, the weight of the scissors, the snip.) */
import { W, H, INK, COL, FONT, seg, lerp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, pinBody, ball, puff, bubble, speed, shake } from './kit.js';
import { DY, VIC_H, PIN_H, BALL_R, CAST, at, deckSet, intertitle } from './sets.js';

const IN = 2.3, BS = 1400, SNIP = 3.75, CARD = 4.75, RX0 = 204, RX1 = 440, RY = DY - 58, BOW = 322;
const bx = (t) => -60 + (t - IN) * BS;
const hitAt = (x) => IN + (x + 60) / BS;
export const OPENING = {
  id: 'opening', no: 32, title: 'Opening Night', pool: 'firststrike', len: 6.1,
  cues: [[0.05, 'applause', 0.7], [1.0, 'winch', 0.6], [2.2, 'rumble', 0.4], [2.28, 'take'], [hitAt(RX0), 'fwip'], [hitAt(300), 'crash'], [hitAt(300) + 0.02, 'bonkBig'], [2.7, 'flutter', 0.8], [SNIP, 'snip'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, ['KINGS COUNTY LANES', 'IS NOW OPEN.'], '(IT ALWAYS WAS.)', CARD + 0.45); return; }
    const ta = twos(t), hk = seg(t, hitAt(300), hitAt(300) + 0.3);
    c.save(); c.translate(W / 2, H / 2); c.scale(1.15, 1.15); c.translate(-300, -236);
    if (hk > 0 && hk < 1) c.translate(shake(Math.sin(t * 90) * 6 * (1 - hk)), shake(Math.cos(t * 75) * 4 * (1 - hk)));
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    pennants(c, t);
    sign(c);
    /* the rack, in its best, applauding the speech; up and away when the ball comes */
    const order = CAST.slice().sort((a, b) => b[2] - a[2]);
    for (const [n, x0, d, look] of order) {
      const [x, y, k] = at(x0, d), hit = hitAt(x - 40), o = Object.assign({ id: 9900 + n, legs: 0.08, dress: bowTie(TIES[n % 4]) }, look);
      if (t < hit) {
        const clap = (t < 0.5 || (t > 1.3 && t < 1.45)) ? Math.abs(Math.sin(ta * 16 + n)) * 0.05 : 0;
        o.arms = { l: [0.08, -0.1, 0.12 - clap, -0.22, true], r: [0.08, -0.1, 0.12 - clap, -0.22, true] };
        if (t >= 2.2) { o.look = [-1, 0]; o.mouth = 'o'; o.brows = 'worried'; o.arms = null; }
        pin(c, x, y, PIN_H * 0.9 * k, o);
      } else {
        const u = t - hit; if (u > 1.2) continue;
        o.take = 0.9; o.legs = 0.16; o.rot = (rnd(n, 1, 9910) - 0.4) * 11 * u; o.arms = { l: [0.1, -0.3, 0.2, -0.6, true], r: [0.1, -0.3, 0.2, -0.6, true] };
        pin(c, x + (260 + rnd(n, 2, 9910) * 340) * u, y - (900 + rnd(n, 3, 9910) * 400) * u + 900 * u * u, PIN_H * 0.9 * k, o);
      }
    }
    ribbon(c, t);
    /* the ball, along the deck behind Vic */
    if (t >= IN && t < 2.85) { const x = bx(t), over = Math.max(0, x - 470), y = DY - BALL_R + 4 + over * over * 0.01; speed(c, x - BALL_R, y, 80, BALL_R * 1.3, 6, 9920, 1, 0.9); ball(c, x, y, BALL_R, x / BALL_R, 9921); }
    puff(c, RX0 + 4, RY, 30, seg(t, hitAt(RX0), hitAt(RX0) + 0.4), 9925, 6);
    puff(c, 330, DY - 40, 70, seg(t, hitAt(300), hitAt(300) + 0.8), 9926, 10);
    vic(c, t, ta);
    if (t >= 0.35 && t < 1.3) bubble(c, 214, 172, 'It is my great honor…', 140, 226, 22, 9930, false, seg(t, 0.35, 0.47));
    if (t >= 1.4 && t < 2.25) bubble(c, 222, 172, '…to declare this lane…', 140, 226, 22, 9931, false, seg(t, 1.4, 1.52));
    if (t >= 3.95 && t < CARD) bubble(c, 186, 172, '…open.', 140, 226, 26, 9932, false, seg(t, 3.95, 4.07));
    c.restore();
  },
};

function pennants(c, t) {
  const cols = [COL.ember, COL.cream, COL.teal, COL.honey];
  /* two strings of them, from the banner's corners out to the walls */
  for (const [x0, x1, id] of [[-60, 158, 9940], [442, 700, 9950]]) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = lerp(x0, x1, k) - 15, y = 80 + Math.sin(k * Math.PI) * 14;
      new Pen(c, id + i).m(x, y).l(x + 30, y + 1).l(x + 15, y + 24 + Math.sin(t * 3 + i) * 1.5).z().fill(cols[(i + id) % 4]).ink(1.4);
    }
    curve(c, x0, 80, (x0 + x1) / 2, 108, x1, 80, 1.6, id + 9, '#9A8A6A');
  }
}
/* the banner, hung from the masking unit */
function sign(c) {
  for (const x of [172, 428]) line(c, x, 74, x, 84, 2, 9961 + x, '#9A8A6A');
  new Pen(c, 9965).m(156, 82).l(444, 82).l(444, 130).l(156, 130).z().fill('#8A1E26').ink(2.4);
  c.fillStyle = COL.honey; c.fillRect(160, 86, 280, 3); c.fillRect(160, 123, 280, 3);
  text(c, 'GRAND OPENING', 300, 103, 31, { font: FONT.cond, weight: 800, col: '#FFD27A' });
  text(c, 'EST. 1961', 300, 120, 11, { font: FONT.cond, weight: 700, col: '#F2E6CF' });
}
/* the ribbon between two brass posts, a bow in the middle; cut by the ball, its two halves fall back to the posts */
function ribbon(c, t) {
  for (const x of [RX0, RX1]) { line(c, x, RY - 4, x, DY + 4, 5, 9970 + x, '#C9A24A'); oval(c, x, RY - 6, 6, 6, 9972 + x).fill('#E3C066').ink(1.4); }
  const cut = hitAt(RX0 + 30);
  if (t < cut) {
    curve(c, RX0, RY, BOW, RY + 10, RX1, RY, 7, 9980, '#C8262F');
    const bxx = BOW, by = RY + 8;
    new Pen(c, 9981).m(bxx, by).q(bxx - 26, by - 22, bxx - 30, by + 2).q(bxx - 18, by + 10, bxx, by).z().fill('#C8262F').ink(1.6);
    new Pen(c, 9982).m(bxx, by).q(bxx + 26, by - 22, bxx + 30, by + 2).q(bxx + 18, by + 10, bxx, by).z().fill('#C8262F').ink(1.6);
    line(c, bxx - 2, by + 2, bxx - 12, by + 28, 5, 9983, '#C8262F'); line(c, bxx + 2, by + 2, bxx + 12, by + 28, 5, 9984, '#C8262F');
    oval(c, bxx, by, 6, 6, 9985).fill('#A81E26').ink(1.4);
    return;
  }
  const k = E.bounce(seg(t, cut, cut + 0.7));
  const ly = lerp(RY, DY - 6, k), sw = Math.sin((t - cut) * 9) * 10 * (1 - k);
  curve(c, RX0, RY, RX0 + 10 + sw, (RY + ly) / 2 + 20, RX0 + 6 + sw * 0.5, ly + 18, 6, 9986, '#C8262F');
  curve(c, RX1, RY, RX1 - 10 - sw, (RY + ly) / 2 + 20, RX1 - 6 - sw * 0.5, ly + 18, 6, 9987, '#C8262F');
  /* the bow, on the floor */
  const fx = lerp(BOW, BOW + 50, k), fy = lerp(RY + 8, DY + 2, E.in2(seg(t, cut, cut + 0.5)));
  new Pen(c, 9988).m(fx, fy).q(fx - 22, fy - 16, fx - 26, fy + 2).q(fx - 14, fy + 8, fx, fy).z().fill('#C8262F').ink(1.4);
  new Pen(c, 9989).m(fx, fy).q(fx + 22, fy - 16, fx + 26, fy + 2).q(fx + 14, fy + 8, fx, fy).z().fill('#C8262F').ink(1.4);
}
/* a bow tie at the collar, for the rack, who dressed for this */
const TIES = ['#1F7F8C', '#FFB347', '#2B1B33', '#57E6C9'];
const bowTie = (col) => (c, h, id) => {
  const y = -0.6 * h, w = 0.075 * h, t = 0.04 * h;
  new Pen(c, id + 91).m(0, y).l(-w, y - t).l(-w, y + t).z().fill(col).ink(1.2);
  new Pen(c, id + 92).m(0, y).l(w, y - t).l(w, y + t).z().fill(col).ink(1.2);
  oval(c, 0, y, 0.018 * h, 0.022 * h, id + 93).fill(col).ink(1);
};
/* Vic's tux: the jacket cut to the body, a shirt front, studs, a bow tie */
const tux = (c, h, id, lw) => {
  c.save(); pinBody(c, 0, 0, h, id + 94); c.clip();
  c.fillStyle = '#1C1A24'; c.fillRect(-0.3 * h, -0.62 * h, 0.6 * h, 0.64 * h);
  new Pen(c, id + 95).m(-0.075 * h, -0.6 * h).l(0.075 * h, -0.6 * h).l(0, -0.3 * h).z().fill('#FFFDF6');
  new Pen(c, id + 96).m(-0.075 * h, -0.6 * h).l(-0.13 * h, -0.52 * h).l(-0.01 * h, -0.31 * h).z().fill('#34303F');
  new Pen(c, id + 97).m(0.075 * h, -0.6 * h).l(0.13 * h, -0.52 * h).l(0.01 * h, -0.31 * h).z().fill('#34303F');
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(-0.2 * h, -0.3 * h, 0.03 * h, 0.25 * h);
  c.restore();
  pinBody(c, 0, 0, h, id + 94).ink(lw);
  for (let i = 0; i < 2; i++) oval(c, 0, -0.5 * h + i * 0.08 * h, 0.012 * h, 0.012 * h, id + 98 + i).fill(INK);
  bowTie(INK)(c, h, id);
};
/* Vic in a tux at the front of the deck, with the scissors: heavy, up, open wide; then, much later, shut */
function vic(c, t, ta) {
  const [x, y, k] = at(128, -1.4), h = VIC_H * k;
  const lift = E.io(seg(t, 0.95, 1.85)), open = E.io(seg(t, 1.9, 2.2)) * (1 - E.in2(seg(t, SNIP - 0.04, SNIP + 0.06)));
  const strain = t > 0.95 && t < 1.85 ? Math.sin(ta * 60) * 0.012 : 0;
  const talking = (t >= 0.35 && t < 1.3) || (t >= 1.4 && t < 2.25) || (t >= 3.95 && t < 4.3);
  const hy = lerp(0.15, -0.07, lift);
  const tilt = lerp(0.42, -0.04, lift);
  const scissors = (cc, hx, hy2, hh) => {
    /* the handles at his hand; the pivot out in front; the blades toward the ribbon, their tips on the floor till he
       gets them up */
    const a = 0.3 * open;
    cc.save(); cc.translate(hx, hy2); cc.rotate(tilt);
    const px = 0.2 * hh;
    for (const s of [-1, 1]) {
      cc.save(); cc.translate(px, 0); cc.rotate(s * a);
      new Pen(cc, 9992 + s).m(0, -5 * s).l(112, -1 * s).l(112, 1 * s).l(0, 7 * s).z().fill('#D6DCE6').ink(2);
      line(cc, 6, 0, 104, 0, 1, 9997 + s, '#FFFFFF');
      cc.restore();
      cc.save(); cc.translate(px, 0); cc.rotate(-s * a * 0.6);
      line(cc, 0, 0, -0.2 * hh, s * 0.03 * hh, 5, 9999 + s, '#8A90A0');
      oval(cc, -0.2 * hh, s * 0.05 * hh, 0.07 * hh, 0.05 * hh, 9994 + s).ink(4.5, '#B8262F');
      cc.restore();
    }
    oval(cc, px, 0, 4, 4, 9996).fill('#8A90A0').ink(1.2);
    cc.restore();
  };
  const o = { id: 1, cap: true, legs: 0.12, look: [0.9, 0.1], brows: 'flat', mouth: 'flat', dress: tux,
    talk: talking ? (Math.sin(ta * 34) > 0 ? 1 : 0) : null,
    arms: { l: [-0.12, 0.08, -0.38 - strain, hy + 0.03, true], r: [0.06, 0.08, 0.13 + strain, hy, true] }, hold: { r: scissors } };
  if (t > 0.95 && t < 1.85) { o.brows = 'worried'; o.mouth = talking ? null : 'grit'; }
  if (t >= 2.25 && t < 3.6) { o.take = t < 2.6 ? 0.8 : 0.3; o.mouth = 'o'; o.talk = null; o.look = [0.6, 0]; }
  if (t >= 3.6) { o.open = 0.45; o.brows = 'flat'; }
  pin(c, x, y, h, o);
}
