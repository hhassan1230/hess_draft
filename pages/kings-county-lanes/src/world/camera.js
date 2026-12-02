/* ---------- the camera in the alley ----------
   Two ways. Fixed: cameras bolted high in the corners, cut as you cross between zones, panning to keep you in frame —
   the PlayStation way. Follow: over the shoulder, turned by the right thumb, pulled in when a wall gets between.
   Either way the walk is relative to where the lens looks. Outside, with the fixed cameras, the lens is the street's
   own (street/cams.js): a rail behind him down the block, and two postcards. */
import * as THREE from 'three';
import { cam } from '../core/render.js';
import { IN } from '../core/input.js';
import { visClear } from './collide.js';
import { ZONES } from './hub.js';
import { P } from './player.js';
import { state } from '../core/state.js';
import { FX } from '../core/fx.js';
import { streetCamOn, streetCam, streetCamReset, CAMS } from '../street/cams.js';

export const CAMH = { yaw: 0, pitch: 0.3, dist: 5.2, zone: -1, zoom: null, look: new THREE.Vector3(0, 1, 0), pos: new THREE.Vector3(0, 3, -9), cutT: 0, lookYaw: 0, fov: 60, talk: null, name: '', walkYaw: null };
const tgt = new THREE.Vector3(), want = new THREE.Vector3();
export const ZOOM = { h: 1.8, tall: 0.15, wide: 0.2, min: 32 };     /* the fixed cameras' zoom: his height, the least share of the screen he gets, the narrowest lens */

export function zoneAt(x, z) {
  for (let i = 0; i < ZONES.length; i++) { const b = ZONES[i].box; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return i; }
  return -1;
}
export function hubCamReset() {
  CAMH.yaw = P.yaw; CAMH.pitch = 0.3; CAMH.zone = -2; CAMH.look.set(P.x, 1, P.z); streetCamReset();
  hubCamTick(0.016, true);
}
export function hubCamTick(dt, snap) {
  const fixed = state.cams === 'fixed';
  tgt.set(P.x, P.y + 1.15, P.z);
  if (CAMH.talk) { tgt.x = (tgt.x + CAMH.talk.x) / 2; tgt.z = (tgt.z + CAMH.talk.z) / 2; tgt.y += 0.1; }       /* talking: look between the two of you */
  CAMH.walkYaw = null; CAMH.fov = 60;
  if (fixed && streetCamOn()) {
    /* out on the street: the street's lens (it cuts by itself; coming out of the room is a cut too) */
    if (streetCam(dt, snap || CAMH.zone !== -3)) CAMH.cutT = 0.1;
    CAMH.zone = -3; CAMH.fov = CAMS.fov;
    cam.position.copy(CAMH.pos); cam.lookAt(CAMH.look);
    IN.look.dx = IN.look.dy = 0;
  } else if (fixed) {
    let zi = zoneAt(P.x, P.z); CAMH.name = '';
    if (zi < 0 && CAMH.zone >= 0) zi = CAMH.zone;                   /* between two zones: keep the camera you had */
    if (zi !== CAMH.zone) { CAMH.zone = zi; CAMH.cutT = 0.1; snap = true; }
    const Z = ZONES[zi >= 0 ? zi : 0];
    want.set(Z.pos[0], Z.pos[1], Z.pos[2]);
    if (Z.lookUp) tgt.y += Z.lookUp;                       /* a camera that looks up past him, at the sign */
    /* a camera on the wall: it does not move, it turns; the pan lags a touch */
    CAMH.pos.copy(want);
    CAMH.look.lerp(tgt, snap ? 1 : Math.min(1, dt * 7));
    /* and it zooms, the way a camera on a wall can (v0.2.46): across the far side of a zone he was down to a tenth of
       the screen's height, 42 px on a phone on its side. The lens narrows to keep him at least ZOOM.tall of an upright
       screen (ZOOM.wide on its side), easing, never narrower than ZOOM.min and never wider than the 60 it always had */
    const d = CAMH.pos.distanceTo(tgt), share = window.innerWidth > window.innerHeight * 1.25 ? ZOOM.wide : ZOOM.tall;
    const fz = Math.max(ZOOM.min, Math.min(60, 2 * Math.atan(ZOOM.h / (2 * share * d)) * 180 / Math.PI));
    CAMH.zoom = snap || CAMH.zoom == null ? fz : CAMH.zoom + (fz - CAMH.zoom) * Math.min(1, dt * 2.5);
    CAMH.fov = CAMH.zoom;
    cam.position.copy(CAMH.pos); cam.lookAt(CAMH.look);
    IN.look.dx = IN.look.dy = 0;
  } else {
    CAMH.yaw -= IN.look.dx; CAMH.pitch = Math.max(-0.2, Math.min(0.9, CAMH.pitch + IN.look.dy)); IN.look.dx = IN.look.dy = 0;
    /* a gentle follow when the thumb is off: the camera drifts round behind the walk */
    if (P.speed > 1 && state.cams !== 'fixed') { let d = P.yaw - CAMH.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; CAMH.yaw += d * Math.min(1, dt * 0.9); }
    const cp = Math.cos(CAMH.pitch), spch = Math.sin(CAMH.pitch);
    want.set(tgt.x - Math.sin(CAMH.yaw) * cp * CAMH.dist, tgt.y + spch * CAMH.dist + 0.3, tgt.z - Math.cos(CAMH.yaw) * cp * CAMH.dist);
    /* pull in when something stands between */
    const k = visClear(tgt.x, tgt.y, tgt.z, want.x, want.y, want.z, 0.9);
    if (k < 1) want.lerpVectors(tgt, want, Math.max(0.12, k - 0.04));
    CAMH.pos.lerp(want, snap ? 1 : Math.min(1, dt * 9));
    CAMH.look.lerp(tgt, snap ? 1 : Math.min(1, dt * 12));
    cam.position.copy(CAMH.pos); cam.lookAt(CAMH.look);
  }
  /* the yaw the walk uses: where the lens looks, on the floor (on the street's rail: straight down the block) */
  const dx = CAMH.look.x - cam.position.x, dz = CAMH.look.z - cam.position.z; CAMH.lookYaw = CAMH.walkYaw != null ? CAMH.walkYaw : Math.atan2(dx, dz);
  /* the player fades to a dither when the lens is nearly on him */
  const near = Math.hypot(cam.position.x - P.x, cam.position.y - (P.y + 1.15), cam.position.z - P.z);
  P.fade = Math.max(0.15, Math.min(1, (near - 0.7) / 1.1));
  FX.applyCamera(CAMH.fov);
}
