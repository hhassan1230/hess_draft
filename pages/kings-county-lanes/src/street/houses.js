/* ---------- the near side of the block ----------
   Six fronts on the lots either side of the alley, from the kit (kit.js): to the west a brick walk-up with its fire
   escape, the deli under two floors of flats, an Italianate brownstone on the corner behind the subway; to the east a
   Neo-Grec brownstone with its fire escape, the laundromat under its flats, a Renaissance Revival front in lighter
   stone on the corner. Behind each front its mass; on each roof what a Brooklyn roof has (chimneys, a stair bulkhead,
   an antenna, a pigeon coop; the wooden tanks are the towers' now). The wash hangs on two lines a side, from the fire
   escape out across the flats: one high, over their top windows and against the sky, one between their two rows of
   windows; every piece is hung where it is clear of every window.
   What stands under LOW_Y (stoops, yards, doors, shops, parlour floors) is two chunks, one a side: each its own
   merged draw, culled when off screen. Every window is one mesh ('rooms') and all the brick another ('brick'). The
   two chunks and those two meshes are put away while the lens is inside the room (street.js, streetLow); the rest is
   in the street's static draw. */
import * as THREE from 'three';
import { box, cyl, toonMat, canvasTex, hex, PAL, mergeStatic, decal } from '../core/render.js';
import { solid } from '../world/collide.js';
import { ROOM } from '../world/hub.js';
import { KIT, kitBegin, kitEnd, rowhouse, tbox, shade, NOINK, LOW_Y, WALL } from './kit.js';

const Z0 = ROOM.z0, ZF = Z0 - 0.31;                      /* the fronts' wall line, where the old faces hung */
const IRON = 0x1C2430, LINE = 0xD9CDB4, COMMON = 0x5C3832;      /* COMMON: the brick of a brownstone's side walls */
export const HOUSES = {
  lots: [
    { id: 'W1', side: -1, d: 13, w: 4.6, type: 'brick', tone: 0x94463C, esc: true, seed: 31, doorC: 0x25392E, roof: ['chimney'] },
    { id: 'W2', side: -1, d: 17.6, w: 4.8, type: 'flats', tone: 0x6E4B45, shop: 'deli', seed: 57, roof: ['bulkhead'] },
    { id: 'W3', side: -1, d: 22.4, w: 4.6, type: 'italianate', tone: 0x6B4636, seed: 83, doorC: 0x3A2418, roof: ['coop'] },
    { id: 'E1', side: 1, d: 13, w: 4.6, type: 'neogrec', tone: 0x5F4038, esc: true, seed: 19, doorC: 0x1F2F3F, roof: ['chimney'] },
    { id: 'E2', side: 1, d: 17.6, w: 4.8, type: 'flats', tone: 0x55626F, shop: 'wash', seed: 41, floors: [3.0, 3.0], win: [1.85, 1.75], roof: ['antenna'] },
    { id: 'E3', side: 1, d: 22.4, w: 4.6, type: 'renrev', tone: 0xA79A84, seed: 67, doorC: 0x5A2A22, roof: ['bulkhead', 'pole'] },
  ],
  wash: [], roofs: [],
};

/* what shows through a store's window: the deli's shelves and its cat, the laundromat's washers */
function storeTex(kind, lettered) {
  return lettered(canvasTex(160, 96, (x) => {
    if (kind === 'wash') {
      x.fillStyle = '#9FD9D6'; x.fillRect(0, 0, 160, 96); x.fillStyle = '#C9F1EE'; x.fillRect(0, 0, 160, 10);
      for (let i = 0; i < 4; i++) { const wx = 8 + i * 38; x.fillStyle = '#C8CDD2'; x.fillRect(wx, 30, 32, 58); x.fillStyle = '#5B6670'; x.fillRect(wx, 30, 32, 8); x.fillStyle = '#1B2230'; x.beginPath(); x.arc(wx + 16, 62, 11, 0, 6.28); x.fill(); x.fillStyle = '#3B7F8C'; x.beginPath(); x.arc(wx + 16, 62, 8, 0, 6.28); x.fill(); }
      x.fillStyle = '#F2E6CF'; x.fillRect(0, 88, 160, 8);
    } else {
      x.fillStyle = '#F4C66A'; x.fillRect(0, 0, 160, 96); x.fillStyle = '#FFE1A3'; x.fillRect(0, 0, 160, 12);
      const cols = ['#D23B2E', '#2E7DA6', '#F2E6CF', '#3F8F4A', '#E8A33C', '#8A2E3A', '#4FB3BF'];
      for (let r = 0; r < 3; r++) { x.fillStyle = '#6B4A2E'; x.fillRect(6, 30 + r * 20, 100, 3); for (let c = 0; c < 10; c++) { x.fillStyle = cols[(r * 3 + c) % cols.length]; x.fillRect(8 + c * 10, 18 + r * 20, 7, 12); } }
      x.fillStyle = '#5B3A24'; x.fillRect(112, 56, 44, 40); x.fillStyle = '#17120F'; x.fillRect(118, 42, 26, 14); x.fillRect(116, 36, 6, 8); x.fillRect(140, 36, 6, 8);   /* the counter, the cat on it */
      x.fillStyle = '#F2E6CF'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 11px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; x.fillText('ATM', 120, 80); x.fillStyle = '#FF4FA3'; x.fillText('LOTTO', 118, 30);
    }
  }));
}
function signTexS(text, bg, fg, lettered) {
  return lettered(canvasTex(512, 72, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, 512, 72); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = 46; x.font = '800 ' + px + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
    const w = x.measureText(text).width; if (w > 488) { px = Math.floor(px * 488 / w); x.font = '800 ' + px + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; }
    x.fillText(text, 256, 38);
  }));
}

/* a shop's dress on the kit's shell (two cheeks, a roof slab, a lip, built out from the wall): behind the cheeks' line
   the glass with the goods drawn on it, a bulkhead under it, the door beside it; across the front a band with the
   sign on it, the gate rolled up in its box under that, the awning off the band on two arms, its valance; the cellar's
   doors flat in the sidewalk; and what stands outside (the deli's crates, the laundromat's newspaper box and the cat
   on it). Every depth is from F, the shell's front. L, LG: the side's low statics and its live group; S: the street's
   statics, for what is inked */
function dressShop(L, LG, S, rec, lot, o) {
  const C = PAL, sx = lot.side, w = rec.w, F = rec.shop.z, wash = lot.shop === 'wash', trim = wash ? C.tealDk : C.ox, paint = wash ? C.teal : C.red;
  const X = (u) => rec.x0 + sx * u, cx = X(w / 2), wu = (1.6 + w - 0.4) / 2, ww = w - 2.0, du = 0.95;
  box(L, cx, 0, F + 0.55, w - 0.5, 3.05, 0.1, C.ink, NOINK);                                           /* the dark behind it all */
  box(L, X((1.55 + w - 0.25) / 2), 0, F + 0.38, w - 1.8, 0.35, 0.24, C.ink2, NOINK);                   /* the bulkhead under the window */
  const st = storeTex(lot.shop, o.lettered);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, 2.3), toonMat({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: wash ? 0.75 : 0.6 })); pane.position.set(X(wu), 1.55, F + 0.46); pane.rotation.y = Math.PI; LG.add(pane);
  box(L, X(wu), 0.35, F + 0.4, ww + 0.1, 0.08, 0.12, trim, NOINK);                                     /* its sill */
  box(L, X(du), 0, F + 0.47, 1.1, 2.62, 0.06, C.ink, NOINK); box(L, X(du), 0.08, F + 0.415, 0.9, 2.3, 0.05, wash ? C.tealLt : C.honey, NOINK);      /* the door: its frame, the lit glass */
  box(L, X(du), 0.08, F + 0.365, 0.9, 0.8, 0.05, C.ink2, NOINK); box(L, X(du), 1.05, F + 0.365, 0.8, 0.07, 0.05, C.steel, NOINK); box(L, X(du), 0, F + 0.3, 1.1, 0.06, 0.4, C.ink2, NOINK);      /* the kick panel, the bar, the sill */
  box(L, cx, 2.7, F + 0.02, w - 0.1, 0.9, 0.16, trim, NOINK);                                         /* the band across the front */
  const sg = signTexS(wash ? 'BUBBLES · WASH · DRY · FOLD · 24 HRS' : 'GRAND DELI & GROCERY · ATM · LOTTO', wash ? hex(C.tealDk) : hex(C.ox), hex(C.paper), o.lettered);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 0.5), decal(toonMat({ map: sg, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: 0.55 }))); sign.position.set(cx, 3.27, F - 0.08); sign.rotation.y = Math.PI; LG.add(sign);
  box(L, cx, 2.46, F + 0.18, w - 0.6, 0.24, 0.24, C.steel, NOINK);                                    /* the gate's box, the gate rolled up in it */
  tbox(L, cx, 2.75, F - 0.66, w - 0.3, 0.1, 1.24, paint, { rx: -0.22 });                                /* the awning */
  box(L, cx, 2.33, F - 1.24, w - 0.3, 0.36, 0.06, paint, NOINK); box(L, cx, 2.38, F - 1.285, w - 0.4, 0.1, 0.05, C.paper2, NOINK);
  for (const u of [0.2, w - 0.2]) box(L, X(u), 2.36, F - 0.63, 0.05, 0.05, 1.16, C.steel, NOINK);       /* its arms */
  for (const [u, c] of [[1.89, 0x4E5660], [2.51, C.steel]]) box(L, X(u), 0, F - 0.6, 0.6, 0.05, 1.0, c, NOINK);       /* the cellar's doors */
  if (wash) { const bx = X(w - 0.9), bz = F - 0.4; box(S, bx, 0, bz, 0.6, 1.0, 0.5, C.steel); box(S, bx, 0.5, bz - 0.275, 0.46, 0.4, 0.05, C.glass, NOINK); solid(bx, 0, bz, 0.6, 1.0, 0.5, 'metal'); o.cat(S, bx, 1.0, bz, -1); }      /* the newspaper box, the cat on it */
  else {                                                                                               /* crates of fruit out front */
    for (let k = 0; k < 3; k++) { box(S, X(w - 0.7 - k * 0.5), 0, F - 0.4, 0.46, 0.34, 0.5, k === 1 ? C.forest : C.maple); box(S, X(w - 0.7 - k * 0.5), 0.34, F - 0.4, 0.4, 0.12, 0.44, k === 1 ? C.honey : k === 0 ? C.red : C.ember, NOINK); }
    box(S, X(w - 1.2), 0.34, F - 0.4, 0.46, 0.3, 0.5, C.maple); solid(X(w - 1.2), 0, F - 0.4, 1.5, 0.64, 0.5, 'wood');
  }
}

/* a fire escape: a landing with a grate and rails at each of ys, a stair between each pair, a drop ladder from the
   lowest. grp(top) says which statics a part whose top is there goes to */
function fireEscape(grp, x0, x1, z, ys, sx) {
  const w = x1 - x0, cx = (x0 + x1) / 2, D = 0.95, zo = z - D, C = PAL;
  ys.forEach((y, i) => {
    const S = grp(y + 1.0);
    box(S, cx, y, z - D / 2, w, 0.07, D, C.steel, NOINK);
    for (let k = 1; k < 4; k++) box(S, cx, y + 0.07, z - D * k / 4, w, 0.05, 0.06, C.ink2, NOINK);
    const posts = Math.round(w / 0.7);
    for (let k = 0; k <= posts; k++) cyl(S, x0 + w * k / posts, y, zo, 0.03, 1.0, C.steel, NOINK);
    for (const ex of [x0, x1]) { cyl(S, ex, y, z - D / 2, 0.03, 1.0, C.steel, NOINK); box(S, ex, y + 0.95, z - D / 2, 0.05, 0.05, D, C.steel, NOINK); box(S, ex, y + 0.5, z - D / 2, 0.05, 0.05, D, C.steel, NOINK); }
    box(S, cx, y + 0.95, zo, w + 0.04, 0.05, 0.05, C.steel, NOINK); box(S, cx, y + 0.5, zo, w + 0.04, 0.05, 0.05, C.steel, NOINK);
    for (const ex of [x0 + 0.3, x1 - 0.3]) box(S, ex, y - 0.5, z - 0.04, 0.07, 0.5, 0.07, C.steel, NOINK);         /* the brackets into the wall */
    if (i < ys.length - 1) {
      const y1 = ys[i + 1], n = 8, dir = (i % 2 ? -1 : 1) * sx, span = w - 0.5, run = span / n, sx0 = cx - dir * span / 2, U = grp(y1 + 1.0);
      for (let k = 1; k <= n; k++) box(U, sx0 + dir * run * (k - 0.5), y + (y1 - y) * k / (n + 1), z - D * 0.28, run * 0.95, 0.05, D * 0.46, C.steel, NOINK);
      const len = Math.hypot(span, y1 - y), rz = Math.atan2(y1 - y, dir * span);
      for (const hy of [0.9, 0.2]) tbox(U, cx, (y + y1) / 2 + hy, z - D * 0.06, len, 0.05, 0.05, C.steel, { rz });
    }
  });
  const lx = cx + sx * 0.12, y0 = ys[0], L = grp(y0);                      /* the drop ladder, half down */
  for (const ex of [lx - 0.2, lx + 0.2]) cyl(L, ex, y0 - 1.9, zo + 0.05, 0.03, 1.95, C.steel, NOINK);
  for (let k = 0; k < 6; k++) box(L, lx, y0 - 1.75 + k * 0.32, zo + 0.05, 0.4, 0.05, 0.05, C.steel, NOINK);
}

/* the wash, hung from its top edge (the group sits on the line); every piece is a few thin boxes. hw: half its width
   along the line; L: how far it hangs. `birds` is a place kept clear, for the pigeons */
const WASH = {
  tee: { hw: 0.54, L: 0.78, make(g, c) { box(g, 0, -0.78, 0, 0.64, 0.78, 0.05, c, NOINK); box(g, -0.42, -0.3, 0, 0.24, 0.28, 0.05, c, NOINK); box(g, 0.42, -0.3, 0, 0.24, 0.28, 0.05, c, NOINK); } },
  jersey: { hw: 0.57, L: 0.82, make(g, c, c2) { box(g, 0, -0.82, 0, 0.7, 0.82, 0.05, c, NOINK); box(g, -0.45, -0.28, 0, 0.24, 0.26, 0.05, c2, NOINK); box(g, 0.45, -0.28, 0, 0.24, 0.26, 0.05, c2, NOINK); box(g, 0, -0.56, -0.05, 0.3, 0.34, 0.05, c2, NOINK); } },
  jeans: { hw: 0.25, L: 1.12, make(g, c) { box(g, 0, -0.14, 0, 0.5, 0.14, 0.05, c, NOINK); for (const x of [-0.13, 0.13]) box(g, x, -1.12, 0, 0.2, 0.98, 0.05, c, NOINK); } },
  sheet: { hw: 0.95, L: 1.35, make(g, c, c2) { box(g, 0, -1.35, 0, 1.9, 1.35, 0.05, c, NOINK); if (c2 != null) box(g, 0, -0.78, -0.05, 1.9, 0.16, 0.05, c2, NOINK); } },
  towel: { hw: 0.31, L: 1.05, make(g, c, c2) { box(g, 0, -1.05, 0, 0.62, 1.05, 0.05, c, NOINK); box(g, 0, -0.26, -0.05, 0.62, 0.07, 0.05, c2, NOINK); box(g, 0, -0.92, -0.05, 0.62, 0.07, 0.05, c2, NOINK); } },
  dress: { hw: 0.39, L: 1.25, make(g, c) { box(g, 0, -0.55, 0, 0.44, 0.55, 0.05, c, NOINK); box(g, 0, -1.25, 0, 0.78, 0.7, 0.05, c, NOINK); } },
  socks: { hw: 0.15, L: 0.36, make(g, c) { box(g, -0.09, -0.36, 0, 0.11, 0.36, 0.05, c, NOINK); box(g, 0.09, -0.36, 0, 0.11, 0.36, 0.05, c, NOINK); } },
  birds: { hw: 0.3, L: 0 },
};
/* a line from a to b with a sag. Its pieces go up in the order given, each at the first place along the line where it
   is clear of every window on the fronts (seen square on) and of the piece before it; what finds no place is left in
   the basket. With `swings`, the first sheet is its own group, for the wind (o.swing) */
function clothesline(G, S, a, b, sag, list, seed, wins, o, swings) {
  const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), N = 12;
  const pt = (u) => new THREE.Vector3(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u - sag * 4 * u * (1 - u), A.z + (B.z - A.z) * u);
  const X = new THREE.Vector3(1, 0, 0), d = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const p0 = pt(i / N), p1 = pt((i + 1) / N); d.subVectors(p1, p0); const len = d.length(); tbox(S, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 0.025, (p0.z + p1.z) / 2, len * 1.03, 0.05, 0.05, LINE, { q: new THREE.Quaternion().setFromUnitVectors(X, d.normalize()) }); }      /* (a tilted box turns about the middle of its foot) */
  let sd = seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const span = Math.abs(B.x - A.x), clear = (x, y, hw, L) => !wins.some((w) => x - hw < w.x1 && x + hw > w.x0 && y - L < w.y1 && y > w.y0);
  const hung = []; let edge = 0.2;                                               /* edge: how far along (m) the last piece reaches */
  for (const it of list) {
    const K = WASH[it.kind];
    for (let m = Math.max(0.3, edge + 0.1 + K.hw); m + K.hw <= span - 0.2; m += 0.05) {
      const p = pt(m / span); if (K.L && !clear(p.x, p.y, K.hw + 0.02, K.L + 0.02)) continue;
      hung.push({ it, K, p }); edge = m + K.hw; break;
    }
  }
  const live = swings ? hung.find((h) => h.it.kind === 'sheet') : null;
  for (const h of hung) {
    if (h.it.kind === 'birds') { for (const k of [-0.14, 0.13]) o.pigeon(S, new THREE.Vector3(h.p.x + k, h.p.y, h.p.z), k < 0 ? 1 : -1); continue; }
    const g = new THREE.Group(), isLive = h === live; g.position.copy(h.p); (isLive ? G : S).add(g);
    g.rotation.set((rnd() - 0.5) * 0.22, (rnd() - 0.5) * 0.3, 0);
    h.K.make(g, h.it.c, h.it.c2);
    for (const px of [-h.K.hw * 0.7, h.K.hw * 0.7]) box(g, px, -0.04, 0, 0.05, 0.1, 0.06, PAL.honey, NOINK);       /* the pins */
    if (isLive) { g.userData.ph = rnd() * 6.28; g.userData.rx = g.rotation.x; g.traverse((m) => { if (m.isMesh) m.userData.st = false; }); o.swing(g); }
    HOUSES.wash.push({ x0: h.p.x - h.K.hw, x1: h.p.x + h.K.hw, y0: h.p.y - h.K.L, y1: h.p.y, live: isLive, kind: h.it.kind });
  }
}

/* what a roof carries: the party walls' chimneys at the back, and its own */
function roof(S, rec, lot, o) {
  const C = PAL, cx = (rec.x0 + rec.x1) / 2, sx = lot.side, H = rec.H - 0.2, zb = Z0 + 2.4;
  for (const ex of [rec.x0 + sx * 0.5, rec.x1 - sx * 0.5]) { box(S, ex, H, Z0 + 4.6, 0.7, 1.0, 0.5, COMMON, NOINK); box(S, ex, H + 1.0, Z0 + 4.6, 0.8, 0.1, 0.6, C.ink2, NOINK); }
  for (const kind of lot.roof) {
    HOUSES.roofs.push(kind);
    if (kind === 'chimney') { const x = cx + sx * 1.3; box(S, x, H, zb, 0.8, 1.4, 0.8, 0x6A3A32, NOINK); box(S, x, H + 1.4, zb, 0.92, 0.12, 0.92, C.ink2, NOINK); for (const k of [-0.2, 0.2]) cyl(S, x + k, H + 1.52, zb, 0.11, 0.34, 0x8A4A3A, NOINK); }
    if (kind === 'bulkhead') { const x = cx - sx * 0.6; box(S, x, H, zb + 0.6, 1.6, 2.1, 2.2, 0x4A4F58, NOINK); box(S, x, H + 2.1, zb + 0.6, 1.8, 0.1, 2.4, C.ink2, NOINK); box(S, x, H + 0.1, zb - 0.525, 0.8, 1.8, 0.05, C.ox, NOINK); }      /* the stair's, its door to the street side */
    if (kind === 'antenna') { const x = cx - sx * 1.2; cyl(S, x, H, Z0 + 1.5, 0.035, 2.8, C.steel, NOINK); for (let k = 0; k < 3; k++) box(S, x, H + 1.6 + k * 0.45, Z0 + 1.5, 1.4 - k * 0.3, 0.05, 0.05, C.steel, NOINK); }
    if (kind === 'pole') { cyl(S, cx, H, Z0 + 0.6, 0.04, 2.4, IRON, NOINK); box(S, cx, H + 2.35, Z0 + 0.6, 0.7, 0.05, 0.05, IRON, NOINK); }      /* a laundry pole */
    if (kind === 'coop') {          /* a pigeon coop: slatted, a flat roof, the birds on it, a pole with a rag to call them in */
      const px = cx + sx * 0.4, pz = Z0 + 1.9; box(S, px, H, pz, 2.2, 1.3, 1.5, 0x5A4632, NOINK); box(S, px, H + 1.3, pz, 2.4, 0.1, 1.7, C.ink2, NOINK);
      for (let k = -3; k <= 3; k++) box(S, px + k * 0.3, H + 0.15, pz - 0.775, 0.1, 1.0, 0.05, 0x7A6244, NOINK);
      cyl(S, px - sx * 1.5, H, pz, 0.035, 3.0, C.steel, NOINK); box(S, px - sx * 1.5 + 0.2, H + 2.6, pz, 0.4, 0.3, 0.05, C.paper, NOINK);
      for (const k of [-0.5, 0.1, 0.6]) o.pigeon(S, new THREE.Vector3(px + k, H + 1.4, pz - 0.5), k > 0 ? 1 : -1);
    }
  }
}

/* G: the street's live group; S: its statics. o is the street's own: pigeon(S, p, dir), cat(S, x, y, z, dir),
   lettered(tex) (a canvas to draw again when the signs' face arrives), swing(group) (a sheet for the wind).
   Returns the two low groups (west, then east), the windows' mesh and the brick's, and the fronts' records */
export function buildNearSide(G, S, o) {
  HOUSES.wash.length = 0; HOUSES.roofs.length = 0;
  const base = kitBegin(G, S, {}), low = [], recs = {}, C = PAL;
  for (const side of [-1, 1]) {
    const LG = new THREE.Group(); LG.name = side < 0 ? 'low west' : 'low east'; G.add(LG);
    const L = new THREE.Group(); LG.add(L);
    const ctx = Object.assign({}, base, { low: L }), grp = (top) => (top <= LOW_Y + 1e-6 ? L : S);
    HOUSES.lots.filter((l) => l.side === side).forEach((lot, hi) => {
      const rec = rowhouse(ctx, { id: lot.id, type: lot.type, x0: side * lot.d, w: lot.w, sx: side, z: ZF, tone: lot.tone, seed: lot.seed, doorC: lot.doorC, floors: lot.floors, win: lot.win });
      recs[lot.id] = rec;
      const cx = (rec.x0 + rec.x1) / 2, depth = 6.26 + hi * 0.6, stone = !(lot.type === 'brick' || lot.type === 'flats');
      box(S, cx, 0, ZF + WALL + depth / 2, lot.w, rec.H - 0.2, depth, stone ? COMMON : shade(lot.tone, 0.78), NOINK);      /* the mass behind the front: its side walls, its roof */
      solid(cx, 0, Z0 + 3, lot.w, 6, 6.6, 'wall', { noCam: true });
      roof(S, rec, lot, o);
      if (lot.shop) dressShop(L, LG, S, rec, lot, o);
      if (lot.esc) fireEscape(grp, Math.min(rec.x0, rec.x1) + 0.55, Math.max(rec.x0, rec.x1) - 0.55, ZF, rec.escY, side);
    });
    low.push(LG);
  }
  /* the wash: two lines a side, from the far end of the fire escape out across the flats. The high one hangs where a
     sheet clears the flats' top windows; the low one just under those windows' sills */
  const wins = KIT.fronts.flatMap((r) => r.windows.map((w) => ({ x0: w.x - w.w / 2 - 0.06, x1: w.x + w.w / 2 + 0.06, y0: w.y - 0.06, y1: w.y + w.h + 0.06 })));
  const white = C.white, pa = C.paper;
  const LISTS = {
    '-1': [[{ kind: 'tee', c: white }, { kind: 'birds' }, { kind: 'sheet', c: white, c2: C.tealLt }, { kind: 'jeans', c: C.denim }, { kind: 'towel', c: C.honey, c2: C.red }, { kind: 'socks', c: white }],
           [{ kind: 'tee', c: C.olive }, { kind: 'socks', c: C.honey }, { kind: 'jersey', c: C.ember, c2: white }, { kind: 'tee', c: C.pink }, { kind: 'socks', c: white }, { kind: 'tee', c: pa }]],
    '1': [[{ kind: 'jersey', c: C.denim, c2: C.honey }, { kind: 'sheet', c: white, c2: C.ember }, { kind: 'birds' }, { kind: 'towel', c: C.pink, c2: white }, { kind: 'jeans', c: C.denim }, { kind: 'socks', c: white }],
          [{ kind: 'tee', c: C.red }, { kind: 'socks', c: C.paper2 }, { kind: 'jersey', c: C.plum, c2: C.pink }, { kind: 'tee', c: C.honey }, { kind: 'socks', c: white }, { kind: 'tee', c: C.mint }]],
  };
  for (const side of [-1, 1]) {
    const esc = recs[side < 0 ? 'W1' : 'E1'], shop = recs[side < 0 ? 'W2' : 'E2'], corner = recs[side < 0 ? 'W3' : 'E3'], zo = ZF - 0.95, zh = ZF - 1.2;
    const e1 = side * (13 + 4.6 - 0.55), far = side * (17.6 + 4.8 - 0.14), near = side * (22.4 + 0.13);                /* the escape's far end; the flats' far pier; the corner house's near one */
    const top = shop.floors[1], hiY = Math.min(top.winY + top.winH + 0.06 + WASH.sheet.L + 0.2, corner.H - 0.3), loY = top.winY - 0.12;
    clothesline(G, S, [e1, hiY, zo], [near, hiY + 0.05, zh], 0.14, LISTS[side][0], side < 0 ? 7 : 13, wins, o, true);
    clothesline(G, S, [e1, loY - 0.03, zo], [far, loY, zh], 0.1, LISTS[side][1], side < 0 ? 11 : 17, wins, o, false);
    /* what they hang from: at the escape a pole up off each landing's rail; at the far ends a bracket out from the wall with a pulley on it */
    for (const [i, y] of [[1, hiY], [0, loY - 0.03]]) { const y0 = esc.escY[i] + 0.95; if (y + 0.05 - y0 > 0.05) cyl(S, e1, y0, zo, 0.03, y + 0.05 - y0, C.steel, NOINK); }
    for (const [hx, hy] of [[near, hiY + 0.05], [far, loY]]) { box(S, hx, hy - 0.03, ZF - 0.6, 0.07, 0.07, 1.25, IRON, NOINK); cyl(S, hx, hy - 0.1, zh, 0.09, 0.1, IRON, NOINK); }
  }
  const near = kitEnd(base);                                               /* every window, all the brick: two meshes */
  /* each side's low parts: one merged draw, with a sphere round it so that it is culled when off screen */
  for (const LG of low) mergeStatic(LG.children[0]).traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingSphere(); m.frustumCulled = true; } });
  return { low, near, fronts: KIT.fronts };
}
