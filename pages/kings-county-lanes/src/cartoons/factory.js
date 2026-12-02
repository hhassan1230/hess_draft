/* ---------- the SCORE-O-TRON's own animations ----------
   The machine came with these in 1991: a chrome word that flies in spinning over a checkerboard floor, a shiny ball in
   sunglasses, sparkles, a MIDI fanfare. Red Hook Ink & Paint drew over them, and reel two (Nos. 132-143) lets one run
   for about a second before the film slips and the real cartoon starts. Drawn to look like cheap early CGI: smooth (on
   ones, where the ink is on twos), no boiling line, gradients where the ink has flat paint. */
import { W, H, INK, COL, FONT, seg, lerp, E, rnd, MOTION } from './kit.js';

const HZ = 300;                                          /* the horizon */
let scratch = null;
function pad() { if (!scratch) { scratch = document.createElement('canvas'); scratch.width = W; scratch.height = 220; } return scratch; }

/* the room: a purple sky, a checkerboard floor running at the lens, a glow on the horizon, a few stars */
export function cgiRoom(c, t) {
  const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, '#07041F'); g.addColorStop(0.7, '#2A1060'); g.addColorStop(1, '#5B1E86');
  c.fillStyle = g; c.fillRect(0, 0, W, HZ);
  c.fillStyle = '#100326'; c.fillRect(0, HZ, W, H - HZ);
  /* the floor: rows that crowd toward the horizon, the board sliding toward us */
  const run = MOTION.calm ? 0 : t * 1.6, fr = run % 1, ri = Math.floor(run), vx = W / 2, F = 160, T = 90;
  c.fillStyle = '#3A0E6E';
  for (let r = 0; r < 18; r++) {
    const za = 0.6 + r - fr, zb = za + 1;                      /* a row of tiles from depth za to zb, sliding toward us */
    if (za < 0.25) continue;
    const ya = HZ + F / za, yb = HZ + F / zb;
    for (let k = -16; k < 16; k++) {
      if ((k + r + ri) & 1) continue;
      c.beginPath(); c.moveTo(vx + (k * T) / za, ya); c.lineTo(vx + ((k + 1) * T) / za, ya); c.lineTo(vx + ((k + 1) * T) / zb, yb); c.lineTo(vx + (k * T) / zb, yb); c.closePath(); c.fill();
    }
  }
  const hg = c.createLinearGradient(0, HZ - 30, 0, HZ + 40); hg.addColorStop(0, 'rgba(255,90,200,0)'); hg.addColorStop(0.5, 'rgba(255,120,220,0.55)'); hg.addColorStop(1, 'rgba(255,90,200,0)');
  c.fillStyle = hg; c.fillRect(0, HZ - 30, W, 70);
  c.fillStyle = '#FF7AE0'; c.fillRect(0, HZ - 1, W, 2);
  for (let i = 0; i < 26; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 2.1); c.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.6 * tw * (MOTION.calm ? 0.5 : 1)) + ')'; c.fillRect(rnd(i, 7001, 1) * W, rnd(i, 7002, 1) * (HZ - 40), 1.6, 1.6); }
  smallPrint(c);
}
/* the small print, the third joke (over a rendered clip too) */
export function smallPrint(c) {
  c.save(); c.globalAlpha = 0.6; c.font = '700 11px ' + FONT.cond; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillStyle = '#C9B7FF';
  c.fillText('© 1991 SCORE-O-TRON INDUSTRIES · ALL ANIMATIONS FINAL', 14, H - 10); c.restore();
}

/* a four-point twinkle */
export function sparkle(c, x, y, r, a) {
  if (r <= 0.5) return;
  c.save(); c.globalAlpha *= a == null ? 1 : a; c.translate(x, y);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(200,230,255,0.8)'); g.addColorStop(1, 'rgba(160,200,255,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0); c.quadraticCurveTo(r * 0.12, r * 0.12, 0, r); c.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0); c.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r); c.fill();
  c.restore();
}

/* the chrome word: bevelled, extruded, a sky-and-earth chrome face, a glint that sweeps across it. spin turns it
   about its upright (0 square on), s scales it, glint 0..1 is where the shine is */
export function chrome(c, word, x, y, size, s, spin, glint) {
  const p = pad(), k = p.getContext('2d');
  k.clearRect(0, 0, p.width, p.height);
  const font = 'italic 800 ' + size + 'px ' + FONT.cond;
  k.font = font; k.textAlign = 'center'; k.textBaseline = 'middle';
  let fs = size; const tw = k.measureText(word).width; if (tw > W * 0.86) { fs = size * (W * 0.86) / tw; k.font = 'italic 800 ' + fs + 'px ' + FONT.cond; }
  const cx = W / 2, cy = 110;
  for (let i = 9; i >= 1; i--) { k.fillStyle = i > 6 ? '#1A0636' : i > 3 ? '#3A1468' : '#5B2A8E'; k.fillText(word, cx + i * 0.9, cy + i * 1.5); }
  k.lineJoin = 'round'; k.lineWidth = fs * 0.12; k.strokeStyle = '#0B0322'; k.strokeText(word, cx, cy);
  const g = k.createLinearGradient(0, cy - fs * 0.45, 0, cy + fs * 0.45);
  g.addColorStop(0, '#F4FBFF'); g.addColorStop(0.42, '#86BDEB'); g.addColorStop(0.5, '#1B2F5C'); g.addColorStop(0.56, '#C8834A'); g.addColorStop(0.8, '#FFD9A0'); g.addColorStop(1, '#FFF6E2');
  k.fillStyle = g; k.fillText(word, cx, cy);
  k.lineWidth = Math.max(1, fs * 0.025); k.strokeStyle = 'rgba(255,255,255,0.85)'; k.strokeText(word, cx, cy);
  if (glint != null && glint > -0.2 && glint < 1.2) {
    k.save(); k.globalCompositeOperation = 'source-atop';
    const gx = lerp(cx - tw * 0.7, cx + tw * 0.7, glint), gg = k.createLinearGradient(gx - 40, 0, gx + 40, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,0.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = gg; k.translate(gx, cy); k.transform(1, 0, -0.5, 1, 0, 0); k.fillRect(-60, -fs, 120, fs * 2); k.restore();
  }
  c.save(); c.translate(x, y); c.scale(s * spin, s); c.drawImage(p, -cx, -cy); c.restore();
  if (glint != null && glint > 0.85 && glint < 1.15) sparkle(c, x + tw * 0.42 * s, y - fs * 0.3 * s, 26 * (1 - Math.abs(glint - 1) / 0.15), 1);
}

/* the house ball, the way the machine draws it: glossy, a horizon in its shine, sunglasses */
export function cgiBall(c, x, y, r, o) {
  o = o || {};
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(r * 0.1, r * 1.02, r * 0.9, r * 0.18, 0, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r);
  g.addColorStop(0, '#E9C8FF'); g.addColorStop(0.25, '#8A47C8'); g.addColorStop(0.75, '#3A1466'); g.addColorStop(1, '#12051F');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  /* the floor in its belly, the sky's line across it */
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(255,90,210,0.28)'; c.fillRect(-r, r * 0.25, r * 2, r);
  c.fillStyle = 'rgba(255,170,240,0.6)'; c.fillRect(-r, r * 0.22, r * 2, r * 0.05);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.45, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2); c.fill();
  if (o.shades !== false) {
    const sy = -r * 0.12, lw = r * 0.34, lh = r * 0.22, wink = o.wink || 0;
    c.fillStyle = '#05030A';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.32, sy, lw * 0.55, lh * 0.6, s * 0.08, 0, Math.PI * 2); c.fill(); }
    c.fillRect(-r * 0.12, sy - lh * 0.25, r * 0.24, lh * 0.18);
    for (const s of [-1, 1]) { c.fillStyle = 'rgba(160,220,255,0.75)'; c.beginPath(); c.ellipse(s * r * 0.32 - lw * 0.18, sy - lh * 0.22, lw * 0.16, lh * 0.08, -0.4, 0, Math.PI * 2); c.fill(); }
    if (wink > 0) sparkle(c, r * 0.32 + lw * 0.2, sy - lh * 0.3, r * 0.5 * Math.sin(wink * Math.PI), 1);
  }
  c.restore();
}

/* the glove the machine gives it, thumb up, glossy */
export function cgiThumb(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  const g = c.createLinearGradient(-30, -60, 30, 30); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#DCE6F2'); g.addColorStop(1, '#8E9AB0');
  c.fillStyle = g; c.strokeStyle = '#2A2F3E'; c.lineWidth = 3;
  rr(c, -26, -12, 52, 44, 16); c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(24, -2 + i * 13, 9, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  rr(c, -24, -62, 20, 56, 10); c.fill(); c.stroke();
  c.fillStyle = '#C9D3E2'; rr(c, -22, 30, 44, 14, 6); c.fill(); c.stroke();
  c.restore();
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* one factory animation, t from 0: the word flies in spinning and lands with a glint; o.ball brings the ball in
   (bouncing in from the right), o.thumb its thumb up at that time, o.wink a wink then */
export function factory(c, t, o) {
  o = o || {};
  cgiRoom(c, t);
  const calm = MOTION.calm, k = seg(t, 0, 0.42);
  const s = calm ? 1 : lerp(0.08, 1, E.back(k)), spin = calm ? 1 : Math.cos(lerp(Math.PI * 2, 0, E.out3(k)));
  const wy = o.wordY || 150;
  if (calm) { c.save(); c.globalAlpha *= seg(t, 0, 0.2); }
  chrome(c, o.word || 'STRIKE!', W / 2, wy, o.size || 120, s, Math.abs(spin) < 0.04 ? 0.04 : spin, seg(t, 0.45, 0.85));
  if (calm) c.restore();
  for (let i = 0; i < 6; i++) { const a = seg(t, 0.3 + i * 0.07, 0.6 + i * 0.07); sparkle(c, W / 2 + (rnd(i, 7010, 1) - 0.5) * 460, wy + (rnd(i, 7011, 1) - 0.5) * 140, 20 * Math.sin(a * Math.PI), 1); }
  if (o.ball) {
    const bx0 = o.ballX || 470, by0 = o.ballY || 330, r = o.ballR || 54, b = seg(t, 0.18, 0.75);
    const x = calm ? bx0 : lerp(W + 80, bx0, E.out2(b)), y = calm ? by0 : by0 - Math.abs(Math.sin(b * Math.PI * 2.5)) * 90 * (1 - b);
    if (!calm || t > 0.2) cgiBall(c, x, y, r, { wink: o.wink != null ? seg(t, o.wink, o.wink + 0.25) : 0 });
    if (o.thumb != null && t >= o.thumb) { const p = E.back(seg(t, o.thumb, o.thumb + 0.18)); cgiThumb(c, x + r * 1.25, y - r * 0.15 + (1 - p) * 30, 0.95 * (calm ? 1 : p), 0.12); }
  }
}

/* the film slipping in the gate between two pictures: k 0..1; with Reduce motion a plain cut at the middle */
export function slip(c, k, before, after) {
  if (MOTION.calm) { (k < 0.5 ? before : after)(c); return; }
  if (k <= 0) { before(c); return; }
  if (k >= 1) { after(c); return; }
  const off = E.in2(k) * (H + 18), jx = Math.sin(k * 50) * 3;
  c.save(); c.translate(jx, -off); before(c); c.restore();
  c.fillStyle = '#050304'; c.fillRect(0, H - off, W, 18);
  c.fillStyle = 'rgba(255,240,210,0.18)'; for (let i = 0; i < 8; i++) c.fillRect(8 + i * 82, H - off + 5, 26, 8);
  c.save(); c.translate(jx, H + 18 - off); after(c); c.restore();
}
