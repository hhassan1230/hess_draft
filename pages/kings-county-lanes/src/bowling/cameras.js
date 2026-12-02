/* ---------- the lane's cameras ----------
   The line-up is shot high behind the bowler, square to the lane: the boards, the arrows and the line in view over
   his head, the pins at the top (v0.2's framing). At the release the lens lets go with the ball: it glides off the line-up, rides
   down the lane above and behind the ball (high enough to read the hook), and stops a few metres short of the deck
   to watch the hit, easing in while the pins settle. The reactions cut, the way the PlayStation sports games were
   shot: the bowler's face for a gutter, the survivors square on, a hero shot, the pinsetter at work. A narrow
   (portrait) screen gets the deck shots from further back so the deck fits across it; a wide one, a longer lens. */
import * as THREE from 'three';
import { cam } from '../core/render.js';
import { LANE } from '../world/hub.js';
import { PHYS } from './physics.js';
import { FX } from '../core/fx.js';

export const BCAM = { mode: 'approach', laneX: 0, aimX: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 56, side: 1, t: 0, bowler: null, from: null, blend: 0, z0: 0, relZ: 0, home: null };
const want = new THREE.Vector3(), wl = new THREE.Vector3();
const sm = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/* the line-up shot, for a lane at X, a line at aimX, the bowler at pz: the front door's menu glides here before it
   hands the lens over, so the match's first frame is the menu's last */
/* upright, the lens sits a metre further back (v0.2.46): from 2.4 m all a phone held upright showed of JR was the crown of
   his afro, cut off by the foot of the screen, a dark shape over the near lane. From 3.4 m his head and shoulders are
   in, under the foul line, and his swing and release are in the picture; the boards, the arrows and the pins keep
   their places within a few pixels. On its side the lens stays where it was: there he was never in the shot */
export const LINEUP = { back: 2.4, backTall: 3.4, up: 3.6, ahead: 9.7, fov: 50, side: 0.3 };
export function approachPose(X, ax, pz, pos, look) {
  const L = LINEUP, tall = window.innerWidth / Math.max(1, window.innerHeight) < 0.8;
  pos.set(X + ax * L.side, L.up, pz - (tall ? L.backTall : L.back)); look.set(X + ax * 0.55, 0, pz + L.ahead); return L.fov;
}

/* opts.blend: glide from where the lens is over that many seconds instead of cutting */
export function bcamSet(mode, opts) {
  opts = opts || {};
  BCAM.from = opts.blend ? { pos: BCAM.pos.clone(), look: BCAM.look.clone(), fov: BCAM.fov } : null; BCAM.blend = opts.blend || 0;
  BCAM.mode = mode; BCAM.t = 0;
  if (opts.side) BCAM.side = opts.side;
  if (opts.at) BCAM.home = opts.at;                                /* the return this lane's ball comes home to (floorplan.js returnSpot) */
  if (mode === 'chase') { BCAM.z0 = BCAM.pos.z; BCAM.relZ = PHYS.ball.position.z; }          /* the lens never backs up the lane */
  bcamTick(0, !opts.blend);
}
export function bcamTick(dt, snap) {
  const X = BCAM.laneX, b = PHYS.ball.position, P = BCAM.bowler, m = BCAM.mode, L = LANE.len;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight), narrow = aspect < 0.8 ? 1 : 0;
  BCAM.t += dt;
  let fov = 56;
  if (m === 'approach') {
    /* high behind the bowler, square to the lane: the boards, the arrows and your line all in view over his head,
       the pins at the top. It walks forward with him on the approach and tips its gaze down the lane as it goes */
    const pz = P ? P.z : -3.9, ax = BCAM.aimX;
    /* and it leans with the line, a little: the room shifts as the thumb slides, so the slide is felt in the picture and not only in the dashes */
    fov = approachPose(X, ax, pz, want, wl);
  } else if (m === 'chase') {
    /* above and behind the ball, coming down as it runs; it stops short of the deck, centred on it, and eases in
       once the ball is in the pins */
    const run = sm(Math.min(1, Math.max(0, b.z - BCAM.relZ) / 7)), near = sm(Math.min(1, Math.max(0, b.z - (L - 9)) / 6));
    const stopZ = L - 4.3 - narrow * 0.4, cz = Math.max(BCAM.z0, Math.min(b.z - 3.1, stopZ));
    want.set(X + (b.x - X) * 0.5 * (1 - near) - 0.1 * (1 - near), 2.6 - 1.45 * run - 0.12 * near, cz);
    wl.set(X + (b.x - X) * 0.7 * (1 - near), 0.1, Math.min(b.z + 3.4, L + 0.5));
    if (PHYS.firstHit) { const k = sm((PHYS.t - PHYS.firstHit) / 1.8); want.z += 0.9 * k; want.y -= 0.16 * k; }
    fov = 52;
  } else if (m === 'deck') {
    /* from the kickback, low, back up the lane: for a strike, when the deck is clear */
    want.set(X + 0.5 * BCAM.side, 0.58, L + 1.62); wl.set(X - 0.08 * BCAM.side, 0.3, L - 2.4); fov = 56;
  } else if (m === 'pins') {
    /* the survivors, square on, close (further on a narrow screen, so the 7 and the 10 both fit) */
    want.set(X, 0.72 + narrow * 0.08, L - 2.1 - narrow * 0.8); wl.set(X, 0.24, L + 0.5); fov = 46;
  } else if (m === 'face') {
    /* the bowler's face, low in front, the lane behind him */
    want.set(X + BCAM.aimX + 0.55, 1.2, (P ? P.z : 0) + 3.3); wl.set(X + BCAM.aimX + 0.3, 1.1, (P ? P.z : 0) - 0.2); fov = 48;
  } else if (m === 'hero') {
    /* a slow push toward the bowler from the front, higher */
    const k = Math.min(1, BCAM.t / 2.4), bx = P ? P.x : X;
    want.set(bx + 0.7 - k * 0.5, 1.7 - k * 0.25, (P ? P.z : 0) + 3.6 - k * 1.0); wl.set(bx, 1.05, (P ? P.z : 0)); fov = 50;
  } else if (m === 'rack') {
    /* the pinsetter at work: in front of the deck, a little high, the table and the bar both in frame */
    want.set(X + 0.35, 1.05 + narrow * 0.15, L - 3.7 - narrow * 0.6); wl.set(X, 0.4, L + 0.5); fov = 50;
  } else if (m === 'replay') {
    /* low at the side of the deck for the replay, easing in */
    const k = Math.min(1, BCAM.t / 3);
    want.set(X + (1.35 - k * 0.25) * BCAM.side, 0.42 + k * 0.06, L + 0.05); wl.set(X + 0.05 * BCAM.side, 0.2, L + 0.45); fov = 52;
  } else if (m === 'float') {
    /* the astral realm: in front of the kickbacks, a little high, so the pins hanging in the air are in the frame */
    want.set(X + 0.8 * BCAM.side, 0.95, L - 3.3); wl.set(X, 0.72, L + 0.5); fov = 56;
  } else if (m === 'museum') {
    /* up the lane at the masking unit, for a realm set back in its frame: the frames over the pit, the portal under them */
    const k = Math.min(1, BCAM.t / 2.5);
    want.set(X + 0.6 - k * 0.3, 1.45 + k * 0.2, L - 5.6 + k * 1.2); wl.set(X, 2.7, LANE.pitEnd); fov = 50;
  } else if (m === 'home') {
    /* the ball return as a bowler waiting for his ball sees it, when the ball comes home from a trip (match.js): down
       along the rack from over the house balls, the hood at the top of the picture, a little to the bowler's side */
    const h = BCAM.home || { x: X - 1.4, y: 0.71, zOut: -2.75, zRest: -2.96 }, sd = h.x > X ? -1 : 1;
    want.set(h.x + sd * 0.35, 2.3, h.zRest - 1.7); wl.set(h.x, 0.6, h.zOut - 0.25); fov = 46;
  } else if (m === 'wide') {
    want.set(X - 2.6, 2.2, -6.5); wl.set(X, 0.6, 8); fov = 54;
  }
  if (aspect > 1.25 && m !== 'approach' && m !== 'museum') fov *= 0.7;              /* a wide screen: a longer lens, the same shot (the line-up keeps its own, so the bowler stays in frame; the museum keeps its own, so the four frames fit) */
  /* a tuning hook for tests: BCAM.dbg[mode] = [dx, y, dz from the bowler, look dx, look y, look z, fov] */
  if (BCAM.dbg && BCAM.dbg[m]) { const d = BCAM.dbg[m]; want.set(X + d[0], d[1], (P ? P.z : 0) + d[2]); wl.set(X + d[3], d[4], d[5]); fov = d[6]; snap = true; }
  if (BCAM.from && BCAM.t < BCAM.blend) {
    const k = sm(BCAM.t / BCAM.blend);
    want.lerpVectors(BCAM.from.pos, want, k); wl.lerpVectors(BCAM.from.look, wl, k); fov = BCAM.from.fov + (fov - BCAM.from.fov) * k;
  }
  if (snap) { BCAM.pos.copy(want); BCAM.look.copy(wl); }
  else { BCAM.pos.lerp(want, Math.min(1, dt * 10)); BCAM.look.lerp(wl, Math.min(1, dt * 10)); }
  BCAM.fov = fov;
  cam.position.copy(BCAM.pos); cam.lookAt(BCAM.look);
  FX.applyCamera(fov);
}
