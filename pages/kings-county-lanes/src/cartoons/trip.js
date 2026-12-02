/* ---------- the ball's trip home: what the four trips share ----------
   One ball in every thirty (tripdeal.js) the set follows the ball under the lanes. Every trip opens on the same
   shot: the pit from the side, the ball dropping into it and rolling to the little door in its back wall, the door
   shutting behind it. What is behind the door is the trip.
   Here too: the ball as a lead (it has no lines: it acts by squash, stretch and where its eyes go), lettering that
   fits its board, and the wall plates and labels the trips hang their jokes on. */
import { INK, COL, FONT, seg, lerp, E, twos, boil, Pen, oval, line, text, pin, ball, speed, puff, squash, land, smear, MOTION } from './kit.js';
import { DY, EDGE, deckSet } from './sets.js';

export const OPEN_T = 0.85;
/* the opener's sounds, at the head of every trip's cues: the drop, the landing, the door, the roll, the slam */
export const OPENER_CUES = [[0.02, 'slide', 0.2], [0.22, 'tap'], [0.3, 'creak'], [0.36, 'rumble', 0.4], [0.8, 'clap']];

/* the nearest whole turn: a ball that is going to look at something stops there, its finger holes level */
export const whole = (ang) => Math.round(ang / (Math.PI * 2)) * Math.PI * 2;

/* ---- the lead ----
   The ball, standing on nothing in particular: (x, y) its middle, r its radius, ang how far it has rolled. o: id,
   eyes (0 to 1: they pop open on the two finger holes, so ang wants to be a whole turn; the thumb hole under them is
   its mouth), look [x, y] (-1..1), lids (1 open, 0 shut), wide (0 to 1, a take), sx and sy (squash and stretch about
   its foot), rot (a lean), alpha. */
export function lead(c, x, y, r, ang, o) {
  o = o || {};
  const id = o.id || 9100;
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.translate(x, y + r); c.scale(o.sx || 1, o.sy || 1); c.translate(0, -r);
  if (o.rot) c.rotate(o.rot);
  ball(c, 0, 0, r, ang, id);
  const e = o.eyes == null ? 0 : o.eyes;
  if (e > 0) {
    const k = MOTION.calm ? 1 : E.back(Math.min(1, e)), look = o.look || [0, 0], lids = o.lids == null ? 1 : Math.max(0, Math.min(1, o.lids)), wide = o.wide || 0;
    for (const s of [-1, 1]) {
      const ex = s * 0.31 * r, ey = -0.22 * r - wide * 0.05 * r, rx = 0.25 * r * k * (1 + 0.35 * wide), ry = 0.31 * r * k * (1 + 0.55 * wide);
      if (lids < 0.12) { new Pen(c, id + 14 + s).m(ex - rx, ey).q(ex, ey + ry * 0.45, ex + rx, ey).ink(Math.max(1.4, r * 0.05)); continue; }      /* shut: a curve */
      oval(c, ex, ey, rx, ry, id + 10 + s).fill('#FFFFFF');
      c.save(); oval(c, ex, ey, rx, ry, id + 10 + s); c.clip();
      c.fillStyle = INK; c.beginPath(); c.arc(ex + look[0] * rx * 0.45, ey + look[1] * ry * 0.42, Math.max(1.4, r * (wide > 0.5 ? 0.065 : 0.1)), 0, Math.PI * 2); c.fill();
      if (lids < 1) { c.fillStyle = COL.ball; c.fillRect(ex - rx * 1.3, ey - ry * 1.3, rx * 2.6, ry * 0.3 + ry * 2 * (1 - lids)); }                /* the lid comes down */
      c.restore();
      oval(c, ex, ey, rx, ry, id + 10 + s).ink(Math.max(1.2, r * 0.045));
      if (lids < 1) line(c, ex - rx, ey - ry + ry * 2 * (1 - lids), ex + rx, ey - ry + ry * 2 * (1 - lids), Math.max(1.2, r * 0.045), id + 12 + s);
    }
  }
  c.restore();
}

/* ---- lettering ---- */
/* text() shrunk to maxW; returns the size it was drawn at */
export function fit(c, s, x, y, size, maxW, o) {
  o = o || {};
  c.save(); c.font = (o.weight || 700) + ' ' + size + 'px ' + (o.font || FONT.hand);
  const w = c.measureText(s).width; c.restore();
  if (w > maxW && w > 0) size *= maxW / w;
  text(c, s, x, y, size, o);
  return size;
}
/* a sign on a wall: a board centred on (x, y) with its lines fitted to it. o: fill, col, edge, font, weight, size,
   rot, id, border (an inner rule in that colour), screws */
export function plate(c, x, y, w, h, lines, o) {
  o = o || {};
  const id = o.id || 9300, font = o.font || FONT.cond, weight = o.weight || 800, n = lines.length;
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.translate(x, y); if (o.rot) c.rotate(o.rot);
  new Pen(c, id).m(-w / 2, -h / 2 + 1).l(w / 2 - 1, -h / 2).l(w / 2, h / 2 - 1).l(-w / 2 + 1, h / 2).z().fill(o.fill || COL.board).ink(o.ink == null ? 2.2 : o.ink, o.edge);
  if (o.border) { c.strokeStyle = o.border; c.lineWidth = 1.4; c.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8); }
  if (o.screws) { c.fillStyle = 'rgba(0,0,0,0.45)'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * (w / 2 - 6), 0, 1.8, 0, Math.PI * 2); c.fill(); } }
  let size = o.size || Math.min(44, (h * 0.78) / n);
  c.font = weight + ' ' + size + 'px ' + font;
  const widest = Math.max(...lines.map((s) => c.measureText(s).width)), room = w * (o.screws ? 0.8 : 0.88);
  if (widest > room) size *= room / widest;
  lines.forEach((s, i) => text(c, s, 0, (i - (n - 1) / 2) * size * 1.06 + size * 0.05, size, { font, weight, col: o.col || INK }));
  c.restore();
}
/* a card: a museum label, a notice. Cream, a hairline rule, its lines fitted; head puts a dark band across the top
   with a word in it. o: w (else as wide as its longest line), size, head, fill, rot, scale, id. Returns its w and h */
export function label(c, x, y, lines, o) {
  o = o || {};
  const id = o.id || 9400, size = o.size || 22, font = o.font || FONT.cond, weight = o.weight || 800, lh = size * 1.16;
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.font = weight + ' ' + size + 'px ' + font;
  const w = o.w || Math.max(...lines.map((s) => c.measureText(s).width), o.head ? c.measureText(o.head).width * 1.1 : 0) + size * 1.3;
  const head = o.head ? size * 1.5 : 0, h = lines.length * lh + size * 0.7 + head;
  c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.scale != null) c.scale(o.scale, o.scale);
  new Pen(c, id).m(-w / 2, -h / 2).l(w / 2, -h / 2).l(w / 2, h / 2).l(-w / 2, h / 2).z().fill(o.fill || COL.cream).ink(2);
  if (o.head) { c.fillStyle = INK; c.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, head); fit(c, o.head, 0, -h / 2 + head / 2 + 1, size * 1.02, w * 0.9, { font, weight: 800, col: COL.cream }); }
  else { c.strokeStyle = 'rgba(26,20,16,0.35)'; c.lineWidth = 1; c.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8); }
  lines.forEach((s, i) => fit(c, s, 0, -h / 2 + head + size * 0.35 + lh * (i + 0.5), size, w * 0.9, { font, weight, col: INK }));
  c.restore();
  return { w, h };
}

/* ---- the opener: 0 to OPEN_T ----
   plate: what the sign over the door says (BALL RETURN unless a trip says otherwise) */
const FLOOR = 448, R = 34, DOOR = [692, 762, 364];          /* the pit's floor; the ball; the door's left, right and top (the set's own coordinates) */
export function opener(c, t, sign) {
  const ta = twos(t), open = E.out2(seg(t, 0.3, 0.42)) * (1 - E.in2(seg(t, 0.78, 0.84)));
  c.save();
  c.scale(1.6, 1.6); c.translate(-430, -186);                        /* in close: the deck's end at the left, the pit and its back wall across the rest */
  boil(0, 0); deckSet(c, t);
  /* the pit's floor, and its back wall where the door is: steel, riveted */
  c.fillStyle = '#17101A'; c.fillRect(EDGE + 6, FLOOR, 500, 80);
  new Pen(c, 9001).m(EDGE + 6, FLOOR).l(900, FLOOR).ink(2.2);
  new Pen(c, 9002).m(650, 318).l(900, 318).l(900, FLOOR).l(650, FLOOR).z().fill('#3A3F4A').ink(2.4);
  c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(652, 320, 248, 5);
  c.fillStyle = '#23262E'; for (let x = 664; x < 900; x += 26) { c.beginPath(); c.arc(x, 330, 2, 0, Math.PI * 2); c.fill(); }
  /* the doorway: dark when shut, the light of wherever it goes when open */
  const [dl, dr, dt] = DOOR, dw = dr - dl;
  new Pen(c, 9003).m(dl - 6, FLOOR).l(dl - 6, dt - 6).l(dr + 6, dt - 6).l(dr + 6, FLOOR).z().fill('#1D2027').ink(2.2);
  c.fillStyle = '#0B0A0E'; c.fillRect(dl, dt, dw, FLOOR - dt);
  if (open > 0) {
    const g = c.createLinearGradient(dl, 0, dr, 0); g.addColorStop(0, 'rgba(255,205,120,' + 0.95 * open + ')'); g.addColorStop(1, 'rgba(255,150,60,' + 0.85 * open + ')');
    c.fillStyle = g; c.fillRect(dl, dt, dw, FLOOR - dt);
    /* its light across the pit's floor, toward the ball */
    c.save(); c.globalAlpha = 0.34 * open; new Pen(c, 9004).m(dl, FLOOR).l(dr, FLOOR).l(dr + 30, FLOOR + 32).l(dl - 190, FLOOR + 32).z().fill(COL.honey); c.restore();
  }
  /* the sign over it, on two chains: it swings when the door slams */
  const swing = MOTION.calm ? 0 : Math.sin((t - 0.8) * 34) * 0.1 * seg(t, 0.8, 0.82);
  c.save(); c.translate((dl + dr) / 2, dt - 44); c.rotate(swing);
  line(c, -40, 0, -40, 12, 1.6, 9005, '#8A8F99'); line(c, 40, 0, 40, 12, 1.6, 9006, '#8A8F99');
  plate(c, 0, 25, 132, 28, [sign || 'BALL RETURN'], { id: 9007, fill: COL.cream, size: 19 });
  c.restore();
  boil(Math.floor(ta * 12));
  /* one of the rack, where he came to rest: Gary watches it go */
  const bx = lerp(520, (dl + dr) / 2, E.io(seg(t, 0.36, 0.64)));
  pin(c, 548, FLOOR - 3, 78, { id: 909, rot: 1.44, brows: 'up', mouth: t < 0.22 ? 'gulp' : 'o', look: [t < 0.22 ? 0 : 0.9, t < 0.22 ? -1 : -0.5], tag: '$4.99' });
  /* the ball: down off the deck's end, a landing, a roll to the door and in */
  const fall = seg(t, 0, 0.22), into = E.in2(seg(t, 0.64, 0.78));
  if (fall < 1) {
    const y = lerp(120, FLOOR - R, E.in2(fall)), [sx, sy] = squash(-0.8 * fall);
    speed(c, 520, y - 50, 80, 26, 3, 9010, 0, 0.6);
    smear(c, 3, 0.3, (j) => lead(c, 520, y - (1 - j) * 70, R, 0.4, { id: 9020 }));
    lead(c, 520, y, R, 0.4, { id: 9020, sx, sy });
  } else {
    const [sx, sy] = squash(land(t, 0.22, 0.2)), k = 1 - 0.42 * into, y = FLOOR - R * k - into * 4;
    c.save();
    if (into > 0) { c.beginPath(); c.rect(dl - 80 * (1 - into), 0, dw + 80 * (1 - into), FLOOR + 2); c.clip(); }
    if (t > 0.38 && into < 0.5) speed(c, bx - R, y, 70, R, 4, 9011 + Math.floor(ta * 12) % 3, 1, 0.7);
    lead(c, bx, y, R * k, (bx - 520) / R + 0.4, { id: 9020, sx, sy });
    /* the doorway's light on it, the nearer it gets */
    if (open > 0) { c.save(); c.globalAlpha = 0.3 * open * seg(bx, 540, 700); oval(c, bx + R * k * 0.3, y - R * k * 0.1, R * k * 0.72, R * k * 0.86, 9021).fill(COL.honey); c.restore(); }
    c.restore();
  }
  /* the door itself: a steel leaf on the right jamb, swung flat against the wall when open; and its slam */
  const leaf = dw * (1 - open);
  if (leaf > 1) {
    new Pen(c, 9030).m(dr - leaf, dt).l(dr, dt).l(dr, FLOOR).l(dr - leaf, FLOOR).z().fill('#4C5260').ink(2.2);
    if (leaf > 30) { oval(c, dr - leaf / 2, dt + 26, Math.min(11, leaf * 0.2), 11, 9031).fill('#1A1C22').ink(1.6); c.fillStyle = '#C9CDD3'; c.fillRect(dr - leaf + 6, dt + 46, 4, 12); }
  }
  if (t >= 0.8) puff(c, dl - 6, FLOOR - 8, 26, seg(t, 0.8, 1.05), 9040, 5, '#B9B2A6');
  c.restore();
}
