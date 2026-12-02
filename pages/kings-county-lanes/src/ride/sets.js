/* ---------- the ride's sets ----------
   The A from Far Rockaway to Broadway Junction, as dioramas: the terminal platform at Mott Av (and the one under the
   Junction), the inside of a car, four strips of world that slide past its windows (the peninsula, the trestle over the
   bay, the el over Liberty Ave, the tunnel), and the train itself. Everything is unit boxes in the game's palette; every
   set is built at the origin and merged into one static draw (and one ink) before the ride parks it where it needs it.
   The people on the platforms come from people.js: most are statues merged with the set, a few move. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, mat, toonMat, canvasTex, hex, PAL, softTex, UNIT, ink, mergeStatic, decal, psxify } from '../core/render.js';
import { figure, look, freeze, PROPS } from './people.js';
import { L, SK, HC, CL } from '../world/castbody.js';

const NOINK = { ink: false };
const TILE = 0x8FA6B2, TILE2 = 0x6E8692, STEEL = PAL.steel, IRON = 0x1C2430, SILVER = 0xA9B0B8, SILVER2 = 0x7D858E, MTA_BLUE = 0x0039A6;
const FONT = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
/* a box that can tilt (a handrail, a brace) */
function tbox(parent, x, y, z, w, h, d, color, o) {
  o = Object.assign({}, o || {}); const want = o.ink !== false; o.ink = false;
  const m = box(parent, x, y, z, w, h, d, color, o);
  if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry;
  if (want) { const k = ink(m, false, o.inkT, o.inkForce); if (k) k.userData.st = m.userData.st; }
  return m;
}
function ico(parent, x, y, z, s, color, o) {
  o = o || {}; const m = new THREE.Mesh(UNIT.ico, mat(color)); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.userData.st = o.st !== false; m.userData.color = color; parent.add(m);
  if (o.ink !== false) { const k = ink(m, false, o.inkT); if (k) k.userData.st = m.userData.st; }
  return m;
}
/* a plane with a canvas on it, facing +z unless turned; emissive when lit */
function sign(parent, tex, x, y, z, w, h, o) {
  o = o || {};
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat(o.lit ? { map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: o.lit } : { map: tex, color: 0xffffff }));
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; parent.add(m); return m;
}
function textTex(lines, W, H, bg, fg, size, opts) {
  opts = opts || {};
  return canvasTex(W, H, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    if (opts.band) { x.fillStyle = opts.band; x.fillRect(0, 0, W, Math.round(H * 0.12)); x.fillRect(0, H - Math.round(H * 0.12), W, Math.round(H * 0.12)); }
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    const n = lines.length; lines.forEach((t, i) => { let px = size; x.font = '800 ' + px + 'px ' + FONT; const w = x.measureText(t).width; if (w > W - 16) { px = Math.floor(px * (W - 16) / w); x.font = '800 ' + px + 'px ' + FONT; } x.fillText(t, W / 2, H * (i + 0.5) / n + (opts.dy || 0)); });
  });
}
/* the A in its blue bullet */
function bulletTex(letter, col) {
  return canvasTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.fillStyle = col || hex(MTA_BLUE); x.beginPath(); x.arc(32, 32, 30, 0, 6.28); x.fill(); x.fillStyle = '#fff'; x.font = '900 44px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter || 'A', 32, 35); });
}
/* subway tile: a wall of white tile with a dark band of mosaic and the station's name in it */
function tileTex(name, W, H, lit) {
  return canvasTex(W, H, (x) => {
    x.fillStyle = lit ? '#DDE4E6' : '#B8C4C9'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,.18)'; for (let r = 0; r * 10 < H; r++) { x.fillRect(0, r * 10, W, 1); for (let c = 0; c * 20 < W; c++) x.fillRect(c * 20 + (r % 2) * 10, r * 10, 1, 10); }
    const by = Math.round(H * 0.36), bh = Math.round(H * 0.26);
    x.fillStyle = hex(PAL.ink); x.fillRect(0, by, W, bh); x.fillStyle = hex(PAL.ox); x.fillRect(0, by, W, 4); x.fillRect(0, by + bh - 4, W, 4);
    x.fillStyle = '#F2E6CF'; x.font = '800 ' + Math.round(bh * 0.62) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    const rep = Math.max(1, Math.round(W / 520)); for (let i = 0; i < rep; i++) x.fillText(name, W * (i + 0.5) / rep, by + bh / 2 + 2);
  });
}
/* Place of Sands' signs as its signPanel paints them: an MTA sign black with white Helvetica, the bullet first and an
   arrow last; the countdown in amber dots; the stone lettering on its station house */
const HELV = '"Helvetica Neue",Helvetica,Arial,sans-serif';
function mtaTex(lines, W, H, o) {
  o = o || {};
  return canvasTex(W, H, (x) => {
    x.fillStyle = '#0B0B0C'; x.fillRect(0, 0, W, H);
    const n = lines.length; let lx = H * 0.2, rx = W - H * 0.2;
    if (o.bullet) {
      const r = H * 0.3; x.fillStyle = '#0039A6'; x.beginPath(); x.arc(lx + r, H / 2, r, 0, 6.283); x.fill();
      x.fillStyle = '#fff'; x.font = '700 ' + Math.round(r * 1.45) + 'px ' + HELV; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.bullet, lx + r, H / 2 + r * 0.1);
      lx += r * 2 + H * 0.18;
    }
    if (o.arrow) {
      const s = H * 0.62, ax = rx - s * 0.3, d = o.arrow === 'down' ? 1 : -1, cy = H / 2, y0 = cy - 0.42 * s * d, y1 = cy + 0.12 * s * d;
      x.fillStyle = '#fff'; x.fillRect(ax - s * 0.07, Math.min(y0, y1), s * 0.14, Math.abs(y1 - y0));
      x.beginPath(); x.moveTo(ax - s * 0.3, cy + 0.06 * s * d); x.lineTo(ax + s * 0.3, cy + 0.06 * s * d); x.lineTo(ax, cy + 0.48 * s * d); x.closePath(); x.fill();
      rx = ax - s * 0.55;
    }
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle';
    lines.forEach((t, i) => {
      let px = Math.round(H * (n > 1 ? 0.36 : 0.5)); x.font = '700 ' + px + 'px ' + HELV;
      const w = x.measureText(t).width; if (w > rx - lx) { px = Math.floor(px * (rx - lx) / w); x.font = '700 ' + px + 'px ' + HELV; }
      x.fillText(t, lx, H * (i + 0.5) / n + H * 0.03);
    });
  });
}
function ledTex(dest, mins) {
  const W = 512, H = 110;
  return canvasTex(W, H, (x) => {
    x.fillStyle = '#0B0B0C'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0039A6'; x.beginPath(); x.arc(54, H / 2, 32, 0, 6.283); x.fill();
    x.fillStyle = '#fff'; x.font = '700 44px ' + HELV; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 54, H / 2 + 3);
    x.fillStyle = '#FFB23E'; x.font = '800 56px ' + FONT; x.textAlign = 'left'; x.fillText(dest, 106, H / 2 + 4); x.textAlign = 'right'; x.fillText(mins, W - 16, H / 2 + 4);
    x.fillStyle = 'rgba(11,11,12,0.62)'; for (let i = 0; i < H; i += 6) x.fillRect(96, i, W - 96, 2); for (let i = 96; i < W; i += 6) x.fillRect(i, 0, 2, H);
  });
}
function stoneTex(t, W, H) {
  return canvasTex(W, H, (x) => {
    x.fillStyle = '#C9C3B4'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#7A756C'; x.lineWidth = Math.max(2, H * 0.06); x.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    x.fillStyle = '#2B2A28'; x.font = '800 ' + Math.round(H * 0.66) + 'px ' + HELV; x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = Math.round(H * 0.05) + 'px';
    x.fillText(t.toUpperCase(), W / 2, H / 2 + 2);
  });
}

/* ---- the train: one car, 18 m, nose toward +x ----
   Built around (cx, 0, cz): the floor at y 0 (level with a platform), the body to 3.3, the trucks under it. `near` is
   the side (+1: the +z face) with the doors that work: those two leaves stay live so the beat can close them. Every
   other door is painted shut. Lit windows at night, blue glass by day. */
export function trainCar(parent, cx, cz, o) {
  o = o || {}; const st = o.st !== false, L = 18, W = 3.0, H = 3.3, C = PAL, win = o.night ? C.honey : 0x5E8FA8, glow = o.night ? { emissive: C.honey, ei: 0.75 } : { emissive: 0x5E8FA8, ei: 0.25 };
  const B = (dx, y, dz, w, h, d, col, oo) => box(parent, cx + dx, y, cz + dz, w, h, d, col, Object.assign({ st }, oo || {}));
  /* the body, in bands with the blue stripe and the band above the windows among them, flush: laid over it 1 cm proud,
     the stripe traded places with the body under the snap and went off down the whole train for a frame at a time. The
     whole body's ink hull stays, the body's own box goes */
  { const b = B(0, -0.45, 0, L, H + 0.45, W, SILVER); b.parent.remove(b); }
  B(0, -0.45, 0, L, 1.5, W, SILVER, NOINK); B(0, 1.05, 0, L, 0.28, W, MTA_BLUE, NOINK); B(0, 1.33, 0, L, 1.52, W, SILVER, NOINK);
  B(0, 2.85, 0, L, 0.22, W, SILVER2, NOINK); B(0, 3.07, 0, L, H - 3.07, W, SILVER, NOINK);
  B(0, H - 0.15, 0, L - 0.4, 0.3, W - 0.5, SILVER2, NOINK); B(-3, H + 0.1, 0, 2.2, 0.42, 1.6, SILVER2, NOINK); B(4, H + 0.1, 0, 2.2, 0.42, 1.6, SILVER2, NOINK);   /* the roof, two AC units */
  for (const s of [-1, 1]) {
    /* the windows between the doors: four bays a side */
    for (const wx of [-7.3, -4.9, -2.6, 2.6, 4.9, 7.3]) B(wx, 1.35, s * (W / 2 + 0.01), 1.6, 1.15, 0.03, win, Object.assign({ ink: false }, glow));
    /* three door sets a side; the near side's middle set (or the one at o.liveDx) is live when asked (a leaf is a group: the
       panel and its glass) */
    for (const dx of [-6.1, 0, 6.1]) {
      const live = !!o.live && s === (o.near || 1) && dx === (o.liveDx || 0);
      for (const lf of [-1, 1]) {
        if (live) {
          const g = new THREE.Group(); g.position.set(cx + dx + lf * 0.42, 0, cz + s * (W / 2 + 0.02)); parent.add(g);
          box(g, 0, 0, 0, 0.82, 2.25, 0.05, SILVER2, { st: false, ink: false }); box(g, 0, 1.0, s * 0.03, 0.5, 1.0, 0.02, win, Object.assign({ st: false, ink: false }, glow));
          g.userData.lf = lf; g.userData.x0 = cx + dx + lf * 0.42; (o.doors = o.doors || []).push(g);
        } else {
          B(dx + lf * 0.42, 0, s * (W / 2 + 0.02), 0.82, 2.25, 0.05, SILVER2, NOINK); B(dx + lf * 0.42, 1.0, s * (W / 2 + 0.05), 0.5, 1.0, 0.02, win, Object.assign({ ink: false }, glow));
        }
      }
      B(dx, 2.25, s * (W / 2 + 0.02), 1.72, 0.1, 0.06, IRON, NOINK);
    }
  }
  /* the trucks and wheels */
  for (const dx of [-6, 6]) { B(dx, -1.05, 0, 2.6, 0.6, 2.2, IRON, NOINK); for (const dz of [-0.95, 0.95]) for (const wx of [-0.85, 0.85]) { const w = cyl(parent, cx + dx + wx, -1.3, cz + dz, 0.42, 0.18, IRON, { st, ink: false }); w.rotation.x = Math.PI / 2; } }
  /* the cab end: a front window, the bullet, the headlights, the destination sign */
  if (o.cab) {
    const dir = o.cab, fx = cx + dir * L / 2;
    box(parent, fx + dir * 0.02, 1.35, cz + 0.6, 0.03, 1.1, 1.0, win, Object.assign({ st, ink: false }, glow)); box(parent, fx + dir * 0.02, 1.35, cz - 0.6, 0.03, 1.1, 1.0, win, Object.assign({ st, ink: false }, glow));
    const b = sign(parent, bulletTex('A'), fx + dir * 0.04, 2.75, cz, 0.7, 0.7, { lit: 0.9, ry: dir > 0 ? Math.PI / 2 : -Math.PI / 2 }); b.material.transparent = true;
    for (const dz of [-1.1, 1.1]) box(parent, fx + dir * 0.03, 0.55, cz + dz, 0.03, 0.22, 0.3, C.lamp, { st, ink: false, emissive: C.lamp, ei: o.night ? 1.4 : 0.5 });
  }
  /* the side destination sign over the near side's middle door */
  const near = o.near || 1;
  sign(parent, textTex(['A · ' + (o.dest || 'FAR ROCKAWAY')], 256, 48, hex(PAL.ink), hex(PAL.honey), 30), cx, 2.68, cz + near * (W / 2 + 0.06), 1.6, 0.28, { lit: 0.9, ry: near > 0 ? 0 : Math.PI });
  return o;
}
/* a whole train of n cars on a track along x: the cars at cx - (n-1)*18.4/2 ... , the one with the live doors in the
   middle (or o.mid; its doors at o.liveDx) */
export function train(parent, cx, cz, n, o) {
  const G = new THREE.Group(); parent.add(G); const out = { group: G, doors: [], cars: n };
  for (let i = 0; i < n; i++) {
    const x = cx + (i - (n - 1) / 2) * 18.4, mid = i === (o.mid != null ? o.mid : Math.floor(n / 2));
    const car = trainCar(G, x, cz, { near: o.near || 1, night: o.night, dest: o.dest, cab: i === n - 1 ? 1 : i === 0 ? -1 : 0, st: true, live: mid, liveDx: o.liveDx });
    if (mid && car.doors) out.doors = car.doors;
  }
  mergeStatic(G);
  return out;
}
/* the doors: k 0 open .. 1 shut; the two leaves slide to meet at the middle (each as far as it says: Place of Sands' are
   narrower than ours) */
export function doorsSet(tr, k) { for (const l of tr.doors) l.position.x = l.userData.x0 + l.userData.lf * (1 - k) * (l.userData.sl || 0.86); }

/* ---- Place of Sands' A train (its buildTrain): two R-type cars at the bumper, at its people's scale ----
   The train that stands at its Mott Av, as it builds it: a long grey body on trucks, an arched roof with three vents,
   the blue belt with a tag on each car (SANDS, and JR), paired doors with their windows, the window posts, the A lit in
   its box on each end with FAR ROCKAWAY beside it, headlights and markers, grab irons, the anticlimber and the coupler,
   the wheels on its rails; its glass unlit, a dark blue; the googly eyes it gave the train, on the west end. Its
   numbers are its own, taken to ours by X, Y, Z (as buildMott's) so it stands where theirs stands: its east end by the
   bumper, on the deck. It builds in a group that moves along the line (the ride pulls it out and brings it in).
   One thing theirs never did: open a door. The live set (o.live: [car, door], 1 and 0 is the JR car's middle one) is
   a dark doorway on the platform's side with two leaves of their size in front of it, each with its window, that slide
   apart over the pillars and back to the gap theirs shows; on the far side that set is a skin, as theirs looks. */
const POS_TRAIN = { cars: [21.3, 4.3], L: 16.4, W: 3.0 };
const TC = { body: 0xC9CBC6, roof: 0xB6B9B4, belt: 0x2E5FA6, dark: 0x24282D, sill: 0x3A3E43, truck: 0x33373B, wheel: 0x5C6065,
  steel: 0x9EA3A8, red: 0xD8352B, white: 0xF4F1E8, glass: 0x1C2530 };
let ARCH = null, GLASS = null;
/* a unit half-cylinder: x its length, y its height (0..1), z its half-width (-1..1) */
function archGeo() {
  if (!ARCH) { ARCH = new THREE.CylinderGeometry(1, 1, 1, 9, 1, false, -Math.PI / 2, Math.PI); ARCH.rotateX(-Math.PI / 2); ARCH.rotateY(Math.PI / 2); }
  return ARCH;
}
/* a tag for the belt: chunky letters, a thick outline, one drip */
function tagTex(word, fill, line) {
  return canvasTex(256, 96, (x) => {
    x.clearRect(0, 0, 256, 96); x.translate(128, 50); x.rotate(-0.05);
    x.font = '900 60px Impact, "Arial Black", "Alfa Slab One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = line; x.strokeText(word, 0, 0);
    x.lineWidth = 7; x.strokeStyle = '#F6EFE2'; x.strokeText(word, 0, 0);
    x.fillStyle = fill; x.fillText(word, 0, 0);
    x.fillStyle = line; x.fillRect(-52, 18, 6, 22); x.fillRect(38, 20, 5, 16);
  });
}
/* its signs are unlit, as its signPanel makes them */
const flat = (tex, o) => decal(psxify(new THREE.MeshBasicMaterial(Object.assign({ map: tex }, o || {}))));
export function posTrain(parent, o) {
  o = o || {};
  const G = new THREE.Group(); parent.add(G);
  const u = (v) => v * 0.9, X = (x) => (x + 4) * 0.9, Y = (y) => (y - 7.4) * 0.9, Z = (z) => 6.3 + (z - 44.6) * 0.9;
  const P = POS_TRAIN, TY = 7.4, z = 44.6, L = P.L, W = P.W, BY = TY + 0.5, BH = 2.3, AH = 0.42, nc = P.cars.length, live = o.live || [1, 0];
  const out = { group: G, doors: [], cars: nc, door: X(P.cars[live[0]] + live[1] * 5.3) }, glass = [];
  if (!GLASS) GLASS = psxify(new THREE.MeshBasicMaterial({ color: TC.glass }));
  /* its T.add (the base at y; inked as it inks) and its glass family's G.add */
  const T = (x, y, zz, sx, sy, sz, hex, inked) => box(G, X(x), Y(y), Z(zz), u(sx), u(sy), u(sz), hex, inked ? { inkForce: true } : NOINK);
  const Gl = (x, y, zz, sx, sy, sz) => glass.push([X(x), Y(y), Z(zz), u(sx), u(sy), u(sz)]);
  const wheel = (x, y, zz) => { const w = cyl(G, X(x), Y(y), Z(zz), u(0.24), u(0.12), TC.wheel, NOINK); w.rotation.x = Math.PI / 2; const k = ink(w, false, undefined, true); if (k) k.userData.st = true; };
  for (let c = 0; c < nc; c++) {
    const cx = P.cars[c];
    /* the body, the underframe, the belt, the line at the roof */
    T(cx, BY, z, L, BH, W, TC.body, true);
    T(cx, BY - 0.24, z, L - 0.3, 0.26, W + 0.04, TC.sill, true);
    T(cx, BY + 0.6, z, L + 0.02, 0.5, W + 0.07, TC.belt);
    T(cx, BY + BH - 0.14, z, L + 0.02, 0.14, W + 0.06, TC.belt);
    /* the windows: one band of glass right through, the doors and pillars sit over it */
    Gl(cx, BY + 1.1, z, L - 0.3, 0.9, W + 0.04);
    for (let d = -1; d <= 1; d++) {
      const dx = cx + d * 5.3;
      if (c === live[0] && d === live[1]) {
        /* the far side's leaves, their gap and their windows as a skin; on the platform's side the doorway, dark, and
           the two leaves that move (out.doors), closed to their gap */
        for (const lf of [-1, 1]) { T(dx + lf * 0.33, BY + 0.06, z + W / 2 + 0.025, 0.62, 2.04, 0.05, TC.body); Gl(dx + lf * 0.33, BY + 1.2, z + W / 2 + 0.035, 0.4, 0.62, 0.07); }
        T(dx, BY + 0.06, z + W / 2 + 0.03, 0.06, 2.04, 0.06, TC.dark);
        T(dx, BY + 0.04, z - W / 2 - 0.025, 1.3, 2.08, 0.05, TC.dark);
        for (const lf of [-1, 1]) {
          const g = new THREE.Group(); g.position.set(X(dx + lf * 0.34), 0, Z(z - W / 2 - 0.07)); G.add(g);
          box(g, 0, Y(BY + 0.06), 0, u(0.62), u(2.04), u(0.03), TC.body, { st: false, ink: false });
          box(g, 0, Y(BY + 1.2), -u(0.0225), u(0.4), u(0.62), u(0.015), TC.glass, { st: false, ink: false }).material = GLASS;
          g.userData.lf = lf; g.userData.x0 = g.position.x; g.userData.sl = u(0.66); out.doors.push(g);
        }
      } else {
        T(dx - 0.33, BY + 0.06, z, 0.62, 2.04, W + 0.1, TC.body); T(dx + 0.33, BY + 0.06, z, 0.62, 2.04, W + 0.1, TC.body);      /* the leaves */
        T(dx, BY + 0.06, z, 0.06, 2.04, W + 0.12, TC.dark);                                                                    /* the gap between them */
        Gl(dx - 0.33, BY + 1.2, z, 0.4, 0.62, W + 0.14); Gl(dx + 0.33, BY + 1.2, z, 0.4, 0.62, W + 0.14);                      /* their windows */
      }
      T(dx - 0.76, BY + 0.06, z, 0.22, 2.1, W + 0.08, TC.body); T(dx + 0.76, BY + 0.06, z, 0.22, 2.1, W + 0.08, TC.body);      /* the pillars either side */
      T(dx, BY + 2.12, z, 1.74, 0.08, W + 0.09, TC.dark);                                                                      /* the header */
    }
    T(cx - 2.65, BY + 1.05, z, 0.12, 1.0, W + 0.08, TC.body); T(cx + 2.65, BY + 1.05, z, 0.12, 1.0, W + 0.08, TC.body);        /* window posts mid-bay */
    /* the arched roof, and its vents */
    const roof = new THREE.Mesh(archGeo(), mat(TC.roof)); roof.scale.set(u(L - 0.06), u(AH), u(W / 2)); roof.position.set(X(cx), Y(BY + BH), Z(z));
    roof.userData.st = true; roof.userData.color = TC.roof; G.add(roof); { const k = ink(roof, true); if (k) k.userData.st = true; }
    for (let v = -1; v <= 1; v++) T(cx + v * 4.2, BY + BH + AH - 0.07, z, 1.0, 0.1, 0.7, TC.dark);
    /* the ends */
    for (const e of [-1, 1]) {
      const ex = cx + e * L / 2, outer = (e < 0 && c === nc - 1) || (e > 0 && c === 0);
      T(ex + e * 0.03, BY + 0.1, z, 0.06, 1.85, 0.9, TC.dark);                                              /* the storm door */
      Gl(ex + e * 0.05, BY + 1.25, z, 0.04, 0.55, 0.5);                                                     /* its window */
      Gl(ex + e * 0.03, BY + 1.3, z - 1.0, 0.04, 0.55, 0.62); Gl(ex + e * 0.03, BY + 1.3, z + 1.0, 0.04, 0.55, 0.62);   /* the cab windows */
      T(ex + e * 0.08, BY + 0.4, z - 0.62, 0.04, 1.5, 0.04, TC.steel); T(ex + e * 0.08, BY + 0.4, z + 0.62, 0.04, 1.5, 0.04, TC.steel);   /* grab irons */
      T(ex + e * 0.12, BY - 0.22, z, 0.24, 0.22, W - 0.1, TC.dark, true);                                  /* the anticlimber */
      T(ex + e * 0.34, BY - 0.14, z, 0.5, 0.16, 0.26, TC.sill);                                             /* the coupler */
      if (outer) {
        T(ex + e * 0.06, BY + 0.95, z - 1.15, 0.1, 0.14, 0.14, TC.white); T(ex + e * 0.06, BY + 0.95, z + 1.15, 0.1, 0.14, 0.14, TC.white);   /* headlights */
        T(ex + e * 0.06, BY + 0.66, z - 1.15, 0.1, 0.14, 0.14, TC.red); T(ex + e * 0.06, BY + 0.66, z + 1.15, 0.1, 0.14, 0.14, TC.red);       /* markers */
        T(ex + e * 0.06, BY + 1.95, z, 0.12, 0.36, 2.1, TC.dark);                                           /* the sign box */
        const ry = e < 0 ? -Math.PI / 2 : Math.PI / 2;
        const bl = new THREE.Mesh(new THREE.CircleGeometry(u(0.15), 16), flat(POS_SIGNS.a())); bl.position.set(X(ex + e * 0.13), Y(BY + 2.13), Z(z - 0.62)); bl.rotation.y = ry; G.add(bl);
        const ds = new THREE.Mesh(new THREE.PlaneGeometry(u(1.1), u(0.26)), flat(POS_SIGNS.dest())); ds.position.set(X(ex + e * 0.13), Y(BY + 2.13), Z(z + 0.3)); ds.rotation.y = ry; G.add(ds);
      }
    }
    /* the trucks: a frame over each pair of axles, wheels on the rails */
    for (const k of [-1, 1]) {
      const tx = cx + k * 5.0;
      T(tx, TY + 0.16, z, 2.4, 0.3, 2.5, TC.truck, true); T(tx, TY + 0.3, z, 0.6, 0.24, 2.9, TC.sill);
      for (const a of [-1, 1]) { T(tx + a * 0.75, TY + 0.2, z, 0.08, 0.08, 2.4, TC.sill); wheel(tx + a * 0.75, TY + 0.24, z - 1.08 - 0.06); wheel(tx + a * 0.75, TY + 0.24, z + 1.08 - 0.06); }
    }
  }
  /* the diaphragm between the cars */
  if (nc > 1) T((P.cars[0] + P.cars[1]) / 2, BY + 0.1, z, 0.7, BH - 0.25, 1.1, TC.dark);
  /* the tags: one on the belt of each car, the platform side */
  const tag = (word, fill, line, x, y, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(u(w), u(h)), flat(tagTex(word, fill, line), { transparent: true }));
    m.position.set(X(x), Y(y), Z(z - W / 2 - 0.08)); m.rotation.y = Math.PI; m.userData.tag = word; G.add(m);
  };
  tag('SANDS', '#F2B441', '#1B2A44', P.cars[0] + 3.4, BY + 0.78, 2.6, 0.95);
  tag('JR', '#F2A7B9', '#5A2A6A', P.cars[1] - 2.6, BY + 0.74, 2.0, 0.75);
  /* the googly eyes on the west end, as its eyesAt makes them (theirs dart and blink; these hold still, looking down the line) */
  { const s = u(0.2), eg = new THREE.Group(); eg.position.set(X(-3.96), Y(10.4), Z(44.6)); eg.rotation.y = -Math.PI / 2; G.add(eg);
    for (const i of [-1, 1]) { box(eg, i * s * 0.62, 0, 0, s, s, s * 0.4, 0xF2EFE6, NOINK); box(eg, i * s * 0.62, 0, s * 0.22, s * 0.42, s * 0.42, s * 0.3, 0x15100D, NOINK); } }
  /* the glass: one family, one draw, unlit */
  const gm = new THREE.Mesh(mergeGeometries(glass.map(([x, y, zz, w, h, d]) => UNIT.box.clone().scale(w, h, d).translate(x, y, zz)), false), GLASS);
  gm.frustumCulled = false; G.add(gm);
  mergeStatic(G);
  return out;
}
/* its signs, painted once: the A in its blue (on a disc) and the destination in the amber of its LED style */
const POS_SIGNS = {
  a() { return this._a || (this._a = canvasTex(64, 64, (x) => { x.fillStyle = '#0039A6'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#F6EFE2'; x.font = '700 50px ' + HELV; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 32, 32, 61.4); })); },
  dest() { return this._d || (this._d = canvasTex(256, 64, (x) => { x.fillStyle = '#07080A'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#F0A830'; x.font = '700 44px "Barlow Condensed",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FAR ROCKAWAY', 128, 32, 210); })); },
};

/* ---- the Junction's platform, under the ground (Mott Av, the end of the A, has its own: buildMott, below) ---- */
export function buildJunction() {
  const G = new THREE.Group(), S = new THREE.Group(); G.add(S); const C = PAL;
  const set = { group: G, kind: 'junction', figs: [], live: [] };
  /* the slab, its yellow edge, the drop to the track. The edge is the slab's top there, flush with the rest (on top of
     it, 1.2 cm proud, the two traded places and the edge flashed its whole length) */
  box(S, 0, -0.3, 1.15, 64, 0.3, 4.9, C.concrete, NOINK); box(S, 0, -0.3, 3.95, 64, 0.288, 0.7, C.concrete, { ink: false, open: 'y+' }); box(S, 0, -0.012, 3.95, 64, 0.012, 0.7, C.honey, NOINK);
  box(S, 0, -1.3, 4.35, 64, 1.0, 0.1, C.ink2, NOINK); box(S, 0, -1.4, 6.5, 80, 0.1, 4.6, C.dark, NOINK);
  for (let x = -40; x <= 40; x += 1.3) box(S, x, -1.3, 6.5, 0.26, 0.12, 2.7, C.deck, NOINK);
  for (const z of [5.75, 7.25]) box(S, 0, -1.18, z, 80, 0.12, 0.08, STEEL, NOINK);
  /* the back wall: tile with the mosaic band, all the way up */
  const name = 'BROADWAY JUNCTION';
  const wallH = 3.4, tx = 19, tileT = tileTex(name, 2048, 256, true);
  /* the wall in two pieces, with the opening for the stairs between them (the mosaic's name runs along it as one) */
  for (const [x0, x1] of [[-32, tx - 2.5], [tx + 2.5, 32]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2, m = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), toonMat({ map: tileT, color: 0xffffff }));
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (x0 + 32 + uv.getX(i) * w) / 64); uv.needsUpdate = true;
    m.position.set(cx, wallH / 2, -1.45); S.add(m); m.userData.st = false;
    box(S, cx, 0, -1.6, w, wallH, 0.3, TILE2, { ink: false, open: 'z+' });       /* (its face is the tile's plane: the box's own, in the same place, fought it) */
  }
  /* under the ground: a ceiling, I-beam columns down the platform, lamps along it, the far wall across the tracks */
  box(S, 0, 3.4, 2, 64, 0.3, 9, C.ink, NOINK); box(S, 0, 3.3, 2, 64, 0.1, 9, 0x3A3F48, NOINK);
  for (let x = -30; x <= 30; x += 4.5) { if (Math.abs(x - tx) < 3.2) continue; box(S, x, 0, 0.5, 0.3, 3.4, 0.3, 0x3F6E4A); for (const dz of [-0.17, 0.17]) box(S, x, 0, 0.5 + dz, 0.36, 3.4, 0.04, 0x3F6E4A, NOINK); }
  for (let x = -30; x <= 30; x += 3) box(S, x, 3.05, 1.6, 1.3, 0.1, 0.22, C.paper, { ink: false, emissive: 0xFFF5E0, ei: 0.9 });
  sign(S, tileTex(name, 2048, 256, true), 0, 1.7, 9.0, 64, 3.4, { ry: Math.PI }).userData.st = false; box(S, 0, 0, 9.15, 64, 3.4, 0.3, TILE2, { ink: false, open: 'z-' });
  for (let x = -30; x <= 30; x += 5) box(S, x, 0.2, 8.9, 0.5, 0.5, 0.05, C.ink, NOINK);
  /* benches against the wall, a trash can, the payphone, the countdown board hung from the roof */
  for (const bx of [-25, -10, 4, 13]) {
    for (let k = 0; k < 4; k++) box(S, bx, 0.44, -0.9 + k * 0.14, 2.2, 0.05, 0.1, C.maple, NOINK);              /* the seat: four slats */
    for (let k = 0; k < 3; k++) box(S, bx, 0.5 + k * 0.14, -1.2, 2.2, 0.05, 0.1, C.maple, NOINK);
    for (const ex of [bx - 0.95, bx + 0.95]) { box(S, ex, 0, -0.75, 0.08, 0.44, 0.5, IRON, NOINK); box(S, ex, 0.44, -1.22, 0.08, 0.5, 0.08, IRON, NOINK); }
  }
  cyl(S, -16, 0, -0.9, 0.3, 0.9, STEEL, { six: true }); box(S, -16, 0.9, -0.9, 0.56, 0.08, 0.56, C.ink2, NOINK);
  box(S, 10, 1.0, -1.35, 0.5, 0.9, 0.2, C.tealDk); box(S, 10, 1.4, -1.24, 0.3, 0.3, 0.02, C.ink, NOINK);
  set.board = sign(S, textTex(['NEXT TRAIN', '12 MIN'], 256, 128, hex(PAL.ink), hex(PAL.honey), 46, { band: hex(PAL.ox) }), 3, 2.75, 1.3, 1.4, 0.7, { lit: 0.8 });
  set.board.material.side = THREE.DoubleSide; set.board.userData.st = false; set.board.visible = false;
  box(S, 3, 2.75, 1.3, 1.48, 0.78, 0.06, C.ink, NOINK); box(S, 3, 3.1, 1.3, 0.06, 0.35, 0.06, IRON, NOINK);
  /* the turnstiles at the near end, in the opening, with the stairs beyond them */
  box(S, tx, wallH - 0.5, -1.45, 5.0, 0.52, 0.34, C.ink2, NOINK); for (const sx of [-1, 1]) box(S, tx + sx * 2.35, 0, -1.45, 0.3, wallH, 0.34, C.ink2, NOINK);     /* the opening in the wall: a lintel and two jambs, dark */
  for (const ox of [-1.4, 0, 1.4]) {
    /* a cabinet, the tripod of arms on its side (three bars round a hub), the reader with its green GO */
    box(S, tx + ox, 0, -0.5, 0.22, 0.92, 0.84, STEEL); box(S, tx + ox, 0.92, -0.5, 0.26, 0.05, 0.88, C.honey, NOINK);
    const hub = cyl(S, tx + ox - 0.2, 0.78, -0.5, 0.07, 0.1, IRON, { ink: false }); hub.rotation.z = Math.PI / 2;
    for (const a of [0, 1, 2]) { const arm = cyl(S, tx + ox - 0.25, 0.78, -0.5, 0.022, 0.5, IRON, { ink: false }); arm.rotation.x = a * 2.094 + 0.4; }
    box(S, tx + ox + 0.12, 0.8, -0.95, 0.12, 0.16, 0.1, C.ink, NOINK); box(S, tx + ox + 0.1, 0.86, -0.98, 0.06, 0.06, 0.02, 0x33AA55, { ink: false, emissive: 0x33AA55, ei: 0.9 });
  }
  box(S, tx, 0, -2.4, 4.4, 0.02, 1.6, C.ink2, NOINK);
  /* the platform is under the ground, so its stairs go up to the mezzanine */
  for (let k = 0; k < 8; k++) box(S, tx, 0, -3.2 - k * 0.34, 3.2, 0.3 * (k + 1), 0.34, C.concrete, NOINK);
  for (const sx of [-1, 1]) { box(S, tx + sx * 2.3, 0, -5.5, 0.3, 5.4, 6.4, TILE2, NOINK); cyl(S, tx + sx * 1.5, 0, -5.9, 0.03, 1.0, STEEL, NOINK); }
  { box(S, tx, 2.4, -7.4, 4.9, 0.02, 2.8, C.ink2, NOINK); box(S, tx, 2.4, -8.9, 4.9, 3.0, 0.3, TILE2, NOINK); box(S, tx, 5.3, -5.6, 4.9, 0.3, 6.8, C.ink, NOINK); for (const z of [-3.6, -5.6, -7.4]) box(S, tx, 5.0, z, 1.0, 0.1, 0.24, C.paper, { ink: false, emissive: 0xFFF5E0, ei: 0.9 }); }
  set.stair = { top: [tx, 0, -2.4], bottom: [tx, 2.4, -5.9] };
  /* the signs hung from the roof: the bullet, the name, the arrow to the exit */
  const bul = sign(S, bulletTex('A'), -6, 2.6, 2.6, 0.8, 0.8, { lit: 0.8 }); bul.material.transparent = true; bul.material.side = THREE.DoubleSide; bul.userData.st = false;
  sign(S, textTex(['← EXIT · BROADWAY · FULTON ST'], 512, 48, hex(PAL.ink), '#fff', 28), tx - 3.5, 2.75, 1.0, 3.2, 0.3, { lit: 0.7 }).material.side = THREE.DoubleSide;
  /* pigeons along the edge and on the roof; one that will land later is live (set.pigeon) */
  for (const [px, pz] of [[-28, 3.6], [-3, 3.9], [21, 3.3], [9, -0.6]]) pigeon(S, px, 0.01, pz, px > 0 ? 1 : -1);
  const pg = new THREE.Group(); G.add(pg); pigeon(pg, 0, 0, 0, 1, { st: false }); pg.visible = false; set.pigeon = pg;
  /* the people waiting for the A */
  set.figs.push(figure(G, { x: -8, z: 1.8, yaw: 0.6, look: look(13), pose: 'stand', props: ['cans'] }));
  set.figs.push(figure(G, { x: 6, z: -0.95, yaw: 0, look: look(14, { hair: 0x8A8A8A }), pose: 'read', props: ['paper'] }));
  set.figs.push(figure(G, { x: 13, z: 2.4, yaw: -2.2, look: look(15), pose: 'phone', props: ['phone'] }), figure(G, { x: -16, z: 1.5, yaw: 1.6, look: look(16, { shirt: PAL.ember }), pose: 'stand', props: ['bag'] }));
  set.figs.push(figure(G, { x: 8.6, z: 2.6, yaw: -0.3, look: look(17), pose: 'stand', live: true, act: 'shift' }));
  for (const f of set.figs) if (!f.live) freeze(f);
  mergeStatic(G);
  return set;
}

/* ---- Mott Av, as Place of Sands has it ----
   The end of the A is where the two games meet, so the last stop is Place of Sands' own station: its buildTerminal,
   buildStationDress, buildStationMore and buildEntrance, coloured the way its station kit paints them, at its people's
   scale (0.9 m to its unit, as cast.js has it). The open platform up on the el with the green railing over the street,
   the stair coming up alongside it from the 1958 station house, four turnstiles at the top, Mr. Teddy's booth, the green
   gable canopy on braced columns with its enamel pendants and the black signs, the yellow edge, the track to the red
   bumper, the cream windscreen across it, the viaduct going west. X, Y and Z take its numbers to ours. The train is
   theirs too (posTrain, above): two cars to the bumper, standing on the deck with its track, all one level as theirs
   is. Two things give: the booth, which overhangs their edge, stops at ours (the train passes it, going and coming);
   the names under the gable ends hang over the platform, clear of its roof. */
export function buildMott() {
  const G = new THREE.Group(), S = new THREE.Group(); G.add(S); const C = PAL;
  const set = { group: G, kind: 'mott', figs: [], live: [] };
  const X = (x) => (x + 4) * 0.9, Y = (y) => (y - 7.4) * 0.9, Z = (z) => 6.3 + (z - 44.6) * 0.9, u = (v) => v * 0.9, TY = 7.4, ST = Y(0);
  const GRN = 0x2E5B4A, IRON2 = 0x2E4A39, SOFF = 0xD9CFB8, ROOFT = 0x4D4C48, COPE = 0xC9CCCA, PLAT = 0x9A9D9B, BED = 0x4F4D49, EDGE = 0xE0B53A,
    DOT = 0x1E1C1A, TIE = 0x54432F, RAIL = 0x6E7176, WOOD = 0x9C7449, CREAM = 0xDCD2B8, MVM = 0x2A4160, GREY = 0x9EA3A8, BUMP = 0xA8382F,
    GLASS = 0x26313D, CONC = 0xC9C3B4, CONC2 = 0xB4AE9F, GIRD = 0x2A2E33, STL = 0x47535E, BULB = 0xFFE2A0, N = NOINK;
  const xa = X(-40), xb = X(32), xm = (xa + xb) / 2, xl = xb - xa, xv = X(-151), BY = 0, DK = Y(6.6);
  const zS = Z(37.5), zE = Z(42.85), zN = Z(46.4), zF = Z(50.5);
  set.at = { z: 6.3, door: X(4.3) };   /* his door: the JR car's middle one, just past the canopy (posTrain's live set) */

  /* the deck: the platform, the strip past the track, concrete with the kit's floor on top; the track's bed between, on
     the deck as theirs is (its floor's 4 mm under the kit's). A floor is one surface. Their floor was the kit's skin on
     the concrete's top, 2 cm over it, with the yellow edge on that, the dashes on the yellow and the black line beside:
     under the snap the hidden layers came through, and the platform flashed all over whenever the lens moved (4% of
     the picture a frame, 6% in the morning). So the concrete's top is left out under the floor, and the platform's top
     is one plane with the edge, its dashes and the line drawn on it, read from where each pixel meets the floor
     (floorize, once the set is parked: ride.js) */
  box(S, xm, DK, (zS + zE) / 2, xl, -DK, zE - zS, CONC2, { ink: false, open: 'y+' });
  box(S, xm, DK, (zN + zF) / 2, xl, -DK - 0.02, zF - zN, CONC2, { ink: false, open: 'y+' }); box(S, xm, -0.02, (zN + zF) / 2, xl, 0.02, zF - zN, PLAT, N);
  box(S, xm, DK, (zE + zN) / 2, xl, BY - DK - 0.004, zN - zE, BED, N);
  {
    const DASH = 0.45, H = 512, row = (z) => Math.round((z - zS) / (zE - zS) * H);
    const tex = canvasTex(32, H, (x, w) => {
      x.fillStyle = hex(PLAT); x.fillRect(0, 0, w, H);
      x.fillStyle = hex(EDGE); x.fillRect(0, row(Z(42.6) - u(0.25)), w, H);                                       /* the yellow edge */
      const d0 = row(Z(42.6) - 0.2), d1 = row(Z(42.6) + 0.14), c = (((X(-39.4) - xa) / DASH) % 1) * w, dw = 0.07 / DASH * w;
      x.fillStyle = hex(DOT); x.fillRect(Math.round(c - dw / 2), d0, Math.round(dw), d1 - d0);                     /* its dashes, one every 45 cm */
      x.fillRect(0, row(zE - 0.06), w, H);                                                                          /* the black line at the track */
    }, { repeat: [xl / DASH, 1] });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(xl, zE - zS), toonMat({ map: tex, color: 0xffffff }));
    top.rotation.x = -Math.PI / 2; top.position.set(xm, 0, (zS + zE) / 2); G.add(top);
    set.floors = [top];
  }
  /* the track from the viaduct's far end to the bumper: ties, the rails, the third rail's cover board, as theirs lie */
  for (let x = xv + 0.5; x <= X(31); x += u(1.1)) box(S, x, BY, 6.3, u(0.32), u(0.07), u(3.0), TIE, N);
  for (const z of [Z(43.4), Z(45.8)]) box(S, (xv + xb) / 2, BY + u(0.05), z, xb - xv, u(0.1), u(0.14), RAIL, N);
  box(S, (xv + xb) / 2, BY, Z(46.55), xb - xv, u(0.22), u(0.3), WOOD, N);

  /* the canopy, its soffit where the kit's is: two slopes off a ridge over the edge, cream under a dark roof sheet, three
     green purlins under each; the ridge cap on its green beam; green fascias with a coping; green bargeboards */
  const cx = X(-14), cw = u(36), yb = Y(TY + 3.9) + 0.2, SL = [[Z(40.9), -0.2], [Z(47.1), 0.2]];
  const on = (zc, th, yl, zl) => [yb + yl * Math.cos(th) - zl * Math.sin(th), zc + yl * Math.sin(th) + zl * Math.cos(th)];
  const soff = (z) => { const [zc, th] = z < Z(44) ? SL[0] : SL[1]; return yb - ((z - zc) / Math.cos(th)) * Math.sin(th); };
  for (const [zc, th] of SL) {
    tbox(S, cx, yb, zc, cw, 0.07, u(6.6), SOFF, { rx: th }); const r = on(zc, th, 0.07, 0); tbox(S, cx, r[0], r[1], cw, 0.07, u(6.6), ROOFT, { rx: th });
    for (const zl of [-1.98, 0, 1.98]) { const p = on(zc, th, -0.13, zl); tbox(S, cx, p[0], p[1], cw, 0.13, 0.09, GRN, { rx: th, ink: false }); }
  }
  const yr = Y(TY + 4.7) + 0.2;
  box(S, cx, yr, Z(44), u(36.4), u(0.24), u(0.7), ROOFT); box(S, cx, yr - 0.22, Z(44), cw, 0.22, 0.18, GRN, N);
  for (const z of [Z(37.9), Z(50.1)]) { box(S, cx, Y(TY + 3.0) + 0.1, z, u(36.4), u(0.6), u(0.14), GRN); box(S, cx, Y(TY + 3.6) + 0.1, z, u(36.5), 0.07, 0.18, COPE, N); }
  for (const gx of [X(-32.1), X(4.2)]) for (const [zc, th] of SL) tbox(S, gx, Y(TY + 3.78) + 0.2, zc, u(0.14), u(0.46), u(6.5), GRN, { rx: th });
  /* the columns on their plinths, a capital, two knee braces up to the soffit */
  const bar = (x, a, b, w) => { const dy = b[0] - a[0], dz = b[1] - a[1]; tbox(S, x, a[0], a[1], w, Math.hypot(dy, dz), w, GRN, { rx: Math.atan2(dz, dy), ink: false }); };
  for (let x = -30; x <= 2; x += 8) for (const z of [40, 48]) {
    const px = X(x), pz = Z(z);
    box(S, px, 0, pz, 0.46, 0.3, 0.46, COPE); box(S, px, 0.3, pz, 0.27, soff(pz) - 0.3, 0.27, GRN); box(S, px, u(3.4) + 0.2, pz, 0.4, 0.13, 0.4, GRN, N);
    for (const dz of [-u(1.5), u(1.5)]) bar(px, [u(2.55), pz], [soff(pz + dz), pz + dz], 0.09);
  }
  /* the enamel pendants, warm */
  for (let x = -28; x <= 0; x += 7) for (const z of [41.2, 47.4]) {
    const px = X(x), pz = Z(z), sy = Y(TY + 2.7);
    box(S, px, sy + 0.16, pz, 0.04, soff(pz) - sy - 0.16, 0.04, C.ink, N); cyl(S, px, sy, pz, 0.24, 0.16, GRN);
    box(S, px, sy - 0.05, pz, 0.16, 0.06, 0.16, BULB, { ink: false, emissive: BULB, ei: 0.7 });
  }

  /* the signs, both faces: the station's name three times along the edge, the countdown, the way out over the stair's top,
     the name again under the gable ends, the last stop */
  const both = (tex, x, y, z, w, h, rot, lit) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    box(S, x, y - h / 2 - 0.03, z, s ? 0.05 : w + 0.06, h + 0.06, s ? w + 0.06 : 0.05, 0x0B0B0C, N);
    for (const f of [1, -1]) decal(sign(S, tex, x + f * 0.03 * s, y, z + f * 0.03 * c, w, h, { ry: rot + (f < 0 ? Math.PI : 0), lit }).material);
  };
  const name = mtaTex(['Far Rockaway–Mott Av'], 1024, 160, { bullet: 'A' });
  for (const x of [-24, -11, 0]) {
    const px = X(x), pz = Z(42.2), y = Y(TY + 2.62); both(name, px, y, pz, u(3.6), u(0.56), 0, 0.2);
    for (const dx of [-u(1.2), u(1.2)]) box(S, px + dx, y + u(0.28), pz, 0.04, soff(pz) - y - u(0.28), 0.04, C.ink, N);
  }
  const ex = X(-12), ez = Z(37.3), ey = 2.3, fy = Y(TY + 3.0) + 0.1;     /* (theirs hangs at a head's height: ours clears his) */
  both(mtaTex(['Exit', 'Mott Av, buses'], 512, 120, { arrow: 'down' }), ex, ey, ez, u(2.4), u(0.56), 0, 0.2);
  for (const dx of [-0.8, 0.8]) { box(S, ex + dx, ey + u(0.28), ez, 0.04, fy + 0.04 - ey - u(0.28), 0.04, C.ink, N); box(S, ex + dx, fy, (ez + Z(37.9)) / 2, 0.04, 0.04, Z(37.9) - ez, C.ink, N); }
  for (const gx of [X(-32.3), X(4.4)]) both(mtaTex(['Far Rockaway–Mott Av'], 768, 160, { bullet: 'A' }), gx, 3.45, 3.55, 1.73, 0.36, Math.PI / 2, 0.2);
  const lsx = X(30.5) - 0.25, lsz = Z(42.6) - 0.7;
  both(mtaTex(['Last stop'], 256, 64), lsx, Y(TY + 1.9), lsz, u(1.8), u(0.44), Math.PI / 2, 0.2); box(S, lsx, 0, lsz, 0.07, Y(TY + 1.9) - u(0.22), 0.07, C.ink, N);
  /* the countdown as theirs reads; the late rider's board lights in front of it (set.board) */
  const lx = X(-6), ly = Y(TY + 2.4), lz = Z(40.4), lw = u(2.6), lh = u(0.56);
  both(ledTex('207 St', '4 min'), lx, ly, lz, lw, lh, 0, 0.9);
  box(S, lx, ly + lh / 2 + 0.03, lz, 0.04, soff(lz) - ly - lh / 2 - 0.03, 0.04, C.ink, N); box(S, lx, ly - lh / 2 - 0.08, lz, u(3.0), 0.045, u(0.2), C.ink, N);
  const bd = new THREE.Group(); bd.position.set(lx, ly, lz); S.add(bd); const late = ledTex('207 St', '12 min');
  for (const f of [1, -1]) { const m = sign(bd, late, 0, 0, f * 0.045, lw, lh, { ry: f < 0 ? Math.PI : 0, lit: 0.9 }); decal(m.material, 2); m.userData.st = false; }
  bd.userData.w = lw; bd.userData.h = lh; bd.visible = false; set.board = bd; set.ledAt = [lx, ly, lz];

  /* the benches (their backs to the track), the bins, the MetroCard machine, the payphone */
  for (const bx of [-34, -20, 8]) {
    const px = X(bx);
    for (let k = 0; k < 4; k++) box(S, px, Y(TY + 0.5), Z(39.6 + k * 0.17), u(2.4), u(0.06), u(0.13), WOOD, N);
    for (let k = 0; k < 3; k++) tbox(S, px, Y(TY + 0.75 + k * 0.18), Z(40.26), u(2.4), u(0.12), u(0.06), WOOD, { rx: 0.2, ink: false });
    for (const dx of [-u(1.0), u(1.0)]) { box(S, px + dx, 0, Z(40.0), u(0.1), u(0.5), u(0.6), RAIL); box(S, px + dx, u(0.5), Z(40.26) - 0.03, 0.06, 0.55, 0.06, RAIL, N); }
  }
  for (const bx of [-37, 20]) { box(S, X(bx), 0, Z(40.8), u(0.8), u(1.0), u(0.8), RAIL); box(S, X(bx), u(1.0), Z(40.8), u(0.85), u(0.1), u(0.85), C.ink2, N); }
  box(S, X(-16), 0, Z(40.9), u(1.1), u(1.9), u(0.7), MVM); box(S, X(-16), Y(TY + 1.15), Z(40.53) - 0.02, u(0.7), u(0.5), 0.03, CREAM, N);
  box(S, X(-16) + 0.22, Y(TY + 0.7), Z(40.53) - 0.02, 0.2, 0.28, 0.03, C.ink, N);
  box(S, X(-4), 0, Z(40.9), u(0.14), u(1.6), u(0.14), GREY); box(S, X(-4), Y(TY + 1.1), Z(40.9), u(0.6), u(0.7), u(0.5), GREY);
  box(S, X(-4), Y(TY + 1.8), Z(40.9), u(0.62), 0.06, u(0.52), 0x2E5FA6, N); box(S, X(-4) - 0.12, Y(TY + 1.3), Z(40.6) - 0.02, u(0.12), u(0.4), u(0.08), C.ink, N);
  /* the turnstiles at the stair's top: four cabinets, the arms between them (none in the one he takes) */
  for (let i = 0; i < 4; i++) {
    const px = X(-14.6 + i * 1.4), pz = Z(39.3);
    box(S, px, 0, pz, u(0.18), u(1.05), u(0.8), GREY); box(S, px, u(1.05), pz, u(0.22), 0.04, u(0.84), C.ink2, N);
    if (i < 3 && i !== 1) { box(S, px + u(0.7), u(0.9), pz, u(1.0), u(0.06), u(0.06), RAIL, N); box(S, px + u(0.7), u(0.9), pz, u(0.06), u(0.06), u(0.9), RAIL, N); }
  }
  /* Mr. Teddy's booth: green, glass in its sides, cream under the counter at his window to the stair; theirs stands out over
     the edge, ours stops at it */
  const bx = X(-24), bz = Z(41.7) - 0.34, bw = u(3.2), bdp = u(3.0), bh = u(2.6), fz = bz - bdp / 2;
  box(S, bx, 0.02, bz, bw - 0.1, 0.05, bdp - 0.1, 0x24282D, N); box(S, bx, 0, bz + bdp / 2 - u(0.15), bw, bh, u(0.3), GRN);
  for (const s of [-1, 1]) {
    const wx = bx + s * (bw / 2 - u(0.15));
    box(S, wx, 0, bz, u(0.3), u(0.95), bdp, GRN); box(S, wx, u(0.95), bz, u(0.3) - 0.03, u(1.15), bdp - 0.3, GLASS, N); box(S, wx, u(2.1), bz, u(0.3), bh - u(2.1), bdp, GRN);
    box(S, wx, u(0.95), fz + 0.1, u(0.3), u(1.15), 0.2, GRN); box(S, wx, u(0.95), bz + bdp / 2 - 0.1, u(0.3), u(1.15), 0.2, GRN);
  }
  box(S, bx, 0, fz + u(0.15), bw - 0.3, u(0.95), u(0.3), CREAM); box(S, bx, u(2.1), fz + u(0.15), bw, bh - u(2.1), u(0.3), GRN);
  box(S, bx, u(0.9), fz - u(0.05), u(2.8), u(0.1), u(0.5), CREAM); box(S, bx, bh - 0.02, bz, u(3.4), u(0.15), u(3.2), GRN);

  /* the railings, green: along the platform over the street (open where the stair comes up) on its curb, posts along the
     edge, across both ends (the west one leaves the track open, the east one closes the line) */
  const edge = (x0, x1, z) => {
    const c2 = (x0 + x1) / 2, w = x1 - x0; box(S, c2, u(0.95), z, w, u(0.1), u(0.1), GRN, N); box(S, c2, u(0.5), z, w, u(0.07), u(0.07), GRN, N);
    for (let p = x0 + 0.27; p < x1 - 0.12; p += 0.27) box(S, p, 0.06, z, 0.032, u(0.9), 0.032, GRN, N);
    box(S, c2, 0, z, w, 0.07, 0.26, COPE, N);
  };
  edge(X(-40), X(-13.9), Z(38.5)); edge(X(-11.1), X(32), Z(38.5));
  for (let x = -40; x <= 32; x += 3) if (x < -13.9 || x > -11.1) box(S, X(x), 0, Z(38.6), 0.09, u(1.05), 0.09, GRN);
  const fence = (x, z0, z1) => {
    const c2 = (z0 + z1) / 2, w = z1 - z0, n = Math.max(1, Math.round(w / u(1.3)));
    for (let k = 0; k <= n; k++) box(S, x, 0, z0 + (w * k) / n, u(0.1), u(1.1), u(0.1), GRN);
    box(S, x, u(1.05), c2, u(0.08), u(0.08), w, GRN, N); box(S, x, u(0.55), c2, u(0.06), u(0.06), w, GRN, N);
    for (let p = z0 + 0.27; p < z1 - 0.12; p += 0.27) box(S, x, 0.06, p, 0.032, u(0.96), 0.032, GRN, N);
  };
  fence(X(-40.2), Z(37.6), Z(42.7)); fence(X(-40.2), Z(46.5), Z(50.4)); fence(X(32.1), Z(37.6), Z(50.4));
  /* the windscreen along the far edge: cream panels between green posts */
  for (let x = -38; x <= 30; x += 4) { box(S, X(x), 0, Z(50.3), u(0.18), u(2.4), u(0.18), GRN); if (x < 30) box(S, X(x + 2), Y(TY + 0.4), Z(50.3), u(3.6), u(1.5), u(0.06), CREAM); }
  for (const y of [Y(TY + 0.4) - 0.05, Y(TY + 1.9)]) box(S, X(-4), y, Z(50.3), u(68), 0.05, u(0.1), GRN, N);
  /* the end of the line: the red bumper, its post, its lamp */
  const bpx = X(30.5); box(S, bpx, BY, 6.3, u(1.2), u(1.4), u(3.4), BUMP); box(S, bpx, BY + u(1.4), 6.3, u(0.3), u(0.9), u(0.3), RAIL);
  box(S, bpx, BY + u(2.3), 6.3, 0.26, 0.26, 0.26, 0xFF4A3A, { ink: false, emissive: 0xFF4A3A, ei: 0.9 });

  /* the stair up from the street alongside the el: twelve steps, a landing, twelve more to the platform; its rails (the
     one by the deck stops short of the top, where he steps off it) */
  const sx0 = X(-25.4), sx1 = X(-17.16), run = u(0.52), rise = u(0.31), sz = Z(35.2), sw = u(5.0), lx0 = X(-19.46), lx1 = X(-17.46);
  for (let i = 0; i < 24; i++) box(S, i < 12 ? sx0 + i * run : sx1 + (i - 12) * run, ST, sz, u(0.6), rise * (i + 1), sw, CONC2);
  box(S, (lx0 + lx1) / 2, ST, sz, lx1 - lx0, rise * 12, sw, CONC2);
  const slope = (x0, y0, x1, y1, z, t) => { const an = Math.atan2(y1 - y0, x1 - x0); tbox(S, (x0 + x1) / 2, (y0 + y1) / 2 - t / 2, z, Math.hypot(x1 - x0, y1 - y0), t, t, GRN, { rz: an, ink: false }); };
  for (const hz of [Z(32.9), Z(37.5)]) {
    const top = hz > sz ? 19 : 23;
    for (const [hy, t] of [[0.86, 0.09], [0.43, 0.06]]) {
      slope(sx0, ST + rise + hy, sx0 + 11 * run, ST + 12 * rise + hy, hz, t);
      box(S, (lx0 + lx1) / 2, ST + 12 * rise + hy - t / 2, hz, lx1 - lx0, t, t, GRN, N);
      slope(sx1, ST + 13 * rise + hy, sx1 + (top - 12) * run, ST + (top + 1) * rise + hy, hz, t);
    }
    for (const i of [0, 4, 8, 11, 12, 16, 20, top]) if (i <= top) box(S, i < 12 ? sx0 + i * run : sx1 + (i - 12) * run, ST + rise * (i + 1), hz, 0.09, 0.9, 0.09, GRN);
  }
  box(S, (lx0 + lx1) / 2, ST, sz, lx1 - lx0 - 0.4, ST + 12 * rise - ST, 0.6, CONC2);
  /* the el under the station: columns every seven of theirs in two lines, a cap beam across under each pair */
  for (let x = -38; x <= 30; x += 7) {
    for (const z of [39, 49]) { box(S, X(x), ST, Z(z), u(1.1), DK - 0.4 - ST, u(1.1), IRON2); box(S, X(x), ST, Z(z), u(1.5), 0.4, u(1.5), COPE, N); }
    box(S, X(x), DK - 0.4, (Z(38) + Z(50)) / 2, u(1.4), 0.4, Z(50) - Z(38), GIRD, N);
  }
  /* the viaduct going west: its deck at the bed, girders down its sides, a low parapet each side, columns in pairs on
     footings (none in the street at their x -81) */
  const vm = (xv + xa) / 2, vl = xa - xv;
  box(S, vm, DK, 6.3, vl, BY - DK, u(7), CONC2, N);
  for (const s of [-1, 1]) { box(S, vm, DK - u(1.1), 6.3 + s * u(3.35), vl, u(1.1), u(0.3), GIRD, N); box(S, vm, BY, 6.3 + s * u(3.4), vl, u(0.9), u(0.1), STL); }
  const cols = []; for (let x = -47; x >= -150; x -= 7) if (Math.abs(x + 81) > 6.5) cols.push(x); cols.push(-75.3, -86.7);
  for (const x of cols) {
    for (const s of [-1, 1]) { box(S, X(x), ST, 6.3 + s * u(3.1), u(1.0), DK - u(0.55) - ST, u(1.0), IRON2); box(S, X(x), ST, 6.3 + s * u(3.1), u(1.4), u(0.5), u(1.4), COPE, N); }
    box(S, X(x), DK - u(0.55), 6.3, u(1.3), u(0.55), u(7.4), GIRD, N);
  }

  /* the 1958 station house at the stair's foot: a glass wall between concrete piers, art glass over its doors, the slab out
     over the sidewalk with N.Y. CITY TRANSIT on its fascia, the Mott Av sign; the round newsstand, the green globe (this
     entrance never closes), a planter, a bike rack */
  const hx = X(-31), hz = Z(32.5), hw = u(12), hd = u(7), hh = u(4.2), hf = hz - hd / 2;
  box(S, hx, ST, hz, hw, hh, hd, CONC); box(S, hx, ST + 0.05, hf - 0.05, hw - u(1.2), hh - u(0.5), 0.1, GLASS, N);
  for (let m = -5; m <= 5; m++) box(S, hx + m * u(1.0), ST + 0.05, hf - 0.1, 0.07, hh - u(0.5), 0.07, 0xB2B7BA, N);
  for (let m = -2; m <= 2; m++) box(S, hx + m * u(2.0), ST + u(1.9), hf - 0.13, u(1.8), 0.07, 0.05, 0xB2B7BA, N);
  for (const s of [-1, 1]) box(S, hx + s * (hw / 2 - u(0.3)), ST, hf - u(0.2), u(0.6), hh, u(0.5), CONC2);
  const ART = [0xE2705A, 0xF0C64A, 0x3DA9E0, 0x2F8C88, 0xF2A7B9, 0x8FD36B, 0xF2B441, 0x57E6C9, 0xC2386B, 0x6B8FE8, 0xF0C64A, 0xE2705A];
  for (let a = 0; a < 12; a++) box(S, hx - hw / 2 + u(0.9 + a * 0.86), ST + hh - u(0.72), hf - 0.15, u(0.78), u(0.5), 0.05, ART[a], { ink: false, emissive: ART[a], ei: 0.3 });
  const scx = X(-31.5), scz = Z(32.4), scw = u(18), scd = u(11.6), sy = ST + hh;
  box(S, scx, sy, scz, scw, u(0.5), scd, CONC); box(S, scx, sy - u(0.35), scz - scd / 2 + u(0.3), scw, u(0.85), u(0.6), CONC2);
  for (const s of [-1, 1]) box(S, scx + s * (scw / 2 - u(1.2)), ST, scz - scd / 2 + u(1.0), u(0.5), hh, u(0.5), CONC2);
  decal(sign(S, stoneTex('N.Y. City Transit', 1024, 96), scx + u(1.5), sy + u(0.1), scz - scd / 2 - 0.02, u(9), u(0.6), { ry: Math.PI }).material);
  decal(sign(S, mtaTex(['Mott Av'], 512, 96, { bullet: 'A' }), hx, ST + u(2.78), hf - u(0.2), u(4.2), u(0.56), { ry: Math.PI, lit: 0.2 }).material);
  const nx = hx + hw / 2 + u(4.4), nz = hf - u(0.2);
  cyl(S, nx, ST, nz, u(2.2), u(2.6), CONC); cyl(S, nx, ST + u(2.6), nz, u(2.4), u(0.3), CONC2); cyl(S, nx, ST + u(0.9), nz, u(2.24), u(0.9), GLASS, { ink: false });
  const gx = nx - u(3.4) - 0.2;     /* (a hand west of theirs, so the slab's column does not hide it) */
  cyl(S, gx, ST, nz - u(1.0), 0.08, u(2.6), 0x3A3F46, N); box(S, gx, ST + u(2.52), nz - u(1.0), 0.24, 0.09, 0.24, 0x3A3F46, N);
  const globe = ico(S, gx, ST + u(2.8), nz - u(1.0), 0.5, 0x4CC26B, { ink: false }); globe.material = mat(0x4CC26B, { emissive: 0x4CC26B, ei: 0.85 });
  box(S, hx - hw / 2 - u(1.6), ST, hf - u(1.6), u(1.8), u(0.6), u(1.8), CONC2); box(S, hx - hw / 2 - u(1.6), ST + u(0.6), hf - u(1.6), u(1.5), 0.05, u(1.5), 0x6B8A3F, N);
  for (let k = 0; k < 4; k++) { box(S, hx + u(2.5 + k * 0.7), ST, hf - u(2.6), 0.05, u(0.8), u(0.5), 0xB2B7BA, N); box(S, hx + u(2.5 + k * 0.7), ST + u(0.78), hf - u(2.6), 0.05, 0.05, u(0.5), 0xB2B7BA, N); }

  /* the street below: the road, its sidewalks, a row of brick across it, two trees; brick past the bumper and over the
     windscreen (a water tower on a roof), between them the bungalows' roofs, the sand and the sea */
  box(S, -30, ST - 0.08, -10, 230, 0.06, 64, 0x55565A, N);
  for (const [z, d] of [[-4, 10], [-27, 4]]) box(S, -30, ST - 0.03, z, 230, 0.05, d, 0xB9B3A6, N);
  box(S, -30, ST - 0.08, 30, 230, 0.06, 16, 0xB9A982, N);
  let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const bldg = (x, z, w, h, d, tone, face) => {        /* a block of flats: its windows on the face toward the station (+1/-1 in z, or 0: west) */
    box(S, x, ST, z, w, h, d, tone); box(S, x, ST + h, z, w + 0.3, 0.4, d + 0.3, 0xD8CBB0, N);
    for (let fl = 0; fl < Math.floor(h / 3); fl++) {
      if (face) for (let wx = x - w / 2 + 1.5; wx < x + w / 2 - 1.0; wx += 2.4) box(S, wx, ST + 1.3 + fl * 3, z + face * (d / 2 + 0.03), 1.1, 1.5, 0.06, 0x2A3038, N);
      else for (let wz = z - d / 2 + 1.5; wz < z + d / 2 - 1.0; wz += 2.4) box(S, x - w / 2 - 0.03, ST + 1.3 + fl * 3, wz, 0.06, 1.5, 1.1, 0x2A3038, N);
    }
  };
  for (let i = 0, x = -95; x < 60; i++) { const w = 10 + rnd() * 8; bldg(x + w / 2, -34.5, w - 0.3, 8 + rnd() * 5, 10, [0x8E4A3A, 0x9A5A44, 0xD8CBB0, 0x7E4636, 0xA8705A][i % 5], 1); x += w; }
  bldg(-22, 25, 16, 12.5, 9, 0x8E4A3A, -1); bldg(27, 22, 13, 11.5, 8, 0x9A5A44, -1); bldg(46, 4, 12, 13.5, 16, 0x7E4636, 0); bldg(45, -14, 12, 10, 10, 0xA8705A, 0);
  for (const tx of [-2, 13]) { cyl(S, tx, ST, -8.4, 0.16, 2.2, 0x5A4A3A, N); ico(S, tx, ST + 3.2, -8.4, 1.6, C.olive, { ink: false }); }
  for (let i = 0; i < 26; i++) {
    const x = -60 + i * 4.8 + rnd() * 1.5, z = 18 + rnd() * 9, w = 3.6 + rnd() * 2.4, d = 4 + rnd() * 3, h = 2.6 + rnd() * 1.4, tone = [0xD9C9A8, C.paper2, 0xB9C9C4, 0x9FB7C9, C.ox, 0xC9B07E][i % 6];
    if (Math.abs(x + 22) < 10.5 || Math.abs(x - 27) < 9) continue;                     /* (the two blocks of flats stand there) */
    box(S, x, ST, z, w, h, d, tone, N); tbox(S, x, ST + h, z, w + 0.2, 0.08, d + 0.3, 0x5A3A3C, N); box(S, x, ST + h, z, w * 0.5, 0.9, d * 0.5, 0x5A3A3C, N);
    if (i % 3 === 1) ico(S, x - w / 2 - 1, ST + 1.5, z + 1, 2.0 + rnd(), [C.olive, C.honey, C.forest][i % 3], { ink: false });
  }
  const wt = ST + 12.9; cyl(S, -20, wt + 2.6, 26, 1.1, 1.8, C.ox, N); for (const [ox, oz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) cyl(S, -20 + ox, wt, 26 + oz, 0.06, 2.6, IRON, N);   /* a water tower on its roof */
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 80), toonMat({ color: 0x2E7F8C })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, ST - 0.7, 76); S.add(sea); sea.userData.st = false;
  box(S, 0, ST - 0.62, 37.5, 260, 0.04, 0.6, C.paper, N); box(S, 0, ST - 0.66, 35.5, 260, 0.04, 4, 0xD9C9A8, N);
  set.sea = sea;

  /* the people, the ride's own in the same order as before (it picks the bodies of the ones with none of their own, here
     and at the Junction), all statues but the kid with the kite: the ride's first shot sees Rafi and the middle bench,
     and a live one trades his box for his body only out of the lens's sight: Rafi with his board and a hauler up from the turnstiles, Omar on his beat at the west end, two
     on a bench, a kid with a kite out past the canopy, Renee with her coffee at the west end, Jerome and his sax by the payphone (the four of
     Place of Sands' neighbors where it keeps them), a reader and one on her phone on the west bench, two waiting by the
     kite, Mr. Teddy at his window */
  set.figs.push(figure(G, { x: -12.5, z: 3.6, yaw: 0.6, look: look(1, { shirt: PAL.white }), pose: 'surf', props: ['board'],
    id: 'rafi', cast: { body: 'm_shirt', look: L(SK[2], 'locs', HC.dark, CL.black, CL.teal, { shorts: true, shoes: 0x3B3B3B }) } }));
  set.figs.push(figure(G, { x: -10.5, z: 3.9, yaw: 1.2, look: look(2), pose: 'haul', props: ['cooler'] }), figure(G, { x: X(-30), z: Z(41.9), yaw: 1.5, look: look(3, { shirt: PAL.pink }), pose: 'stand',
    id: 'omar', cast: { body: 'm_cop', look: L(SK[4], 'short', HC.black, CL.orange, CL.denim, { hat: 'beanie', hatc: CL.navy, w: 1.1 }) } }));
  set.figs.push(figure(G, { x: X(-20) - 0.45, z: 2.2, yaw: Math.PI, look: look(4), pose: 'sit' }), figure(G, { x: X(-20) + 0.5, z: 2.2, yaw: Math.PI, look: look(5, { shirt: PAL.teal }), pose: 'sleep', h: 0.7, face: 'happy' }));
  set.figs.push(figure(G, { x: 23.5, z: 2.2, yaw: -0.4, look: look(6, { shirt: PAL.honey }), pose: 'wave', props: ['kite'], h: 0.78, live: true }));
  set.figs.push(figure(G, { x: X(-33.6), z: Z(41.1), yaw: 0.4, look: look(7), pose: 'phone', props: ['cup'],
    id: 'renee', cast: { body: 'w_bun', look: L(SK[3], 'bun', HC.brown, CL.scrubs, CL.scrubs, { shoes: 0xE9E7E1 }) } }));
  set.figs.push(figure(G, { x: X(-3.5), z: Z(39.7), yaw: 0, look: look(8, { shirt: PAL.ink2 }), pose: 'sax', props: ['sax'],
    id: 'jerome', cast: { body: 'm_vest', look: L(SK[5], 'short', HC.gray, CL.navy, CL.black, { hat: 'cap', hatc: CL.black }) } }));
  set.figs.push(figure(G, { x: X(-34) - 0.6, z: 2.2, yaw: Math.PI, look: look(9, { hair: 0x8A8A8A }), pose: 'read', props: ['paper'] }));
  set.figs.push(figure(G, { x: 22.0, z: 3.5, yaw: 0.2, look: look(10), pose: 'stand', props: ['bag'] }));
  set.figs.push(figure(G, { x: 20.5, z: 2.6, yaw: 1.9, look: look(11, { shirt: PAL.forest }), pose: 'stand', props: ['pack'] }));
  set.figs.push(figure(G, { x: X(-34) + 0.3, z: 2.2, yaw: Math.PI, look: look(12), pose: 'sitPhone', props: ['phone'] }));
  set.figs.push(figure(G, { x: bx, z: Z(40.9) - 0.34, yaw: Math.PI, look: look(18, { shirt: PAL.paper2 }), pose: 'stand',
    id: 'teddy', cast: { body: 'm_hat', look: L(SK[4], 'gray', HC.gray, CL.cream, CL.brown, { elder: true, hat: 'cap', hatc: CL.teal }) } }));
  /* pigeons along the edge and one on the booth's roof; one that will land later is live (set.pigeon) */
  for (const [px, pz] of [[X(-22), 4.45], [-4.9, 4.42], [17.5, 4.45], [X(-35), 4.4]]) pigeon(S, px, 0.012, pz, px > 0 ? 1 : -1);
  pigeon(S, bx + 0.6, bh + 0.11, bz - 0.5, 1);
  const pg = new THREE.Group(); G.add(pg); pigeon(pg, 0, 0, 0, 1, { st: false }); pg.visible = false; set.pigeon = pg;
  for (const f of set.figs) if (!f.live) freeze(f);
  mergeStatic(G);
  return set;
}
export function pigeon(S, x, y, z, dir, o) {
  const g = 0x6E7580, st = !(o && o.st === false);
  box(S, x, y + 0.01, z, 0.22, 0.13, 0.13, g, { ink: false, ry: dir > 0 ? 0 : Math.PI, st });
  box(S, x + 0.11 * dir, y + 0.1, z, 0.08, 0.08, 0.08, 0x3A4A5A, { ink: false, st }); box(S, x + 0.16 * dir, y + 0.11, z, 0.04, 0.02, 0.02, PAL.honey, { ink: false, st });
}

/* ---- the inside of a car: seats along both walls, windows as real gaps, poles, straps, the lights ----
   The camera sits in here while the world goes by outside. Riders are figures on the benches. */
export function buildCar() {
  const G = new THREE.Group(), S = new THREE.Group(); G.add(S); const C = PAL, L = 18, W = 3.0, set = { group: G, figs: [] };
  box(S, 0, -0.1, 0, L, 0.1, W, 0x7A7D84, NOINK); box(S, 0, 2.3, 0, L, 0.1, W, 0xB5BAC2, NOINK);     /* the floor, the ceiling */
  box(S, 0, 0, 0, L, 0.08, W - 0.4, 0x5A5D64, NOINK);
  for (const s of [-1, 1]) {
    const zc = s * (W / 2);
    /* the wall: panels below the windows, the pillars between them, the band above; the windows are the gaps */
    box(S, 0, 0, zc, L, 1.0, 0.1, SILVER, NOINK); box(S, 0, 1.95, zc, L, 0.35, 0.1, SILVER, NOINK);
    for (const wx of [-8.4, -6.9, -5.3, -3.7, -2.1, -0.5, 0.5, 2.1, 3.7, 5.3, 6.9, 8.4]) box(S, wx, 1.0, zc, 0.3, 0.95, 0.1, SILVER2, NOINK);
    for (const wx of [-7.7, -6.1, -4.5, -2.9, -1.3, 1.3, 2.9, 4.5, 6.1, 7.7]) { box(S, wx, 0.98, zc, 1.3, 0.04, 0.12, IRON, NOINK); box(S, wx, 1.93, zc, 1.3, 0.04, 0.12, IRON, NOINK); }
    /* the doors, shut: three a side; the middle pair on the +z side can open (live) */
    for (const dx of [-6.1, 0, 6.1]) for (const lf of [-1, 1]) {
      if (s > 0 && dx === 0) {
        const g = new THREE.Group(); g.position.set(dx + lf * 0.42, 0, zc); G.add(g);
        box(g, 0, 0, 0, 0.82, 2.25, 0.08, SILVER2, { st: false, ink: false }); box(g, 0, 1.0, -s * 0.05, 0.5, 1.0, 0.02, 0x7FA5B8, { st: false, ink: false });
        g.userData.lf = lf; g.userData.x0 = dx + lf * 0.42; (set.doors = set.doors || []).push(g);
      } else { box(S, dx + lf * 0.42, 0, zc, 0.82, 2.25, 0.08, SILVER2, NOINK); box(S, dx + lf * 0.42, 1.0, zc - s * 0.05, 0.5, 1.0, 0.02, 0x7FA5B8, NOINK); }     /* (the door's window 2 cm in from the leaf's face: in its plane, they fought) */
    }
    /* the benches: a seat and a back, broken by the doors; the poles at the doors; the straps along the ceiling */
    for (const [a, b] of [[-8.8, -7.0], [-5.2, -0.9], [0.9, 5.2], [7.0, 8.8]]) {
      const cx = (a + b) / 2, len = b - a;
      box(S, cx, 0.44, zc - s * 0.45, len, 0.06, 0.5, 0x2A4C8A, NOINK); box(S, cx, 0.5, zc - s * 0.18, len, 0.5, 0.06, 0x2A4C8A, NOINK);
      box(S, cx, 0, zc - s * 0.45, len, 0.44, 0.42, 0x3A3F48, NOINK);
      for (let k = 1; k * 0.55 < len; k++) box(S, a + k * 0.55, 0.47, zc - s * 0.45, 0.02, 0.045, 0.5, IRON, NOINK);     /* (the seats' dividers stand 1.5 cm proud: level with the seat, they fought it) */
    }
    for (const dx of [-7.2, -5.0, 5.0, 7.2]) cyl(S, dx, 0, zc - s * 0.9, 0.03, 2.3, STEEL, NOINK);
    box(S, 0, 2.05, zc - s * 0.75, L - 1, 0.03, 0.03, STEEL, NOINK);
    for (let x = -8; x <= 8; x += 0.8) { box(S, x, 1.84, zc - s * 0.75, 0.018, 0.21, 0.012, IRON, NOINK); box(S, x, 1.81, zc - s * 0.75, 0.1, 0.03, 0.02, C.ink, NOINK); }
    /* the ads above the windows: a row of small cards */
    for (let i = 0; i < 9; i++) box(S, -7.6 + i * 1.9, 2.0, zc - s * 0.06, 1.4, 0.26, 0.02, [C.honey, C.paper, C.pink, C.tealLt, C.ember, C.paper, C.mint, C.honey, C.white][i], NOINK);
  }
  /* the lights down the middle, the end doors, a map by the door */
  for (let x = -7.5; x <= 7.5; x += 2.5) box(S, x, 2.22, 0, 2.0, 0.07, 0.3, C.paper, { ink: false, emissive: 0xFFF8E8, ei: 0.95 });
  for (const s of [-1, 1]) { box(S, s * L / 2, 0, 0, 0.1, 2.3, W, SILVER, NOINK); box(S, s * (L / 2 - 0.03), 0, 0, 0.04, 2.1, 0.8, SILVER2, NOINK); box(S, s * (L / 2 - 0.08), 1.0, 0, 0.02, 0.9, 0.5, 0x7FA5B8, NOINK); }
  sign(S, mapTex(), 2.1, 1.5, W / 2 - 0.06, 1.1, 0.8, { ry: Math.PI });
  /* a hanging strap or two that swing (live) */
  set.sway = [];
  for (const x of [-2.4, 3.2]) { const g = new THREE.Group(); g.position.set(x, 2.05, 0.75); G.add(g); box(g, 0, -0.21, 0, 0.018, 0.21, 0.012, IRON, { ink: false, st: false }); box(g, 0, -0.24, 0, 0.1, 0.03, 0.02, C.ink, { ink: false, st: false }); set.sway.push(g); }
  /* the riders: who is on at Mott Av; more get on along the way (ride.js adds them) */
  /* (the near bench is kept clear between the end sections: the lens runs along it for the pans and the window seat) */
  set.figs.push(figure(G, { x: 7.5, z: -0.8, yaw: 0, look: look(20), pose: 'sitPhone', props: ['phone'] }));
  set.figs.push(figure(G, { x: 8.3, z: -0.8, yaw: 0, look: look(21, { hair: 0x8A8A8A }), pose: 'sleep', face: 'happy' }));
  set.figs.push(figure(G, { x: -7.9, z: -0.8, yaw: 0, look: look(22), pose: 'read', props: ['paper'] }));
  set.figs.push(figure(G, { x: 7.0, z: 0.8, yaw: Math.PI, look: look(23, { shirt: PAL.pink }), pose: 'sit', live: true, act: 'look' }));
  set.figs.push(figure(G, { x: -5.4, z: 0.45, yaw: 0.4, look: look(24), pose: 'strap', props: ['cans'], live: true, act: 'bob' }));     /* at the far pole (the near one is JR's when he rides at the pole) */
  /* the far bench (+z), the one the pole's pan runs along, the windows over their heads: each doing one thing */
  set.figs.push(figure(G, { x: 8.0, z: 0.8, yaw: Math.PI, look: look(25, { shirt: PAL.teal }), pose: 'read', props: ['paper'] }));     /* at the far end: by JR's pole her paper, edge on, ran across his face from every side (and in the second pan she and it flickered) */
  set.figs.push(figure(G, { x: -3.6, z: 0.8, yaw: Math.PI, look: look(26), pose: 'sleep', face: 'happy' }));
  set.figs.push(figure(G, { x: -2.7, z: 0.8, yaw: Math.PI, look: look(27, { shirt: PAL.ember }), pose: 'sit', props: ['cans'], live: true, act: 'bob' }));
  set.figs.push(figure(G, { x: 1.7, z: 0.8, yaw: Math.PI, look: look(28), pose: 'sitPhone', props: ['phone'] }));
  set.figs.push(figure(G, { x: 2.6, z: 0.8, yaw: Math.PI, look: look(29, { shirt: PAL.honey }), pose: 'sitKid', h: 0.72, live: true }));
  set.figs.push(figure(G, { x: 3.3, z: 0.8, yaw: Math.PI, look: look(32, { shirt: PAL.pink }), pose: 'sit', live: true, act: 'look' }));
  set.figs.push(figure(G, { x: 4.5, z: 0.8, yaw: Math.PI, look: look(33), pose: 'sit', props: ['bag'] }));
  for (const f of set.figs) if (!f.live) freeze(f);
  mergeStatic(G);
  return set;
}
/* the subway map by the door: the A in blue down a cream card */
function mapTex() {
  return canvasTex(128, 96, (x) => {
    x.fillStyle = '#EDE6D8'; x.fillRect(0, 0, 128, 96); x.strokeStyle = hex(MTA_BLUE); x.lineWidth = 4; x.beginPath(); x.moveTo(12, 84); x.lineTo(40, 60); x.lineTo(96, 40); x.lineTo(118, 14); x.stroke();
    x.fillStyle = '#fff'; x.strokeStyle = hex(PAL.ink); x.lineWidth = 1.5; for (const [px, py] of [[12, 84], [40, 60], [68, 50], [96, 40], [118, 14]]) { x.beginPath(); x.arc(px, py, 3, 0, 6.28); x.fill(); x.stroke(); }
    x.fillStyle = hex(PAL.ink); x.font = '800 9px ' + FONT; x.fillText('THE A', 8, 14);
  });
}

/* ---- the strips: what goes by the window. A tile `len` long along x; three are laid end to end and recycled ----
   The window the camera looks through is on the car's +z side, so a tile's world is at z > 1.6; the near things (a
   railing, the el's girders, the trestle's posts) give the speed, the far things the place. */
export function buildStrip(kind, len, v) {
  const G = new THREE.Group(), S = new THREE.Group(); G.add(S); const C = PAL; len = len || 48;
  let sd = kind === 'peninsula' ? 11 : kind === 'trestle' ? 23 : kind === 'liberty' ? 37 : 53; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const set = { group: G, kind, len };
  /* what goes by the window faster than it is wide passes a pixel in under a frame: drawn solid it is somewhere new
     each frame, a strobe (the el's braces flashed over 2% of the picture a frame at Liberty Av, the trestle's posts and
     the peninsula's poles 1%; the snap played no part). Those are drawn as what a frame's exposure of them is: a
     streak, as wide as the thing and the way it goes in a frame (at 60 a second), as solid as it covers that */
  const F = [], fast = (x, y, z, w, h, d, color, rz) => F.push({ x, y, z, w, h, d, color, rz: rz || 0 });
  if (kind === 'peninsula') {
    /* the el over the peninsula, six metres up: the railing and the poles going by close, then the bungalows' roofs below
       the window in two rows, their yards and fences, then the beach and the ocean out to the low sun */
    for (let x = -len / 2; x < len / 2; x += 2.2) fast(x, 0.1, 1.9, 0.07, 0.95, 0.07, IRON); box(S, 0, 1.0, 1.9, len, 0.05, 0.05, IRON, NOINK); box(S, 0, 0.55, 1.9, len, 0.03, 0.03, IRON, NOINK);
    box(S, 0, -0.5, 1.5, len, 0.5, 1.5, 0x3A3F48, NOINK);                                       /* the el's edge under the railing */
    const G0 = -5.8;                                                                            /* the street, under the el */
    box(S, 0, G0 - 0.05, 22, len, 0.05, 40, 0x8A8A6A, NOINK);                                   /* the ground: yards, lots */
    box(S, 0, G0, 5.2, len, 0.02, 2.6, C.asphalt, NOINK);                                      /* the street under the el */
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const x = -len / 2 + 2.5 + i * (len / 6) + rnd() * 2 + row * 3.6, z = 9.5 + row * 9 + rnd() * 2.5, w = 4.2 + rnd() * 1.8, d = 5 + rnd() * 2, h = 2.7 + rnd() * 1.4;
      const tone = [0xD9C9A8, C.paper2, 0xB9C9C4, 0x9FB7C9, 0xE8D8B8, 0xC9B07E, 0xBFA48A][(i + row * 3) % 7], roof = [0x5A3A3C, 0x3E4A5A, 0x6E3A2E][(i + row) % 3];
      box(S, x, G0, z, w, h, d, tone, NOINK); tbox(S, x, G0 + h, z, w + 0.3, 0.12, d + 0.4, roof, NOINK); box(S, x, G0 + h, z, w * 0.55, 1.0, d * 0.5, roof, NOINK);
      for (const wx of [-0.25, 0.25]) box(S, x + wx * w, G0 + 1.0, z - d / 2 - 0.02, 0.8, 0.9, 0.04, rnd() < 0.55 ? C.honey : C.navy, { ink: false, emissive: C.honey, ei: 0.3 });
      for (let k = 0; k < 4; k++) fast(x - w / 2 + k * (w / 3), G0, z - d / 2 - 1.6, 0.08, 0.9, 0.08, C.paper2); box(S, x, G0 + 0.82, z - d / 2 - 1.6, w, 0.06, 0.06, C.paper2, NOINK);   /* the picket fence */
      if ((i + row) % 2) ico(S, x + w / 2 + 1.6, G0 + 1.8, z + 1, 1.7 + rnd() * 0.7, [C.olive, C.honey, C.forest, C.ember][(i + row) % 4], { ink: false });
    }
    for (let x = -len / 2 + 3; x < len / 2; x += 12) { fast(x, G0, 3.4, 0.24, 8.2, 0.24, 0x5A4A3A); box(S, x, 2.2, 3.4, 1.4, 0.06, 0.06, 0x5A4A3A, NOINK); box(S, x + 6, 2.15, 3.4, 12, 0.02, 0.02, C.ink, NOINK); }   /* utility poles, their wire at the window */
    box(S, 0, G0 - 0.02, 50, len, 0.02, 16, 0xD9C9A8, NOINK); box(S, 0, G0, 58.5, len, 0.03, 1.6, C.paper, NOINK);   /* the beach, the foam */
    box(S, 0, G0 - 0.04, 120, len, 0.02, 122, 0x2E7F8C, NOINK);                                 /* the ocean, out to the sky */
    for (let i = 0; i < 4; i++) box(S, -len / 2 + i * 12 + rnd() * 4, G0 + 0.05, 47 + rnd() * 6, 1.2, 0.05, 0.8, [C.pink, C.teal, C.honey, C.paper][i], NOINK);      /* towels on the sand */
  } else if (kind === 'trestle') {
    /* the trestle over the bay: the concrete parapet and its posts in the foreground, open water either side, Broad
       Channel's houses on stilts at the start of the tile, gulls */
    box(S, 0, -0.6, 1.6, len, 0.6, 1.2, 0x8A8E96, NOINK); box(S, 0, 0, 1.95, len, 0.5, 0.2, 0x8A8E96, NOINK);
    for (let x = -len / 2; x < len / 2; x += 2.6) fast(x, 0.5, 1.95, 0.08, 0.7, 0.08, IRON); box(S, 0, 1.18, 1.95, len, 0.04, 0.04, IRON, NOINK);
    for (let x = -len / 2; x < len / 2; x += 6) box(S, x, -4, 1.6, 0.6, 3.4, 1.4, 0x6E7580, NOINK);                      /* the piers into the water */
    for (let i = 0; i < 3; i++) {
      const x = -len / 2 + 3 + i * 4.5, z = 7 + i * 2.5;
      for (const [ox, oz] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]]) fast(x + ox, -3.5, z + oz, 0.15, 2.2, 0.15, 0x5A4A3A);
      box(S, x, -1.3, z, 3.2, 2.2, 2.8, [C.paper2, 0xB9C9C4, C.ox][i], NOINK); tbox(S, x, 0.9, z, 3.5, 0.1, 3.1, 0x5A3A3C, NOINK);
      box(S, x + 0.4, -0.5, z - 1.42, 0.7, 0.7, 0.04, C.honey, { ink: false, emissive: C.honey, ei: 0.5 });
    }
    for (let i = 0; i < 6; i++) { const x = -len / 2 + rnd() * len, y = 3 + rnd() * 4, z = 8 + rnd() * 20; for (const s of [-1, 1]) tbox(S, x + s * 0.22, y, z, 0.45, 0.04, 0.08, C.paper, { ink: false, rz: s * 0.5 }); }   /* gulls */
    box(S, 0, -0.9, 1.0, len, 0.02, 0.08, C.honey, NOINK);
  } else if (kind === 'liberty') {
    /* the el over Liberty Ave: the girders in the foreground, the backs of the rowhouses at the window's height, their
       roofs with tanks and antennas, the delis lit down at the street */
    /* (the steel stands 1.7 m off the car's side: half a metre off, a column 3 cm from the lens went by half the picture
       in a frame, and even as a streak the picture strobed dark once a bay) */
    box(S, 0, -0.5, 2.1, len, 0.5, 2.6, 0x3A3F48, NOINK);
    for (let x = -len / 2; x < len / 2; x += 3.5) { fast(x, -0.5, 3.2, 0.26, 3.2, 0.26, IRON); fast(x + 1.75, 0.5, 3.2, 3.9, 0.12, 0.08, IRON, 0.55); }
    box(S, 0, 2.5, 3.2, len, 0.12, 0.3, IRON, NOINK);
    box(S, 0, -8, 12, len, 0.1, 26, C.asphalt, NOINK);
    let x = -len / 2 + 1;
    while (x < len / 2 - 2) {
      const w = 5.2 + rnd() * 2.4, h = 0.2 + rnd() * 1.4, z = 9.5 + rnd() * 1.5, tone = [C.brick, 0x8A3E3A, C.brick2, 0x3E4A5A, 0x6E5A4A][Math.floor(rnd() * 5)];
      box(S, x + w / 2, -8, z + 4, w - 0.3, 8 + h, 8, tone, { ink: false, open: 'y+' }); box(S, x + w / 2, h - 0.4, z + 4, w + 0.1, 0.4, 8.4, C.ink2, NOINK);     /* (the cornice is the roof: the house's own top, level with it, fought it) */
      for (let fl = 0; fl < 3; fl++) for (let c = 0; c < 2; c++) { const k = Math.floor(rnd() * 7); box(S, x + w * (0.3 + c * 0.4), -6.6 + fl * 2.8, z - 0.02, 0.9, 1.4, 0.04, k < 3 ? C.honey : k === 3 ? C.tealDk : C.navy, { ink: false, emissive: k < 3 ? C.ember : k === 3 ? C.tealLt : C.navy, ei: k < 3 ? 0.7 : 0.3 }); }
      if (rnd() < 0.5) { cyl(S, x + w * 0.6, h + 1.0, z + 4, 0.8, 1.4, C.ox, NOINK); for (const [ox, oz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) fast(x + w * 0.6 + ox, h, z + 4 + oz, 0.1, 1.0, 0.1, IRON); }
      else { fast(x + w * 0.3, h, z + 3, 0.06, 2.2, 0.06, STEEL); for (let k = 0; k < 3; k++) box(S, x + w * 0.3, h + 1.2 + k * 0.35, z + 3, 1.2 - k * 0.3, 0.03, 0.03, STEEL, NOINK); }
      if (rnd() < 0.6) box(S, x + w * 0.5, -5.2, z - 0.4, 2.4, 0.5, 0.1, rnd() < 0.5 ? C.ember : C.tealLt, { ink: false, emissive: C.honey, ei: 0.9 });     /* a store's sign lit, down at the street */
      x += w + 0.6;
    }
    for (let px = -len / 2 + 2; px < len / 2; px += 9) { fast(px, -8, 4.2, 0.24, 7.5, 0.24, 0x3A3A3A); box(S, px, -1.2, 4.2, 0.4, 0.5, 0.3, C.ink, NOINK); box(S, px, -1.3, 4.0, 0.5, 0.12, 0.2, C.sodium, { ink: false, emissive: C.sodium, ei: 1.0 }); }   /* the street lamps below */
  } else {
    /* the tunnel: the near wall and its lights strobing past, cables, a signal; the other track's wall further off */
    box(S, 0, -2.5, 3.2, len, 6.5, 0.6, 0x1A1D24, NOINK); box(S, 0, -2.5, -4.0, len, 6.5, 0.6, 0x1A1D24, NOINK);
    for (let x = -len / 2; x < len / 2; x += 1.6) { fast(x, -2.5, 2.9, 0.4, 6.5, 0.12, 0x272B34); fast(x, -2.5, -3.7, 0.4, 6.5, 0.12, 0x272B34); }
    for (let x = -len / 2 + 1; x < len / 2; x += 2.4) box(S, x, 1.45, 2.85, 0.9, 0.18, 0.1, C.paper, { ink: false, emissive: 0xFFF5E0, ei: 1.3 });       /* the lights going by, a strobe at speed */
    for (let x = -len / 2 + 7; x < len / 2; x += 16) fast(x, 0.55, 2.84, 0.22, 0.22, 0.08, C.honey);   /* the amber marker lamps low on the wall */
    for (const y of [2.2, 2.45]) box(S, 0, y, 2.82, len, 0.05, 0.05, C.ink, NOINK);
    fast(-len / 2 + 4, 0.6, 2.8, 0.3, 0.9, 0.15, C.ink); fast(-len / 2 + 4, 1.2, 2.72, 0.14, 0.14, 0.04, C.red); fast(-len / 2 + 4, 0.8, 2.72, 0.14, 0.14, 0.04, C.mint);
    box(S, 0, -2.6, 1.8, len, 0.1, 2.2, C.dark, NOINK);
  }
  if (F.length) { const k = streaks(F, (v || 0) / 60); G.add(k); set.streak = k.material.userData.streak; }
  /* what goes by the window holds to no grid: a long rail or a roof's edge, moving along its own length, had its
     corners snapped a pixel this way and then that as they went, and the edge between them flickered a row at a time
     (with the snap, the peninsula's and the trestle's views out flashed six times what they did without it) */
  const st = mergeStatic(G);
  (st.parent ? st : G).traverse((o) => {     /* (G itself when a test keeps every box its own: __KCL_NOMERGE) */
    if (!o.isMesh || o.userData.ink || o.material.userData.nosnap) return;
    const m = o.geometry.attributes.color ? toonMat({ vertexColors: true }) : psxify(o.material.clone()); m.userData.nosnap = true; o.material = m;
  });
  return set;
}
/* the streaks, one draw: each thing's box as it is, coloured as itself; the shader stretches it along the way the
   strip goes (its side ahead pushed on, its side behind pushed back: a bar on the slant, rz, by the side of its
   thickness it is on) by uStreak, the way it goes in two frames, and makes it as solid as the part of that it covers,
   w / (w + uStreak), w its width across the way. Two frames' way, not one: a thing narrower than a frame's way, drawn
   one frame's way long, still covered a pixel for a single frame now and then, and flashed (v0.2.42's streaks did).
   The ride sets uStreak from the strip's speed and the frames' real pace (`streak` below), so a phone drawing 40 a
   second gets longer streaks and one drawing 120 shorter */
function streaks(F, s) {
  const geos = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Color();
  const unit = UNIT.box.toNonIndexed(); unit.deleteAttribute('uv');
  for (const f of F) {
    const g = unit.clone(), P = g.attributes.position, sn = Math.sin(f.rz), wa = f.rz ? f.h / Math.abs(sn) : f.w;
    const side = new Float32Array(P.count), wid = new Float32Array(P.count).fill(wa);
    for (let i = 0; i < P.count; i++) side[i] = f.rz ? (P.getY(i) < 0.5 ? 1 : -1) * Math.sign(sn) : Math.sign(P.getX(i));
    m4.compose(v.set(f.x, f.y, f.z), q.setFromEuler(e.set(0, 0, f.rz)), new THREE.Vector3(f.w, f.h, f.d)); g.applyMatrix4(m4);
    c.setHex(f.color); const col = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) col.set([c.r, c.g, c.b, 1], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('aSide', new THREE.BufferAttribute(side, 1)); g.setAttribute('aW', new THREE.BufferAttribute(wid, 1)); geos.push(g);
  }
  const m = toonMat({ vertexColors: true, transparent: true, depthWrite: false }), base = m.onBeforeCompile, key = m.customProgramCacheKey, U = { value: 2 * s };
  m.userData.nosnap = true;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.uStreak = U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSide; attribute float aW; uniform float uStreak; varying float vStreakA;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += aSide * uStreak * 0.5; vStreakA = aW / (aW + uStreak);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStreakA;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vStreakA;');
  };
  m.customProgramCacheKey = () => key() + 'k'; m.userData.streak = U;
  const mesh = new THREE.Mesh(mergeGeometries(geos, false), m);
  mesh.geometry.computeBoundingSphere(); mesh.geometry.boundingSphere.radius += 2; mesh.name = 'streaks';      /* (culled: a strip's tiles and its other side are mostly out of the picture; the sphere is grown for the stretch) */
  return mesh;
}

/* ---- the sky over the ride: a dome on the camera whose colours the ride sets, with a sun that can sit on the horizon ---- */
export function buildSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color(0x0B1626) }, uMid: { value: new THREE.Color(0x1F7F8C) }, uHor: { value: new THREE.Color(0xBF5A24) }, uSun: { value: new THREE.Vector4(0, 0.2, 1, 0) }, uSunCol: { value: new THREE.Color(0xFF7A1A) }, uStars: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uTop, uMid, uHor, uSunCol; uniform vec4 uSun; uniform float uStars, uT;
      float bayer(vec2 p){ vec2 q=floor(mod(p,4.0)); float x=q.x,y=q.y; return (mod(x+y*4.0+mod(x,2.0)*8.0+mod(y,2.0)*4.0,16.0)+0.5)/16.0; }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0);
        vec3 col=mix(uMid,uTop,smoothstep(0.05,0.6,h)); col=mix(uHor,col,smoothstep(0.0,0.16,h));
        if(uSun.w>0.0){ vec3 s=normalize(uSun.xyz); float c=dot(d,s); col+=uSunCol*0.55*smoothstep(0.86,0.995,c)*uSun.w; col=mix(col,uSunCol*1.3,step(1.0-uSun.w*0.0025,c)); }
        vec2 sp=d.xz/(d.y+0.25)*140.0; vec2 cell=floor(sp); float st=step(0.985,hash(cell))*smoothstep(0.08,0.4,h)*step(length(fract(sp)-0.5),0.22); col+=vec3(st)*uStars*(0.5+0.5*sin(uT*2.0+hash(cell+1.0)*6.0));
        float dth=bayer(gl_FragCoord.xy); col=floor(col*18.0+dth)/18.0;
        gl_FragColor=vec4(col,1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 14), m); mesh.frustumCulled = false; mesh.visible = false;
  return mesh;
}

/* ---- the water for the trestle and the far planes: one big plane, a sun streak drawn on it ---- */
export function buildWater(len) {
  const tex = canvasTex(128, 128, (x) => { x.fillStyle = hex(0x1F5F6E); x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(255,200,120,.35)'; for (let i = 0; i < 90; i++) x.fillRect((i * 37) % 128, (i * 53) % 128, 1 + (i % 3), 1); }, { repeat: [60, 20] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 3 + 200, 160), toonMat({ map: tex, color: 0xffffff })); m.rotation.x = -Math.PI / 2;
  return m;
}
/* ---- a plane coming down into JFK: a small jet with a blinking light, drawn across the sky by ride.js ---- */
export function buildJet(parent) {
  const g = new THREE.Group(); parent.add(g);
  box(g, 0, 0, 0, 3.2, 0.5, 0.5, PAL.paper, { st: false, ink: false }); box(g, 0.2, 0.1, 0, 1.0, 0.1, 3.2, PAL.paper, { st: false, ink: false }); box(g, -1.3, 0.4, 0, 0.6, 0.9, 0.1, PAL.paper, { st: false, ink: false });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.3, 0.3, 1), color: 0xFF4040, transparent: true, depthWrite: false })); sp.scale.setScalar(0.9); sp.position.set(0, 0.5, 0); g.add(sp);
  return { group: g, blink: sp };
}
export { textTex, bulletTex };
