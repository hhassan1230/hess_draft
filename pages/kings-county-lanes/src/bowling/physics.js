/* ---------- the lane: ball, pins, oil ----------
   cannon-es runs the ball and the ten pins; the room around them stays hand-made. The lane is two slabs, oiled for the
   first forty feet and dry after, so a ball with side roll skids and then hooks the way a real one does. Kickbacks
   either side of the deck send pins back into the rack. Every pin has a face; the pupils follow the ball. */
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { scene, mat, toonMat, canvasTex, hex, PAL, INK, INKS, OUTLINES, UNIT } from '../core/render.js';
import { LANE, LANES, PIN_SPOTS, LIVE, cushionKick } from '../world/hub.js';
import { PIT } from '../world/floorplan.js';
import { AU } from '../core/audio.js';
import { muAt as oilMu, trackStart, trackPush } from './oil.js';

export const PHYS = {
  world: null, ball: null, ballMesh: null, pins: [], laneX: 0, on: false, t: 0, released: false, firstHit: 0, gutter: false, pit: false,
  mats: {}, bodies: [], events: [], ballR: 0.1085, settleT: 0, lastHitSnd: 0, boost: 1, aim: null, lastBallZ: 0, headZ: 0, headX: 0, crossedHead: false,
  laneI: 2, seed: 1, astral: false, pinMat: null, cmBC: null, cmPC: null, cushT: -1, noRec: false,
  /* carry: drive is how much of cannon's sideways deflection the ball shrugs off on the deck (a cartoon's weight), pinE
     the pins' liveliness off each other, kick the cartoon impulse into a pin the ball hits hard */
  tune: { driveLo: 0.48, driveHi: 0.9, angRef: 0.035, rackLo: 0.28, rackRef: 0.025, pinE: 0.75, kick: 1, drive: null },
  /* rackLo and rackRef are a full rack's: there a straight ball deflects more off the headpin and a ball that hooks in
     drives through, so a Perfect hook on its line strikes about twice as often as a Perfect straight one (test/feel/hook.mjs:
     Perfects at powers 0.7 to 0.9 on fresh oil). A spare, and lane five's splits, keep driveLo and angRef: the tips were
     measured with them */
  drive: 0, entry: 0,
};
/* the pins' cartoon kick needs a little scatter; a seeded one, so the same throw does the same thing */
function rand() { let t = (PHYS.seed = (PHYS.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const R = 0.1085, PIN_H = 0.381, PIN_M = 1.55, DRY_Z = 12.2;
const FIXED = 1 / 120;
let acc = 0;
const UPV = new CANNON.Vec3(0, 1, 0), tmpUp = new CANNON.Vec3();
let stepN = 0;
/* ---- the replay's tape: the ball and the ten pins, sixty times a second, from just before the deck ---- */
const REC = { on: false, n: 0, frames: [] };
function recFrame() {
  const f = new Float32Array(78), b = PHYS.ball; let k = 0;
  f[k++] = PHYS.t; f[k++] = b.position.x; f[k++] = b.position.y; f[k++] = b.position.z; f[k++] = b.quaternion.x; f[k++] = b.quaternion.y; f[k++] = b.quaternion.z; f[k++] = b.quaternion.w;
  for (const p of PHYS.pins) { const q = p.body.quaternion, o = p.body.position; f[k++] = o.x; f[k++] = o.y; f[k++] = o.z; f[k++] = q.x; f[k++] = q.y; f[k++] = q.z; f[k++] = q.w; }
  REC.frames.push(f);
}
export function replayAvailable() { return REC.frames.length > 30; }
/* play the tape back: from a little before the first hit, at a speed (0.5 = half), the meshes only; done() at the end */
export function replayStart(speed, done) {
  if (!replayAvailable()) { done && done(); return false; }
  const t0 = Math.max(REC.frames[0][0], (PHYS.firstHit || REC.frames[0][0]) - 0.45);
  PHYS.replay = { t: t0, t1: Math.min(REC.frames[REC.frames.length - 1][0], t0 + 2.4), speed: speed || 0.5, done, i: 0, vis: PHYS.pins.map(p => p.group.visible) };
  for (const p of PHYS.pins) { p.group.visible = true; p.vis.hide = 0; p.vis.scale = 1; }
  PHYS.ballMesh.visible = true;
  return true;
}
export function replayStop() { const r = PHYS.replay; if (!r) return; PHYS.replay = null; PHYS.pins.forEach((p, i) => { p.group.visible = r.vis[i]; }); syncMeshes(); const d = r.done; r.done = null; d && d(); }
export function replayTick(raw) {
  const r = PHYS.replay; if (!r) return false;
  r.t += raw * r.speed;
  if (r.t >= r.t1) { replayStop(); return false; }
  const F = REC.frames; while (r.i < F.length - 2 && F[r.i + 1][0] <= r.t) r.i++;
  const a = F[r.i], c = F[Math.min(F.length - 1, r.i + 1)], u = Math.max(0, Math.min(1, (r.t - a[0]) / Math.max(1e-4, c[0] - a[0])));
  const lerp = (j) => a[j] + (c[j] - a[j]) * u;
  PHYS.ballMesh.position.set(lerp(1), lerp(2), lerp(3)); PHYS.ballMesh.quaternion.set(lerp(4), lerp(5), lerp(6), lerp(7)).normalize();
  for (let i = 0; i < 10; i++) { const p = PHYS.pins[i], o = 8 + i * 7; p.group.position.set(lerp(o), lerp(o + 1), lerp(o + 2)); p.group.quaternion.set(lerp(o + 3), lerp(o + 4), lerp(o + 5), lerp(o + 6)).normalize(); p.mesh.scale.set(1, 1, 1); p.mesh.position.y = -PIN_H / 2; }
  PHYS.ballShadow.visible = false;
  return true;
}

function pinTex() {
  return canvasTex(16, 64, (x) => {
    x.fillStyle = hex(PAL.white); x.fillRect(0, 0, 16, 64);
    x.fillStyle = hex(PAL.red); x.fillRect(0, 37, 16, 2); x.fillRect(0, 42, 16, 2);
    x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 0, 16, 4);
  });
}
function pinGeo() {
  const pts = [[0, 0], [0.046, 0], [0.058, 0.04], [0.06, 0.12], [0.05, 0.2], [0.03, 0.26], [0.028, 0.3], [0.04, 0.34], [0.036, 0.37], [0.012, 0.381], [0, 0.381]].map(p => new THREE.Vector2(p[0], p[1]));
  const g = new THREE.LatheGeometry(pts, 8); g.computeVertexNormals(); return g;
}
function ballTex() {
  return canvasTex(64, 32, (x) => {
    x.fillStyle = hex(PAL.plum); x.fillRect(0, 0, 64, 32);
    x.fillStyle = hex(PAL.ox); for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 23) % 64, (i * 11) % 32, 7, 3, i, 0, 6.28); x.fill(); }
    x.fillStyle = hex(PAL.ink); x.beginPath(); x.arc(30, 10, 2.2, 0, 6.28); x.arc(36, 10, 2.2, 0, 6.28); x.fill(); x.beginPath(); x.arc(33, 17, 2.6, 0, 6.28); x.fill();
  });
}

export function initPhysics() {
  const w = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  w.broadphase = new CANNON.NaiveBroadphase(); w.allowSleep = false;              /* two dozen bodies: the naive broadphase is exact and cheap */
  w.solver.iterations = 12; PHYS.tuneE = () => { if (PHYS.cmPP) PHYS.cmPP.restitution = PHYS.tune.pinE; }; w.defaultContactMaterial.friction = 0.3; w.defaultContactMaterial.restitution = 0.2;
  w.defaultContactMaterial.contactEquationStiffness = 1e7; w.defaultContactMaterial.contactEquationRelaxation = 3;
  PHYS.world = w;
  const M = PHYS.mats;
  M.oil = new CANNON.Material('oil'); M.dry = new CANNON.Material('dry'); M.ball = new CANNON.Material('ball'); M.pin = new CANNON.Material('pin'); M.wall = new CANNON.Material('wall'); M.gut = new CANNON.Material('gut'); M.cushion = new CANNON.Material('cushion');
  const cm = (a, b, f, r) => { const c = new CANNON.ContactMaterial(a, b, { friction: f, restitution: r }); w.addContactMaterial(c); return c; };
  cm(M.ball, M.oil, 0.02, 0.05); cm(M.ball, M.dry, 0.08, 0.05); PHYS.cmBP = cm(M.ball, M.pin, 0.1, 0.34); PHYS.cmPP = cm(M.pin, M.pin, 0.22, 0.75);
  cm(M.pin, M.oil, 0.3, 0.2); cm(M.pin, M.dry, 0.33, 0.2); cm(M.pin, M.wall, 0.18, 0.74); cm(M.ball, M.wall, 0.2, 0.3); cm(M.ball, M.gut, 0.3, 0.1); cm(M.pin, M.gut, 0.4, 0.2);
  /* the cushion behind the deck: the ball dies on it; pins come off it a little. cmPC is the number to turn if carry
     ever drifts (test/pit.mjs holds it): at 0.2 it is where it was with a hard wall 35 cm further back */
  PHYS.cmBC = cm(M.ball, M.cushion, 0.6, 0.05); PHYS.cmPC = cm(M.pin, M.cushion, 0.5, 0.2);

  /* the ball */
  const ball = new CANNON.Body({ mass: 7, shape: new CANNON.Sphere(R), material: M.ball, linearDamping: 0.025, angularDamping: 0.01, allowSleep: false });
  ball.position.set(0, -5, 0); w.addBody(ball); PHYS.ball = ball;
  ball.addEventListener('collide', (e) => {
    const other = e.body, v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (other.userData && other.userData.pin != null) {
      if (!PHYS.firstHit) {
        PHYS.firstHit = PHYS.t; PHYS.events.push({ k: 'firsthit', v });
        /* how much the ball drives through the deck: a ball coming in at an angle (a hook) carries; a straight one deflects more */
        const bv = PHYS.ball.velocity, T = PHYS.tune; PHYS.entry = Math.atan2(Math.abs(bv.x), Math.max(0.1, bv.z));
        const full = PHYS.pins.every(p => p.standing), lo = full ? T.rackLo : T.driveLo, ref = full ? T.rackRef : T.angRef;
        PHYS.drive = T.drive != null ? T.drive : Math.min(0.97, lo + (T.driveHi - lo) * Math.min(1, PHYS.entry / ref) + (PHYS.ballDrive || 0));
        AU.crash(Math.min(1, ballSpeed() / 9));
      }
      pinHitSound(v * 0.12 + 0.2, PHYS.pins[other.userData.pin]); boostPin(other, v, true); PHYS.pins[other.userData.pin].ballHit = true;
    }
    else if (other.userData && other.userData.kind === 'gutter' && !PHYS.gutter && PHYS.ball.position.z < 17.4) { PHYS.gutter = true; PHYS.events.push({ k: 'gutter' }); AU.gutter(); }
    else if (other.userData && other.userData.kind === 'lane' && v > 1.2 && PHYS.t < 0.6) { AU.ballDown(Math.min(1, v / 3)); }
    else if (other.userData && other.userData.kind === 'pit') { if (!PHYS.pit) { PHYS.pit = true; AU.pit(); } }
    else if (other.userData && other.userData.kind === 'cushion' && v > 0.3) { const k = Math.min(1, v / 8); cushionKick(PHYS.laneI, 4.0 * k); AU.cushion(k, true); }      /* into the cushion: it swings, with a thump */
  });
  const bg = new THREE.IcosahedronGeometry(R, 1);
  const bm = new THREE.Mesh(bg, toonMat({ map: ballTex(), color: 0xffffff })); bm.visible = false; scene.add(bm); PHYS.ballMesh = bm;
  const bk = new THREE.Mesh(bg, INK); bk.scale.setScalar(1.14); bk.visible = OUTLINES; bk.userData.ink = 1; bm.add(bk); INKS.push(bk);
  /* a soft shadow under the ball */
  const sh = new THREE.Mesh(new THREE.CircleGeometry(R * 1.1, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); sh.rotation.x = -Math.PI / 2; sh.visible = false; scene.add(sh); PHYS.ballShadow = sh;

  /* ten pins */
  const pg = pinGeo(), pt = pinTex(), pm = toonMat({ map: pt, color: 0xffffff }); PHYS.pinMat = pm;
  const eyeM = mat(PAL.white, { basic: true }), pupM = mat(PAL.dark, { basic: true });
  for (let i = 0; i < 10; i++) {
    const shape = new CANNON.Cylinder(0.03, 0.058, PIN_H, 8);
    const body = new CANNON.Body({ mass: PIN_M, material: M.pin, linearDamping: 0.1, angularDamping: 0.12, allowSleep: false });
    body.addShape(shape); body.position.set(0, -5, 0); body.userData = { pin: i }; w.addBody(body);
    body.addEventListener('collide', (e) => {
      const o = e.body, v = Math.abs(e.contact.getImpactVelocityAlongNormal()), ud = o.userData || {}, me = PHYS.pins[i];
      if (ud.pin != null && v > 0.6) { pinHitSound(v * 0.1, me); boostPin(o, v * 0.5, false); if (!me.hitBy && PHYS.firstHit) me.hitBy = { pin: ud.pin, t: PHYS.t }; }
      else if (ud.kind === 'wall' && v > 1) pinHitSound(v * 0.06, me);
      else if (ud.kind === 'lane' && v > 0.9) pinThud(v, me, false);
      else if (ud.kind === 'pit' && v > 0.8) pinThud(v * 0.6, me, true);
      else if (ud.kind === 'cushion' && v > 0.8) { const k = Math.min(1, v / 5); cushionKick(PHYS.laneI, 0.35 * k); if (PHYS.t - PHYS.cushT > 0.06) { PHYS.cushT = PHYS.t; AU.cushion(k * 0.5, false); } }
    });
    const group = new THREE.Group(); group.visible = false; scene.add(group);
    const mesh = new THREE.Mesh(pg, pm); mesh.position.y = -PIN_H / 2; group.add(mesh);
    const k = new THREE.Mesh(pg, INK); k.scale.set(1.16, 1.03, 1.16); k.position.y = -0.008; k.visible = OUTLINES; k.userData.ink = 1; mesh.add(k); INKS.push(k);
    /* the face, on the neck, toward the bowler (-z) */
    const eyes = [], pupils = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(UNIT.box, eyeM); e.scale.set(0.022, 0.026, 0.01); e.position.set(sx * 0.016, 0.29, -0.034); mesh.add(e);
      const p = new THREE.Mesh(UNIT.box, pupM); p.scale.set(0.5, 0.5, 1.4); p.position.set(0, 0.25, -0.2); e.add(p); eyes.push(e); pupils.push(p);
    }
    const mouth = new THREE.Mesh(UNIT.box, pupM); mouth.scale.set(0.02, 0.004, 0.006); mouth.position.set(0, 0.255, -0.033); mesh.add(mouth);
    PHYS.pins.push({ i, body, group, mesh, eyes, pupils, mouth, standing: true, vis: { lean: 0, leanAx: 0, bob: 0, shiver: 0, spin: 0, scale: 1, hide: 0 }, snd: 0, wasAwake: false, fallT: 0, hitBy: null, ballHit: false });
  }
  PHYS.pinEyeM = eyeM;
  buildDecks(pg, pm);
}

/* ---- the idle decks ----
   Every lane but the one in play shows a rack, so the room reads as a bowling alley from the door. All five decks are
   one instanced mesh (and one for its ink); a pin that is down is a zero-scale instance. A lane left mid-game keeps
   its pins where they stood, the way the save keeps them. */
const DECK = { mesh: null, ink: null, m: new THREE.Matrix4() };
function buildDecks(pg, pm) {
  const n = LANES.length * 10, ig = pg.clone();
  ig.scale(1.16, 1.03, 1.16); ig.translate(0, -0.008, 0);                         /* the same hull the live pins wear */
  DECK.mesh = new THREE.InstancedMesh(pg, pm, n); DECK.ink = new THREE.InstancedMesh(ig, INK, n);
  for (const m of [DECK.mesh, DECK.ink]) { m.frustumCulled = false; (LIVE.inside || scene).add(m); }       /* under the room's inside group: not drawn from the street */
  DECK.ink.userData.ink = 1; DECK.ink.visible = OUTLINES; INKS.push(DECK.ink);
  for (let i = 0; i < LANES.length; i++) deckRack(i);
}
/* a lane's idle rack: no mask is all ten, a mask shows the pins still up, false clears the deck (the lane in play) */
export function deckRack(lane, mask) {
  if (!DECK.mesh || !LANES[lane]) return;
  const X = LANES[lane].x, m = DECK.m;
  for (let j = 0; j < 10; j++) {
    const up = mask === false ? 0 : mask ? (mask[j] ? 1 : 0) : 1, s = PIN_SPOTS[j];
    m.makeScale(up, up, up).setPosition(X + s[0], 0.002, LANE.len + s[1]);
    DECK.mesh.setMatrixAt(lane * 10 + j, m); DECK.ink.setMatrixAt(lane * 10 + j, m);
  }
  DECK.mesh.instanceMatrix.needsUpdate = true; DECK.ink.instanceMatrix.needsUpdate = true;
}

/* the lane's static bodies, placed for a lane's x (rebuilt when the lane changes) */
export function setLane(laneX, laneI) {
  const w = PHYS.world, M = PHYS.mats;
  for (const b of PHYS.bodies) w.removeBody(b); PHYS.bodies.length = 0;
  PHYS.laneX = laneX; if (laneI != null) PHYS.laneI = laneI;
  const add = (shape, x, y, z, material, kind) => { const b = new CANNON.Body({ mass: 0, shape, material }); b.position.set(x, y, z); b.userData = { kind }; w.addBody(b); PHYS.bodies.push(b); return b; };
  const hw = LANE.w / 2, T = 0.1;
  add(new CANNON.Box(new CANNON.Vec3(hw + 0.01, T, DRY_Z / 2 + 2.5)), laneX, -T, DRY_Z / 2 - 2.5, M.oil, 'lane');                 /* oiled, back under the approach */
  add(new CANNON.Box(new CANNON.Vec3(hw + 0.01, T, (LANE.deckEnd - DRY_Z) / 2)), laneX, -T, (LANE.deckEnd + DRY_Z) / 2, M.dry, 'lane');   /* dry, to the end of the deck */
  for (const s of [-1, 1]) {
    add(new CANNON.Box(new CANNON.Vec3(LANE.gw / 2, T, LANE.deckEnd / 2 + 1)), laneX + s * (hw + LANE.gw / 2), -0.09 - T, LANE.deckEnd / 2 - 1, M.gut, 'gutter');
    add(new CANNON.Box(new CANNON.Vec3(0.1, 0.35, LANE.deckEnd / 2 + 1)), laneX + s * (hw + LANE.gw + 0.1), -0.1, LANE.deckEnd / 2 - 1, M.wall, 'cap');      /* the capping */
    add(new CANNON.Box(new CANNON.Vec3(0.06, 0.6, 1.9)), laneX + s * (hw + LANE.gw + 0.06), 0.3, LANE.deckEnd - 0.9, M.wall, 'wall');                      /* kickbacks */
  }
  add(new CANNON.Box(new CANNON.Vec3(1.4, T, 0.9)), laneX, -0.5 - T, LANE.pitEnd - 0.5, M.gut, 'pit');                                                       /* the pit floor */
  /* the deck's end, down to the pit floor: nothing rolls back under the deck. Either side of the boards it stands only
     as high as the gutter's floor: it used to stand as high as the deck right across, a 9 cm lip at the end of each
     gutter that sent a gutter ball back the way it came */
  add(new CANNON.Box(new CANNON.Vec3(hw + 0.01, 0.3, 0.05)), laneX, -0.3, LANE.deckEnd + 0.05, M.wall, 'pitface');
  for (const s of [-1, 1]) { const sw = (1.4 - hw - 0.01) / 2; add(new CANNON.Box(new CANNON.Vec3(sw, 0.255, 0.05)), laneX + s * (hw + 0.01 + sw), -0.345, LANE.deckEnd + 0.05, M.gut, 'pitface'); }
  add(new CANNON.Box(new CANNON.Vec3(1.4, 1.0, 0.1)), laneX, 0.3, LANE.pitEnd + 0.1, M.wall, 'back');                                                        /* the back wall */
  /* the cushion hangs where hub.js draws it, from the masking unit's lower edge to the pit's floor; over it the
     valance (the masking unit's front), which stops flyers */
  add(new CANNON.Box(new CANNON.Vec3(PIT.half, (PIT.cushionTop - PIT.floor) / 2, 0.03)), laneX, (PIT.cushionTop + PIT.floor) / 2, PIT.cushionZ, M.cushion, 'cushion');
  add(new CANNON.Box(new CANNON.Vec3(1.4, 0.39, 0.06)), laneX, 0.81, PIT.valanceZ, M.wall, 'valance');
}

/* place the standing pins (mask of 10), hide the rest */
export function rack(mask) {
  for (let i = 0; i < 10; i++) {
    const p = PHYS.pins[i], s = PIN_SPOTS[i], b = p.body;
    p.standing = !!mask[i];
    b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1);
    /* on its spot before its mass is worked out: cannon sizes a body's inertia from its box in the world, so a pin
       weighed where the last ball left it (in the pit, say) came out a hair different, and the same throw could part
       from itself on the second step */
    if (p.standing) { b.position.set(PHYS.laneX + s[0], PIN_H / 2 + 0.002, LANE.len + s[1]); b.type = CANNON.Body.DYNAMIC; b.mass = PIN_M; b.updateMassProperties(); p.group.visible = true; }
    else { b.position.set(PHYS.laneX + s[0], -6 - i, LANE.len + s[1]); b.type = CANNON.Body.STATIC; b.updateMassProperties(); p.group.visible = false; }   /* a pin that is down is parked out of the way, and still */
    p.vis.lean = p.vis.bob = p.vis.shiver = p.vis.spin = 0; p.vis.scale = 1; p.vis.hide = 0; p.fallT = 0; p.hitBy = null; p.ballHit = false;
    setEyes(p, 'calm');
  }
  PHYS.on = false; PHYS.released = false; PHYS.firstHit = 0; PHYS.gutter = false; PHYS.pit = false; PHYS.t = 0; PHYS.settleT = 0; PHYS.crossedHead = false;
  REC.frames.length = 0; REC.on = false; PHYS.replay = null;
  parkBall();
  syncMeshes();
}
function parkBall() {
  const b = PHYS.ball; SIM.on = false; PHYS.dropOn = false; PHYS.dropNow = 0; PHYS.lead = PHYS.leadNow = 0;
  b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1); b.position.set(PHYS.laneX, -5, -2);     /* and square: every ball turns from the same start */
  PHYS.ballMesh.visible = false; PHYS.ballShadow.visible = false;
}
/* let the pins settle a moment so the solver has them seated */
export function settlePins() { for (let i = 0; i < 6; i++) PHYS.world.step(FIXED); for (const p of PHYS.pins) if (p.standing) { p.body.velocity.setZero(); p.body.angularVelocity.setZero(); } }

/* ---------- the ball on the lane: its own model ----------
   cannon's friction is rigid (a skidding ball locks into a roll in half a second whatever the coefficient), so the
   sixty feet between the hand and the headpin are integrated here, the way the textbooks have it: a sphere skids
   against a friction that opposes the slip at the contact point, slowing and spinning up until it rolls; side
   rotation makes that slip sideways, so the friction pulls the ball across the lane. Oil keeps the friction low for
   forty feet and the dry boards past it grab, so the ball runs straight, then hooks, then rolls. The oil is oil.js's
   grid for the lane, and it wears as you bowl. The body is driven from this (position and velocity written before
   every step) until it touches a pin; from there cannon owns it. */
const LEAD_RUN = 1.0;                 /* metres of the ball's run over which its picture catches up with it (from the hand to the line) */
export const SIM = { on: false, x: 0, z: 0, y: R, vx: 0, vz: 0, wx: 0, wz: 0, phase: 'skid', gutterSide: 0, t: 0 };
const C_RR = 0.011;
/* one step of a ball on the boards. S is the live ball (SIM) or a ghost's own state (predictBall), on lane's oil; the
   live ball leaves its track for the oil to wear (push), a ghost does not */
function simStep(dt) { stepBall(SIM, dt, PHYS.laneI, true); }
function stepBall(S, dt, lane, push) {
  const g = 9.82, hw = LANE.w / 2;
  if (S.phase === 'gutter') {
    const gx = S.gutterSide * (hw + LANE.gw / 2);
    S.x += (gx - S.x) * Math.min(1, dt * 12); S.y += ((-0.09 + R) - S.y) * Math.min(1, dt * 9);
    S.vx = 0; S.vz *= Math.max(0, 1 - 0.06 * dt); S.wx = S.vz / R; S.wz = 0;
    S.z += S.vz * dt; return;
  }
  /* slip at the contact point: v + ω × r, r straight down */
  const sx = S.vx + S.wz * R, sz = S.vz - S.wx * R, s = Math.hypot(sx, sz);
  const mu = oilMu(lane, S.x, S.z);
  if (push) trackPush(S.x, S.z);
  if (s > 0.03) {
    const ux = sx / s, uz = sz / s, a = mu * g, dv = Math.min(a * dt, s * 0.9);        /* never overshoot the slip to the other side */
    S.vx -= ux * dv; S.vz -= uz * dv;
    const dw = (5 * dv) / (2 * R);
    S.wx += uz * dw; S.wz -= ux * dw;
    S.phase = 'skid';
  } else {
    /* rolling: ω locked to v, a little rolling resistance */
    S.phase = 'roll';
    const v = Math.hypot(S.vx, S.vz); if (v > 0.01) { const d = Math.min(v, C_RR * g * dt); S.vx -= S.vx / v * d; S.vz -= S.vz / v * d; }
    S.wx = S.vz / R; S.wz = -S.vx / R;
  }
  S.x += S.vx * dt; S.z += S.vz * dt; S.y = R;
  if (Math.abs(S.x) > hw + 0.015) { S.phase = 'gutter'; S.gutterSide = Math.sign(S.x); S.vz *= 0.9; }
}
/* the line-up's ghost of a ball, thrown as throwBall would throw it (o the same), on the lane's oil as it is: the live
   ball's own step (stepBall), at the physics' own step, to where the live ball goes to cannon just before the headpin,
   then straight on, as a ball rolling there goes. at(z) is its x at z, null once it is in the gutter */
export function predictBall(o, lane) {
  const S = { x: o.x, z: o.z != null ? o.z : 0.05, y: R, vx: Math.sin(o.angle) * o.speed, vz: Math.cos(o.angle) * o.speed, wx: 0, wz: 0, phase: 'skid', gutterSide: 0 };
  const roll = o.roll != null ? o.roll : 0.35;
  S.wx = (S.vz / R) * roll; S.wz = (o.spin || 0) - (S.vx / R) * roll;
  const zs = [S.z], xs = [S.x]; let gz = Infinity, n = 0;
  while (S.z <= LANE.len - 0.42 && n++ < 3000) {
    stepBall(S, FIXED, lane, false);
    if (S.phase === 'gutter') { gz = S.z; break; }
    zs.push(S.z); xs.push(S.x);
  }
  const zl = zs[zs.length - 1], xl = xs[xs.length - 1], k = S.vx / Math.max(0.1, S.vz);
  return {
    gutter: gz < Infinity,
    at(z) {
      if (z >= gz) return null;
      if (z >= zl) return xl + k * (z - zl);
      let lo = 0, hi = zs.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (zs[m] <= z) lo = m; else hi = m; }
      return xs[lo] + ((z - zs[lo]) / Math.max(1e-9, zs[hi] - zs[lo])) * (xs[hi] - xs[lo]);
    },
  };
}
/* the ball goes: x on the approach (+ is the bowler's left), speed in m/s, angle in radians (+ toward the left), spin in
   rad/s of side rotation (+ hooks right, - hooks left). The ball leaves the hand rolling a share (roll) of the way along
   its own line, sideways too, so a ball with no side rotation goes exactly where it was aimed. */
export function throwBall(o) {
  const b = PHYS.ball, S = SIM;
  S.on = true; S.t = 0; S.phase = 'skid'; S.gutterSide = 0;
  S.x = o.x; S.z = o.z != null ? o.z : 0.05; S.y = R;
  S.vx = Math.sin(o.angle) * o.speed; S.vz = Math.cos(o.angle) * o.speed;
  const roll = o.roll != null ? o.roll : 0.35;
  S.wx = (S.vz / R) * roll; S.wz = (o.spin || 0) - (S.vx / R) * roll;
  PHYS.seed = (Math.round(o.x * 1e4) * 73856093) ^ (Math.round(o.angle * 1e6) * 19349663) ^ (Math.round(o.speed * 1e3) * 83492791) ^ (Math.round((o.spin || 0) * 1e3) * 2654435761);
  trackStart();
  b.wakeUp(); b.sleepState = 0; b.collisionResponse = true; PHYS.noRec = false;        /* (the ball return lets it through the pit's wall and off the tape; a new throw is solid and taped) */
  b.position.set(PHYS.laneX + S.x, S.y, S.z); b.velocity.set(S.vx, 0, S.vz); b.angularVelocity.set(S.wx, 0, S.wz); b.quaternion.set(0, 0, 0, 1);
  b.mass = o.mass || 7; b.updateMassProperties(); PHYS.ballDrive = o.drive || 0;
  stepN = 0;                                    /* the fall check's every-other-step starts with the ball: a pin's fall time does not hang on the balls before */
  PHYS.on = true; PHYS.released = true; PHYS.t = 0; PHYS.firstHit = 0; PHYS.drive = 0; PHYS.entry = 0; PHYS.gutter = false; PHYS.pit = false; PHYS.cushT = -1; PHYS.settleT = 0; PHYS.crossedHead = false; PHYS.boost = o.boost || 1;
  /* the ball leaves the hand above the boards and lands a little way out; only the picture drops, the model rolls */
  PHYS.drop = Math.max(0, o.dropY || 0); PHYS.dropZ = S.z; PHYS.dropOn = PHYS.drop > 0.01; PHYS.dropNow = PHYS.drop;
  /* and it is drawn from where the hand let go of it (o.leadZ behind the line), catching up over its first metre */
  PHYS.lead = Math.min(0, o.leadZ || 0); PHYS.leadNow = PHYS.lead;
  PHYS.ballMesh.visible = true; PHYS.ballShadow.visible = true; PHYS.events.length = 0;
  REC.frames.length = 0; REC.on = false; REC.n = 0; PHYS.replay = null;
  for (const p of PHYS.pins) if (p.standing) { p.body.wakeUp(); p.fallT = 0; p.hitBy = null; p.ballHit = false; }
}
/* cannon takes the ball: at the first touch of a pin (its own deflection kept), or at the end of the deck */
function handOff(keepCannon) {
  if (!SIM.on) return;
  const b = PHYS.ball, S = SIM; SIM.on = false; b.wakeUp(); b.sleepState = 0;
  if (!keepCannon) { b.velocity.set(S.vx, 0, S.vz); b.angularVelocity.set(S.wx, 0, S.wz); }
}
export function ballSpeed() { const v = PHYS.ball.velocity; return Math.hypot(v.x, v.z); }

/* pins fly a little more than physics would have them: a cartoon's worth, scaled by the ball's heat */
function boostPin(body, v, fromBall) {
  if (v < 1.5) return;
  const k = Math.min(1, (v - 1.5) / 6) * (fromBall ? 1.0 : 0.4) * PHYS.boost * PHYS.tune.kick;
  if (k <= 0) return;
  const away = new CANNON.Vec3(body.position.x - PHYS.ball.position.x, 0, body.position.z - PHYS.ball.position.z); away.normalize();
  body.applyImpulse(new CANNON.Vec3(away.x * 1.4 * k + (rand() - 0.5) * 0.6 * k, 2.6 * k, away.z * 1.0 * k + 0.4 * k), new CANNON.Vec3(0, 0.12, 0));
}
/* every pin has its own voice and its own breath between clacks; the room as a whole caps at one every 14 ms */
function pinHitSound(k, pin) {
  const now = performance.now();
  if (pin) { if (now - (pin.sndT || 0) < 60) return; pin.sndT = now; }
  if (now - PHYS.lastHitSnd < 14) return; PHYS.lastHitSnd = now; AU.pinHit(k);
}
function pinThud(v, pin, pit) { const now = performance.now(); if (pin && now - (pin.thudT || 0) < 140) return; if (pin) pin.thudT = now; AU.pinThud(Math.min(1, v / 4), pit); }

export function physTick(dt) {
  if (!PHYS.on) return;
  acc += dt; let n = 0;
  const b = PHYS.ball;
  while (acc >= FIXED && n < 8) {
    if (SIM.on) {
      simStep(FIXED); SIM.t += FIXED;
      b.position.set(PHYS.laneX + SIM.x, SIM.y, SIM.z); b.velocity.set(SIM.vx, 0, SIM.vz); b.angularVelocity.set(SIM.wx, 0, SIM.wz); b.aabbNeedsUpdate = true;
      if (SIM.phase === 'gutter' && !PHYS.gutter) { PHYS.gutter = true; PHYS.events.push({ k: 'gutter' }); AU.gutter(); }
      /* to cannon just before the headpin (or at the first touch of a pin), and at the end of the deck in the gutter */
      if (SIM.phase !== 'gutter' && SIM.z > LANE.len - 0.42) handOff();
      else if (SIM.z > LANE.deckEnd - 0.2) handOff();
    }
    const pvx = b.velocity.x, pvz = b.velocity.z;
    /* the astral realm: once the deck is hit, the pins weigh a third of what they should and hang in the air */
    if (PHYS.astral && PHYS.firstHit) for (const p of PHYS.pins) if (p.group.visible && p.body.type === CANNON.Body.DYNAMIC) p.body.force.y += p.body.mass * 9.82 * 0.64;
    PHYS.world.step(FIXED); acc -= FIXED; n++; PHYS.t += FIXED;
    if (SIM.on && PHYS.firstHit) handOff(true);
    /* on the deck the ball keeps most of its line: it is heavier than cannon thinks */
    if (!SIM.on && PHYS.firstHit && PHYS.drive > 0 && b.position.z < LANE.len + 1.0 && b.position.y > -0.05) {
      const d = PHYS.drive; b.velocity.x = pvx + (b.velocity.x - pvx) * (1 - d);
      if (b.velocity.z < pvz) b.velocity.z = pvz + (b.velocity.z - pvz) * (1 - d);
    }
    /* a ball does not fly: cannon's convex contacts can launch it off a tumbling pin */
    if (!SIM.on && b.velocity.y > 1.3) b.velocity.y = 1.3;
    /* when each pin went over (the messenger, the ringing 10), and the replay's tape */
    if (PHYS.firstHit && (++stepN & 1) === 0) { for (const p of PHYS.pins) { if (p.standing && !p.fallT && p.group.visible) { p.body.quaternion.vmult(UPV, tmpUp); if (tmpUp.y < 0.8) p.fallT = PHYS.t; } } }
    if (!REC.on && b.position.z > LANE.len - 5 && PHYS.t < 7) REC.on = true;
    if (REC.on && !PHYS.noRec && (REC.n++ & 1) === 0 && REC.frames.length < 420) recFrame();
  }
  if (PHYS.lead) { const k = Math.min(1, (b.position.z - PHYS.dropZ) / LEAD_RUN); PHYS.leadNow = PHYS.lead * (1 - k) * (1 - k); if (k >= 1) PHYS.lead = PHYS.leadNow = 0; }
  if (PHYS.dropOn) {
    const k = Math.min(1, (b.position.z - PHYS.dropZ) / 0.6); PHYS.dropNow = PHYS.drop * (1 - k) * (1 - k);
    if (k >= 1) { PHYS.dropOn = false; PHYS.dropNow = 0; PHYS.events.push({ k: 'land', drop: PHYS.drop }); }     /* the release's thunk is the sound; this is the puff */
  }
  /* the ball crosses the headpin's line: which side it is on is the Brooklyn question */
  if (!PHYS.crossedHead && b.position.z >= LANE.len - 0.12) { PHYS.crossedHead = true; PHYS.headX = b.position.x - PHYS.laneX; }
  /* a ball that leaves the deck is done; so is one that stops */
  const sp = Math.hypot(b.velocity.x, b.velocity.z);
  AU.rollLevel(b.position.y < 0.3 && b.position.z < LANE.deckEnd ? sp : 0, dt);
  if (b.position.y < -3) { b.velocity.setZero(); b.position.y = -5; }
  syncMeshes();
}
/* is everything at rest (or gone)? the match waits on this, with a ceiling of its own */
export function atRest() {
  const b = PHYS.ball, sp = Math.hypot(b.velocity.x, b.velocity.y, b.velocity.z);
  const ballDone = b.position.z > LANE.deckEnd + 0.4 || b.position.y < -0.3 || sp < 0.08;
  if (!ballDone) return false;
  for (const p of PHYS.pins) { if (!p.group.visible) continue; const v = p.body.velocity, w = p.body.angularVelocity; if (v.length() > 0.14 || w.length() > 0.5) return false; }
  return true;
}
/* read the deck: a pin stands if it is upright, on the deck, and roughly where a pin stands */
const readUp = new CANNON.Vec3();
export function readPins() {
  const up = readUp, mask = [];
  for (let i = 0; i < 10; i++) {
    const p = PHYS.pins[i]; if (!p.standing && !p.group.visible) { mask.push(0); continue; }
    p.body.quaternion.vmult(UPV, up);
    const pos = p.body.position, s = PIN_SPOTS[i];
    const ok = up.y > 0.8 && pos.y > -0.1 && pos.y < PIN_H / 2 + 0.06 && Math.abs(pos.x - PHYS.laneX) < LANE.w / 2 + 0.12 && pos.z > LANE.len - 0.4 && pos.z < LANE.deckEnd + 0.1 && Math.hypot(pos.x - (PHYS.laneX + s[0]), pos.z - (LANE.len + s[1])) < 0.42;
    mask.push(ok ? 1 : 0);
  }
  return mask;
}
export function stopBall() { PHYS.on = false; parkBall(); AU.rollLevel(0, 1); }
/* the deck as the match reads it to call the ball: which pins stand, whether those are still (calm), and whether a pin
   still sliding on the deck could take one of them out (quiet). Pins in the pit do not count */
export function deckState() {
  const mask = readPins(); let calm = true, quiet = true;
  for (let i = 0; i < 10; i++) {
    const p = PHYS.pins[i]; if (!p.group.visible) continue;
    const v = p.body.velocity.length(), w = p.body.angularVelocity.length(), pos = p.body.position;
    if (mask[i]) { if (v > 0.22 || w > 1.1) calm = false; }
    else if (pos.z < LANE.deckEnd && pos.y > -0.15 && v > 0.55) quiet = false;
  }
  return { mask, calm, quiet };
}

/* ---- the picture follows the bodies, plus whatever the theater adds (a lean, a bob, a shiver) ---- */
const q = new THREE.Quaternion(), e = new THREE.Euler(), tmpV = new THREE.Vector3();
export function syncMeshes() {
  if (PHYS.replay) return;                                /* the replay is drawing the meshes from its tape */
  const bm = PHYS.ballMesh, b = PHYS.ball;
  const lz = PHYS.leadNow || 0;
  bm.position.set(b.position.x, b.position.y + (PHYS.dropNow || 0), b.position.z + lz); bm.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
  /* its shadow: 8 mm over the boards (or the gutter's floor), and offset in depth like the bowler's */
  PHYS.ballShadow.position.set(b.position.x, Math.max(-0.085, Math.min(0.012, b.position.y - R)) + 0.008, b.position.z + lz); PHYS.ballShadow.visible = bm.visible && b.position.y < 1 && b.position.z < LANE.deckEnd;
  for (const p of PHYS.pins) {
    if (!p.group.visible) continue;
    const bp = p.body.position, bq = p.body.quaternion;
    p.group.position.set(bp.x, bp.y + p.vis.bob, bp.z); p.group.quaternion.set(bq.x, bq.y, bq.z, bq.w);
    if (p.vis.lean || p.vis.shiver || p.vis.spin) {
      const sh = p.vis.shiver ? (Math.random() - 0.5) * p.vis.shiver : 0;
      e.set(Math.cos(p.vis.leanAx) * p.vis.lean + sh, p.vis.spin, Math.sin(p.vis.leanAx) * p.vis.lean + sh * 0.5); q.setFromEuler(e); p.group.quaternion.multiply(q);
    }
    const s = p.vis.scale; p.mesh.scale.set(s, s, s); p.mesh.position.y = -PIN_H / 2 * s - p.vis.hide;
  }
}
/* the eyes: pupils toward the ball while it comes; wide as it nears; shut when down */
export function eyesTick(dt) {
  const b = PHYS.ball, on = PHYS.ballMesh.visible && b.position.z < LANE.len + 0.3;
  for (const p of PHYS.pins) {
    if (!p.group.visible) continue;
    const bp = p.body.position;
    if (p.standing) {
      let dx = 0, dy = 0;
      if (on) { tmpV.set(b.position.x, b.position.y, b.position.z); p.mesh.worldToLocal(tmpV); dx = Math.max(-1, Math.min(1, tmpV.x * 0.6)); dy = Math.max(-1, Math.min(1, (tmpV.y - 0.3) * 0.15)); }
      const near = on ? Math.max(0, 1 - Math.max(0, bp.z - b.position.z - 1.5) / 7) : 0;
      for (let k = 0; k < 2; k++) { const pu = p.pupils[k]; pu.position.x += (dx * 0.26 - pu.position.x) * Math.min(1, dt * 8); pu.position.y += (0.25 + dy * 0.2 - pu.position.y) * Math.min(1, dt * 8); const es = p.eyes[k]; es.scale.y += ((0.026 + near * 0.016) - es.scale.y) * Math.min(1, dt * 6); }
      p.vis.shiver = near > 0.6 && b.position.z > LANE.len - 7 ? 0.03 * near : 0;
    }
  }
}
/* the faces are a pixel from the far end of the lane, and fifty draw calls (two eyes, two pupils and a mouth a pin):
   off while the lens is far from the deck (the line-up, the approach), on as it comes down the lane */
let FACES = true;
export function setEyes(p, mode) {
  for (let k = 0; k < 2; k++) { const es = p.eyes[k]; es.scale.y = mode === 'shut' ? 0.004 : mode === 'wide' ? 0.04 : 0.026; es.visible = FACES; }
  p.mouth.scale.x = mode === 'happy' ? 0.03 : 0.02; p.mouth.position.y = mode === 'sad' ? 0.25 : 0.255;
}
export function pinFaces(on) {
  on = !!on; if (on === FACES) return; FACES = on;
  for (const p of PHYS.pins) { for (const e of p.eyes) e.visible = on; p.mouth.visible = on; }
}
export function pinDownLook() { for (const p of PHYS.pins) if (p.group.visible && !p.standing) setEyes(p, 'shut'); }
