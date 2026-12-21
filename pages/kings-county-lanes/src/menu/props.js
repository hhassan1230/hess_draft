/* ---------- the menu's things, built into the alley ----------
   The front door's menu is not laid over the game: it is written on things that stand in the street and the room, and
   they stay there when the menu has gone. Built here:
   - the entrance: two glass doors with PLAY in gold leaf, a sidelight either side with a poster taped inside it (PRO
     SHOP on the left as you face the door, OPTIONS on the right), the readerboard under the marquee with the alley's
     name, and a real opening in the wall (street.js and hub.js leave the gap) so the lens can go through when the doors
     swing in;
   - the overhead console: a CRT and a strip of three buttons that comes down out of a hatch in the ceiling over the
     ball return between lanes 3 and 4, and goes back up before anyone bowls;
   - the pro shop: two columns of cubbies on the left wall between the jukebox and the vending machine, a ball and a
     shelf tag in each, and a tag that goes back to the door;
   - Pearl's clipboard, propped on the end of her counter, on the right as you walk in.
   The words on all of them are faces.js. Everything that moves (the doors, the console, the balls, the tags) is its
   own mesh; the rest goes into the merged static draw. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, mat, toonMat, PAL, UNIT, inkChild, decal, crispFace } from '../core/render.js';
import { SILL } from '../world/floorplan.js';
import { solid } from '../world/collide.js';
import { surface, drawDoor, drawSide, drawSideBack, drawReader, drawCRT, drawStrip, drawTag, drawShopSign, drawClip } from './faces.js';
import { BALLS, ballTex, current as curBall } from '../bowling/balls.js';

export const PROPS = { door: null, sides: [], backs: [], reader: null, cons: null, shop: null, clip: null, ball: null };
/* the opening in the front wall: hub.js and street.js build around it */
export const ENTRY = { x0: -2.27, x1: 2.27, top: 2.42 };
const NO = { st: false, ink: false };

/* a plane with a surface on it, lit from inside (signs, glass) or only by itself (the CRT) */
function face(parent, S, w, h, opts) {
  opts = opts || {};
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), opts.screen
    ? toonMat({ map: S.tex, color: 0x000000, emissive: 0xffffff, emissiveMap: S.tex, emissiveIntensity: opts.e || 1 })
    : toonMat({ map: S.tex, color: 0xffffff, emissive: 0xffffff, emissiveMap: S.tex, emissiveIntensity: opts.e != null ? opts.e : 0.5 }));
  if (opts.side) m.material.side = opts.side;
  decal(m.material);                 /* a face is a sheet on something (a board, a door, a console): millimetres off it, and the snap had the two trading places */
  crispFace(m);                      /* its words at the screen's pixels while the menu is up (render.js CRISP) */
  m.userData.surf = S; S.meshes.push(m); parent.add(m);
  return m;
}
/* the plain boxes under a group that moves (a door leaf, the console, the clipboard) as one vertex-coloured mesh, in
   the group's own space, so they turn and slide with it: a draw call where there were six */
function mergeLocal(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), geos = [], kill = [], m4 = new THREE.Matrix4(), col = new THREE.Color();
  g.traverse((m) => {
    if (!m.isMesh || m.userData.surf || m.userData.hit || m.userData.keep || m.material.map || m.userData.color == null) return;
    if (m.material.emissive && m.material.emissiveIntensity > 0 && m.material.emissive.getHex() !== 0) return;      /* lights keep their glow */
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld));
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const n = geo.attributes.position.count, c = new Float32Array(n * 3); col.setHex(m.userData.color);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geos.push(geo); kill.push(m);
  });
  if (geos.length < 2) return;
  for (const m of kill) m.parent.remove(m);
  g.add(new THREE.Mesh(mergeGeometries(geos, false), mat(0xffffff, { vcol: true })));
}
/* a plane that shows only a slice of its surface's canvas (u0..u0+du): the two door leaves share one */
function sliceUV(geo, u0, du) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * du); uv.needsUpdate = true; }

/* ---- the entrance (from street.js). z0: the front wall's inside face ---- */
export function buildEntrance(G, S, z0) {
  const zc = z0 - 0.15, C = PAL;
  /* the storefront's frame: jambs, the mullions between doors and sidelights, the header, kick panels, the sill */
  for (const sx of [-1, 1]) {
    box(S, sx * 0.965, 0, zc, 0.06, 2.42, 0.18, C.ink2);
    box(S, sx * 2.235, 0, zc, 0.07, 2.42, 0.22, C.ink2);
    box(S, sx * 1.6, 0, zc, 1.21, 0.42, 0.08, C.ink2, { ink: false });
  }
  box(S, 0, 2.3, zc, 4.54, 0.12, 0.22, C.ink2, { ink: false });
  /* the sill: in the wall's thickness and 5 cm into the room, where the plan has it (the sidewalk stops at the wall's
     outer face and the carpet is cut round it: it used to lap 21 cm over one and 15 over the other, a centimetre and a
     half above them, and blinked at the doorstep); deep, so a seam beside it shows steel */
  box(S, 0, SILL.base, (SILL.z0 + SILL.z1) / 2, SILL.half * 2, SILL.top - SILL.base, SILL.z1 - SILL.z0, C.steel, { ink: false });
  /* the doors: one canvas for both leaves' glass (PLAY across them); each leaf turns on its own hinge */
  const dS = surface(352, 378, drawDoor, { gap: [160, 192], sub: null, build: '' });
  const leaves = [];
  for (const s of [1, -1]) {                                   /* s=1: the leaf on +x (the left one, from the street); it swings in by turning + */
    const pv = new THREE.Group(); pv.position.set(s * 0.95, 0, zc); G.add(pv);
    const dir = -s, X = (k) => dir * k;
    box(pv, X(0.035), 0.02, 0, 0.07, 2.28, 0.06, C.ox, NO); box(pv, X(0.905), 0.02, 0, 0.07, 2.28, 0.06, C.ox, NO);
    box(pv, X(0.47), 2.16, 0, 0.8, 0.14, 0.06, C.ox, NO); box(pv, X(0.47), 0.02, 0, 0.8, 0.27, 0.06, C.ox, NO);
    box(pv, X(0.8), 0.52, -0.055, 0.035, 0.36, 0.035, C.steel, NO);           /* the pull, outside, between the line on the glass and the sticker */
    box(pv, X(0.47), 1.0, 0.045, 0.72, 0.045, 0.045, C.steel, NO);           /* the push bar, inside */
    mergeLocal(pv);
    const gm = face(pv, dS, 0.8, 1.87, { e: 0.6, side: THREE.DoubleSide });
    gm.position.set(X(0.47), 0.29 + 0.935, -0.004); gm.rotation.y = Math.PI;
    const u0 = s > 0 ? 0 : 192 / 352; sliceUV(gm.geometry, u0, 160 / 352); gm.userData.u0 = u0; gm.userData.du = 160 / 352;
    leaves.push({ pv, s });
  }
  dS.redraw();
  /* the sidelights: night glass with a poster taped inside. PRO SHOP on +x (the left, from the street), OPTIONS on -x.
     Two sheets back to back, each seen from its own side: the print faces the street, and the room gets the glass and
     the poster's blank back (as one two-sided sheet, PRO SHOP and OPTIONS read backwards beside the bowler in every
     close-up from the lanes). PLAY on the doors is gold leaf on the glass itself, which does read backwards inside */
  const sides = [], backs = [];
  for (const [sx, kind] of [[1, 'shop'], [-1, 'options']]) {
    const sS = surface(200, 310, drawSide, { kind });
    const m = face(G, sS, 1.21, 1.88, { e: 0.55 }); m.position.set(sx * 1.6, 0.42 + 0.94, zc - 0.012); m.rotation.y = Math.PI;
    sS.redraw(); sides.push(sS);
    const bS = surface(200, 310, drawSideBack, { kind });
    const b = face(G, bS, 1.21, 1.88, { e: 0.4 }); b.position.copy(m.position);
    bS.redraw(); backs.push(bS);
  }
  /* the readerboard: under the marquee, the alley's name in black letters on a lit board */
  box(S, 0, 2.27, z0 - 0.75, 5.6, 0.88, 0.5, C.ink2);
  const rS = surface(528, 80, drawReader, {});
  const rm = face(G, rS, 5.3, 0.8, { e: 0.6 }); rm.position.set(0, 2.71, z0 - 1.01); rm.rotation.y = Math.PI;      /* a centimetre off its box, like BOWL over it */
  rS.redraw();
  PROPS.door = { leaves, surf: dS, open: 0 }; PROPS.sides = sides; PROPS.backs = backs; PROPS.reader = rS;
}
/* the doors open (k 0..1): each leaf swings in about its hinge */
export function doorsOpen(k) {
  const D = PROPS.door; if (!D) return; D.open = k;
  const a = 1.48 * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
  for (const l of D.leaves) l.pv.rotation.y = l.s * a;
}

/* ---- the overhead console (from hub.js): its group hangs from a pole in a hatch over the ball return ---- */
export const CONS_AT = { x: -0.9, z: -2.75, up: 6.3, down: 2.82 };
export function buildConsole(I, S) {
  const C = PAL, G = new THREE.Group(); G.position.set(CONS_AT.x, CONS_AT.up, CONS_AT.z); G.rotation.set(-0.2, Math.PI, 0); I.add(G);
  /* the cabinet: as little bezel as a set from then had, so the screen is as big as the console allows */
  box(G, 0, -0.6, 0, 1.36, 1.22, 0.62, C.ink2, { st: false });
  box(G, 0, -0.42, -0.5, 1.0, 0.86, 0.42, C.ink, { st: false });
  box(G, 0, -0.35, 0.29, 1.2, 0.93, 0.05, C.ink, NO);
  box(G, 0.655, -0.49, 0.31, 0.04, 0.04, 0.02, C.red, { st: false, ink: false, emissive: C.red, ei: 0.9 });            /* the tally light */
  cyl(G, 0, 0.62, -0.05, 0.045, 3.4, C.steel, NO);
  mergeLocal(G);
  const crt = surface(320, 240, drawCRT, { page: 'bowl', rows: [], header: ['LANES 3 · 4', ''] });
  const scr = face(G, crt, 1.12, 0.84, { screen: true, e: 1 }); scr.position.set(0, 0.115, 0.331);
  const strip = surface(388, 52, drawStrip, { buttons: [] });
  const sm = face(G, strip, 1.24, 0.166, { e: 0.7 }); sm.position.set(0, -0.47, 0.331);
  crt.redraw(); strip.redraw();
  /* the hatch it comes out of: a dark slot in the ceiling with a steel lip */
  box(S, CONS_AT.x, 5.15, CONS_AT.z, 1.5, 0.05, 0.85, C.dark, { ink: false });
  for (const dz of [-0.45, 0.45]) box(S, CONS_AT.x, 5.12, CONS_AT.z + dz, 1.58, 0.06, 0.06, C.steel, { ink: false });
  PROPS.cons = { group: G, screen: scr, crt, strip, k: 0 };
}

/* ---- the pro shop (from hub.js): cubbies against the left wall, facing into the room ---- */
export const SHOP_AT = { x: 12.27, z: -3.5 };
/* four rows of two since v0.2.57 (seven balls and the way back), 0.47 m apart: row 0 is the top. The tag hangs in
   front of the cubby's foot and the ball stands over it, its top 4 mm under the shelf above: at 0.42 apart the tags
   hid a third of every ball */
const CELLS = [[0, 0, 'house'], [0, 1, 'purple'], [1, 0, 'teal'], [1, 1, 'cat'], [2, 0, 'boardwalk'], [2, 1, 'subway'], [3, 0, 'multiverse'], [3, 1, 'back']];
const ROWS = 4, PITCH = 0.47, BASE = 0.78, STAND = 0.17;
export function buildShop(I, S) {
  const C = PAL, G = new THREE.Group(); G.position.set(SHOP_AT.x, 0, SHOP_AT.z); G.rotation.y = -Math.PI / 2; I.add(G);
  /* the carcass (static: built under S at the same place, so it merges) */
  const H = new THREE.Group(); H.position.copy(G.position); H.rotation.copy(G.rotation); S.add(H);
  box(H, 0, 0, 0, 1.26, 0.78, 0.46, C.counter); box(H, 0, 0.76, 0.01, 1.3, 0.04, 0.5, C.ink2, { ink: false });
  box(H, 0, BASE, -0.21, 1.24, ROWS * PITCH, 0.04, C.pine, { ink: false });
  for (const x of [-0.6, 0, 0.6]) box(H, x, BASE, 0, 0.04, ROWS * PITCH, 0.44, C.pine, { ink: false });
  for (let k = 1; k <= ROWS; k++) box(H, 0, BASE + k * PITCH - 0.02, 0, 1.24, 0.04, 0.44, C.pine, { ink: false });
  const signS = surface(256, 64, drawShopSign, {});
  const sg = face(G, signS, 1.3, 0.32, { e: 0.6 }); sg.position.set(0, BASE + ROWS * PITCH + 0.24, 0.12); signS.redraw();
  const cells = [];
  for (const [r, c, id] of CELLS) {
    const x = c ? 0.3 : -0.3, fl = BASE + 0.02 + PITCH * (ROWS - 1 - r);
    const tag = surface(220, 88, drawTag, { id: id === 'back' ? 'back' : 'ball:' + id, back: id === 'back' });
    const tm = face(G, tag, 0.48, 0.192, { e: 0.35 }); tm.position.set(x, fl + 0.08, 0.17); tm.rotation.x = -0.22;
    box(H, x, fl + PITCH - 0.06, 0.19, 0.44, 0.025, 0.03, C.cap, { ink: false });          /* the lamp strip over the cubby, under the shelf above (the lit one is PROPS.shop.lamp) */
    const cell = { id, tag, tagMesh: tm, x, fl, ball: null, mesh: null };
    if (id !== 'back') {
      const b = BALLS.find(bb => bb.id === id); cell.ball = b;
      cyl(H, x, fl, -0.06, 0.06, STAND, C.ink2, { ink: false });
      const bm = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 9), toonMat({ map: ballTex(b), color: 0xffffff, emissive: 0x000000 }));
      bm.position.set(x, fl + STAND + 0.118, -0.06); bm.rotation.y = 0.9; bm.userData.restY = fl + STAND + 0.118; G.add(bm); inkChild(bm, 1.07);
      bm.userData.hit = 'ball:' + id; cell.mesh = bm;
    } else {
      /* the ticket jar: a glass jar, as many stubs in it as you have tickets */
      cyl(G, x - 0.12, fl, -0.05, 0.085, 0.2, C.glass, { st: false, ink: false, emissive: C.tealLt, ei: 0.15 });
      const stubs = new THREE.Group(); stubs.position.set(x - 0.12, fl + 0.02, -0.05); G.add(stubs); cell.stubs = stubs;
      const pin = new THREE.Mesh(UNIT.cyl6, toonMat({ color: C.paper })); pin.scale.set(0.07, 0.3, 0.07); pin.position.set(x + 0.14, fl, -0.05); G.add(pin); inkChild(pin, 1.12);
    }
    tag.redraw(); cells.push(cell);
  }
  solid(SHOP_AT.x, 0, SHOP_AT.z, 0.46, BASE + ROWS * PITCH + 0.45, 1.3, 'wood');
  const lamp = new THREE.Mesh(UNIT.box, toonMat({ color: C.honey, emissive: C.honey, emissiveIntensity: 1.3 })); lamp.scale.set(0.445, 0.03, 0.035); lamp.visible = false; G.add(lamp);
  PROPS.shop = { group: G, cells, sign: signS, lamp };
}
/* the lamp over the ball in your hands */
export function shopLamp(id) {
  const S = PROPS.shop; if (!S) return; const c = S.cells.find(cc => cc.ball && cc.ball.id === id);
  S.lamp.visible = !!c; if (c) S.lamp.position.set(c.x, c.fl + PITCH - 0.06, 0.19);
}
/* the jar shows the tickets you have (up to a jarful), as one mesh */
export function shopStubs(n) {
  const cell = PROPS.shop && PROPS.shop.cells.find(c => c.stubs); if (!cell) return;
  const g = cell.stubs; while (g.children.length) { const m = g.children[0]; g.remove(m); if (m.geometry !== UNIT.box) m.geometry.dispose(); }
  for (let i = 0; i < Math.min(9, n || 0); i++) { const col = i % 2 ? PAL.ember : PAL.paper, m = new THREE.Mesh(UNIT.box, mat(col)); m.userData.color = col; m.scale.set(0.06, 0.012, 0.035); m.position.set(((i * 37) % 7 - 3) * 0.012, 0.02 + i * 0.016, ((i * 53) % 5 - 2) * 0.012); m.rotation.y = i * 0.9; g.add(m); }
  mergeLocal(g);
}

/* ---- Pearl's clipboard (from hub.js): on the end of the counter, propped back, facing into the room ---- */
export const CLIP_AT = { x: -6.55, y: 1.13, z: -8.6 };
export function buildClipboard(I, S) {
  const C = PAL, G = new THREE.Group(); G.position.set(CLIP_AT.x, CLIP_AT.y, CLIP_AT.z); G.rotation.set(-0.38, Math.PI / 2, 0, 'YXZ'); I.add(G);
  box(G, 0, 0, 0, 0.42, 0.58, 0.014, C.leather, NO);
  box(G, 0, 0.515, 0.02, 0.17, 0.065, 0.032, C.steel, NO);
  box(G, 0, 0.555, 0.012, 0.07, 0.03, 0.018, C.steel, NO);
  const back = new THREE.Mesh(UNIT.box, mat(C.steel)); back.userData.color = C.steel; back.scale.set(0.24, 0.02, 0.26); back.position.set(0, -0.005, -0.12); back.rotation.x = 0.38; G.add(back);   /* the wire stand */
  mergeLocal(G);
  const cS = surface(256, 342, drawClip, { tab: 'audio', tabs: [], rows: [], foot: [] });
  const pm = face(G, cS, 0.37, 0.494, { e: 0.28 }); pm.position.set(0, 0.04 + 0.247, 0.009); pm.name = 'clipboard';
  cS.redraw();
  PROPS.clip = { group: G, surf: cS, mesh: pm };
}

/* ---- the ball in his hands while the menu is up (the lane's own ball belongs to the lane) ---- */
export function buildMenuBall(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 9), toonMat({ map: ballTex(curBall()), color: 0xffffff }));
  inkChild(m, 1.07); m.visible = false; scene.add(m); PROPS.ball = m;
  return m;
}
