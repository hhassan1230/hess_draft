/* ---------- the ball return ----------
   A ball that has been called goes home the way a real one does: across the pit to a door low in its side wall, back
   under the lane with a rumble, and up out of the hood onto the rack beside the approach, where the bowler takes it
   for the next throw.

   All of it is drawn beside the game. Nothing in match.js waits on it: skip the reaction and the pinsetter and it is
   cut short when the next ball begins (returnTake); leave the lane and it is put away (returnStop). The only things
   of the game's it touches are the ball's body and mesh while they are in the pit, between the call and the moment
   the pinsetter parks them (stopBall), and it gives both back as it found them. */
import * as THREE from 'three';
import { scene, INK, INKS, OUTLINES } from '../core/render.js';
import { LIVE, LANE } from '../world/hub.js';
import { returnSpot, pitDoor } from '../world/floorplan.js';
import { PHYS } from './physics.js';
import { AU } from '../core/audio.js';

/* how long each step takes: to the door, under the lane, out of the hood */
export const RET_T = { drain: 0.45, transit: 1.2, pop: 0.35 };
/* phase: idle | drain (the ball in the pit makes for the door) | transit (under the lane) | pop (out of the hood) |
   rest (on the rack). mesh: the ball on the rack. hold: it stays under the lane (in transit) until it is let go: a
   lane cartoon is following it down there (the ball's trip home), and it comes up when the set goes off, with a
   bigger hop (big) since the lens is on it. */
export const RET = { phase: 'idle', t: 0, laneI: 2, mesh: null, sinking: false, drained: false, hold: false, big: false, from: new THREE.Vector3(), door: new THREE.Vector3() };
const AXIS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export function returnInit() {
  const bm = PHYS.ballMesh, m = new THREE.Mesh(bm.geometry, bm.material);          /* the ball he bowls with: its shape, and whatever the pro shop has dressed it in */
  const k = new THREE.Mesh(bm.geometry, INK); k.scale.setScalar(1.14); k.visible = OUTLINES; k.userData.ink = 1; m.add(k); INKS.push(k);
  m.visible = false; (LIVE.inside || scene).add(m); RET.mesh = m;
}

/* the ball has been called (the reaction begins) on this lane */
export function returnStart(laneI) {
  returnStop();
  if (!RET.mesh) return;
  RET.laneI = laneI; RET.phase = 'drain'; RET.t = 0;
  RET.mesh.material = PHYS.ballMesh.material;
}

/* put everything away: the rack's ball, and the game's ball as the game expects to find it */
export function returnStop() {
  if (RET.phase === 'transit') AU.returnHush();                    /* the rumble under the lane stops with it */
  RET.phase = 'idle'; RET.t = 0; RET.sinking = false; RET.drained = false; RET.hold = false; RET.big = false;
  if (RET.mesh) RET.mesh.visible = false;
  if (PHYS.ball) PHYS.ball.collisionResponse = true;
  if (PHYS.ballMesh) PHYS.ballMesh.scale.set(1, 1, 1);
  PHYS.noRec = false;
}
/* the next ball begins: he has it in his hands, so it is not on the rack (or anywhere on its way there) */
export function returnTake() { returnStop(); }
/* keep it under the lane, or let it go on up */
export function returnHold(on) { RET.hold = !!on; }
/* let it go, and up out of the hood now: the next tick pops it (big: a hop the lens can see) */
export function returnPop(big) { RET.hold = false; RET.big = !!big; if (RET.phase === 'transit') RET.t = Math.max(RET.t, RET_T.transit); }

function toTransit() { RET.sinking = false; RET.phase = 'transit'; RET.t = 0; AU.returnRumble(RET_T.transit); }

export function returnTick(dt) {
  if (RET.phase === 'idle') return;
  const b = PHYS.ball, bm = PHYS.ballMesh;
  if (RET.phase === 'drain') {
    if (!RET.sinking) {
      /* it has to be in the pit to go down the door. One still out on the deck waits (it may yet roll in); one the
         pinsetter has already swept up sets off from there */
      if (!PHYS.on) toTransit();
      else if (b.position.y < -0.25 && b.position.z > LANE.deckEnd) {
        const d = pitDoor(RET.laneI);
        RET.sinking = true; RET.t = 0; RET.from.copy(b.position); RET.door.set(d.x, d.y, d.z);
        b.collisionResponse = false; PHYS.noRec = true;              /* through the pit's side wall; and none of this goes on the replay's tape */
      }
    } else if (!PHYS.on) { RET.drained = false; toTransit(); }       /* parked mid-way (the reaction was skipped) */
    else {
      RET.t += dt;
      const u = Math.min(1, RET.t / RET_T.drain), e = u * u * (3 - 2 * u);
      b.position.set(RET.from.x + (RET.door.x - RET.from.x) * e, RET.from.y + (RET.door.y - RET.from.y) * e, RET.from.z + (RET.door.z - RET.from.z) * e);
      b.velocity.setZero(); b.angularVelocity.setZero();
      if (!PHYS.replay) {
        /* drawn where the body is, smaller as it goes into the door, and rolling: turned about the axis across its
           path by the ground it has covered */
        const dx = RET.door.x - RET.from.x, dz = RET.door.z - RET.from.z, dist = Math.hypot(dx, dz);
        bm.position.set(b.position.x, b.position.y, b.position.z); bm.scale.setScalar(1 - 0.4 * e);
        bm.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
        if (dist > 1e-3) bm.rotateOnWorldAxis(AXIS.set(dx / dist, 0, dz / dist).cross(UP).negate(), e * dist / PHYS.ballR);
      }
      if (u >= 1) { RET.drained = true; toTransit(); }
    }
  } else {
    RET.t += dt;
    const s = returnSpot(RET.laneI), m = RET.mesh;
    if (RET.phase === 'transit' && RET.t >= RET_T.transit && !RET.hold) { RET.phase = 'pop'; RET.t = 0; m.visible = true; m.position.set(s.x, s.y, s.zOut); m.rotation.set(0, 0, 0); AU.returnPop(); }
    if (RET.phase === 'pop') {
      /* out of the hood and along the rack: quick, then easing to a stop, with a small hop as it clears the lip */
      const u = Math.min(1, RET.t / (RET.big ? 0.48 : RET_T.pop)), e = 1 - (1 - u) * (1 - u), z = s.zOut + (s.zRest - s.zOut) * e;
      m.position.set(s.x, s.y + (RET.big ? 0.11 : 0.025) * Math.sin(Math.PI * Math.min(1, u * 1.6)), z); m.rotation.x = (z - s.zOut) / PHYS.ballR;
      if (u >= 1) { RET.phase = 'rest'; m.position.set(s.x, s.y, s.zRest); }
    }
  }
  /* gone down the door: the body waits there (so no camera that reads it jumps) until the pinsetter parks it, and its
     mesh stays out of sight; a replay borrows the mesh, at its full size, and gives it back */
  if (RET.drained) {
    if (!PHYS.on) RET.drained = false;
    else {
      b.position.copy(RET.door); b.velocity.setZero(); b.angularVelocity.setZero();
      if (PHYS.replay) bm.scale.set(1, 1, 1); else bm.visible = false;
    }
  }
}
