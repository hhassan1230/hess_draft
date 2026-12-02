/* ---------- the subway entrance ----------
   Broadway Junction's stair, at the left end of the block with its mouth toward the alley: thirteen steps down between
   white tile, steel treads with a yellow nosing each. Round three sides, on a dark plinth, an iron railing in bottle
   green: square posts with stepped flat caps (heavier at the corners), three rails, two tiers of pickets, a black
   SUBWAY plate in a bay of each long side, the station's name on the back rail and a poster of ours framed over it.
   Two slim posts with whole green globes at the mouth and the black sign hung between them. (The parts and their
   weight follow a model Hess sent as a reference for form; none of its mesh or its pictures is here.)
   He walks down it. Six steps down, the ride home has him from where he stands (SUBWAY.walkIn; with it off, only B at
   the mouth takes the train). A walk toward the mouth from in front of it is turned into it (SUBWAY.guide).
   The well is a pit in the floor (collide.js) with the treads standing in it as solids; its walls are solids from
   under the landing to the top of the railing. Nothing here is the transit authority's: a name, five letters, the
   word SUBWAY, white on black. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, toonMat, psxify, canvasTex, softTex, decal } from '../core/render.js';
import { solid, pit, guide } from '../world/collide.js';
import { INTER, ROOM } from '../world/hub.js';

const Z0 = ROOM.z0;
export const SUBWAY = { x0: -27.0, x1: -21.9, zc: Z0 - 7.3, w: 2.4, rise: 0.185, run: 0.30, n: 13, depth: 2.405, walkIn: true, trigY: -1.1 };

const NO = { ink: false };
const IRON = 0x1F4F3C, IRON_DK = 0x163A2D, PLINTH = 0x4A4F56, TREAD = 0x9BA1A6, RISER = 0x6E7378, LANDING = 0x8A8F94, NOSING = 0xF2C230, STEEL = 0xB4BABF, LINER = 0x0B0E13, BLACK = 0x0A0C10;
const FACE = (px) => '700 ' + px + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
const NAME = 'BROADWAY JUNCTION', LINES = 'ACJZL';
SUBWAY.sign = NAME + '|' + LINES;
const TEX = { sign: null, tile: null };
/* everything lettered up on the street is one canvas and one draw: the sign between the posts (its top 138 rows, as it
   was), the two plates, and the poster. [x0, y0, x1, y1] in its pixels */
const AT = { W: 512, H: 470, sign: [0, 0, 512, 138], sub: [0, 142, 176, 206], name: [180, 142, 512, 206], poster: [0, 212, 192, 468] };

/* is he in the well, and far enough down it that the stair has him? */
export function subwayIn(P) { const s = SUBWAY; return P.x >= s.x0 && P.x <= s.x1 && Math.abs(P.z - s.zc) <= s.w / 2 && P.y < s.trigY; }
/* the stair's line through its nosings at (x, z): the sidewalk's height outside the well, a rise down every run inside */
export function subwayY(x, z) { const s = SUBWAY; if (Math.abs(z - s.zc) > s.w / 2 || x > s.x1 || x < s.x0 - 0.2) return 0; return -s.rise * Math.min(s.n, (s.x1 - x) / s.run); }
/* the way down from where he stands, as corners to walk between ([x, z] each), ending at the foot: straight on if he
   is in the well or square in front of it; from off to a side, out past the globe post first */
export function subwayWay(px, pz) {
  const s = SUBWAY, half = s.w / 2, dz = pz - s.zc, lane = s.zc + Math.max(-0.8, Math.min(0.8, dz)), pts = [[px, pz]];
  const inside = px <= s.x1 && px >= s.x0 && Math.abs(dz) <= half;
  if (!inside) {
    if (Math.abs(dz) > 0.9) { if (px < s.x1 + 0.9) pts.push([s.x1 + 0.9, pz]); pts.push([s.x1 + 0.9, lane]); }
    pts.push([s.x1, lane]);
  }
  const foot = s.x1 - s.run * (s.n - 1);                              /* the last tread's edge: the landing starts here */
  if (pts[pts.length - 1][0] > foot) pts.push([foot, inside ? pz : lane]);
  pts.push([s.x0 + 0.8, s.zc]);
  return pts;
}

/* ---- what is painted ---- */
function fit(x, text, px, maxW) { x.font = FACE(px); const w = x.measureText(text).width; if (w > maxW) x.font = FACE(Math.floor(px * maxW / w)); }
/* the sign between the posts: the station over its lines, white on black, a white rule along the top. Under it on the
   same canvas: the railing's plates (white on black in a white line, as enamel plates are) and the poster */
function drawSign(x, W, H) {
  x.fillStyle = '#0A0C10'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#F4F1E8'; x.fillRect(0, 8, W, 4);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  fit(x, NAME, 64, W - 40); x.fillText(NAME, W / 2, 54);
  x.font = FACE(50); for (let i = 0; i < LINES.length; i++) x.fillText(LINES[i], W / 2 + (i - (LINES.length - 1) / 2) * 58, 109);
  const plate = (r, text, px) => { const w = r[2] - r[0], h = r[3] - r[1]; x.fillStyle = '#F4F1E8'; x.fillRect(r[0] + 3, r[1] + 3, w - 6, h - 6); x.fillStyle = '#0A0C10'; x.fillRect(r[0] + 6, r[1] + 6, w - 12, h - 12); x.fillStyle = '#F4F1E8'; fit(x, text, px, w - 30); x.fillText(text, r[0] + w / 2, r[1] + h / 2 + 2); };
  plate(AT.sub, 'SUBWAY', 44); plate(AT.name, NAME, 40);
  drawPoster(x, AT.poster);
}
/* the poster in the frame over the back rail: ours. PLACE OF SANDS over a beach at dusk and a boardwalk; drawn, no
   photograph, and kept a little dark (it is lit from in front like the sign) */
function drawPoster(x, r) {
  const X0 = r[0], Y0 = r[1], W = r[2] - r[0], H = r[3] - r[1];
  x.save(); x.beginPath(); x.rect(X0, Y0, W, H); x.clip(); x.translate(X0, Y0);
  const sky = x.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, '#16233F'); sky.addColorStop(0.55, '#8E3B3B'); sky.addColorStop(1, '#D98A36'); x.fillStyle = sky; x.fillRect(0, 0, W, H * 0.6);
  x.fillStyle = '#F0C66A'; x.beginPath(); x.arc(W * 0.66, H * 0.6, 30, Math.PI, 0); x.fill();                                    /* the sun, half down */
  x.fillStyle = '#1C5F68'; x.fillRect(0, H * 0.6, W, H * 0.12); x.fillStyle = '#2E8A8F'; for (let i = 0; i < 5; i++) x.fillRect(12 + i * 37, H * 0.6 + 6 + (i % 2) * 9, 22, 3);      /* the sea */
  x.fillStyle = '#C9A25E'; x.fillRect(0, H * 0.72, W, H * 0.28);                                                               /* the sand */
  x.fillStyle = '#E3C07E'; for (let i = 0; i < 7; i++) x.fillRect((i * 53) % W, H * 0.75 + (i * 17) % 28, 26, 2);
  x.fillStyle = '#6B4A2E'; x.beginPath(); x.moveTo(0, H * 0.86); x.lineTo(W, H * 0.8); x.lineTo(W, H * 0.9); x.lineTo(0, H); x.closePath(); x.fill();      /* the boardwalk, going away */
  x.strokeStyle = '#4A321E'; x.lineWidth = 2; for (let i = 1; i < 8; i++) { const u = i / 8; x.beginPath(); x.moveTo(W * u, H * (0.86 - 0.06 * u)); x.lineTo(W * u - 10, H * (1 - 0.1 * u)); x.stroke(); }
  x.fillStyle = '#2A1D14'; for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5; x.fillRect(W * u - 2, H * (0.86 - 0.06 * u) - 20, 4, 20); } x.fillRect(0, H * 0.86 - 21, W, 3);      /* its rail */
  for (const [ux, c] of [[0.2, '#B8402E'], [0.44, '#E8E0C8']]) { x.fillStyle = '#2A1D14'; x.fillRect(W * ux - 1, H * 0.7, 2, 20); x.fillStyle = c; x.beginPath(); x.moveTo(W * ux - 17, H * 0.7 + 2); x.lineTo(W * ux, H * 0.7 - 11); x.lineTo(W * ux + 17, H * 0.7 + 2); x.closePath(); x.fill(); }      /* two umbrellas */
  x.fillStyle = '#F1E7CF'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = FACE(30); x.fillText('PLACE OF', W / 2, 34); fit(x, 'SANDS', 62, W - 20); x.fillText('SANDS', W / 2, 82);
  x.fillStyle = 'rgba(241,231,207,.8)'; x.font = FACE(13); x.fillText('MADE IN BROOKLYN', W / 2, H - 12);
  x.strokeStyle = '#F1E7CF'; x.lineWidth = 3; x.strokeRect(5.5, 5.5, W - 11, H - 11);
  x.restore();
}
/* the well's tile, 80 texels to the metre, three walls on one sheet: the wall toward the road (the passage to the
   trains opens in it at the landing), the wall toward the houses, the landing's wall with the station's name on it.
   The light is painted on: warm where the passage and the lamps are, the night's blue toward the mouth */
const PXM = 80, WALL_H = 2.6;
function sheet() { const s = SUBWAY, side = Math.round((s.x1 - s.x0) * PXM), back = Math.round(s.w * PXM); return { side, back, W: side * 2 + back, H: Math.round(WALL_H * PXM) }; }
function drawTile(x, W, H) {
  const s = SUBWAY, sh = sheet();
  const tiles = (ox, ww) => {
    x.fillStyle = '#DAD5C5'; x.fillRect(ox, 0, ww, H);
    let sd = 7 + ox; x.fillStyle = 'rgba(255,255,255,.10)';                 /* glazed tile: one in a dozen catches more light */
    for (let i = 0; i < ww * H / 900; i++) { sd = (sd * 16807) % 2147483647; const r = sd % Math.floor(H / 6), c = (sd >> 5) % Math.floor(ww / 12); x.fillRect(ox + c * 12 + (r % 2) * 6 + 1, r * 6 + 1, 11, 5); }
    x.fillStyle = 'rgba(66,68,62,.34)';                                    /* running bond, 15 by 7.5 cm */
    for (let r = 0; r * 6 < H; r++) { x.fillRect(ox, r * 6, ww, 1); for (let c = 0; c * 12 + (r % 2) * 6 < ww; c++) x.fillRect(ox + c * 12 + (r % 2) * 6, r * 6, 1, 6); }
    x.fillStyle = '#14161A'; x.fillRect(ox, 15, ww, 3); x.fillRect(ox, 30, ww, 3);       /* the band: two courses of blue between black lines */
    x.fillStyle = '#2A4E9E'; x.fillRect(ox, 18, ww, 12);
    x.fillStyle = 'rgba(190,205,240,.32)'; x.fillRect(ox, 24, ww, 1); for (let c = 0; c * 12 < ww; c++) { x.fillRect(ox + c * 12, 18, 1, 6); x.fillRect(ox + c * 12 + 6, 24, 1, 6); }
  };
  const glow = (cx, cy, r, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,214,150,' + a + ')'); g.addColorStop(0.5, 'rgba(255,200,130,' + (a * 0.4) + ')'); g.addColorStop(1, 'rgba(255,200,130,0)'); x.globalCompositeOperation = 'screen'; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.globalCompositeOperation = 'source-over'; };
  const night = (ox, ww, flip) => { const g = x.createLinearGradient(ox, 0, ox + ww, 0); g.addColorStop(flip ? 1 : 0, 'rgba(11,22,38,0)'); g.addColorStop(flip ? 0.55 : 0.45, 'rgba(11,22,38,.18)'); g.addColorStop(flip ? 0 : 1, 'rgba(11,22,38,.5)'); x.fillStyle = g; x.fillRect(ox, 0, ww, H); };
  const clip = (ox, ww, fn) => { x.save(); x.beginPath(); x.rect(ox, 0, ww, H); x.clip(); fn(); x.restore(); };
  const floorY = Math.round(s.depth * PXM);                                /* the landing's floor, down the sheet */
  /* the dark course at the foot of a wall, 30 cm of it: level along the landing, then up with the steps to the mouth.
     ox: where the wall starts on the sheet; flip: the landing is at its right */
  const footPx = Math.round((s.x1 - s.run * (s.n - 1) - s.x0) * PXM), CB = Math.round(0.3 * PXM);
  const course = (ox, flip) => {
    const X = (p) => ox + (flip ? sh.side - p : p), line = (dy) => { x.lineTo(X(footPx), floorY + dy); x.lineTo(X(sh.side), dy); };
    x.fillStyle = '#353B42'; x.beginPath(); x.moveTo(X(0), floorY - CB); line(-CB); x.lineTo(X(sh.side), 0); x.lineTo(X(footPx), floorY); x.lineTo(X(0), floorY); x.closePath(); x.fill();
    x.strokeStyle = '#555C64'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(0), floorY - CB + 0.5); x.lineTo(X(footPx), floorY - CB + 0.5); x.lineTo(X(sh.side), -CB + 0.5); x.stroke();
  };

  /* the wall toward the road, the landing at its left */
  clip(0, sh.side, () => {
    tiles(0, sh.side); course(0, false); night(0, sh.side, false);
    const px0 = 8, pw = 104, py0 = 34;                                   /* the passage: 1.3 m wide, 2 m high */
    glow(px0 + pw / 2, 110, 150, 0.6);
    x.fillStyle = '#23282C'; x.fillRect(px0 - 4, py0 - 4, pw + 8, floorY - py0 + 4);                                  /* its frame */
    const g = x.createLinearGradient(0, py0, 0, floorY); g.addColorStop(0, '#B7AA86'); g.addColorStop(1, '#F1E3BA'); x.fillStyle = g; x.fillRect(px0, py0, pw, floorY - py0);
    x.fillStyle = 'rgba(90,84,66,.25)'; for (let r = 0; py0 + r * 5 < 160; r++) x.fillRect(px0 + 16, py0 + r * 5, pw - 32, 1);   /* the far wall's courses */
    x.fillStyle = 'rgba(60,52,40,.28)'; x.fillRect(px0, py0, 16, floorY - py0); x.fillRect(px0 + pw - 16, py0, 16, floorY - py0);   /* its side walls, in the shade */
    x.fillStyle = '#8B8475'; x.beginPath(); x.moveTo(px0, floorY); x.lineTo(px0 + pw, floorY); x.lineTo(px0 + pw - 16, 160); x.lineTo(px0 + 16, 160); x.closePath(); x.fill();   /* its floor */
    for (let i = 0; i < 3; i++) { const tx = px0 + 24 + i * 22; x.fillStyle = '#343A40'; x.fillRect(tx, 134, 9, 27); x.fillStyle = '#C3C9CE'; x.fillRect(tx + 9, 143, 9, 2); x.fillRect(tx + 9, 149, 7, 2); }   /* the turnstiles */
    x.fillStyle = '#0A0C10'; x.fillRect(px0, py0, pw, 24); x.fillStyle = '#F4F1E8'; x.fillRect(px0, py0 + 2, pw, 2);                                  /* the header under its lintel */
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FACE(17); x.fillText('TO TRAINS', px0 + pw / 2, py0 + 14);
  });
  /* the wall toward the houses: seen from the other side, so the landing is at its right */
  clip(sh.side, sh.side, () => { tiles(sh.side, sh.side); course(sh.side, true); night(sh.side, sh.side, true); glow(sh.side * 2 - 60, 54, 130, 0.7); });
  /* the landing's wall: the name, white on blue, in a white frame; a lamp over it */
  clip(sh.side * 2, sh.back, () => {
    const ox = sh.side * 2; tiles(ox, sh.back); x.fillStyle = '#353B42'; x.fillRect(ox, floorY - CB, sh.back, CB); x.fillStyle = '#555C64'; x.fillRect(ox, floorY - CB, sh.back, 1); glow(ox + sh.back / 2, 46, 120, 0.7); glow(ox + sh.back, 120, 110, 0.4); glow(ox, 54, 90, 0.4);       /* its own lamp; the passage, to its right; the other lamp, to its left */
    x.fillStyle = '#EFE9D8'; x.fillRect(ox + 14, 60, sh.back - 28, 66); x.fillStyle = '#14161A'; x.fillRect(ox + 17, 63, sh.back - 34, 60); x.fillStyle = '#24468F'; x.fillRect(ox + 19, 65, sh.back - 38, 56);
    x.fillStyle = '#F4F1E8'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const words = NAME.split(' '); fit(x, words[0], 27, sh.back - 52); x.fillText(words[0], ox + sh.back / 2, 81); fit(x, words[1], 27, sh.back - 52); x.fillText(words[1], ox + sh.back / 2, 107);
  });
}
/* the sign and the tile again, in the sign's own face once it has arrived (the first draw on a cold cache is in a
   fallback) */
export function subwayRedraw() {
  for (const t of [TEX.sign, TEX.tile]) { if (!t) continue; const c = t.userData.canvas, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); t.userData.draw(x, c.width, c.height); t.needsUpdate = true; }
}

/* ---- the entrance ---- */
/* G: the street's live group; S: its statics (merged after). Returns what the ride needs (STREET.stair): the mouth,
   the foot, which way it runs, and the stair's line and the way down it. o.dry: only what is seen, into G and S, with
   no solids, pit, prompt or guide (a test builds it so, to count it) */
export function buildSubway(G, S, o) {
  const dry = !!(o && o.dry);
  const s = SUBWAY, { x0, x1, zc, w, rise, run, n, depth } = s, half = w / 2, zA = zc - half, zB = zc + half, len = x1 - x0, xm = (x0 + x1) / 2, foot = x1 - run * (n - 1);
  const tilt = (m, rz) => { m.rotation.z = rz; return m; };
  let thin = 9;                                                            /* the thinnest thing built */
  const B = (x, y, z, bw, bh, bd, color) => { thin = Math.min(thin, bw, bh, bd); return box(S, x, y, z, bw, bh, bd, color, NO); };
  const C = (x, y, z, r, h, color) => { thin = Math.min(thin, r * 2, h); return cyl(S, x, y, z, r, h, color, NO); };

  /* what he walks on and into: the treads, the well's floor, its walls up to the railing's top */
  const hold = { noCam: true };
  if (!dry) {
    for (let k = 1; k < n; k++) solid(x1 - run * (k - 0.5), -2.6, zc, run, 2.6 - rise * k, w, 'stone');
    pit(x0, x1, zA, zB, -depth);
    solid(x0 - 0.06, -2.8, zc, 0.12, 3.85, w + 0.24, 'metal', hold);
    solid(xm - 0.06, -2.8, zA - 0.06, len + 0.12, 3.85, 0.12, 'metal', hold); solid(xm - 0.06, -2.8, zB + 0.06, len + 0.12, 3.85, 0.12, 'metal', hold);
  }

  /* the steps: steel, and every edge (the sidewalk's is the first) has a yellow nosing over its riser, the tread
     behind it. The treads run 5 cm into the walls either side, so no crack shows at their ends under the snap */
  for (let k = 0; k < n; k++) {
    const e = x1 - run * k, top = -rise * k;
    B(e + 0.025, top - 0.05, zc, 0.05, 0.05, w + 0.1, NOSING);
    B(e + 0.025, top - rise - 0.03, zc, 0.05, rise - 0.02, w + 0.1, RISER);
    if (k) B(e + 0.05 + (run - 0.05) / 2, top - 0.2, zc, run - 0.05, 0.2, w + 0.1, TREAD);
  }
  B((x0 + foot) / 2 - 0.05, -depth - 0.2, zc, foot - x0 + 0.1, 0.2, w + 0.1, LANDING);                  /* the landing */
  /* a dark tub round the well, behind the tile and under the steps: what any crack would show */
  B(xm, -3.0, zc, len + 0.7, 0.2, w + 0.7, LINER);
  for (const [bx, bz, bw, bd] of [[x0 - 0.2, zc, 0.2, w + 0.7], [x1 + 0.2, zc, 0.2, w + 0.7], [xm, zA - 0.2, len + 0.7, 0.2], [xm, zB + 0.2, len + 0.7, 0.2]]) B(bx, -3.0, bz, bw, bx > x1 ? 2.75 : 2.86, bd, LINER);

  /* the tile: three walls, one sheet, one draw; unlit, its light is painted on */
  const sh = sheet(), tile = (dry && TEX.tile) || canvasTex(sh.W, sh.H, drawTile); if (!dry) TEX.tile = tile;
  const wall = (ww, u0, u1, ry, px, pz) => {
    const g = new THREE.PlaneGeometry(ww + 0.1, WALL_H), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i));
    g.rotateY(ry); g.translate(px, -WALL_H / 2, pz); return g;
  };
  const walls = new THREE.Mesh(mergeGeometries([
    wall(len, 0, sh.side / sh.W, 0, xm, zA),
    wall(len, sh.side / sh.W, 2 * sh.side / sh.W, Math.PI, xm, zB),
    wall(w, 2 * sh.side / sh.W, 1, Math.PI / 2, x0, zc)], false), psxify(new THREE.MeshBasicMaterial({ map: tile })));
  G.add(walls);

  /* what is lettered, as pieces of one canvas (AT): a flat face w by h showing the canvas's rectangle r, turned ry
     about the upright and set at (px, py, pz) */
  const faces = [], face = (fw, fh, r, ry, px, py, pz) => {
    const g = new THREE.PlaneGeometry(fw, fh), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + (r[2] - r[0]) * uv.getX(i)) / AT.W, 1 - (r[3] - (r[3] - r[1]) * uv.getY(i)) / AT.H);
    g.rotateY(ry); g.translate(px, py, pz); faces.push(g);
  };

  /* the plinth round three sides, and the railing on it. A post: a base block, a square shaft, a cap in two flat
     steps. Between posts three rails and two tiers of pickets, every picket 5 cm square; where a plate hangs the upper
     tier leaves its bay to it */
  const gx = x1 + 0.02;                                                  /* the globe posts' line: the side railings end on them */
  const bx0 = x0 - 0.1, PT = 0.26;                                       /* the back rail's line; the plinth's top */
  B((x0 - 0.2 + gx - 0.12) / 2, 0, zA - 0.1, gx - 0.12 - (x0 - 0.2), PT, 0.2, PLINTH); B((x0 - 0.2 + gx - 0.12) / 2, 0, zB + 0.1, gx - 0.12 - (x0 - 0.2), PT, 0.2, PLINTH); B(bx0, 0, zc, 0.2, PT, w, PLINTH);
  const parts = { posts: 0, caps: 'flat', pickets: { lower: 0, upper: 0 }, plates: 0, backSign: false, poster: false, header: true, globe: 'green', thin: 0, tread: TREAD, nosing: 0.05 };
  const post = (x, z, corner) => { const t = corner ? 0.16 : 0.12; parts.posts++; B(x, PT, z, t + 0.07, 0.1, t + 0.07, IRON_DK); B(x, PT, z, t, 0.88, t, IRON); B(x, PT + 0.88, z, t + 0.08, 0.06, t + 0.08, IRON_DK); B(x, PT + 0.94, z, t - 0.02, 0.05, t - 0.02, IRON_DK); };
  /* a run of railing from a to b: posts at the fractions in `at` (corner: the first is a corner's), `open`: the
     stretch [from, to] along it (m) where the upper tier makes room for a plate */
  const railing = (ax, az, bx, bz, at, corner, open) => {
    const L = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, P = (m) => [ax + (bx - ax) * m / L, az + (bz - az) * m / L];
    for (const [y, t, h] of [[0.34, 0.06, 0.05], [0.74, 0.05, 0.05], [1.06, 0.08, 0.06]]) B(cx, y, cz, alongX ? L : t, h, alongX ? t : L, IRON);
    at.forEach((u, i) => { const p = P(u * L); if (corner.includes(i)) post(p[0], p[1], true); else if (u > 0 && u < 1) post(p[0], p[1], false); });
    const stops = at.map((u) => u * L);
    for (let i = 0; i < stops.length - 1; i++) {
      const bay = stops[i + 1] - stops[i], nb = Math.round(bay / 0.2) - 1;
      for (let k = 1; k <= nb; k++) {
        const m = stops[i] + bay * k / (nb + 1), p = P(m);
        B(p[0], 0.39, p[1], 0.05, 0.35, 0.05, IRON_DK); parts.pickets.lower++;
        if (!open || m < open[0] - 0.06 || m > open[1] + 0.06) { B(p[0], 0.79, p[1], 0.05, 0.27, 0.05, IRON_DK); parts.pickets.upper++; }
      }
    }
  };
  /* the long sides: four bays from the back corner to the globe post; the plate in the third (0.72 by 0.26) */
  const LL = gx - bx0, bay = LL / 4, pm = bay * 2.5, pw = 0.26 * (AT.sub[2] - AT.sub[0]) / (AT.sub[3] - AT.sub[1]);
  for (const side of [-1, 1]) {
    const rz = zc + side * (half + 0.1);
    railing(bx0, rz, gx, rz, [0, 0.25, 0.5, 0.75, 1], [0], [pm - pw / 2 - 0.02, pm + pw / 2 + 0.02]);
    B(bx0 + pm, 0.79, rz, pw + 0.04, 0.27, 0.05, BLACK); face(pw, 0.24, AT.sub, side < 0 ? Math.PI : 0, bx0 + pm, 0.925, rz + side * 0.03); parts.plates++;
  }
  /* the back: a narrow bay, a wide one, a narrow one; in the wide one the name (1.35 by 0.26), facing the mouth, and
     over it the poster in its frame (0.84 by 1.12), on two uprights off the top rail */
  { const BL = w + 0.2, nw = 0.26 * (AT.name[2] - AT.name[0]) / (AT.name[3] - AT.name[1]), a0 = (BL / 2 - 0.75) / BL;
    railing(bx0, zA - 0.1, bx0, zB + 0.1, [0, a0, 1 - a0, 1], [], [BL / 2 - nw / 2 - 0.02, BL / 2 + nw / 2 + 0.02]);
    B(bx0, 0.79, zc, 0.05, 0.27, nw + 0.04, BLACK); face(nw, 0.24, AT.name, Math.PI / 2, bx0 + 0.03, 0.925, zc); parts.backSign = true;
    const py = 1.2, ph = 1.12, pww = 0.84;
    for (const sz of [-1, 1]) B(bx0, 1.12, zc + sz * (pww / 2 + 0.07), 0.08, ph + 0.2, 0.08, IRON);
    B(bx0, py - 0.08, zc, 0.08, 0.08, pww + 0.06, IRON); B(bx0, py + ph, zc, 0.1, 0.08, pww + 0.22, IRON_DK); B(bx0, py, zc, 0.05, ph, pww + 0.06, IRON_DK);      /* (its board is the iron's green: from behind, the back of a sign) */
    face(pww, ph, AT.poster, Math.PI / 2, bx0 + 0.03, py + ph / 2, zc); parts.poster = true; }

  /* a handrail on each wall, a hand's height over the nosings: 5 cm pipe on a bracket every 90 cm; the one toward the
     road stops at the passage */
  const slope = Math.atan2(rise, run);
  for (const [rz, endX] of [[zA + 0.08, foot + 0.05], [zB - 0.08, foot - run]]) {
    const dx = x1 - endX, L = Math.hypot(dx, dx * rise / run), out = rz < zc ? -0.04 : 0.04;
    thin = Math.min(thin, 0.05); tilt(box(S, x1 - dx / 2, 0.9 - (dx / 2) * rise / run, rz, L, 0.05, 0.05, STEEL, NO), slope);
    for (let k = 0; 0.25 + k * 0.9 < dx; k++) B(x1 - 0.25 - k * 0.9, 0.9 - (0.25 + k * 0.9) * rise / run - 0.03, rz + out, 0.05, 0.05, 0.08, STEEL);
    if (rz > zc) { B((endX + x0 + 0.35) / 2, 0.9 - depth, rz, endX - x0 - 0.35, 0.05, 0.05, STEEL); B(x0 + 0.6, 0.87 - depth, rz + out, 0.05, 0.05, 0.08, STEEL); }
  }

  /* the two posts at the mouth, slim: a pedestal with a collar on it, a shaft, a collar where the sign hangs, a cup,
     the globe */
  for (const side of [-1, 1]) {
    const pz = zc + side * (half + 0.1);
    B(gx, 0, pz, 0.24, 0.42, 0.24, IRON); B(gx, 0.42, pz, 0.3, 0.06, 0.3, IRON_DK);
    C(gx, 0.48, pz, 0.05, 2.59, IRON); C(gx, 2.4, pz, 0.08, 0.06, IRON_DK); C(gx, 3.07, pz, 0.11, 0.07, IRON_DK);
    if (!dry) solid(gx, 0, pz, 0.26, 3.3, 0.26, 'metal', hold);
  }
  /* the sign between them, read from either side */
  B(gx, 2.46, zc, 0.09, 0.78, w + 0.2, BLACK);
  const sg = (dry && TEX.sign) || canvasTex(AT.W, AT.H, drawSign); if (!dry) TEX.sign = sg;
  for (const sx of [1, -1]) face(w + 0.12, 0.7, AT.sign, sx * Math.PI / 2, gx + sx * 0.05, 2.85, zc);
  G.add(new THREE.Mesh(mergeGeometries(faces, false), decal(toonMat({ map: sg, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: 0.8 }))));

  /* what is lit, unlit and bright, in one draw: the two globes (whole and green), the lamp over the name, the lamp on the house-side wall */
  const lit = [], paint = (g, color) => { const c = new THREE.Color(color), nn = g.attributes.position.count, a = new Float32Array(nn * 3); for (let i = 0; i < nn; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
  for (const side of [-1, 1]) { const g = new THREE.SphereGeometry(0.22, 10, 7); g.translate(gx, 3.34, zc + side * (half + 0.1)); lit.push(paint(g, 0x46F09A)); }
  { const g = new THREE.BoxGeometry(0.08, 0.1, 1.0); g.translate(x0 + 0.04, -0.56, zc); lit.push(paint(g, 0xFFE9B8)); }
  { const g = new THREE.BoxGeometry(0.7, 0.1, 0.08); g.translate(x0 + 0.75, -0.62, zB - 0.04); lit.push(paint(g, 0xFFE9B8)); }
  G.add(new THREE.Mesh(mergeGeometries(lit, false), psxify(new THREE.MeshBasicMaterial({ vertexColors: true }))));
  /* their glows: green round each globe, warm in the well, and a warm pool on the slabs at the mouth */
  for (const side of [-1, 1]) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(0.35, 0.95, 0.55, 1), color: 0x57E6A0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(1.5); g.position.set(gx, 3.34, zc + side * (half + 0.1)); G.add(g); }
  const warm = softTex(1, 0.84, 0.58, 1);
  { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: warm, color: 0xFFD9A0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(3.4); g.position.set(x0 + 0.8, -0.9, zc); G.add(g); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.0), decal(new THREE.MeshBasicMaterial({ map: warm, color: 0xFFD9A0, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }))); p.rotation.x = -Math.PI / 2; p.position.set(x1 + 1.1, 0.02, zc); G.add(p); }

  parts.thin = thin; SUBWAY.parts = parts;
  const rec = { mouth: [x1, zc], bottom: [x0 + 0.8, -depth, zc], dir: -1, z: zc, yAt: subwayY, way: subwayWay };
  if (dry) return rec;
  /* B at the mouth, from anywhere in front of it */
  INTER.push({ id: 'subway', kind: 'subway', x: x1 + 1.2, y: 1.0, z: zc, r: 2.6, label: 'Take the A home', data: 'home' });
  /* and a walk that is going the stair's way at all, from anywhere in front of it, goes into it (collide.js: the
     opening is 1.7 m of walking room between the posts). SUBWAY.guide.on = false: his walk is his own */
  SUBWAY.guide = guide({ x0: x1 - 0.5, x1: x1 + 3.2, z0: zc - 1.7, z1: zc + 1.7, y: 0, dir: -1, zc, lane: 0.6, pass: 0.8, gate: x1 + 0.6 });
  return rec;
}
