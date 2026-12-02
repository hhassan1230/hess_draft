/* ---------- the player in the alley ----------
   A circle on the floor with a rig over it. Walks relative to the camera (the basis locks while the stick is held, so a
   camera cut does not swing the walk), jumps, lands, stands on the furniture, and fades to a dither when the lens is
   on top of him. (Place of Sands' step(), reduced to what a bowling alley needs.) The rig is JR's (jr.js): he wears it
   once he has loaded, and until then it shows as itself. */
import * as THREE from 'three';
import { scene, PAL, toonMat, psxify } from '../core/render.js';
import { IN, moveAxis } from '../core/input.js';
import { groundAt, resolve, floorAt, GUIDES, guideWalk } from './collide.js';
import { buildRig, rigWalk, rigIdle, rigNeutral, rigFaceTick, rigFace, rigMark } from './rig.js';
import { jrWear, jrShoes } from './jr.js';
import { AU } from '../core/audio.js';
import { FX } from '../core/fx.js';
import { state } from '../core/state.js';
import { ROOM } from './hub.js';

export const P = {
  x: 0.6, y: 0, z: -16.4, vx: 0, vz: 0, vy: 0, yaw: 0, ground: true, jumps: 0, coyote: 0, aBuf: 0, held: false, cut: false,
  speed: 0, sq: 1, sqv: 0, stepPh: 0, idleT: 0, rig: null, lock: false, basis: null, surf: 'carpet', shadow: null, fade: 1, yVis: 0,
};
const MAX = 4.6, ACC = 26, FRIC = 14, GRAV = 22, JUMP = 7.2, STEP_DOWN = 0.3;
const tmp = { x: 0, z: 0 };

export function buildPlayer() {
  P.rig = buildRig({ skin: PAL.skin, shirt: PAL.ember, pants: PAL.ink2, hair: PAL.hair, shoes: PAL.paper, cap: PAL.ink });
  P.rig.root.position.set(P.x, P.y, P.z); scene.add(P.rig.root);
  /* his own materials, sharing one fade, so the lens can dither him away when it is on top of him */
  const fadeU = { value: 1 }; P.fadeU = fadeU;
  const inkFade = new THREE.MeshBasicMaterial({ color: PAL.dark, side: THREE.BackSide }); inkFade.userData.fade = fadeU; psxify(inkFade);
  P.rig.root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.ink) { o.material = inkFade; return; }
    if (o.material && o.material.isMeshToonMaterial) { const nm = toonMat({ color: o.material.color.getHex(), fade: true }); nm.userData.fade = fadeU; o.material = nm; }
  });
  /* a soft blob of a shadow */
  /* 3 cm over the ground (the approaches stand 1.4 cm proud of the carpet, the side floors 2) and pulled toward the lens
     in depth by a pixel's worth of its slope: the floor under it is snapped to the PlayStation's grid and the blob is
     not, so by height alone they traded places as the camera moved. One pixel, no more: four had the blob drawn over
     his shoes and shins from across the room */
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; scene.add(sh); P.shadow = sh;
  if (state.pos) { P.x = state.pos.x; P.z = state.pos.z; P.yaw = state.pos.yaw || 0; P.rig.root.position.set(P.x, 0, P.z); }
  if (state.shoes) playerShoes(true);
  /* JR, as soon as he is in: the same fade, and the shoes he has on by then */
  jrWear(P.rig, { fade: fadeU, shoes: () => P.rented ? RENTALS : null });
  return P.rig;
}
/* the shoes on his feet: the rentals are red, the sneakers he came in are white (his materials fade with him). On JR the
   rentals are a red over his own sneakers */
const RENTALS = 0xE0483A;
export function playerShoes(rented) {
  P.rented = !!rented;
  for (const s of P.rig.shoes) { const nm = toonMat({ color: rented ? PAL.ox : PAL.paper, fade: true }); nm.userData.fade = P.fadeU; s.material = nm; }
  jrShoes(P.rig, rented ? RENTALS : null);
}
export function placePlayer(x, z, yaw) { P.x = x; P.z = z; P.y = 0; P.yVis = 0; P.vx = P.vz = P.vy = 0; P.yaw = yaw || 0; P.ground = true; P.rig.root.position.set(x, 0, z); P.rig.root.rotation.y = yaw || 0; }

/* his shadow, 3 cm over the ground he is on. The walk puts it here, and so do the menu and the match, which move him
   themselves (it used to stay where he last walked while he bowled) */
export function playerShadow(x, z, ground) { P.shadow.position.set(x, (ground || 0) + 0.03, z); P.shadow.material.opacity = 0.32 * P.fade; }      /* and it fades with him when the lens is on top of him */
export function playerTick(dt, t, camYaw) {
  if (P.lock) { P.vx = P.vz = 0; rigIdle(P.rig, t); rigFaceTick(P.rig, dt); return; }      /* held (a talk, a cut): he stands, not frozen mid-stride */
  /* input, in the camera's basis; the basis locks while the stick is down so a cut does not turn the walk */
  const [ix, iz] = moveAxis();
  const held = Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05;
  if (held && P.basis == null) P.basis = camYaw;
  if (!held) P.basis = null;
  const yawB = P.basis != null ? P.basis : camYaw;
  const sin = Math.sin(yawB), cos = Math.cos(yawB);
  /* camera yaw: at yaw=0 the camera looks down +z, so its screen-right is -x (right = forward × up = (-cos, sin));
     stick up = away from the camera, stick right = screen right */
  const fz = -iz; let wx = -ix * cos + fz * sin, wz = ix * sin + fz * cos;
  if (GUIDES.length) { guideWalk(P.x, P.z, P.y, wx, wz, tmp); wx = tmp.x; wz = tmp.z; }      /* a walk at a way in goes into it (the subway's mouth) */
  const mag = Math.min(1, Math.hypot(wx, wz));
  if (mag > 0.05) {
    P.vx += (wx / mag) * ACC * mag * dt; P.vz += (wz / mag) * ACC * mag * dt;
    const sp = Math.hypot(P.vx, P.vz), cap = MAX * Math.max(0.35, mag); if (sp > cap) { P.vx *= cap / sp; P.vz *= cap / sp; }
    P.yaw = angleTo(P.yaw, Math.atan2(wx, wz), dt * 12);
    P.idleT = 0;
  } else {
    const f = Math.max(0, 1 - FRIC * dt); P.vx *= f; P.vz *= f; if (Math.hypot(P.vx, P.vz) < 0.05) { P.vx = P.vz = 0; }
    P.idleT += dt;
  }
  /* jump: buffered, with coyote time */
  if (IN.aBuf > 0) IN.aBuf -= dt;
  if (P.ground) P.coyote = 0.12; else P.coyote -= dt;
  if (IN.aBuf > 0 && (P.ground || P.coyote > 0)) { IN.aBuf = 0; P.vy = JUMP; P.ground = false; P.coyote = 0; P.sq = 1.2; AU.jump(); FX.puff(P.x, P.y, P.z, 4, 0.6, 0x8A7A6A); }
  if (!P.ground && !IN.aDown && P.vy > 2) P.vy = 2;                      /* a short press is a short hop */
  P.vy -= GRAV * dt;
  /* move, then push out of the furniture, then find the floor */
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
  resolve(nx, nz, P.y, tmp); nx = tmp.x; nz = tmp.z;
  const g = groundAt(nx, nz, P.y + 0.01, floorAt(nx, nz));              /* the floor is the street's, or a pit's (the subway's well) */
  let ny = P.y + P.vy * dt;
  const drop = P.y - g.y, surf = g.s ? g.s.surf : (nz < ROOM.z0 ? 'concrete' : nz < -4.6 ? 'carpet' : 'wood');
  if (P.ground && P.vy <= 0 && drop > 0.02 && drop <= STEP_DOWN) {
    /* a step down (a stoop, the subway's stair): he is put on it, still on the ground. It used to be a small fall,
       with a landing's thud, puff and buzz on every step */
    ny = g.y; P.vy = 0; P.surf = surf;
  } else if (ny <= g.y && P.vy <= 0) {
    if (!P.ground) { P.sq = 0.78; AU.land(); FX.puff(nx, g.y, nz, 5, 0.7, 0x8A7A6A); FX.buzz(8); }
    ny = g.y; P.vy = 0; P.ground = true; P.surf = surf;
  } else if (P.ground && ny > g.y + 0.02) { P.ground = false; P.coyote = 0.12; }
  P.x = nx; P.y = ny; P.z = nz;
  /* the rig takes a step, up or down, over a few frames and not in one; in the air it is where he is */
  P.yVis = P.ground ? P.yVis + (P.y - P.yVis) * Math.min(1, dt * 16) : P.y;
  /* squash and stretch, then the pose */
  P.sqv += (1 - P.sq) * 140 * dt; P.sqv *= Math.max(0, 1 - 11 * dt); P.sq += P.sqv * dt;
  const r = P.rig, sp = Math.hypot(P.vx, P.vz); P.speed = sp;
  if (!P.ground) { rigNeutral(r); r.legL.rotation.x = -0.5; r.legR.rotation.x = 0.4; r.armL.rotation.x = -2.6; r.armR.rotation.x = -2.6; r.torso.rotation.x = 0.1; rigMark(r, 'air'); r.locoVy = P.vy; }
  else if (sp > 0.3) { const s = rigWalk(r, dt, sp, MAX); const side = s > 0 ? 1 : -1; if (side !== P.stepPh && sp > 1.2) { P.stepPh = side; AU.step(sp, P.surf); } }
  else rigIdle(r, t);
  rigFaceTick(r, dt);
  r.root.position.set(P.x, P.yVis, P.z); r.root.rotation.y = P.yaw; r.root.scale.set(1 / Math.sqrt(P.sq), P.sq, 1 / Math.sqrt(P.sq));
  playerShadow(P.x, P.z, g.y); P.shadow.scale.setScalar(Math.max(0.5, 1 - (P.y - g.y) * 0.25));
  if (P.fadeU) P.fadeU.value = P.fade;
}
export function angleTo(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * Math.min(1, k); }
export function playerFace(f, hold) { rigFace(P.rig, f, hold); }
