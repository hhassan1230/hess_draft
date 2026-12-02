/* ---------- the cast: Place of Sands' people on the box rig ----------
   Everyone in the game but JR is the six-box rig (rig.js), posed by whatever they are doing: the alley's people idle
   and glance, the A train's riders sit and lean and read. castWear hangs one of Place of Sands' rigged bodies under such
   a rig, the way jr.js hangs JR under the bowler's: the box stands in until the body is in, and the poses stay the
   box's. The bodies are castbody.js's (decoded, coloured for a look), with castfit.js's hats and hair; the pack itself
   is src/world/cast/, one file a body, written by tools/cast-from-place-of-sands.py.

   Loading waits for JR's pack (he is the one you play: he is never kept waiting by the people around him), then takes
   the rig and the bodies asked for, one module each. A body that does not arrive leaves its people as boxes, said once.
   A body that arrives while its person is on the screen waits until they are not: nobody changes in front of you. */
import * as THREE from 'three';
import { RAMP, PAL, INKS, OUTLINES, psxify, renderer, scene, cam } from '../core/render.js';
import { jrLoad } from './jr.js';
import { decodeRig, decodeBody, recolorLinear } from './castbody.js';
import { fitBody, reach2 } from './castfit.js';

export const CASTS = { RIG: null, B: {}, failed: new Set(), list: [], frame: 0, dt: 0 };
export const ALLEY_BODIES = ['w_bob', 'm_shirt', 'w_pony', 'm_coat', 'm_vest'];
export const RIDE_BODIES = ['w_bun', 'w_cap', 'm_hat', 'm_cop', 'm_scarf'];
const PS = 0.9;                        /* metres to one of Place of Sands' units (JR is 2.0 there and 1.8 here) */
const KID = 0.72;                      /* a kid is an adult body at this size, as in Place of Sands and the box rig */

/* ---- loading: the rig once, each body once, after JR ---- */
const breathe = () => new Promise((r) => setTimeout(r, 0));
let rigLoad = null;
const bodyLoad = {};
function loadRig() {
  if (!rigLoad) rigLoad = Promise.resolve().then(() => jrLoad()).catch(() => {})
    .then(() => import('./cast/rig.js')).then((m) => { CASTS.RIG = decodeRig(m.CAST_RIG); });
  return rigLoad;
}
function loadBody(key, now) {
  if (!bodyLoad[key]) {
    /* now (hosted, the ride in first): the file at once (it needs nothing), its decode after the rig, which waits for JR */
    const file = now ? import('./cast/' + key + '.js') : null; if (file) file.catch(() => {});
    bodyLoad[key] = loadRig().then(() => file || import('./cast/' + key + '.js')).then(async (m) => {
      await breathe();                                             /* one body a frame: the decode is a few ms each */
      CASTS.B[key] = decodeBody(m.BODY, CASTS.RIG);
    }).catch((e) => {
      if (!CASTS.failed.has(key)) { CASTS.failed.add(key); console.warn('cast: ' + key + ' did not load; its people stay boxes', e && e.message); }
    }).then(() => { for (const C of CASTS.list) if (!C.built && C.key === key && CASTS.B[key]) build(C); });
  }
  return bodyLoad[key];
}
/* the bodies asked for, in; never rejects (a body that fails is listed in CASTS.failed). opts.now: fetch their files at
   once rather than after JR's pack (their decode still waits for the rig) */
export function castLoad(keys, opts) { const now = !!(opts && opts.now); return Promise.all(keys.map((k) => loadBody(k, now))).then(() => {}); }
/* every one of keys decoded, or given up on */
export function castReady(keys) { return keys.every((k) => CASTS.B[k] || CASTS.failed.has(k)); }

/* ---- materials: the game's toon ramp and PSX snap, with the dither fade, as JR's ---- */
function skinMat(fade) {
  const m = new THREE.MeshToonMaterial({ color: 0xFFFFFF, gradientMap: RAMP, vertexColors: true });
  m.userData.fade = fade; psxify(m);
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'castskin' + key();
  return m;
}
function inkMat(fade) {
  const m = new THREE.MeshBasicMaterial({ color: PAL.dark, side: THREE.BackSide });
  m.userData.fade = fade; psxify(m);
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'castink' + key();
  return m;
}

/* ---- one person ---- */
/* dress a box rig as one of the cast: now if the body is in, or as soon as it is. who: { body, look, kid } */
export function castWear(rig, who) {
  if (!rig) return null;
  if (rig.cast) return rig.cast;
  const C = { rig, key: who.body, kid: !!who.kid, look: who.look || {}, B: null, mesh: null, hull: null, pivot: null, bones: null,
    fade: { value: 1 }, live: false, ready: false, built: false, topY: 0, scale: 1 };
  rig.cast = C; CASTS.list.push(C);
  if (CASTS.B[C.key]) build(C); else loadBody(C.key);
  return C;
}
function build(C) {
  if (C.dropped) return;
  C.built = true;
  const RIG = CASTS.RIG, B0 = CASTS.B[C.key], look = C.look;
  let B = B0;
  try { B = fitBody(B0, look, RIG); } catch (e) { B = B0; }
  C.B = B;
  /* what is drawn: a fitted body draws all it has; a plain one its body, and its own hat if the look keeps it (Place of
     Sands' NpcBody) */
  const keepHat = !B.fit && !!look.hat && B.hat > 0 && (C.key === 'm_hat' || look.hat === 'cap' || look.hat === 'visor');
  const count = B.body + (keepHat ? B.hat : 0);
  const col = new Float32Array(B.n * 3); recolorLinear(col, B, look);
  const ga = B.geo.attributes, index = B.geo.getIndex();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', ga.position); geo.setAttribute('normal', ga.normal);
  geo.setAttribute('skinIndex', ga.skinIndex); geo.setAttribute('skinWeight', ga.skinWeight);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index); geo.setDrawRange(0, count); geo.boundingSphere = B.sphere;
  const hgeo = new THREE.BufferGeometry();
  hgeo.setAttribute('position', B.hullPos); hgeo.setAttribute('skinIndex', ga.skinIndex); hgeo.setAttribute('skinWeight', ga.skinWeight);
  hgeo.setIndex(index); hgeo.setDrawRange(0, count); hgeo.boundingSphere = B.sphere;
  /* the skeleton, at rest */
  const bones = [];
  for (let i = 0; i < RIG.N; i++) {
    const b = new THREE.Bone(); b.name = RIG.names[i];
    b.position.fromArray(RIG.bindT, i * 3); b.quaternion.fromArray(RIG.rest, i * 4);
    bones.push(b); if (RIG.parents[i] >= 0) bones[RIG.parents[i]].add(b);
  }
  bones[0].position.fromArray(RIG.restT);
  const skel = new THREE.Skeleton(bones, RIG.inv.map((m) => m.clone()));
  /* culled by a sphere round any pose (feet to raised hands, arms out), in the model's units: a body off the lens costs
     nothing, and its pose never needs a bounds pass */
  const reach = new THREE.Sphere(new THREE.Vector3(0, 1.0, 0.1), 1.7);
  const mesh = new THREE.SkinnedMesh(geo, skinMat(C.fade));
  mesh.add(bones[0]); mesh.bind(skel, new THREE.Matrix4()); mesh.boundingSphere = reach;
  const hull = new THREE.SkinnedMesh(hgeo, inkMat(C.fade));
  hull.bind(skel, new THREE.Matrix4()); hull.boundingSphere = reach; hull.visible = OUTLINES; hull.userData.ink = 1; INKS.push(hull);
  const s = PS * (C.kid ? KID : 1);
  const pivot = new THREE.Group(); pivot.name = 'cast'; pivot.scale.set(s * (look.w || 1), s, s); pivot.add(mesh); pivot.add(hull);
  pivot.visible = false; C.rig.root.add(pivot);
  Object.assign(C, { mesh, hull, pivot, bones, count, scale: s, topY: Math.max(B.top, B.eye + 0.34) * s,      /* Place of Sands' head top: never under the eyes + 0.34 */
    out: new Float32Array(RIG.N * 4), W: bones.map(() => new THREE.Quaternion()), D: Object.fromEntries(PARTS.map((n) => [n, new THREE.Quaternion()])),
    glue: { on: false, q: new THREE.Quaternion(), e: new THREE.Euler() }, head: headOf(B, count, RIG), clear: { L: 0, R: 0 }, raise: { L: 0, R: 0 },
    K: newPose(RIG.N), A: newPose(RIG.N), T1: newPose(RIG.N), T2: newPose(RIG.N), from: newPose(RIG.N), rootT: new Float32Array(3),
    mode: new Int8Array(7), hold: new Float32Array(7), sig: '', fade: 0, frame: -1, idleT: 0, talkT: 0, it: 0, walkPh: 0, walkD: 0, spd: 0, px: NaN, pz: NaN });
  /* where this person is in idle, idle2 and look (and in argue): a phase from where they stand */
  C.rig.root.getWorldPosition(vp); C.ph = ((((vp.x * 0.731 + vp.z * 0.377) % 1) + 1) % 1) * prep(RIG).idleDur;
  /* ready once its programs are built (compiled where the browser can, off the frame) */
  const ready = () => { C.ready = true; };
  let wait = null;
  try { if (renderer && renderer.compileAsync && cam && scene) wait = renderer.compileAsync(pivot, cam, scene); } catch (e) { wait = null; }
  if (wait) wait.then(ready, ready); else ready();
}

/* not on the screen: hidden (itself or a parent), or outside the lens's frustum */
const _fr = new THREE.Frustum(), _m4 = new THREE.Matrix4(), _sp = new THREE.Sphere(), _v = new THREE.Vector3();
function unseen(C) {
  for (let o = C.rig.root; o; o = o.parent) if (!o.visible) return true;
  if (!cam) return true;
  cam.updateMatrixWorld(); _m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_m4);
  C.rig.root.updateMatrixWorld(); _v.set(0, C.topY * 0.5, 0); C.rig.root.localToWorld(_v);
  _sp.set(_v, Math.max(0.6, C.topY * 0.6));
  return !_fr.intersectsSphere(_sp);
}
/* the swap: the body on, the box's own meshes onto a layer the lens does not draw (what a hand holds, and anything
   marked a prop, stays) */
function isProp(C, o) {
  for (let p = o; p && p !== C.rig.root; p = p.parent) if (p.userData && p.userData.boxOnly) return false;      /* the box's own, though it is carried (a vest) */
  for (let p = o; p && p !== C.rig.root; p = p.parent) {
    if (p.userData && p.userData.prop) return true;
    if (p !== o && (p === C.rig.handR || p === C.rig.handL)) return true;      /* held: under a hand, not the box hand itself */
  }
  return false;
}
function swap(C) {
  C.live = true; C.pivot.visible = true;
  C.rig.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !isProp(C, o)) o.layers.set(30); });
  sync(C);
}
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

/* ---- the pose: the box rig's parts turn the body's chains (jr.js sync, re-done for this skeleton) ----
   A chain's first bone (and each upper arm and thigh) takes the turn its box part has from neutral, carried by the turn
   its anchor has from rest; the rest of the chain keeps the rest pose (the idle's first frame, as Place of Sands).
   Chains: body → Hips; torso → Torso (from the Hips); neck → Head (from the Torso); each arm → its Shoulder, the upper
   arm pointed by limbTurn (from the Torso); each leg → its UpperLeg, pointed by limbTurn (from the Hips). Left and right
   are the box's: RIG.side says which of the pack's sides is at +x. Elbows and knees bend about their hinge, the model's
   axis at bind as each bone has it (the forearm about up, the shin about across); the hips go down and over with the
   rig's body. */
const DOWN = new THREE.Vector3(0, -1, 0);
const RIG_NEUTRAL = { armL: new THREE.Euler(0, 0, -0.08), armR: new THREE.Euler(0, 0, 0.08) };
const BOX_N = { armL: DOWN.clone().applyEuler(RIG_NEUTRAL.armL), armR: DOWN.clone().applyEuler(RIG_NEUTRAL.armR), legL: DOWN, legR: DOWN };
const PARTS = ['body', 'torso', 'neck', 'armL', 'armR', 'legL', 'legR'];
const SIDES = ['L', 'R'];
/* a model axis at bind (0 x, 1 y, 2 z) in bone i's own frame: that axis's row of the bone's bind rotation (RIG.axes
   holds its columns) */
function hinge(RIG, i, a) { const c = RIG.axes[i]; return new THREE.Vector3(c[0][a], c[1][a], c[2][a]).normalize(); }
/* what the sync needs of the rig, worked out once */
function prep(RIG) {
  if (RIG.P) return RIG.P;
  const B = RIG.BONE, SC = RIG.standW, SCi = SC.map((q) => q.clone().invert()), rule = new Array(RIG.N).fill(null);
  const set = (name, part, anchor, kind) => { rule[B[name]] = { part, anchor: anchor ? B[anchor] : -1, kind }; };
  set('Hips', 'body', null, 'full'); set('Torso', 'torso', 'Hips', 'full'); set('Head', 'neck', 'Torso', 'full');
  const P = { SC, SCi, rule, hips: B.Hips, torso: B.Torso, head: B.Head, s: {},
    /* the body's shoulders: its Arm bones (the Shoulder bones are its collarbones, beside the neck) */
    armSpan: RIG.standP[B['Arm.L']].distanceTo(RIG.standP[B['Arm.R']]) };
  for (const s of SIDES) {
    const k = RIG.side[s], fore = B['ForeArm.' + k], leg = B['Leg.' + k], hand = B['Hand.' + k];
    set('Shoulder.' + k, 'arm' + s, 'Torso', 'none'); set('Arm.' + k, 'arm' + s, 'Torso', 'limb'); set('UpperLeg.' + k, 'leg' + s, 'Hips', 'limb');
    const sp = RIG.standP, arm = B['Arm.' + k], ua = sp[fore].clone().sub(sp[arm]), fa = sp[hand].clone().sub(sp[fore]);
    P.s[s] = { arm, fore, hand, palm: RIG.palm[k], up: B['UpperLeg.' + k], leg, foot: B['Foot.' + k],
      elbowAx: hinge(RIG, fore, 1), elbowSign: s === 'L' ? -1 : 1, kneeAx: hinge(RIG, leg, 0),       /* the forearm forward, the shin back */
      rest: ua.angleTo(fa),                                                                            /* the rest pose's elbow bend */
      sh: sp[arm].clone(), len: ua.length() + fa.length() + RIG.palm[k].length(), out: s === 'L' ? 1 : -1,   /* the shoulder, the reach to the palm, its own side */
      corr: SCi[hand].clone().multiply(new THREE.Quaternion().setFromEuler(RIG_NEUTRAL['arm' + s])) };   /* the body's hand frame → the box hand's, at rest */
  }
  /* the chains: each one's first bone (its anchor is its parent in this skeleton), and every bone's chain */
  P.chains = [B.Hips, B.Torso, B.Head, B['Shoulder.' + RIG.side.L], B['Shoulder.' + RIG.side.R], B['UpperLeg.' + RIG.side.L], B['UpperLeg.' + RIG.side.R]];
  P.chainOf = new Int8Array(RIG.N);
  for (let i = 0; i < RIG.N; i++) { let k = i, c = -1; while (k >= 0 && c < 0) { c = P.chains.indexOf(k); k = RIG.parents[k]; } P.chainOf[i] = c < 0 ? 0 : c; }
  for (const s of SIDES) P.s[s].toes = B['Toes.' + RIG.side[s]];
  P.idleDur = IDLES.reduce((a, n) => a + RIG.clips[n].dur, 0);
  P.stand = { q: RIG.rest, t: RIG.restT };
  return (RIG.P = P);
}
/* an upper arm or a thigh: the part's turn from neutral, then a little more, so the limb points the way the box's does;
   near rest it keeps the body's own hang (Place of Sands' bodies hang their arms wider than the box), fading out over
   the first 0.9 rad of a swing (jr.js limbTurn).
   An arm has two more rules, for heads wider than the shoulders: a hand that reaches up straightens its elbow (the rest
   pose's bend would fold it back into the head), and an arm whose reach would pass through the head turns out, toward
   its own side, until it clears (C.clear has by how much). */
const lb = new THREE.Vector3(), lv = new THREE.Vector3(), lt = new THREE.Vector3(), lq = new THREE.Quaternion(), la = new THREE.Vector3(), lo = new THREE.Vector3();
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function limbTurn(RIG, part, rot, D, C) {
  const a0 = RIG.limb[part], bn = BOX_N[part];
  const bd = lb.copy(DOWN).applyEuler(rot), v = lv.copy(a0).applyQuaternion(D);
  const w = Math.max(0, 1 - bd.angleTo(bn) / 0.9);
  const t = lt.copy(a0).sub(bn).multiplyScalar(w).add(bd).normalize();
  if (part === 'armL' || part === 'armR') {
    const s = part[3];
    C.raise[s] = smooth((bd.y - 0.45) / 0.4);
    C.clear[s] = clearHead(C.head, RIG.P.s[s], t);
  }
  return lq.setFromUnitVectors(v, t).multiply(D);
}
/* the arm from its shoulder along t (all the way to the palm, straight) against the head's ellipsoid; t turned toward
   the arm's own side until it misses (by at most 1.5 rad: an arm that cannot clear is left as it was) */
function clearHead(E, S, t) {
  if (!E || t.y < -0.25 || !hits(E, S, t)) return 0;
  la.set(S.out, 0, 0).cross(t).negate(); const l = la.length(); if (l < 1e-4) return 0; la.divideScalar(l);   /* t × out: turns t toward out */
  for (let a = 0.06; a <= 1.5; a += 0.06) { lo.copy(t).applyAxisAngle(la, a); if (!hits(E, S, lo)) { t.copy(lo); return a; } }
  return 0;
}
function hits(E, S, d) {
  for (let k = 0; k < 6; k++) {
    const u = (0.25 + 0.15 * k) * S.len;
    const x = (S.sh.x + d.x * u - E.c.x) / E.r.x, y = (S.sh.y + d.y * u - E.c.y) / E.r.y, z = (S.sh.z + d.z * u - E.c.z) / E.r.z;
    if (x * x + y * y + z * z < 1) return true;
  }
  return false;
}
/* the head as an ellipsoid in the body's model space: the box of what the Head bone carries (hair and hat included),
   grown by an arm's half-thickness */
function headOf(B, count, RIG) {
  const g = B.geo.attributes, pos = g.position.array, si = g.skinIndex.array, sw = g.skinWeight.array, idx = B.geo.getIndex().array, hb = RIG.BONE.Head;
  const lo3 = new THREE.Vector3(Infinity, Infinity, Infinity), hi3 = new THREE.Vector3(-Infinity, -Infinity, -Infinity), p = new THREE.Vector3(), seen = new Uint8Array(pos.length / 3);
  for (let k = 0; k < count; k++) {
    const v = idx[k]; if (seen[v]) continue; seen[v] = 1;
    let w = 0; for (let j = 0; j < 4; j++) if (si[v * 4 + j] === hb) w += sw[v * 4 + j];
    if (w >= 0.5) { p.fromArray(pos, v * 3); lo3.min(p); hi3.max(p); }
  }
  if (!(hi3.x > lo3.x)) return null;
  return { c: lo3.clone().add(hi3).multiplyScalar(0.5), r: hi3.clone().sub(lo3).multiplyScalar(0.5).addScalar(0.06) };
}
/* bone i of a pose (local quaternions) turned about ax, in its own frame */
function bend(q, i, ax, ang) {
  if (!ang) return;
  const h = ang * 0.5, s = Math.sin(h), bx = ax.x * s, by = ax.y * s, bz = ax.z * s, bw = Math.cos(h);
  const o = i * 4, x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
  q[o] = w * bx + x * bw + y * bz - z * by; q[o + 1] = w * by - x * bz + y * bw + z * bx; q[o + 2] = w * bz + x * by - y * bx + z * bw; q[o + 3] = w * bw - x * bx - y * by - z * bz;
}
/* knees: as the pose asks (r.kneeL, r.kneeR), or bent as a thigh comes up in front (a seat), as JR's */
const knee = (x, hint) => Math.max(hint || 0, x < -0.25 ? Math.min(1.7, (-x - 0.25) * 1.25) : 0);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion(), qe = new THREE.Quaternion(), qf = new THREE.Quaternion(), qr = new THREE.Quaternion(), qI = new THREE.Quaternion();
const vp = new THREE.Vector3(), vs = new THREE.Vector3(), vt = new THREE.Vector3(), vpole = new THREE.Vector3(), m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4();
/* ---- their own clips ----
   Where the rig only idles or walks (rig.js rigMark), each chain the pose leaves alone plays the body's own clips: idle,
   idle2 and look in turn (a loop of each, from a phase of where the person stands), or the walk by the ground covered,
   toward the run with speed (jr.js's numbers). A part the pose sets over them keeps its chain on the rig for 0.3 s after
   it last did. While someone talks (rig.talk), the upper body plays argue, as Place of Sands' people do while they
   speak (walking, only the arms), and the head is the rig's: it points where the rig's neck points, whatever the clip
   under it does. A change of source crossfades over 0.22 s (Place of Sands' number). */
const FADE = 0.22, IDLES = ['idle', 'idle2', 'look'];
const newPose = (N) => ({ q: new Float32Array(N * 4), t: new Float32Array(3) });
/* a clip at a time (seconds, looped over its length) into out: every bone's turn and the hips' place */
function sample(clip, time, out) {
  const N = CASTS.RIG.N, d = clip.dur; let tt = time % d; if (tt < 0) tt += d;
  const f = tt * clip.fps, i0 = Math.min(clip.frames - 1, Math.floor(f)), i1 = Math.min(clip.frames - 1, i0 + 1), u = f - i0, q = clip.q, oq = out.q;
  for (let n = 0; n < N; n++) {
    const a = (i0 * N + n) * 4, b = (i1 * N + n) * 4;
    let x1 = q[b], y1 = q[b + 1], z1 = q[b + 2], w1 = q[b + 3]; const x0 = q[a], y0 = q[a + 1], z0 = q[a + 2], w0 = q[a + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, z = z0 + (z1 - z0) * u, w = w0 + (w1 - w0) * u, l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
    oq[n * 4] = x / l; oq[n * 4 + 1] = y / l; oq[n * 4 + 2] = z / l; oq[n * 4 + 3] = w / l;
  }
  const t = clip.t; for (let k = 0; k < 3; k++) out.t[k] = t[i0 * 3 + k] + (t[i1 * 3 + k] - t[i0 * 3 + k]) * u;
}
/* out = nlerp(A, B, w) (B may be out) */
function mix(N, A, B, w, out) {
  for (let n = 0; n < N * 4; n += 4) {
    let x1 = B.q[n], y1 = B.q[n + 1], z1 = B.q[n + 2], w1 = B.q[n + 3]; const x0 = A.q[n], y0 = A.q[n + 1], z0 = A.q[n + 2], w0 = A.q[n + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = x0 + (x1 - x0) * w, y = y0 + (y1 - y0) * w, z = z0 + (z1 - z0) * w, ww = w0 + (w1 - w0) * w, l = Math.sqrt(x * x + y * y + z * z + ww * ww) || 1;
    out.q[n] = x / l; out.q[n + 1] = y / l; out.q[n + 2] = z / l; out.q[n + 3] = ww / l;
  }
  for (let n = 0; n < 3; n++) out.t[n] = A.t[n] + (B.t[n] - A.t[n]) * w;
}
/* which of idle, idle2 and look is playing, and how far in (C.it) */
function idleNow(C) {
  const clips = CASTS.RIG.clips; let t = (C.ph + C.idleT) % CASTS.RIG.P.idleDur;
  for (const n of IDLES) { if (t < clips[n].dur) { C.it = t; return n; } t -= clips[n].dur; }
  C.it = 0; return IDLES[0];
}
/* once a frame, before the pose: the clocks (jr.js advance: the steps go by the ground the rig's root covers, or by
   the rig's own pace where it walks on the spot) */
function advance(C, dt) {
  const r = C.rig, p = r.root.position;
  let moved = Math.hypot(p.x - C.px, p.z - C.pz); C.px = p.x; C.pz = p.z;
  if (!(moved < 0.6)) moved = 0;                                        /* the first frame, or a cut */
  if (r.loco === 'walk') {
    const d = r.walkD || 0; let nom = d - C.walkD; if (nom < 0 || nom > 1) nom = 0; C.walkD = d;
    const go = moved > 1e-4, sp = dt > 0 ? (go ? moved / dt : nom > 0 ? r.locoSpeed || 0 : 0) : C.spd;
    C.spd += (Math.min(6, sp) - C.spd) * Math.min(1, dt * 10);
    C.walkPh += (go ? moved : nom) / (1.5 * C.scale + 0.22 * C.spd);    /* metres a cycle: Place of Sands' stride, at this body's size */
  } else { C.walkD = r.walkD || 0; C.spd = 0; }
  if (r.loco === 'idle') C.idleT += dt; else C.idleT = 0;
  if ((r.talk || 0) > 0) C.talkT += dt; else C.talkT = 0;
  for (let c = 0; c < 7; c++) if (C.hold[c] > 0) C.hold[c] -= dt;
  if (C.fade > 0) C.fade -= dt;
}
/* this frame's pose for C, from its rig */
function sync(C) {
  const r = C.rig, RIG = CASTS.RIG, P = prep(RIG), N = RIG.N, out = C.out, W = C.W, D = C.D, g = C.glue;
  if (C.frame !== CASTS.frame) {
    if (C.frame >= 0 && CASTS.frame - C.frame > 1) { C.fade = 0; C.sig = ''; C.px = NaN; C.hold.fill(0); }   /* back on the screen: from where they are now */
    C.frame = CASTS.frame; advance(C, CASTS.dt);
  }
  /* the torso's own pose, where last frame's glue is still on it (nobody has posed it since) */
  if (g.on && r.torso.quaternion.equals(g.q)) r.torso.rotation.copy(g.e);
  g.e.copy(r.torso.rotation);
  C.clear.L = C.clear.R = C.raise.L = C.raise.R = 0;
  /* the clips the rig's walking or idling asks for */
  const talk = (r.talk || 0) > 0, clips = RIG.clips, K = C.K;
  let kind = r.loco === 'walk' || r.loco === 'idle' ? r.loco : '', name = '', argueArms = false;
  if (kind === 'walk') {
    const sp = C.spd / C.scale;
    sample(clips.walk, C.walkPh * clips.walk.dur, C.T1); sample(clips.run, C.walkPh * clips.run.dur, C.T2);
    mix(N, C.T1, C.T2, Math.max(0, Math.min(1, (sp - 2.4) / 2.6)), K);
    if (sp < 2.0) mix(N, P.stand, K, Math.max(0.25, Math.min(1, (sp - 0.5) / 1.5)), K);      /* a slow shuffle is a smaller stride */
    name = 'walk';
    if (talk) { sample(clips.argue, C.ph + C.talkT, C.A); argueArms = true; }
  } else if (kind === 'idle') {
    if (talk) { sample(clips.argue, C.ph + C.talkT, K); name = 'argue'; }
    else { name = idleNow(C); sample(clips[name], C.it, K); }
  }
  /* each chain: its clip (1, or 2 for the arms' argue under a walk), else the rig's pose (0) */
  const snap = r.locoSnap, mode = C.mode; let sig = '', any = false;
  for (let c = 0; c < 7; c++) {
    let over = false;
    if (kind && snap) {
      const p = r[PARTS[c]].rotation, o = c * 3;
      if (Math.abs(p.x - snap[o]) > 1e-5 || Math.abs(p.y - snap[o + 1]) > 1e-5 || Math.abs(p.z - snap[o + 2]) > 1e-5) over = true;
      if (c === 0) { const b = r.body.position; if (Math.abs(b.y - snap[21]) > 1e-5 || Math.abs(b.x - snap[22]) > 1e-5 || Math.abs(b.z - snap[23]) > 1e-5) over = true; }
    }
    if (over) C.hold[c] = 0.3;
    let m = kind && !over && !(C.hold[c] > 0) ? (argueArms && (c === 3 || c === 4) ? 2 : 1) : 0;
    if (talk && c === 2) m = 0;
    mode[c] = m; sig += 'rka'[m]; if (m) any = true;
  }
  if (any) sig = kind + name + sig;
  if (sig !== C.sig) { if (C.sig) { C.from.q.set(out); C.from.t.set(C.rootT); C.fade = FADE; } C.sig = sig; }
  /* the parts' turns from neutral */
  for (const nm of PARTS) { D[nm].setFromEuler(r[nm].rotation); if (RIG_NEUTRAL[nm]) D[nm].multiply(qa.setFromEuler(RIG_NEUTRAL[nm]).invert()); }
  const bendOf = { L: { elbow: mode[3] ? 0 : r.elbowL || 0, knee: mode[5] ? 0 : knee(r.legL.rotation.x, r.kneeL) },
    R: { elbow: mode[4] ? 0 : r.elbowR || 0, knee: mode[6] ? 0 : knee(r.legR.rotation.x, r.kneeR) } };
  const Frig = qf.copy(D.body).multiply(D.torso);                     /* the rig's own torso: the head's anchor when the neck is the rig's */
  /* the bones, parent first. A chain on a clip takes the clip's own turns (each chain's first bone hangs from its anchor
     here, so the clip's local turn is its turn from the anchor) */
  for (let i = 0; i < N; i++) {
    const p = RIG.parents[i], c = P.chainOf[i], m = mode[c], o = i * 4;
    if (m) { const q = (m === 2 ? C.A : K).q; out[o] = q[o]; out[o + 1] = q[o + 1]; out[o + 2] = q[o + 2]; out[o + 3] = q[o + 3]; }
    else {
      const u = P.rule[i];
      if (u) {
        const F = u.anchor < 0 ? qc.identity() : c === 2 ? qc.copy(Frig) : qc.copy(W[u.anchor]).multiply(P.SCi[u.anchor]);
        const d = u.kind === 'none' ? qI : u.kind === 'limb' ? limbTurn(RIG, u.part, r[u.part].rotation, D[u.part], C) : D[u.part];
        qb.copy(F).multiply(d).multiply(P.SC[i]);
        if (p >= 0) qa.copy(W[p]).invert().multiply(qb); else qa.copy(qb);
        qa.toArray(out, o);
      } else { out[o] = RIG.rest[o]; out[o + 1] = RIG.rest[o + 1]; out[o + 2] = RIG.rest[o + 2]; out[o + 3] = RIG.rest[o + 3]; }
      for (const s of SIDES) {
        const S = P.s[s];
        if (i === S.fore) bend(out, i, S.elbowAx, S.elbowSign * (bendOf[s].elbow - S.rest * C.raise[s]));
        else if (i === S.leg) bend(out, i, S.kneeAx, bendOf[s].knee);
      }
    }
    W[i].fromArray(out, o); if (p >= 0) W[i].premultiply(W[p]);
  }
  /* the hips: the clip's, or down and over with the rig's body, scaled from the box's hips to the body's; on a seat
     (r.sitY) they are where the rig's are, on the seat */
  const rt = C.rootT;
  if (mode[0]) rt.set(K.t);
  else {
    const H = r.H || 1, sc = C.scale, k = (RIG.hipH * sc) / (0.86 * H), b = r.body.position, t0 = RIG.restT;
    rt[0] = t0[0] + (b.x * k) / sc; rt[1] = t0[1] + (r.sitY != null ? b.y - RIG.hipH * sc : (b.y - 0.86 * H) * k) / sc; rt[2] = t0[2] + (b.z * k) / sc;
  }
  /* a crossfade from where they were */
  if (C.fade > 0) {
    let k = 1 - C.fade / FADE; k = k * k * (3 - 2 * k);
    mix(N, C.from, { q: out, t: rt }, k, { q: out, t: rt });
    for (let i = 0; i < N; i++) { W[i].fromArray(out, i * 4); if (RIG.parents[i] >= 0) W[i].premultiply(W[RIG.parents[i]]); }
  }
  /* on a seat, feet that would go through the floor or back under the seat open their knee */
  if (r.sitY != null) for (const s of SIDES) seat(C, P.s[s]);
  /* onto the bones */
  C.bones[P.hips].position.fromArray(rt);
  for (let i = 0; i < N; i++) C.bones[i].quaternion.fromArray(out, i * 4);
  r.root.updateMatrixWorld(true);
  glue(C, P);
}
/* a seated leg: while a Foot or Toes bone is under the rig's floor, or the Foot is more than 5 cm behind its knee (toward
   the seat), the knee opens 0.05 rad, up to 1.6 rad (Place of Sands' 1.0-rc4 fix) */
const sp0 = new THREE.Vector3(), sp1 = new THREE.Vector3(), sp2 = new THREE.Vector3(), sp3 = new THREE.Vector3(), sv = new THREE.Vector3();
function seat(C, S) {
  const RIG = CASTS.RIG, W = C.W, out = C.out, t = RIG.bindT, lim = 0.05 / C.scale;
  const at = (into, from, parent, i) => into.copy(from).add(sv.fromArray(t, i * 3).applyQuaternion(W[parent]));
  for (let a = 0; ; a += 0.05) {
    at(sp0, sv.fromArray(C.rootT), CASTS.RIG.P.hips, S.up);           /* the hip joint */
    at(sp1, sp0, S.up, S.leg); at(sp2, sp1, S.leg, S.foot); at(sp3, sp2, S.foot, S.toes);
    if (!(sp2.y < 0 || sp3.y < 0 || sp2.z < sp1.z - lim) || a >= 1.6) return;
    bend(out, S.leg, S.kneeAx, -0.05);
    for (const i of [S.leg, S.foot, S.toes]) W[i].fromArray(out, i * 4).premultiply(W[RIG.parents[i]]);
  }
}

/* ---- the glue: the box's torso, head and hands onto the body, so what they carry goes with it ----
   The torso goes onto the Torso bone at the size that puts the box's shoulders on the body's (the arms scaled back, so
   what a hand holds keeps its size); the head onto the Head bone at the body's head's width; each hand into its palm
   (jr.js glueHand). The torso's pose is kept under it (sync takes it back first). */
function place(o, p, q, s) {
  m4.compose(p, q, vs.set(s, s, s)); m4b.copy(o.parent.matrixWorld).invert().multiply(m4);
  m4b.decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true);
}
function glue(C, P) {
  const r = C.rig, bones = C.bones, g = C.glue, H = r.H || 1;
  r.root.getWorldQuaternion(qr);
  const st = (P.armSpan * C.scale) / (0.6 * H);
  place(r.torso, vp.setFromMatrixPosition(bones[P.torso].matrixWorld), qd.copy(qr).multiply(qe.copy(C.W[P.torso]).multiply(P.SCi[P.torso])), st);
  r.armL.scale.setScalar(1 / st); r.armR.scale.setScalar(1 / st); r.torso.updateMatrixWorld(true);
  g.q.copy(r.torso.quaternion); g.on = true;
  place(r.head, vp.setFromMatrixPosition(bones[P.head].matrixWorld), qd.copy(qr).multiply(qe.copy(C.W[P.head]).multiply(P.SCi[P.head])), (C.B.headW * C.scale) / (0.34 * H));
  glueHand(C, P.s.L, r.handL); glueHand(C, P.s.R, r.handR);
  castUpright(r);
  /* a two-handed hold: the other hand on the target (the paper's edge, the board), elbow out and down (Place of Sands'
     FIT.ik reach); the box hand follows it into the palm */
  const rc = r.reach;
  if (rc && rc.target && rc.target.parent) {
    const S = P.s[rc.side];
    rc.target.updateWorldMatrix(true, false); vt.setFromMatrixPosition(rc.target.matrixWorld);
    vpole.set(S.out, -1, 0).normalize().applyQuaternion(qr);
    reach2(bones, CASTS.RIG, CASTS.RIG.side[rc.side], vt, vpole, 1);
    glueHand(C, S, rc.side === 'L' ? r.handL : r.handR); castUpright(r);
  }
}
/* props marked upright (a sax) hang from their hand's grip keeping the rig root's up */
const qu = new THREE.Quaternion(), qg = new THREE.Quaternion();
export function castUpright(rig) {
  for (const hand of [rig.handL, rig.handR]) {
    const g = hand && hand.userData.grip; if (!g) continue;
    for (const c of g.children) {
      if (!c.userData.upright) continue;
      rig.root.updateMatrixWorld(true); rig.root.getWorldQuaternion(qu); g.getWorldQuaternion(qg).invert();
      c.quaternion.copy(qg.multiply(qu)); c.updateMatrixWorld(true);
    }
  }
}
function glueHand(C, S, hand) {
  if (!hand || !hand.parent) return;
  const bone = C.bones[S.hand];
  vp.copy(S.palm).applyMatrix4(bone.matrixWorld);                         /* the palm, in the world */
  bone.getWorldQuaternion(qd).multiply(S.corr);                           /* the body's hand's turn, in the box hand's frame */
  hand.parent.getWorldQuaternion(qe).invert();
  hand.quaternion.copy(qe.multiply(qd));
  hand.position.copy(hand.parent.worldToLocal(vp));
  hand.updateMatrixWorld(true);
}

/* per frame: swaps that can happen now, then every shown person's pose */
export function castTick(dt) {
  CASTS.dt = dt;
  for (const C of CASTS.list) {
    if (!C.built) continue;
    if (!C.live) { if (C.ready && unseen(C)) swap(C); continue; }
    if (shown(C.rig.root)) sync(C);                                   /* a rig off the screen waits */
  }
  CASTS.frame++;
}
/* ---- statues: a frozen figure's body, posed once and baked into the set ----
   castBake poses the body from its rig (as a frame would) and skins it on the CPU, so the set's mergeStatic can take it
   into its one draw (a built body is enough: the set freezes its statues as it is built, before any frame could swap
   them in): the skin (with its own colours) and the hull, unindexed, in the rig root's space, with position,
   normal and uv (zeros), as the box parts' geometry has. castDrop takes a cast off a rig for good (baked, or frozen
   before the body came: a statue does not change in front of you). */
export function castBake(rig) {
  const C = rig && rig.cast; if (!C || C.dropped || !C.built || !C.bones) return null;      /* built is enough: a statue never needs its swap */
  sync(C);
  rig.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(rig.root.matrixWorld).invert(), boneInv = C.mesh.skeleton.boneInverses;
  const M = C.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld).multiply(boneInv[i]).elements);
  const ga = C.mesh.geometry.attributes, pos = ga.position.array, nrm = ga.normal.array, si = ga.skinIndex.array, sw = ga.skinWeight.array, col = ga.color.array;
  const hp = C.hull.geometry.attributes.position.array, idx = C.mesh.geometry.getIndex().array, n = C.count, nv = pos.length / 3;
  /* each vertex once: the blend of its bones' turns (two at most here), on its place, its hull's place and its normal */
  const P = new Float32Array(nv * 3), HP = new Float32Array(nv * 3), NR = new Float32Array(nv * 3), m = new Float32Array(16);
  for (let v = 0; v < nv; v++) {
    m.fill(0);
    for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k]; if (!w) continue; const e = M[si[v * 4 + k]]; for (let j = 0; j < 16; j++) m[j] += e[j] * w; }
    const o = v * 3;
    for (const [src, dst] of [[pos, P], [hp, HP]]) { const x = src[o], y = src[o + 1], z = src[o + 2]; dst[o] = m[0] * x + m[4] * y + m[8] * z + m[12]; dst[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; dst[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    const x = nrm[o], y = nrm[o + 1], z = nrm[o + 2], a = m[0] * x + m[4] * y + m[8] * z, b = m[1] * x + m[5] * y + m[9] * z, c = m[2] * x + m[6] * y + m[10] * z, l = Math.hypot(a, b, c) || 1;
    NR[o] = a / l; NR[o + 1] = b / l; NR[o + 2] = c / l;
  }
  /* through the index, over what is drawn */
  const out = (src) => { const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const v = idx[k] * 3; a[k * 3] = src[v]; a[k * 3 + 1] = src[v + 1]; a[k * 3 + 2] = src[v + 2]; } return new THREE.BufferAttribute(a, 3); };
  const geo = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', out(p)); g.setAttribute('normal', out(NR)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; };
  const skin = geo(P), hull = geo(HP);
  skin.setAttribute('color', out(col));
  return { skin, hull };
}
export function castDrop(rig) {
  const C = rig && rig.cast; if (!C) return;
  const i = CASTS.list.indexOf(C); if (i >= 0) CASTS.list.splice(i, 1);
  if (C.hull) { const k = INKS.indexOf(C.hull); if (k >= 0) INKS.splice(k, 1); }
  if (C.pivot && C.pivot.parent) C.pivot.parent.remove(C.pivot);
  C.live = false; C.dropped = true;
}
/* what a rig carries (a prop: marked, or held), as against its own box */
export function castIsProp(rig, o) { return isProp({ rig }, o); }

/* for the tests: pose a live person from its rig now (with dt, a frame of dt first), then measure it against the box. Sides are the box's [L, R].
   arm, leg: degrees between each upper arm / thigh and the box part. cross: metres a hand (its palm) is past the
   torso's centre line toward the far side. elbow: radians each elbow is bent. held: metres from the rig's hand to the
   palm. foot, knee: the Foot and Leg bones in the rig root's frame. headYaw: the Head's yaw from the rig neck's. clear:
   degrees each arm was turned out to clear the head. reachErr: metres from the reaching hand's item slot to its target. */
export function castProbe(rig, dt) {
  const C = rig && rig.cast; if (!C || !C.live || !C.bones) return null;
  if (dt != null) { advance(C, dt); C.frame = CASTS.frame; }           /* a test's own frame: the clocks by dt, then the pose */
  sync(C);
  const RIG = CASTS.RIG, P = prep(RIG), b = C.bones, r = rig, deg = 180 / Math.PI;
  const at = (i) => r.root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(b[i].matrixWorld));
  const Q = (e) => new THREE.Quaternion().setFromEuler(e);
  const qBody = Q(r.body.rotation), qTorso = Q(C.glue.e);                    /* the pose's torso (the glue's is the body's) */
  const tq = C.W[P.torso].clone().multiply(P.SCi[P.torso]).invert(), to = at(P.torso);
  const o = { arm: [], leg: [], cross: [], elbow: [], held: [], foot: [], knee: [], headYaw: 0, clear: [C.clear.L * deg, C.clear.R * deg], reachErr: null };
  if (r.reach && r.reach.target) {
    const slot = b[RIG.BONE['IteamSlot.' + RIG.side[r.reach.side]]];
    o.reachErr = new THREE.Vector3().setFromMatrixPosition(slot.matrixWorld).distanceTo(new THREE.Vector3().setFromMatrixPosition(r.reach.target.matrixWorld));
  }
  for (const s of SIDES) {
    const S = P.s[s], hand = s === 'L' ? r.handL : r.handR;
    const ua = at(S.fore).sub(at(S.arm)).normalize(), fa = at(S.hand).sub(at(S.fore)).normalize();
    o.arm.push(ua.angleTo(DOWN.clone().applyQuaternion(Q(r['arm' + s].rotation)).applyQuaternion(qTorso).applyQuaternion(qBody)) * deg);
    o.leg.push(at(S.leg).sub(at(S.up)).normalize().angleTo(DOWN.clone().applyQuaternion(Q(r['leg' + s].rotation)).applyQuaternion(qBody)) * deg);
    const pw = S.palm.clone().applyMatrix4(b[S.hand].matrixWorld), x = r.root.worldToLocal(pw.clone()).sub(to).applyQuaternion(tq).x;
    o.cross.push(s === 'L' ? -x : x);
    o.elbow.push(ua.angleTo(fa));
    o.held.push(new THREE.Vector3().setFromMatrixPosition(hand.matrixWorld).distanceTo(pw));
    const f = at(S.foot), kn = at(S.leg);
    o.foot.push({ x: f.x, y: f.y, z: f.z }); o.knee.push({ x: kn.x, y: kn.y, z: kn.z });
  }
  const hf = new THREE.Vector3(0, 0, 1).applyQuaternion(C.W[P.head].clone().multiply(P.SCi[P.head]));
  const nf = new THREE.Vector3(0, 0, 1).applyQuaternion(Q(r.neck.rotation)).applyQuaternion(qTorso).applyQuaternion(qBody);
  const y = Math.atan2(hf.x, hf.z) - Math.atan2(nf.x, nf.z); o.headYaw = Math.atan2(Math.sin(y), Math.cos(y));
  return o;
}
export const CAST_TEST = { CASTS, load: castLoad, wear: castWear, ready: castReady, probe: castProbe };
