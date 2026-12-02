/* ---------- a blocky person ----------
   Head, torso, two arms and two legs hung from pivots, so a pose is six angles. The same rig is the bowler and every
   neighbor; colours tell them apart. Faces are two eyes that can widen, and a mouth line. Ink is a child hull per part,
   grown so the line stays the same thickness on a thin arm and a wide chest. */
import * as THREE from 'three';
import { UNIT, mat, INK, INKS, OUTLINES, PAL, INK_W } from '../core/render.js';

function part(parent, w, h, d, color, px, py, pz, hangDown) {
  const piv = new THREE.Group(); piv.position.set(px, py, pz); parent.add(piv);
  const m = new THREE.Mesh(UNIT.box, mat(color)); m.scale.set(w, h, d);
  if (hangDown) { m.rotation.x = Math.PI; m.position.y = 0; }          /* UNIT.box grows up from its base; flipped it hangs */
  piv.add(m);
  const t = INK_W * 0.8, k = new THREE.Mesh(UNIT.box, INK); k.scale.set(w + 2 * t, h + 2 * t, d + 2 * t); k.rotation.copy(m.rotation); k.position.copy(m.position); if (!hangDown) k.position.y -= t; else k.position.y += t;
  k.visible = OUTLINES; k.userData.ink = 1; piv.add(k); INKS.push(k);
  piv.userData.mesh = m; return piv;
}

export function buildRig(look) {
  look = Object.assign({ skin: PAL.skin, shirt: PAL.ox, pants: PAL.denim, hair: PAL.hair, shoes: PAL.ink, h: 1.0 }, look || {});
  const root = new THREE.Group();                 /* feet at the origin, facing +z */
  const H = look.h;
  const body = new THREE.Group(); body.position.y = 0.86 * H; root.add(body);            /* hips */
  const legL = part(body, 0.17 * H, 0.86 * H, 0.2 * H, look.pants, 0.1 * H, 0, 0, true);      /* facing +z, the character's left is +x */
  const legR = part(body, 0.17 * H, 0.86 * H, 0.2 * H, look.pants, -0.1 * H, 0, 0, true);
  const shoes = [];
  for (const l of [legL, legR]) { const sh = new THREE.Mesh(UNIT.box, mat(look.shoes)); sh.scale.set(0.19 * H, 0.1 * H, 0.3 * H); sh.position.set(0, -0.86 * H, 0.04 * H); l.add(sh); shoes.push(sh); }
  const torso = part(body, 0.46 * H, 0.56 * H, 0.26 * H, look.shirt, 0, -0.02 * H, 0, false);
  const neck = new THREE.Group(); neck.position.set(0, 0.54 * H, 0); torso.add(neck);
  const head = part(neck, 0.34 * H, 0.34 * H, 0.32 * H, look.skin, 0, 0.02 * H, 0, false);
  const hair = new THREE.Mesh(UNIT.box, mat(look.hair)); hair.scale.set(0.36 * H, 0.12 * H, 0.34 * H); hair.position.set(0, 0.26 * H, -0.01 * H); head.add(hair);
  if (look.cap) { const cap = new THREE.Mesh(UNIT.box, mat(look.cap)); cap.scale.set(0.38 * H, 0.1 * H, 0.36 * H); cap.position.set(0, 0.32 * H, 0); head.add(cap); const brim = new THREE.Mesh(UNIT.box, mat(look.cap)); brim.scale.set(0.3 * H, 0.03 * H, 0.16 * H); brim.position.set(0, 0.32 * H, 0.24 * H); head.add(brim); }
  const armL = part(torso, 0.13 * H, 0.6 * H, 0.14 * H, look.shirt, 0.3 * H, 0.5 * H, 0, true);
  const armR = part(torso, 0.13 * H, 0.6 * H, 0.14 * H, look.shirt, -0.3 * H, 0.5 * H, 0, true);
  for (const a of [armL, armR]) { const hand = new THREE.Mesh(UNIT.box, mat(look.skin)); hand.scale.set(0.12 * H, 0.14 * H, 0.12 * H); hand.position.set(0, -0.68 * H, 0); a.add(hand); a.userData.hand = hand; }
  /* the face: eyes that can widen, a mouth that can grin or drop */
  const eyeM = mat(PAL.white, { basic: true }), pupM = mat(PAL.dark, { basic: true });
  const eyes = [];
  for (const sx of [1, -1]) {
    const e = new THREE.Mesh(UNIT.box, eyeM); e.scale.set(0.08 * H, 0.09 * H, 0.03 * H); e.position.set(sx * 0.08 * H, 0.14 * H, 0.16 * H); head.add(e);
    const p = new THREE.Mesh(UNIT.box, pupM); p.scale.set(0.5, 0.5, 1.2); p.position.set(0, 0.25, 0.1); e.add(p); eyes.push(e);
  }
  const mouth = new THREE.Mesh(UNIT.box, pupM); mouth.scale.set(0.1 * H, 0.02 * H, 0.02 * H); mouth.position.set(0, 0.06 * H, 0.165 * H); head.add(mouth);
  const rig = { root, body, torso, neck, head, armL, armR, legL, legR, eyes, mouth, shoes, H, look, t: 0, ph: 0, face: 'calm', faceT: 0, squash: 1 };
  rig.handR = armR.userData.hand; rig.handL = armL.userData.hand;
  return rig;
}

/* new shoes (the rentals are red; sneakers were whatever he came in) */
export function rigShoes(r, color) { for (const s of r.shoes) s.material = mat(color); }
/* reset to a neutral stand, then a pose adds to it */
export function rigNeutral(r) {
  r.loco = null; r.sitY = null; r.kneeL = r.kneeR = r.elbowL = r.elbowR = 0; r.jrArmL = r.jrArmR = null;      /* JR's: a seat, knees and elbows the box has not got, an arm placed for him */
  r.body.position.set(0, 0.86 * r.H, 0); r.body.rotation.set(0, 0, 0);
  r.torso.rotation.set(0, 0, 0); r.neck.rotation.set(0, 0, 0);
  r.armL.rotation.set(0, 0, -0.08); r.armR.rotation.set(0, 0, 0.08); r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0);
  r.root.scale.set(1, 1, 1);
}
/* the walk: legs scissor, arms swing the other way, a bob, a lean into speed */
export function rigWalk(r, dt, speed, maxSpeed) {
  const k = Math.min(1, speed / maxSpeed);
  r.ph += dt * (6 + 8 * k) * Math.max(0.15, k);
  const s = Math.sin(r.ph), c = Math.cos(r.ph);
  rigNeutral(r);
  r.legL.rotation.x = s * 0.7 * k; r.legR.rotation.x = -s * 0.7 * k;
  r.armL.rotation.x = -s * 0.55 * k; r.armR.rotation.x = s * 0.55 * k;
  r.body.position.y += Math.abs(c) * 0.05 * k; r.torso.rotation.x = 0.12 * k; r.neck.rotation.x = -0.08 * k;
  r.body.rotation.y = s * 0.08 * k;
  r.locoSpeed = speed; r.walkD = (r.walkD || 0) + dt * speed; rigMark(r, 'walk');
  return s;
}
export function rigIdle(r, t) {
  rigNeutral(r);
  r.body.position.y += Math.sin(t * 1.7) * 0.01; r.torso.rotation.x = Math.sin(t * 1.7) * 0.02; r.armL.rotation.z = -0.1 - Math.sin(t * 1.7) * 0.02; r.armR.rotation.z = 0.1 + Math.sin(t * 1.7) * 0.02;
  rigMark(r, 'idle');
}
/* JR (jr.js) plays his own walk, run and idle where the rig is only walking or idling: this marks what the rig is doing
   ('walk', 'idle', 'air', or 'clip' with r.locoClip and r.locoT) and keeps the parts as it left them, so a part set
   after it is the rig's pose over his clip. rigNeutral clears it */
const LOCO_PARTS = ['body', 'torso', 'neck', 'armL', 'armR', 'legL', 'legR'];
export function rigMark(r, kind) {
  r.loco = kind;
  const s = r.locoSnap || (r.locoSnap = new Float32Array(24));
  for (let i = 0; i < 7; i++) { const p = r[LOCO_PARTS[i]].rotation; s[i * 3] = p.x; s[i * 3 + 1] = p.y; s[i * 3 + 2] = p.z; }
  const b = r.body.position; s[21] = b.y; s[22] = b.x; s[23] = b.z;
}
/* the ball held at the chest in both hands: the arms forward and down, JR's elbows bent round the ball (the box's arms
   just come forward). k eases it in or out */
export const HOLD = { x: -0.75, z: 0.1, elbow: 1.25 };
export function rigHold(r, k) {
  k = k == null ? 1 : k;
  r.armL.rotation.x = r.armL.rotation.x + (HOLD.x - r.armL.rotation.x) * k; r.armR.rotation.x = r.armR.rotation.x + (HOLD.x - r.armR.rotation.x) * k;
  r.armL.rotation.z = r.armL.rotation.z + (-HOLD.z - r.armL.rotation.z) * k; r.armR.rotation.z = r.armR.rotation.z + (HOLD.z - r.armR.rotation.z) * k;
  r.elbowL = HOLD.elbow * k; r.elbowR = HOLD.elbow * k;
}
/* faces: calm | happy | wide | sad | grit | shock */
export function rigFace(r, face, hold) {
  r.face = face; r.faceT = hold || 1.5;
  const [eL, eR] = r.eyes, m = r.mouth, H = r.H;
  const set = (sy, py, mw, mh, my) => { eL.scale.y = eR.scale.y = sy * H; eL.position.y = eR.position.y = py * H; m.scale.x = mw * H; m.scale.y = mh * H; m.position.y = my * H; };
  if (face === 'happy') set(0.05, 0.15, 0.14, 0.03, 0.05);
  else if (face === 'wide') set(0.13, 0.13, 0.06, 0.06, 0.05);
  else if (face === 'shock') set(0.14, 0.13, 0.05, 0.09, 0.03);
  else if (face === 'sad') set(0.07, 0.13, 0.1, 0.02, 0.045);
  else if (face === 'grit') set(0.06, 0.14, 0.13, 0.015, 0.06);
  else set(0.09, 0.14, 0.1, 0.02, 0.06);
}
export function rigFaceTick(r, dt) { if (r.face !== 'calm') { r.faceT -= dt; if (r.faceT <= 0) rigFace(r, 'calm'); } }
/* the eyes look toward a world point (small shifts of the pupils) */
const lookV = new THREE.Vector3();
export function rigLook(r, wx, wy, wz) {
  const v = lookV.set(wx, wy, wz); r.head.worldToLocal(v);
  const dx = Math.max(-1, Math.min(1, v.x * 0.5)), dy = Math.max(-1, Math.min(1, (v.y - 0.1) * 0.5));
  for (const e of r.eyes) { const p = e.children[0]; p.position.x = dx * 0.22; p.position.y = 0.25 + dy * 0.2; }
}
