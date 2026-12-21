/* ---------- what is written on the front door's menu ----------
   The menu has no buttons of its own: it is written on things in the alley, and each of those things is a canvas drawn
   here. The gold leaf on the doors, the posters in the two sidelights, the readerboard under the marquee, the overhead
   CRT over the ball return and the strip of buttons under it, the tags in the pro shop's cubbies, Pearl's clipboard.
   Each draw also writes down where its buttons are, in the canvas's own pixels (S.region), so menu.js can turn a tap's
   uv into a point on the canvas and ask which button is under it (S.at).
   The paper and print are the deep-autumn colours: cream, burgundy, rust, olive, brown. The night around them stays
   the night. Text is drawn big for its size and the textures are mipmapped, so it holds still while the lens moves.
   While the menu is up these faces are drawn at the screen's own pixels, not the PlayStation picture's (render.js
   CRISP): a small line reads as it was drawn here. */
import * as THREE from 'three';
import { crisp } from '../core/render.js';

export const AUT = {
  cream: '#F2E6CF', paper: '#EBDDBF', manila: '#D8B87C', burgundy: '#7A2430', rust: '#B4512A', olive: '#6B6A2A', oliveLt: '#8E8C3E',
  brown: '#5A3A24', ink: '#15110F', gold: '#E8B04A', goldLt: '#FFE29A', honey: '#FFB347', ember: '#FF7A1A', teal: '#1F7F8C', mint: '#57E6C9', navy: '#0B1626',
};
const COND = '"Barlow Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif';
const HAND = '"Caveat","Bradley Hand","Segoe Print","Comic Sans MS",cursive';

/* a surface: a canvas, its texture, the regions its last draw left, the state it draws from */
export function surface(W, H, draw, st) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; crisp(tex);
  const S = { c, x, tex, W, H, draw, regions: [], st: st || {}, meshes: [] };
  S.redraw = () => { S.regions.length = 0; x.save(); x.clearRect(0, 0, W, H); draw(x, S, S.st); x.restore(); tex.needsUpdate = true; };
  S.region = (id, rx, ry, rw, rh, extra) => { S.regions.push(Object.assign({ id, x: rx, y: ry, w: rw, h: rh }, extra || {})); };
  /* the region under a point of the canvas, or the nearest one within pad pixels */
  S.at = (px, py, pad) => {
    let best = null, bd = 1e9;
    for (const r of S.regions) {
      const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h)), d = Math.hypot(dx, dy);
      if (d <= (pad || 0) && d < bd) { bd = d; best = r; }
    }
    return best;
  };
  return S;
}

/* ---- the pen ---- */
function font(x, w, s, fam) { x.font = w + ' ' + s + 'px ' + fam; }
/* the size comes down until the text fits */
function fit(x, t, maxW, size, w, fam) { let s = size; font(x, w, s, fam || COND); while (s > 6 && x.measureText(t).width > maxW) { s -= 1; font(x, w, s, fam || COND); } return s; }
function line(x, t, px, py, fill, stroke, lw) { if (stroke) { x.lineJoin = 'round'; x.lineWidth = lw || 3; x.strokeStyle = stroke; x.strokeText(t, px, py); } x.fillStyle = fill; x.fillText(t, px, py); }
function rrect(x, rx, ry, w, h, r) { x.beginPath(); x.moveTo(rx + r, ry); x.arcTo(rx + w, ry, rx + w, ry + h, r); x.arcTo(rx + w, ry + h, rx, ry + h, r); x.arcTo(rx, ry + h, rx, ry, r); x.arcTo(rx, ry, rx + w, ry, r); x.closePath(); }
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/* paper: a fill, a few darker fibres, edges that have been handled */
function paper(x, px, py, w, h, col, s) {
  seed = s || 7; x.fillStyle = col; x.fillRect(px, py, w, h);
  x.fillStyle = 'rgba(90,58,36,.07)'; for (let i = 0; i < 70; i++) x.fillRect(px + rnd() * w, py + rnd() * h, 1 + rnd() * 2, 1);
  const g = x.createLinearGradient(px, py, px, py + h); g.addColorStop(0, 'rgba(90,58,36,.10)'); g.addColorStop(0.12, 'rgba(90,58,36,0)'); g.addColorStop(0.88, 'rgba(90,58,36,0)'); g.addColorStop(1, 'rgba(90,58,36,.14)');
  x.fillStyle = g; x.fillRect(px, py, w, h);
}
/* night glass with the room's light behind it: dark teal at the top, warmer low down, two streaks of the street lamp */
function glass(x, W, H, warm) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0D2229'); g.addColorStop(0.55, '#173238'); g.addColorStop(1, warm ? '#4A3A28' : '#20383C');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (warm) { const r = x.createRadialGradient(W / 2, H * 1.05, 4, W / 2, H * 1.05, H * 0.7); r.addColorStop(0, 'rgba(255,179,71,.42)'); r.addColorStop(1, 'rgba(255,179,71,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H); }
  x.fillStyle = 'rgba(255,255,255,.07)';
  for (const [a, w] of [[0.18, 0.09], [0.31, 0.035]]) { x.beginPath(); x.moveTo(W * a, 0); x.lineTo(W * (a + w), 0); x.lineTo(W * (a + w) - H * 0.45, H); x.lineTo(W * a - H * 0.45, H); x.closePath(); x.fill(); }
}
/* the focus ring a key or a pad moves: chasing bulbs in honey, the alley's own marquee */
function chase(x, rx, ry, w, h, ph, r) {
  x.save(); x.setLineDash([7, 6]); x.lineDashOffset = -ph; x.lineWidth = 4; x.strokeStyle = AUT.honey; rrect(x, rx, ry, w, h, r || 6); x.stroke(); x.restore();
}
function tape(x, cx, cy, ang) { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = 'rgba(242,230,207,.62)'; x.fillRect(-15, -6, 30, 12); x.restore(); }

/* ---- the doors: PLAY in gold leaf across both leaves. The meeting stiles cover the middle of the canvas (between
   lo and hi), so PL sits on one leaf and AY on the other and no letter is lost under the frame ---- */
export function drawDoor(x, S, st) {
  const W = S.W, H = S.H, lo = st.gap ? st.gap[0] : W * 0.457, hi = st.gap ? st.gap[1] : W * 0.543, hot = !!(st.focus || st.press);
  glass(x, W, H, 1);
  const y = H * 0.5, size = fit(x, 'PLAY', W * 0.82, 128, '800');
  x.textBaseline = 'alphabetic';
  const leaf = (txt, align, px) => {
    x.textAlign = align;
    x.fillStyle = 'rgba(122,36,48,.9)'; x.fillText(txt, px + 5, y + 6);
    x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = AUT.ink; x.strokeText(txt, px, y);
    const g = x.createLinearGradient(0, y - size * 0.72, 0, y); g.addColorStop(0, hot ? '#FFF6D8' : AUT.goldLt); g.addColorStop(0.5, hot ? AUT.goldLt : AUT.gold); g.addColorStop(1, hot ? AUT.gold : '#B07028');
    if (hot) { x.shadowColor = 'rgba(255,214,140,.9)'; x.shadowBlur = 18; }
    x.fillStyle = g; x.fillText(txt, px, y); x.shadowBlur = 0;
  };
  leaf('PL', 'right', lo - 6); leaf('AY', 'left', hi + 6);
  /* a rule over it, each leaf its own */
  x.fillStyle = AUT.gold; x.fillRect(lo * 0.16, y - size * 0.86, lo * 0.72, 3); x.fillRect(hi + (W - hi) * 0.12, y - size * 0.86, (W - hi) * 0.72, 3);
  /* the line under it, half a leaf each: come in / we're open, or your game */
  const sub = st.sub || ['COME IN', 'WE’RE OPEN'];
  x.textAlign = 'center';
  fit(x, sub[0], lo * 0.86, 30, '800'); line(x, sub[0], lo / 2, y + 42, AUT.cream, AUT.ink, 5);
  fit(x, sub[1], (W - hi) * 0.86, 30, '800'); line(x, sub[1], (hi + W) / 2, y + 42, AUT.cream, AUT.ink, 5);
  /* the top of each leaf: the hours, in small gold */
  font(x, '700', 15, COND); x.fillStyle = 'rgba(232,176,74,.85)';
  x.fillText('OPEN LATE', lo / 2, 26); x.fillText('7 DAYS', (hi + W) / 2, 26);
  /* the sticker at the foot of the right leaf: the studio, the build (made smaller if a wider face than Barlow
     Condensed is standing in: it reads now, at the screen's pixels, so a cut end would show) */
  fit(x, 'MADE IN BROOKLYN GAMES', (W - hi) * 0.86, 12, '700'); x.fillStyle = 'rgba(242,230,207,.6)'; x.fillText('MADE IN BROOKLYN GAMES', (hi + W) / 2, H - 26); x.fillText(st.build || '', (hi + W) / 2, H - 12);
  if (st.focus && !st.press) { chase(x, 8, y - size * 0.95, lo - 14, size * 1.35, st.ph || 0, 8); chase(x, hi + 6, y - size * 0.95, W - hi - 14, size * 1.35, st.ph || 0, 8); }
  S.region('play', 0, 0, W, H);
}

/* ---- a sidelight: the glass, and the poster taped inside it ---- */
export function drawSide(x, S, st) {
  const W = S.W, H = S.H, shop = st.kind === 'shop', hot = !!(st.focus || st.press);
  glass(x, W, H, 0);
  const pw = Math.round(W * 0.8), ph = Math.round(H * 0.74), py = Math.round(H * 0.11);
  x.save(); x.translate(W / 2, py + ph / 2); x.rotate(shop ? -0.03 : 0.025); x.translate(-pw / 2, -ph / 2);
  if (hot) { x.shadowColor = 'rgba(255,179,71,.95)'; x.shadowBlur = 22; x.fillStyle = AUT.cream; x.fillRect(0, 0, pw, ph); x.shadowBlur = 0; }
  paper(x, 0, 0, pw, ph, AUT.cream, shop ? 11 : 23);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  /* the band across the top: the alley's name */
  x.fillStyle = shop ? AUT.burgundy : AUT.olive; x.fillRect(0, 0, pw, 26);
  fit(x, 'KINGS COUNTY LANES', pw - 16, 14, '700'); x.fillStyle = AUT.cream; x.fillText('KINGS COUNTY LANES', pw / 2, 18);
  if (shop) {
    let s = fit(x, 'SHOP', pw - 14, 64, '800'); line(x, 'PRO', pw / 2, 30 + s * 0.86, AUT.rust, AUT.ink, 5); line(x, 'SHOP', pw / 2, 30 + s * 1.74, AUT.rust, AUT.ink, 5);
    /* a ball on a stand, a swoosh behind it */
    const by = 30 + s * 1.74 + 40, bx = pw / 2;
    x.strokeStyle = AUT.olive; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(bx - 52, by - 12 + i * 10); x.lineTo(bx - 30, by - 12 + i * 10); x.stroke(); }
    x.fillStyle = AUT.olive; x.fillRect(bx - 20, by + 20, 40, 9); x.fillRect(bx - 8, by + 12, 16, 10);
    x.fillStyle = AUT.burgundy; x.beginPath(); x.arc(bx, by - 4, 24, 0, 6.28); x.fill(); x.lineWidth = 3; x.strokeStyle = AUT.ink; x.stroke();
    x.fillStyle = AUT.ink; for (const [dx, dy, r] of [[-7, -12, 3.6], [3, -14, 3.6], [-1, -3, 4.2]]) { x.beginPath(); x.arc(bx + dx, by - 4 + dy, r, 0, 6.28); x.fill(); }
    x.fillStyle = 'rgba(255,226,154,.55)'; x.beginPath(); x.arc(bx + 9, by - 14, 6, 0, 6.28); x.fill();
    fit(x, 'BALLS · TICKETS', pw - 18, 17, '800'); x.fillStyle = AUT.olive; x.fillText('BALLS · TICKETS', pw / 2, ph - 14);
  } else {
    let s = fit(x, 'OPTIONS', pw - 14, 52, '800'); line(x, 'OPTIONS', pw / 2, 34 + s * 0.88, AUT.burgundy, AUT.ink, 5);
    /* a clipboard with its ticks, a rental shoe */
    const cy = 34 + s * 0.88 + 22, cx = pw / 2 - 18;
    x.fillStyle = AUT.brown; rrect(x, cx - 26, cy, 52, 70, 4); x.fill();
    x.fillStyle = AUT.cream; x.fillRect(cx - 21, cy + 9, 42, 57); x.fillStyle = '#9AA0A6'; x.fillRect(cx - 12, cy - 4, 24, 10);
    x.strokeStyle = AUT.burgundy; x.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) { const ly = cy + 22 + i * 15; x.strokeRect(cx - 16, ly - 6, 8, 8); x.beginPath(); x.moveTo(cx - 15, ly - 2); x.lineTo(cx - 12, ly + 1); x.lineTo(cx - 6, ly - 8); x.stroke(); x.fillStyle = 'rgba(21,17,15,.5)'; x.fillRect(cx - 3, ly - 3, 20, 3); }
    const sx = pw / 2 + 34, sy = cy + 58;
    x.fillStyle = AUT.rust; rrect(x, sx - 26, sy - 18, 50, 18, 6); x.fill(); x.fillStyle = AUT.burgundy; x.fillRect(sx - 26, sy - 4, 52, 6); x.fillStyle = AUT.cream; x.fillRect(sx - 12, sy - 15, 14, 9);
    x.lineWidth = 2.5; x.strokeStyle = AUT.ink; rrect(x, sx - 26, sy - 18, 50, 20, 6); x.stroke();
    fit(x, 'SOUND · CONTROLS', pw - 18, 17, '800'); x.fillStyle = AUT.olive; x.fillText('SOUND · CONTROLS', pw / 2, ph - 14);
  }
  x.lineWidth = 3; x.strokeStyle = 'rgba(21,17,15,.55)'; x.strokeRect(1.5, 1.5, pw - 3, ph - 3);
  tape(x, 6, 4, -0.5); tape(x, pw - 6, 4, 0.45); tape(x, 6, ph - 4, 0.4); tape(x, pw - 6, ph - 4, -0.5);
  if (st.focus && !st.press) chase(x, -7, -7, pw + 14, ph + 14, st.ph || 0, 4);
  x.restore();
  S.region(st.kind, 0, 0, W, H);
}
/* the same sidelight from the room: the glass, and the back of the poster taped to it. Paper prints on one side, so
   there is nothing to read from the lanes. Drawn as the front's mirror image: the sheet, its lean and its tape sit
   where the street sees them */
export function drawSideBack(x, S, st) {
  const W = S.W, H = S.H, shop = st.kind === 'shop';
  x.translate(W, 0); x.scale(-1, 1);
  glass(x, W, H, 0);
  const pw = Math.round(W * 0.8), ph = Math.round(H * 0.74), py = Math.round(H * 0.11);
  x.translate(W / 2, py + ph / 2); x.rotate(shop ? -0.03 : 0.025); x.translate(-pw / 2, -ph / 2);
  paper(x, 0, 0, pw, ph, AUT.paper, shop ? 12 : 24);
  x.lineWidth = 3; x.strokeStyle = 'rgba(21,17,15,.4)'; x.strokeRect(1.5, 1.5, pw - 3, ph - 3);
  tape(x, 6, 4, -0.5); tape(x, pw - 6, 4, 0.45); tape(x, 6, ph - 4, 0.4); tape(x, pw - 6, ph - 4, -0.5);
}

/* ---- the readerboard under the marquee: black letters in their tracks on a lit board ---- */
export function drawReader(x, S, st) {
  const W = S.W, H = S.H;
  const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.6); g.addColorStop(0, '#FFF4DC'); g.addColorStop(1, '#E9D7B4');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(21,17,15,.12)'; for (const yy of [H * 0.06, H * 0.38, H * 0.44, H * 0.94]) x.fillRect(0, Math.round(yy), W, 2);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const top = st.top || 'MADE IN BROOKLYN GAMES PRESENTS', big = st.big || 'KINGS COUNTY LANES';
  /* changeable letters: each sits a hair off its neighbour. The gaps count in the fit (v0.2.26: fitted bare and spaced
     after, the big line ran out to the board's frame, the more so in a wide fallback face) */
  const spacedW = (t, size, w, g) => { font(x, w, size, COND); const gap = size * g; let tw = -gap; for (const ch of t) tw += x.measureText(ch).width + gap; return tw; };
  const fitSpaced = (t, maxW, size, w, g) => { let s = size; while (s > 6 && spacedW(t, s, w, g) > maxW) s -= 1; return s; };
  const spaced = (t, y, size, w, g) => {
    const tw = spacedW(t, size, w, g), gap = size * g; let px = (W - tw) / 2; seed = 5;
    for (const ch of t) { const cw = x.measureText(ch).width; x.fillStyle = AUT.ink; x.fillText(ch, px + cw / 2, y + (rnd() - 0.5) * size * 0.06); px += cw + gap; }
  };
  /* the small line spaced tighter, so it can be bigger in its room */
  const s1 = fitSpaced(top, W * 0.76, Math.round(H * 0.24), '700', 0.06); spaced(top, H * 0.33, s1, '700', 0.06);
  const s2 = fitSpaced(big, W * 0.78, Math.round(H * 0.52), '800', 0.12); spaced(big, H * 0.86, s2, '800', 0.12);
  x.lineWidth = 6; x.strokeStyle = AUT.ink; x.strokeRect(3, 3, W - 6, H - 6);
}

/* ---- the overhead CRT ----
   st.page 'bowl': up to four rows ({id, title, sub, warn}); 'museum': the four realms as a path, the one you are on, and
   the row that starts it. A row the keys or a pad are on is lit, with the cursor; a row that wants a second tap says so
   in ember. noise > 0: the channel changing (static) */
export function drawCRT(x, S, st) {
  const W = S.W, H = S.H;
  x.fillStyle = '#061014'; x.fillRect(0, 0, W, H);
  const v = x.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(31,127,140,.20)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  /* the header: a burgundy band, the lanes on the left, the session on the right (every game is a session) */
  x.fillStyle = AUT.burgundy; x.fillRect(0, 0, W, 34); x.fillStyle = AUT.rust; x.fillRect(0, 34, W, 3);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const [hl, hr] = st.header || ['LANES 3 · 4', ''];
  fit(x, hl, W * 0.6, 21, '800'); glowText(x, hl, 12, 25, AUT.honey);
  x.textAlign = 'right'; fit(x, hr, W * 0.36, 17, '700'); glowText(x, hr, W - 12, 24, AUT.cream);
  if (st.page === 'museum') drawMuseum(x, S, st); else drawRows(x, S, st);
  /* the channel changing: snow over the new page (its buttons are already where they will be, so a quick tap lands) */
  if (st.noise > 0) {
    seed = (Math.random() * 1e6) | 0 || 1;
    for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 4) { const k = rnd(); x.fillStyle = 'rgba(' + (180 + k * 70 | 0) + ',' + (190 + k * 60 | 0) + ',' + (180 + k * 60 | 0) + ',' + (0.25 + k * 0.6).toFixed(2) + ')'; x.fillRect(xx, yy, 4, 2); }
  }
  scan(x, W, H);
}
function glowText(x, t, px, py, col) { x.shadowColor = col; x.shadowBlur = 6; x.fillStyle = col; x.fillText(t, px, py); x.shadowBlur = 0; }
function scan(x, W, H) {
  x.fillStyle = 'rgba(0,0,0,.28)'; for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
  const r = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.66); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
}
function drawRows(x, S, st) {
  const W = S.W, H = S.H, rows = st.rows || [], top = 44, rh = Math.min(48, Math.floor((H - top - 6) / Math.max(1, rows.length)));
  rows.forEach((r, i) => {
    const y = top + i * rh, on = st.focus === r.id || st.press === r.id;
    if (on) { x.fillStyle = st.press === r.id ? AUT.ember : AUT.honey; x.fillRect(6, y + 1, W - 12, rh - 4); }
    else { x.fillStyle = 'rgba(242,230,207,.06)'; x.fillRect(6, y + 1, W - 12, rh - 4); }
    x.textAlign = 'left';
    const tx = on ? 30 : 14;
    if (on && (st.blink || st.press === r.id)) { font(x, '800', 22, COND); x.fillStyle = AUT.ink; x.fillText('▶', 10, y + 24); }
    fit(x, r.title, W - tx - 14, 25, '800'); on ? (x.fillStyle = AUT.ink, x.fillText(r.title, tx, y + 24)) : glowText(x, r.title, tx, y + 24, AUT.honey);
    fit(x, r.sub || '', W - tx - 14, 16, '700');
    x.fillStyle = r.warn ? (on ? AUT.burgundy : AUT.ember) : on ? 'rgba(21,17,15,.85)' : 'rgba(242,230,207,.8)'; x.fillText(r.sub || '', tx, y + rh - 10);
    S.region(r.id, 0, y, W, rh);
  });
}
function drawMuseum(x, S, st) {
  const W = S.W, H = S.H, M = st.museum || { done: 0, realms: [] }, n = 4, sq = 40, gap = (W - 40 - n * sq) / (n - 1), y0 = 52;
  /* the path: four frames, a line through them, the restored ones in their colours, the next one blinking */
  x.strokeStyle = 'rgba(242,230,207,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(20 + sq / 2, y0 + sq / 2); x.lineTo(W - 20 - sq / 2, y0 + sq / 2); x.stroke();
  for (let i = 0; i < n; i++) {
    const R = M.realms[i] || {}, px = 20 + i * (sq + gap), done = i < M.done, cur = i === M.done, on = st.focus === 'realm' + i || st.press === 'realm' + i;
    x.fillStyle = done ? R.hue || AUT.olive : '#0A1418'; x.fillRect(px, y0, sq, sq);
    x.lineWidth = on ? 4 : 3; x.strokeStyle = on ? AUT.honey : cur ? (st.blink ? AUT.ember : AUT.honey) : done ? AUT.gold : 'rgba(242,230,207,.35)'; x.strokeRect(px, y0, sq, sq);
    x.textAlign = 'center'; font(x, '800', 20, COND);
    if (done) { x.fillStyle = AUT.cream; x.fillText('✓', px + sq / 2, y0 + 28); }
    else if (cur) { x.fillStyle = AUT.honey; x.fillText('▶', px + sq / 2 + 1, y0 + 28); }
    else { x.fillStyle = 'rgba(242,230,207,.45)'; font(x, '800', 15, COND); x.fillText('LOCK', px + sq / 2, y0 + 26); }
    font(x, '700', 14, COND); x.fillStyle = done || cur ? AUT.cream : 'rgba(242,230,207,.45)'; x.fillText(['I', 'II', 'III', 'IV'][i], px + sq / 2, y0 + sq + 16);
    S.region('realm' + i, px - gap / 2, y0 - 6, sq + gap, sq + 26);
  }
  /* the one you are on: its name and its rule */
  x.textAlign = 'left';
  const t = M.title || '', rule = M.rule || '';
  fit(x, t, W - 28, 22, '800'); glowText(x, t, 14, 152, AUT.cream);
  fit(x, rule, W - 28, 16, '700'); x.fillStyle = AUT.mint; x.fillText(rule, 14, 174);
  /* and the row that starts it */
  const ay = 186, ah = 46, on = st.focus === M.act || st.press === M.act;
  x.fillStyle = on ? (st.press === M.act ? AUT.ember : AUT.honey) : 'rgba(242,230,207,.08)'; x.fillRect(6, ay, W - 12, ah);
  const label = M.label || '▶ BOWL THE TRIAL';
  fit(x, label, W - 40, 25, '800'); x.textAlign = 'center';
  on ? (x.fillStyle = AUT.ink, x.fillText(label, W / 2, ay + 31)) : glowText(x, label, W / 2, ay + 31, AUT.honey);
  if (M.act) S.region(M.act, 0, ay, W, ah);
}

/* ---- the strip under the screen: three chunky buttons, labels on their faces ---- */
export function drawStrip(x, S, st) {
  const W = S.W, H = S.H, B = st.buttons || [], n = B.length, gap = 10, bw = (W - gap * (n + 1)) / n;
  x.fillStyle = '#1A2A40'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, H - 6, W, 6);
  B.forEach((b, i) => {
    const bx = gap + i * (bw + gap), on = st.focus === b.id, down = st.press === b.id, by = down ? 9 : 5, bh = H - 16;
    x.fillStyle = 'rgba(0,0,0,.5)'; rrect(x, bx, 9, bw, bh + 2, 5); x.fill();
    x.fillStyle = down ? AUT.ember : on ? AUT.honey : b.col || AUT.rust; rrect(x, bx, by, bw, bh, 5); x.fill();
    x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(bx + 5, by + 3, bw - 10, 3);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    fit(x, b.label, bw - 12, 20, '800'); x.fillStyle = on || down ? AUT.ink : AUT.cream; x.fillText(b.label, bx + bw / 2, by + bh / 2 + 7);
    S.region(b.id, bx - gap / 2, 0, bw + gap, H);
  });
}

/* ---- the pro shop's sign ---- */
export function drawShopSign(x, S, st) {
  const W = S.W, H = S.H;
  x.fillStyle = AUT.burgundy; x.fillRect(0, 0, W, H); x.fillStyle = AUT.rust; x.fillRect(0, H - 8, W, 8);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  fit(x, 'PRO SHOP', W * 0.9, Math.round(H * 0.62), '800'); x.shadowColor = AUT.goldLt; x.shadowBlur = 10; line(x, 'PRO SHOP', W / 2, H * 0.68, AUT.goldLt, AUT.ink, 4); x.shadowBlur = 0;
  font(x, '700', Math.round(H * 0.17), COND); x.fillStyle = AUT.cream; x.fillText(st.sub || 'PEARL’S HOUSE BALLS · BRING THEM BACK', W / 2, H * 0.9);
}

/* ---- a shelf tag: the ball's name across the top, its three numbers under it, and a stamp with what it costs (or
   that it is yours). st.status.kind: 'own' (in your hands), 'take' (yours to take), 'lock' (still to earn). st.back:
   the tag that goes back to the door instead ---- */
export function drawTag(x, S, st) {
  const W = S.W, H = S.H, hot = !!(st.focus || st.press);
  paper(x, 0, 0, W, H, st.back ? AUT.manila : AUT.cream, st.seed || 3);
  x.lineWidth = 6; x.strokeStyle = hot ? AUT.honey : st.status && st.status.kind === 'own' ? AUT.olive : AUT.burgundy; x.strokeRect(3, 3, W - 6, H - 6);
  x.fillStyle = AUT.ink; x.beginPath(); x.arc(15, 15, 4, 0, 6.28); x.fill();           /* the hole the string goes through */
  x.textBaseline = 'alphabetic';
  if (st.back) {
    x.textAlign = 'center'; fit(x, '◂ BACK TO THE DOOR', W - 30, 28, '800'); x.fillStyle = AUT.burgundy; x.fillText('◂ BACK TO THE DOOR', W / 2, H * 0.5);
    fit(x, st.note || '', W - 28, 20, '800'); x.fillStyle = AUT.brown; x.fillText(st.note || '', W / 2, H - 16);
    S.region('back', 0, 0, W, H); return;
  }
  x.textAlign = 'left';
  fit(x, st.name || '', W - 40, 30, '800'); x.fillStyle = AUT.ink; x.fillText(st.name || '', 26, 33);
  /* power, hook, control: five pips each, in a row under the name (v0.2.57; they were weight, hook, speed) */
  const labs = ['PW', 'HK', 'CT'], cw = (W - 24) / 3; font(x, '800', 11, COND);
  (st.stats || [0, 0, 0]).forEach((n, i) => {
    const sx = 12 + i * cw; x.fillStyle = AUT.brown; x.fillText(labs[i], sx, 49);
    for (let k = 0; k < 5; k++) { x.fillStyle = k < n ? AUT.burgundy : 'rgba(90,58,36,.2)'; x.fillRect(sx + 17 + k * 9, 41, 7, 8); }
  });
  /* the price: a stamp */
  const s = st.status || { text: '', kind: 'take' }, col = s.kind === 'own' ? AUT.olive : s.kind === 'take' ? AUT.rust : AUT.burgundy;
  x.fillStyle = col; rrect(x, 10, H - 32, W - 20, 24, 4); x.fill();
  x.textAlign = 'center'; fit(x, s.text, W - 32, 19, '800'); x.fillStyle = AUT.cream; x.fillText(s.text, W / 2, H - 14);
  S.region(st.id, 0, 0, W, H);
}

/* ---- Pearl's clipboard: index tabs across the top, a form with boxes to tick, the way back at the foot ----
   st.tabs [{id, label}], st.tab (the sheet on top), st.rows [{id, label, val, on (true/false/null), act}], st.foot
   [{id, label, side}] */
export function drawClip(x, S, st) {
  const W = S.W, H = S.H, tabH = 34;
  x.clearRect(0, 0, W, H);
  /* the tabs: manila, the one on top the paper's own colour and joined to it */
  /* each tab as wide as its word wants, the four across the top of the board */
  const T = st.tabs || []; font(x, '800', 17, COND);
  const want = T.map(t => x.measureText(t.label).width + 14), tot = want.reduce((a, b) => a + b, 0), sc = (W - 8) / Math.max(1, tot);
  let tx0 = 4;
  T.forEach((t, i) => {
    const tw = want[i] * sc, tx = tx0, cur = st.tab === t.id, on = st.focus === 'tab:' + t.id; tx0 += tw;
    x.fillStyle = cur ? AUT.paper : AUT.manila; rrect(x, tx + 2, cur ? 2 : 6, tw - 4, tabH + 6, 6); x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(90,58,36,.55)'; rrect(x, tx + 2, cur ? 2 : 6, tw - 4, tabH + 6, 6); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    fit(x, t.label, tw - 12, 17, '800'); x.fillStyle = cur ? AUT.burgundy : AUT.brown; x.fillText(t.label, tx + tw / 2, cur ? 26 : 29);
    if (on) { x.fillStyle = 'rgba(255,179,71,.45)'; rrect(x, tx + 4, 4, tw - 8, tabH - 2, 5); x.fill(); }
    S.region('tab:' + t.id, tx, 0, tw, tabH + 4);
  });
  /* the sheet */
  paper(x, 0, tabH, W, H - tabH, AUT.paper, 31);
  x.strokeStyle = 'rgba(31,127,140,.16)'; x.lineWidth = 1; for (let yy = tabH + 58; yy < H - 30; yy += 34) { x.beginPath(); x.moveTo(0, yy + 0.5); x.lineTo(W, yy + 0.5); x.stroke(); }
  x.strokeStyle = 'rgba(122,36,48,.45)'; x.beginPath(); x.moveTo(20.5, tabH); x.lineTo(20.5, H); x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  font(x, '700', 20, HAND); const sigW = x.measureText('— Pearl').width;
  fit(x, st.title || 'HOUSE SETTINGS', W - 28 - sigW - 18, 21, '800'); x.fillStyle = AUT.ink; x.fillText(st.title || 'HOUSE SETTINGS', 28, tabH + 30);
  x.textAlign = 'right'; font(x, '700', 20, HAND); x.fillStyle = AUT.burgundy; x.fillText('— Pearl', W - 10, tabH + 31);
  const rows = st.rows || [], y0 = tabH + 46, rh = 34;
  rows.forEach((r, i) => {
    const y = y0 + i * rh, on = st.focus === r.id || st.press === r.id;
    if (on) { x.fillStyle = st.press === r.id ? 'rgba(255,122,26,.45)' : 'rgba(255,214,90,.55)'; x.fillRect(22, y + 3, W - 26, rh - 6); }
    /* what Pearl wrote (and the box she ticks) first, at the right; the label gets what is left */
    let vw;
    if (r.on === true || r.on === false) {
      const bx = W - 30, by = y + 9; x.lineWidth = 2; x.strokeStyle = AUT.ink; x.strokeRect(bx, by, 17, 17);
      if (r.on) { x.strokeStyle = AUT.burgundy; x.lineWidth = 3.4; x.beginPath(); x.moveTo(bx + 2, by + 9); x.lineTo(bx + 7, by + 15); x.lineTo(bx + 19, by - 4); x.stroke(); }
      x.textAlign = 'right'; fit(x, r.val, W * 0.3, 21, '700', HAND); x.fillStyle = r.on ? AUT.olive : AUT.burgundy; x.fillText(r.val, bx - 7, y + 24); vw = x.measureText(r.val).width + 37;
    } else { x.textAlign = 'right'; fit(x, r.val, W * 0.42, 22, '700', HAND); x.fillStyle = r.act ? AUT.burgundy : AUT.brown; x.fillText(r.val, W - 10, y + 24); vw = x.measureText(r.val).width + 10; }
    x.textAlign = 'left'; fit(x, r.label, W - 28 - vw - 12, 19, '800'); x.fillStyle = r.act ? AUT.ink : 'rgba(21,17,15,.72)'; x.fillText(r.label, 28, y + 23);
    if (r.act) S.region(r.id, 0, y, W, rh);
  });
  /* the foot: back to the door, and on the last sheet, start over */
  const fy = H - 36;
  x.strokeStyle = 'rgba(90,58,36,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(22, fy - 2.5); x.lineTo(W - 4, fy - 2.5); x.stroke();
  for (const f of st.foot || []) {
    const on = st.focus === f.id || st.press === f.id, left = f.side !== 'right', alone = (st.foot || []).length < 2;
    fit(x, f.label, alone ? W - 40 : left ? W / 2 - 36 : W / 2 - 22, 19, '800'); const tw2 = x.measureText(f.label).width, fx = left ? 28 : W - 10 - tw2;
    if (on) { x.fillStyle = 'rgba(255,214,90,.6)'; x.fillRect(fx - 5, fy + 2, tw2 + 10, 28); }
    x.textAlign = 'left'; x.fillStyle = f.warn ? AUT.rust : AUT.burgundy; x.fillText(f.label, fx, fy + 23);
    S.region(f.id, alone ? 0 : left ? 0 : W / 2, fy, alone ? W : W / 2, 36);
  }
}
