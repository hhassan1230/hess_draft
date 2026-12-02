/* ---------- No. 70 · The Spare Key (a spare) ----------
   The pins left, the real ones from your first ball, lock the deck's door: the deadbolt, the chain, a couch shoved
   against it. They dust off their gloves and turn their backs on it. Behind them, the ball is sitting on the couch, a
   key ring hanging from a finger hole. Card: THE SUPER HAD A SPARE. (The room's: the key ring.) */
import { W, H, INK, COL, FONT, seg, lerp, clamp, E, twos, boil, rnd, Pen, oval, line, curve, text, pin, ball, speed, puff, shake, squash, land } from './kit.js';
import { DY, PIN_H, VIC_H, CAST, spot, leave, deckSet, intertitle } from './sets.js';

const GO = 0.35, AT = 0.85, BOLT = 0.92, CHAIN = 1.22, FETCH = 1.36, PUSH = 1.72, SHUT = 2.62, DUST = 2.72, TURN = 3.08, THERE = 3.16, JINGLE = 3.3, BACK = 3.5, CARD = 4.55;
const DX = 452, CW = 132, C0 = 46, C1 = DX - 36 - CW;                       /* the door; the couch's width, where it starts and stops */
const look = (n) => (n === 1 ? { cap: true } : Object.assign({}, CAST.find((r) => r[0] === n)[3]));
export const SPAREKEY = {
  id: 'sparekey', no: 70, title: 'The Spare Key', pool: 'spare', len: 5.95,
  cues: [[GO, 'legs', 0.45], [BOLT, 'click'], [BOLT + 0.06, 'clank'], [CHAIN, 'clank'], [CHAIN + 0.08, 'clank'], [FETCH, 'legs', 0.3], [PUSH, 'grunt'], [PUSH + 0.08, 'slide', 0.8],
    [PUSH + 0.5, 'grunt'], [SHUT, 'bonk'], [SHUT + 0.02, 'tap'], [DUST, 'pat'], [DUST + 0.18, 'pat'], [TURN, 'legs', 0.3], [JINGLE, 'jingle'], [BACK, 'take'], [4.05, 'jingle'], [CARD, 'ding']],
  draw(c, t) {
    if (t >= CARD) { intertitle(c, t, CARD, 'THE SUPER HAD A SPARE.'); return; }
    const ta = twos(t);
    c.save();
    c.translate(W / 2, H / 2); c.scale(1.12, 1.12); c.translate(-300, -274);
    boil(0, 0); deckSet(c, t); boil(Math.floor(ta * 12));
    door(c, t);
    const cx = couchX(t);
    couch(c, cx, t);
    if (t >= THERE) theBall(c, cx, t);
    crew(c, t, ta, cx);
    c.restore();
  },
};
const couchX = (t) => lerp(C0, C1, E.io(seg(t, PUSH, SHUT))) + (t > SHUT ? -land(t, SHUT, 0.3) * 6 : 0);
/* the door at the end of the deck, its deadbolt and its chain */
function door(c, t) {
  const sh = t > SHUT && t < SHUT + 0.3 ? Math.sin((t - SHUT) * 70) * 2 * (1 - (t - SHUT) / 0.3) : 0;
  c.save(); c.translate(sh, 0);
  new Pen(c, 7000).m(DX - 44, DY + 2).l(DX - 44, DY - 182).l(DX + 44, DY - 182).l(DX + 44, DY + 2).l(DX + 34, DY + 2).l(DX + 34, DY - 172).l(DX - 34, DY - 172).l(DX - 34, DY + 2).z().fill('#4A2A1A').ink(2.4);
  new Pen(c, 7001).m(DX - 34, DY).l(DX - 34, DY - 172).l(DX + 34, DY - 172).l(DX + 34, DY).z().fill('#8A5A34').ink(2.2);
  for (const [y0, y1] of [[-160, -96], [-84, -14]]) new Pen(c, 7002 + y0).m(DX - 24, DY + y0).l(DX + 24, DY + y0).l(DX + 24, DY + y1).l(DX - 24, DY + y1).z().ink(1.6, '#5A3820');
  oval(c, DX - 22, DY - 82, 5, 5, 7004).fill('#D9B048').ink(1.4);
  /* the deadbolt: thrown on the click */
  const bolt = seg(t, BOLT - 0.04, BOLT + 0.02);
  new Pen(c, 7005).m(DX - 30, DY - 112).l(DX - 14, DY - 112).l(DX - 14, DY - 98).l(DX - 30, DY - 98).z().fill('#D9B048').ink(1.6);
  new Pen(c, 7006).m(DX - 30 - 12 * bolt, DY - 108).l(DX - 22, DY - 108).l(DX - 22, DY - 102).l(DX - 30 - 12 * bolt, DY - 102).z().fill('#B8862E').ink(1.2);
  /* the chain: hanging loose, then across in its track */
  const ch = seg(t, CHAIN - 0.05, CHAIN + 0.02), sw = t < CHAIN - 0.05 ? Math.sin(t * 5) * 0.15 : 0;
  new Pen(c, 7007).m(DX - 50, DY - 132).l(DX - 40, DY - 132).l(DX - 40, DY - 126).l(DX - 50, DY - 126).z().fill('#B8B8C4').ink(1.2);
  for (let i = 0; i < 6; i++) {
    const loose = [DX - 26, DY - 126 + i * 7 + sw * i * 4], tight = [DX - 30 - i * 3.4, DY - 129];
    const x = lerp(loose[0] + Math.sin(sw) * i * 3, tight[0], ch), y = lerp(loose[1], tight[1], ch);
    oval(c, x, y, 3, 2, 7010 + i).ink(1.4, '#9A9AA6');
  }
  c.restore();
}
/* the couch: shoved along the deck to the door */
function couch(c, x, t) {
  const y = DY - 2, jolt = t > SHUT ? land(t, SHUT, 0.3) : 0, [sx, sy] = squash(jolt * 0.5);
  c.save(); c.translate(x + CW / 2, y); c.scale(sx, sy); c.translate(-(x + CW / 2), -y);
  new Pen(c, 7020).m(x + 6, y - 30).l(x + 6, y - 86).q(x + CW / 2, y - 98, x + CW - 6, y - 86).l(x + CW - 6, y - 30).z().fill('#4A7A6A').ink(2.2);
  new Pen(c, 7021).m(x, y - 6).l(x, y - 44).l(x + CW, y - 44).l(x + CW, y - 6).z().fill('#5E9A84').ink(2.2);
  for (const ax of [x - 4, x + CW - 14]) new Pen(c, 7022 + ax).m(ax, y - 4).l(ax, y - 58).q(ax + 9, y - 66, ax + 18, y - 58).l(ax + 18, y - 4).z().fill('#4A7A6A').ink(2);
  line(c, x + CW / 2, y - 42, x + CW / 2, y - 10, 1.4, 7025, 'rgba(0,0,0,0.3)');
  for (const lx of [x + 10, x + CW - 10]) line(c, lx, y - 6, lx, y + 2, 4, 7026 + lx, '#3A2418');
  c.restore();
}
/* the ball, suddenly there, a key ring on a finger hole */
function theBall(c, cx, t) {
  const bx = cx + CW / 2, by = DY - 2 - 44 - 28, p = E.back(seg(t, THERE, THERE + 0.1));
  c.save(); c.translate(bx, by + 28); c.scale(p, p); c.translate(-bx, -(by + 28));
  ball(c, bx, by, 28, 0.3, 7030);
  const lid = 0.45;
  for (const s of [-1, 1]) { oval(c, bx - 4 + s * 9, by - 9, 6, 7, 7031 + s).fill('#FFFFFF').ink(1.3); c.fillStyle = INK; c.beginPath(); c.arc(bx - 4 + s * 9 - 2, by - 8, 2.3, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3B2350'; c.fillRect(bx - 4 + s * 9 - 7, by - 17, 14, 7 * lid + 2); }
  /* the ring swings from the hole */
  const a = Math.sin((t - THERE) * 8) * 0.5 * Math.exp(-(t - THERE) * 0.6) + (t > 4.0 ? Math.sin((t - 4.0) * 14) * 0.6 : 0);
  const hx = bx + 12, hy = by + 6;
  c.save(); c.translate(hx, hy); c.rotate(a);
  c.beginPath(); c.arc(0, 12, 9, 0, Math.PI * 2); c.lineWidth = 2.4; c.strokeStyle = '#C8C8D0'; c.stroke();
  for (let i = 0; i < 3; i++) { c.save(); c.translate(0, 20); c.rotate(-0.5 + i * 0.5); new Pen(c, 7040 + i).m(-2.4, 0).l(2.4, 0).l(2.4, 16).l(0, 19).l(-2.4, 16).z().fill(i === 1 ? '#E8C04A' : '#B8B8C4').ink(1); oval(c, 0, -2, 4, 4, 7044 + i).fill(i === 1 ? '#E8C04A' : '#B8B8C4').ink(1); c.restore(); }
  c.restore();
  c.restore();
}
/* the pins left: to the door, the bolt, the chain, the couch, the dusting off, the backs turned, the take */
function crew(c, t, ta, cx) {
  const L = leave([2, 4, 5, 8]).slice().sort((a, b) => spot(b)[0] - spot(a)[0]);
  L.forEach((n, i) => {
    const [sx0, sy0, k] = spot(n), h = n === 1 ? VIC_H : PIN_H * k, o = Object.assign({ id: 7100 + n, legs: 0.08 }, look(n));
    const doorX = DX - 66 - i * 30, pushX = (x) => x - 16 - i * 24, yy = sy0;
    let x = sx0, run = null, lean = 0;
    o.look = [1, 0]; o.brows = 'worried'; o.mouth = 'gulp';
    if (t < GO) { o.look = [lerp(0, 1, seg(t, 0.1, 0.3)), 0]; }
    else if (t < AT) { x = lerp(sx0, doorX, E.io(seg(t, GO, AT))); run = ta * 26 + i; }
    else if (t < FETCH) {
      x = doorX;
      if (i === 0 && t > BOLT - 0.16 && t < BOLT + 0.12) o.arms = { r: [0.1, -0.24, 0.18, -0.5, true] };
      if (i === Math.min(1, L.length - 1) && t > CHAIN - 0.16 && t < CHAIN + 0.12) o.arms = { r: [0.12, -0.3, 0.2, -0.62, true] };
    }
    else if (t < PUSH) { x = lerp(doorX, pushX(C0), E.io(seg(t, FETCH, PUSH))); run = ta * 26 + i; o.look = [-1, 0]; }
    else if (t < SHUT) { x = pushX(cx); run = ta * 20 + i * 1.3; lean = 0.3; o.brows = 'angry'; o.mouth = 'grit'; o.arms = { r: [0.16, -0.02, 0.32, -0.08, true], l: [0.04, 0.02, 0.06, -0.08, true] }; }
    else if (t < TURN) {
      x = pushX(cx); o.brows = 'flat'; o.mouth = 'smile'; o.look = [1, 0];
      const clap = t > DUST && t < DUST + 0.3 ? Math.abs(Math.sin((t - DUST) * 20)) : 0;
      o.arms = { l: [0.06, -0.08, 0.04 - clap * 0.12, -0.14, true], r: [0.06, -0.08, 0.04 - clap * 0.12, -0.14, true] };
    } else {
      const k2 = E.out2(seg(t, TURN, BACK));
      x = pushX(cx) - 90 * k2; run = t < BACK ? ta * 22 + i : null; o.look = [-1, 0]; o.brows = 'flat'; o.mouth = 'smile';
      if (t >= BACK) { o.look = [1, -0.1]; o.take = 0.9 * (1 - seg(t, BACK + 0.5, BACK + 0.9)); o.brows = 'up'; o.mouth = 'o'; }
    }
    o.run = run; o.rot = lean;
    if (run != null && lean === 0) o.rot = Math.sin(run) * 0.05;
    pin(c, x, yy, h, o);
    if (t >= PUSH && t < SHUT && i === 0) for (let d = 0; d < 3; d++) { const k3 = ((t * 3 + d / 3) % 1); oval(c, x - 10 + d * 8, yy - h * (0.9 + k3 * 0.2), 2.4, 3.6, 7190 + d).fill('rgba(140,200,255,0.8)'); }
  });
}
