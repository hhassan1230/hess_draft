/* ---------- the street's cameras ----------
   Inside, the cameras are bolted to the walls and cut as he crosses the room. Out here a bolted camera was always
   across the parked cars and the el's columns from him, and 30 m away. So, with the fixed cameras chosen (the follow
   camera is not touched), the street has its own:

   The avenue: the lens rides a rail behind him. It looks down the block, east or west, from 3.3 m up and 7.6 m back,
   a little to the road's side of him, and slides with him. It keeps to the clear lanes, whichever he is nearest:
   the sidewalk's walking band, the roadway between the el's two rows of columns, and the two narrow ones either
   side of the road (between the parked cars and the near columns; behind the far columns), so that no row of
   trunks, cars or columns runs between the lens and him. Changing lanes is a cut. When he has come 2.6 m back
   toward it, it cuts to the reverse angle. No cut comes within a second of another. The walk reads straight down
   the block whichever way the lens toes in: stick up is away from the lens, along the block.

   Two postcards, fixed, panning only: the marquee from low and to the west when he is at the front doors, and the
   subway from 4.4 m up on the alley's side when he is at the stair, looking down the steps so he is seen going down.

   Every change of angle is a cut and is counted (CAMS.cuts: the checks in test/street/cuts.mjs read it). */
import * as THREE from 'three';
import { P } from '../world/player.js';
import { ROOM } from '../world/hub.js';
import { visClear } from '../world/collide.js';
import { state } from '../core/state.js';
import { CAMH } from '../world/camera.js';
import { SUBWAY } from './subway.js';

const Z0 = ROOM.z0;
export const CAMS = { side: 1, mode: 'avenue', cuts: 0, fov: 60, D: 7.6, H: 3.3, AHEAD: 4.0, LOOKY: 1.0, LAT: 1.2, FLIP: 2.6, GAP: 1.0 };

/* the lanes a lens may ride in (z from, to), from the houses out: the sidewalk's walking band; between the parked
   cars and the el's near columns; the roadway between the two rows of columns; behind the far row. And the middle of
   the road, which its sideways offset leans toward */
const LANES = [[Z0 - 6.6, Z0 - 3.2], [Z0 - 12.7, Z0 - 11.8], [Z0 - 20.6, Z0 - 14.2], [Z0 - 22.9, Z0 - 22.2]], MID = Z0 - 17.4;
/* the marquee's postcard: where he must be for it (a circle at the doors, this side of the curb zone), its lens (a
   long one, from well down the sidewalk and outside the street lamp's cone, so he is much the same size wherever he
   stands in the circle), how far over his chest it looks (BOWL and the blade over him) */
const MARQUEE = { x: 0, z: Z0 - 1.4, r: 3.6, zMin: Z0 - 5.4, lens: [-9.2, 0.9, Z0 - 5.9], up: 0.6, fov: 46 };
/* the subway's: he is on the stair or its rails, or square in front of its mouth; the lens up on the alley's side;
   it looks between him and a point down the steps */
const STAIR = { x0: SUBWAY.x0 - 0.3, x1: SUBWAY.x1 + 3.0, half: 1.5, lens: [SUBWAY.x1 + 6.4, 4.4, SUBWAY.zc + 2.8], at: [SUBWAY.x1 - 1.6, -0.5, SUBWAY.zc], mix: 0.5, fov: 60 };
const ST = { lane: 0, back: 0, lastX: 0, since: 9, gy: 0 };
const want = new THREE.Vector3(), look = new THREE.Vector3(), chest = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* On a phone held on its side the toast hangs across the middle of the picture (it is 140 px down, of 390). There
   every lens aims a little higher, so his head is under it and not behind it */
const wide = () => window.innerWidth > window.innerHeight * 1.15;
const LIFT = { avenue: 0.6, marquee: 0.45, subway: 1.25 };
const gapTo = (z, b) => (z < b[0] ? b[0] - z : z > b[1] ? z - b[1] : 0);
/* the lane he is nearest; the one the lens is in is kept until another is 0.8 m nearer */
function laneFor(z, held) { let best = held, bd = held >= 0 ? gapTo(z, LANES[held]) - 0.8 : 1e9; for (let i = 0; i < LANES.length; i++) { const d = gapTo(z, LANES[i]); if (d < bd) { bd = d; best = i; } } return best; }
/* where in its lane the lens rides, for where he is (lx: where the lens is along the block). On the sidewalk it is
   a little to the road's side of him; when he is out past the walking band, among the trunks and poles or beyond
   them, it swings to the houses' side instead, so the row he is in stands across its view and not along it; past
   the subway's stair it keeps clear of the posts and the sign. In the roadway it leans to the road's middle */
function lensZ(lane, lx) {
  let [lo, hi] = LANES[lane];
  if (lane === 0) {
    if (lx > SUBWAY.x0 - 0.8 && lx < SUBWAY.x1 + 0.8) lo = Math.max(lo, SUBWAY.zc + 3.1);
    return P.z >= lo ? clamp(P.z - CAMS.LAT, lo, hi) : Math.min(hi, lo + Math.min(2.0, (lo - P.z) * 1.5));
  }
  if (lane === 2) return clamp(P.z + clamp(MID - P.z, -CAMS.LAT, CAMS.LAT), lo, hi);
  return clamp(P.z, lo, hi);
}

export function streetCamOn() { return state.cams === 'fixed' && P.z < ROOM.z0 - 0.3; }
/* a fresh start (he was put somewhere): the lens looks toward the alley's door, and nothing is owed to the last walk */
export function streetCamReset() { CAMS.side = P.x < 0 ? 1 : -1; ST.back = 0; ST.lastX = P.x; ST.since = 9; ST.gy = P.y; }

function atMarquee(held) { const m = MARQUEE; return Math.hypot(P.x - m.x, P.z - m.z) < m.r + (held ? 0.8 : 0) && P.z > m.zMin - (held ? 0.6 : 0); }
function atStair(held) { const s = STAIR, g = held ? 0.6 : 0; return P.x > s.x0 - g && P.x < s.x1 + g && Math.abs(P.z - SUBWAY.zc) < s.half + g; }
function modeFor() { return atStair(CAMS.mode === 'subway') ? 'subway' : atMarquee(CAMS.mode === 'marquee') ? 'marquee' : 'avenue'; }

/* the subway's postcard, for the ride's two shots on the stair as well (film: there is no toast to keep his head
   under): where the lens is and what it looks at */
export function subwayShot(film) {
  const s = STAIR, k = s.mix;
  return { pos: s.lens.slice(), look: [P.x + (s.at[0] - P.x) * k, P.yVis + 1.15 + (s.at[1] - P.yVis - 1.15) * k + (!film && wide() ? LIFT.subway : 0), P.z + (s.at[2] - P.z) * k] };
}

/* one frame of the street's lens: writes CAMH.pos, CAMH.look and CAMH.name (and CAMH.walkYaw, the way stick-up
   walks, when it is not simply where the lens looks). True on a cut */
export function streetCam(dt, snap) {
  let cut = false;
  const dx = snap ? 0 : P.x - ST.lastX; ST.lastX = P.x; ST.since += dt;
  const free = snap || ST.since >= CAMS.GAP, mode = modeFor();
  if (mode !== CAMS.mode && free) {
    /* off a postcard onto the rail: the lens looks the way he is going (from the stair, up the block) */
    if (mode === 'avenue' && !snap) CAMS.side = Math.abs(P.vx) > 0.6 ? Math.sign(P.vx) : CAMS.mode === 'subway' ? 1 : P.x < 0 ? 1 : -1;
    CAMS.mode = mode; cut = true;
  }
  if (snap || !P.ground) { if (snap) ST.gy = P.y; } else ST.gy += (P.y - ST.gy) * Math.min(1, dt * 6);       /* the lens takes a stoop's height slowly, and not a jump's at all */
  chest.set(P.x, P.yVis + 1.15, P.z);
  CAMH.walkYaw = null;
  if (CAMS.mode === 'avenue') {
    if (snap) { ST.lane = laneFor(P.z, -1); ST.back = 0; }
    else {
      const lane = laneFor(P.z, ST.lane);
      if (lane !== ST.lane && ST.since >= CAMS.GAP) { ST.lane = lane; cut = true; }
      /* the reverse angle: what he has come back toward the lens adds up, what he goes away takes off twice as fast */
      const toward = -CAMS.side * dx; ST.back = Math.max(0, ST.back + (toward > 0 ? toward : toward * 2));
      if (ST.back >= CAMS.FLIP && ST.since >= CAMS.GAP && toward > 0) { CAMS.side = -CAMS.side; cut = true; }      /* (while he is still coming: not a second after he has stopped) */
    }
    if (cut) ST.back = 0;
    const side = CAMS.side, lx = P.x - side * CAMS.D;
    want.set(lx, ST.gy + CAMS.H, lensZ(ST.lane, lx));
    look.set(P.x + side * CAMS.AHEAD, ST.gy + CAMS.LOOKY + (wide() ? LIFT.avenue : 0), P.z);
    /* something big between, out by the lens: the lens comes in to this side of it, as the follow camera does. For
       what is next to him (the car he has stepped behind) it stays where it is, and for a pole or a column: he is
       hidden for a step, and the stipple shows him through it. Brought in to a metre from him he filled the screen */
    const k = visClear(chest.x, chest.y, chest.z, want.x, want.y, want.z, 0.9, 0.7);
    if (k < 1 && k >= 0.66) want.lerpVectors(chest, want, k - 0.04);
    CAMH.pos.lerp(want, snap || cut ? 1 : Math.min(1, dt * 10)); CAMH.look.lerp(look, snap || cut ? 1 : Math.min(1, dt * 12));
    CAMH.name = 'avenue ' + (side > 0 ? 'east' : 'west') + ['', ', by the cars', ', road', ', far side'][ST.lane];
    CAMH.walkYaw = side > 0 ? Math.PI / 2 : -Math.PI / 2; CAMS.fov = 60;
  } else {
    if (CAMS.mode === 'marquee') { want.fromArray(MARQUEE.lens); look.set(P.x, P.yVis + 1.15 + MARQUEE.up + (wide() ? LIFT.marquee : 0), P.z); CAMS.fov = MARQUEE.fov; }
    else { const s = subwayShot(); want.fromArray(s.pos); look.fromArray(s.look); CAMS.fov = STAIR.fov; }
    CAMH.pos.copy(want); CAMH.look.lerp(look, snap || cut ? 1 : Math.min(1, dt * 7));          /* bolted down: it turns, with a touch of lag */
    CAMH.name = CAMS.mode;
  }
  if (cut) { ST.since = 0; if (!snap) CAMS.cuts++; }
  return cut;
}
