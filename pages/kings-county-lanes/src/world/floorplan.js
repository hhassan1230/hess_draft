/* ---------- the alley's floor, as a plan ----------
   Every horizontal surface in the room as a rectangle with a top and a base, and the rule they keep: no two of them
   overlap in plan. One floor to the square metre, and under it only the catch-all, 60 cm down.

   Why: the PlayStation vertex snap moves each mesh's corners to the render grid on their own. That leaves a surface's
   depth at any pixel wrong by up to a pixel's worth of its slope, a different amount for each surface every frame; two
   floors one above the other trade places wherever the gap between them is less than a pixel or so on the screen.
   v0.2.26's carpet lay 1 mm over a slab and blinked from anywhere, the boards 12 mm over it blinked through the roll;
   a bed 4.2 cm under the boards (this plan's first draft) still showed through them from 19 m. So where two floors
   meet they meet edge to edge, as boxes deep enough that a seam between them shows a side, not a hole. The old slab
   is the catch-all now, so the gutters are channels and there is a pit behind every deck.

   No imports: hub.js builds the room from this, and node tests it (test/floorplan.test.mjs). Metres; x across the
   lanes (lane 1 at +x), z down the lane from the foul line; colours are names in render.js's PAL. */

export const LANE = { w: 1.0668, gw: 0.24, len: 18.29, pitch: 2.8, foul: 0, deckEnd: 19.45, pitEnd: 20.6, approach: 4.6 };
export const ROOM = { x0: -12.5, x1: 12.5, z0: -11.5, z1: 20.6, h: 5.2 };
const HW = LANE.w / 2, GUT = HW + LANE.gw, CAP = GUT + 0.18;      /* from a lane's centre: the boards' edge, the gutter's, the capping's */
const EDGE_W = 0.01, PLATE_Z = 17.6, PLATE_TOP = 0.14;             /* the boards' edge wall; where the plates beside the deck begin, and how high: under the replay lens's line to the near corner pin's foot */
/* the pit: its floor, where the cushion hangs and how high, the masking unit's lower edge, half its width; its front
   wall stands 2 cm behind the deck's end (face), its back wall 4 cm in front of the room's */
export const PIT = { floor: -0.5, cushionZ: 20.25, cushionTop: 0.42, valanceZ: 20.05, half: CAP, face: LANE.deckEnd + 0.02, back: 20.56 };
export const laneX = (i) => (2 - i) * LANE.pitch;
/* the doorway's sill (menu/props.js builds it with the entrance): a steel plate in the front wall's thickness */
export const SILL = { half: 2.31, z0: ROOM.z0 - 0.3, z1: ROOM.z0 + 0.05, top: 0.015, base: -0.14 };
/* the carpet's rectangles: a strip across the front that runs 10 cm under the front wall either side of the doorway
   and stops at the sill in it, and a narrower one down the middle to the step */
const CARPET = [
  ['carpetA', ROOM.x0, ROOM.x1, SILL.z1, -7.6], ['carpetL', ROOM.x0, -SILL.half, ROOM.z0 - 0.1, SILL.z1], ['carpetR', SILL.half, ROOM.x1, ROOM.z0 - 0.1, SILL.z1],
  ['carpetB', -7.3, 7.3, -7.6, -4.9],
];
/* the same carpet as one outline, twelve corners [x, z] in order: hub.js cuts one mesh from it, every corner shared, so
   the snap cannot open a seam inside it */
export function carpetOutline() {
  const f = ROOM.z0 - 0.1, s = SILL.z1, h = SILL.half;
  return [[ROOM.x0, f], [-h, f], [-h, s], [h, s], [h, f], [ROOM.x1, f], [ROOM.x1, -7.6], [7.3, -7.6], [7.3, -4.9], [-7.3, -4.9], [-7.3, -7.6], [ROOM.x0, -7.6]];
}

const RETURN_X = [4.2, 4.2, -1.4, -1.4, -6.8];                    /* a return between each pair, and lane five's own */
/* where a returned ball comes out of the hood and where it rests on the rack */
export function returnSpot(i) { return { x: RETURN_X[i], y: 0.71, zOut: -2.75, zRest: -2.96 }; }
/* the door low in the pit's side wall, on the side of that lane's return */
export function pitDoor(i) { const x = laneX(i); return { x: x + Math.sign(RETURN_X[i] - x) * PIT.half, y: -0.39, z: 20.0 }; }

export function floorPlan() {
  const out = [];
  const R = (id, kind, x0, x1, z0, z1, top, base, color) => out.push({ id, kind, x0, x1, z0, z1, top, base, color });
  const D = LANE.deckEnd, Z1 = ROOM.z1, EDGE = laneX(0) + CAP;      /* the lane field's outer edge, 6.5534 */
  R('catch', 'catch', ROOM.x0, ROOM.x1, ROOM.z0, Z1, -0.6, -0.7, 'dark');
  /* the concourse: carpet across the front and down the middle to the step, the sill in the doorway (the entrance
     builds that one); wood either side from the counter back */
  for (const [id, x0, x1, z0, z1] of CARPET) R(id, 'carpet', x0, x1, z0, z1, 0, 0, 'carpet');
  R('sill', 'sill', -SILL.half, SILL.half, SILL.z0, SILL.z1, SILL.top, SILL.base, 'steel');
  R('step', 'box', -7.3, 7.3, -4.9, -4.6, 0.03, -0.12, 'ink2');
  R('sideL', 'box', ROOM.x0, -7.3, -7.6, Z1, 0.02, -0.12, 'pine'); R('sideR', 'box', 7.3, ROOM.x1, -7.6, Z1, 0.02, -0.12, 'pine');
  R('aisleL', 'box', -7.3, -EDGE, 0, D, 0.02, -0.12, 'wall'); R('aisleR', 'box', EDGE, 7.3, 0, D, 0.02, -0.12, 'wall');
  /* the approaches: a maple strip under each lane, the floor between them flush with it */
  const A = HW + 0.25;
  let edge = -7.3, k = 0;
  for (let i = 4; i >= 0; i--) {
    const x = laneX(i);
    R('apron' + k++, 'box', edge, x - A, -LANE.approach, 0, 0.014, -0.12, 'wall');
    R('approach' + i, 'box', x - A, x + A, -LANE.approach, 0, 0.014, -0.12, 'maple');
    edge = x + A;
  }
  R('apron' + k, 'box', edge, 7.3, -LANE.approach, 0, 0.014, -0.12, 'wall');
  /* the lanes: the boards with nothing under them and a centimetre of wall down either edge (the gutter's inner side,
     starting where the boards end, and the gutter's colour: in a lighter wood it was a bright line a pixel wide down
     both sides of the lane, there and gone under the snap), a gutter either side at the physics' height, cappings, the
     plates that take the cappings' place beside the deck (the deck's wood: in the housings' near-black they were black
     blocks either side of the pins), and behind the deck the pit: its front wall, its floor, its back */
  for (let i = 0; i < 5; i++) {
    const x = laneX(i);
    R('boards' + i, 'boards', x - HW, x + HW, 0, D, 0.012, 0.012, 'maple');
    for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
      const a = x + s * HW, e = x + s * (HW + EDGE_W), b = x + s * GUT, c = x + s * CAP;
      R('edge' + i + n, 'box', Math.min(a, e), Math.max(a, e), 0, D, 0.012, -0.12, 'gutter');
      R('gutter' + i + n, 'box', Math.min(e, b), Math.max(e, b), 0, D, -0.09, -0.12, 'gutter');
      R('cap' + i + n, 'box', Math.min(b, c), Math.max(b, c), 0, PLATE_Z, 0.04, -0.12, 'cap');
      R('plate' + i + n, 'box', Math.min(b, c), Math.max(b, c), PLATE_Z, D, PLATE_TOP, -0.12, 'deck');
    }
    R('pitface' + i, 'box', x - CAP, x + CAP, D, PIT.face, -0.03, -0.56, 'dark');
    R('pit' + i, 'box', x - CAP, x + CAP, PIT.face, PIT.back, PIT.floor, -0.56, 'dark');
    R('pitback' + i, 'box', x - CAP, x + CAP, PIT.back, Z1, 0.42, -0.56, 'dark');
    if (i < 4) {
      R('divider' + i, 'box', x - LANE.pitch + CAP, x - CAP, 0, D, 0.02, -0.12, 'counter');
      R('housing' + i, 'box', x - LANE.pitch + CAP, x - CAP, D, Z1, 0.42, -0.56, 'ink2');
    }
  }
  R('housingL', 'box', -7.3, -EDGE, D, Z1, 0.42, -0.56, 'ink2'); R('housingR', 'box', EDGE, 7.3, D, Z1, 0.42, -0.56, 'ink2');
  return out;
}
