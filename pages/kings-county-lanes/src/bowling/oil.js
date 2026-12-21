/* ---------- the oil ----------
   A lane is oiled from the foul line to about forty feet and dry after; that boundary is where a ball with side roll
   stops skidding and starts to hook. Here the oil is a grid per lane, a cell a board wide and sixty centimetres
   long, so a pattern can be shaped (more oil in the middle than outside, the house way) and so it can wear: every ball
   wipes a little off the boards it rolled over and drags a little past the end of the pattern. Arcade oil: it wears
   gently, so a game on one line moves a full hook about a board (its line still strikes most of a game, and a board
   left brings it back), half a hook and a straight ball hardly at all. Fresh oil for every new game.
   The ball model in physics.js asks muAt(); nothing here is random, so the same throw on the same oil does the same
   thing. */
import { fpStart, fpAdd } from './exact.js';

export const MU_OIL = 0.045, MU_DRY = 0.21;
const COLS = 39, ROWS = 32, CELL = 0.6, LANE_W = 1.0668, BW = LANE_W / COLS;

/* patterns: how far the oil goes, how much is on the middle boards, how much outside */
export const PATTERNS = {
  house: { name: 'House shot', ft: 40, core: [8, 32], mid: 1.0, out: 0.42 },
  sport: { name: 'Sport shot', ft: 42, core: [3, 37], mid: 0.92, out: 0.85 },
  short: { name: 'Short oil', ft: 35, core: [7, 33], mid: 1.0, out: 0.5 },
  long: { name: 'Long oil', ft: 45, core: [9, 31], mid: 1.0, out: 0.45 },
};

export const OIL = { lanes: {}, path: [] };

function makeGrid(p) {
  const g = new Float32Array(COLS * ROWS), len = p.ft * 0.3048, fade = 1.4;
  for (let r = 0; r < ROWS; r++) {
    const z = (r + 0.5) * CELL;
    const along = z < len ? 1 : Math.max(0, 1 - (z - len) / fade);
    for (let c = 0; c < COLS; c++) {
      const b = c + 1;                                  /* board number: 1 at the right edge */
      const inCore = b >= p.core[0] && b <= p.core[1];
      const edge = inCore ? 0 : Math.min(1, Math.min(Math.abs(b - p.core[0]), Math.abs(b - p.core[1])) / 3);
      const lat = inCore ? p.mid : p.mid + (p.out - p.mid) * edge;
      g[r * COLS + c] = lat * along;
    }
  }
  return g;
}
/* a lane gets fresh oil: a pattern name, or a pattern object (the daily lane makes its own) */
export function oilLane(lane, pattern) {
  const p = typeof pattern === 'string' ? (PATTERNS[pattern] || PATTERNS.house) : (pattern || PATTERNS.house);
  OIL.lanes[lane] = { grid: makeGrid(p), pattern: p, balls: 0 };
  return OIL.lanes[lane];
}
export function laneOil(lane) { return OIL.lanes[lane] || oilLane(lane, 'house'); }

/* the oil under the ball, 0 (dry) to 1: x across the lane from its centre (+ is the bowler's left), z down the lane */
export function oilAt(lane, x, z) {
  const L = laneOil(lane), g = L.grid;
  const fc = (x + LANE_W / 2) / BW - 0.5, fr = z / CELL - 0.5;            /* column 0 is board 1, at -x */
  const c0 = Math.max(0, Math.min(COLS - 1, Math.floor(fc))), c1 = Math.min(COLS - 1, c0 + 1), tc = Math.max(0, Math.min(1, fc - c0));
  const r0 = Math.max(0, Math.min(ROWS - 1, Math.floor(fr))), r1 = Math.min(ROWS - 1, r0 + 1), tr = Math.max(0, Math.min(1, fr - r0));
  const a = g[r0 * COLS + c0] * (1 - tc) + g[r0 * COLS + c1] * tc, b = g[r1 * COLS + c0] * (1 - tc) + g[r1 * COLS + c1] * tc;
  return Math.max(0, Math.min(1, a * (1 - tr) + b * tr));
}
/* friction under the ball (the House 15's, and every ball's before v0.2.57) */
export function muAt(lane, x, z) { return MU_DRY + (MU_OIL - MU_DRY) * oilAt(lane, x, z); }
/* friction under a ball with a cover of its own (balls.js): its grip on the oil and on the dry boards, as multiples of the
   house's. More grip on the oil reads early and arcs; less on the oil and more on the dry skids long and snaps late.
   rides (v0.2.60, the Boardwalk 13): a board holding at least that share of its oil counts as fully oiled to this
   ball, so a worn track, and the thin oil outside, are still oil to it, and it lets go where the pattern ends, later
   and all at once. A cover without rides is the arithmetic before it, bit for bit */
export function coverMu(cover, oil) { const d = MU_DRY * cover.dry, o = cover.rides ? Math.min(1, oil / cover.rides) : oil; return d + (MU_OIL * cover.oil - d) * o; }

/* the ball's track, sampled as it rolls (physics.js pushes [x, z]) */
export function trackStart() { OIL.path.length = 0; }
export function trackPush(x, z) { const p = OIL.path, l = p[p.length - 1]; if (!l || z - l[1] > 0.3) p.push([x, z]); }
/* after a ball: wipe the boards it rolled over in the oil, drag some past the end of the pattern. WEAR is what each
   pass of its track takes off a cell (the track is a point every 0.3 m, so a ball passes a cell about twice); v0.2.30
   took 5%, which moved a full hook five boards in a game. share: a lane four bowlers share wears a quarter as much a
   ball, so a game wears it the same however many bowl it (test/feel/oil.mjs) */
export const WEAR = 0.003;
export function wear(lane, share) {
  const L = laneOil(lane), g = L.grid, len = L.pattern.ft * 0.3048, rate = WEAR * (share == null ? 1 : share);
  L.balls++;
  let carried = 0;
  for (const [x, z] of OIL.path) {
    const r = Math.floor(z / CELL); if (r < 0 || r >= ROWS) continue;
    const c = Math.round((x + LANE_W / 2) / BW - 0.5);                  /* the same columns as muAt and makeGrid: board 1 at -x */
    for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc; if (cc < 0 || cc >= COLS) continue;
      const i = r * COLS + cc, k = dc === 0 ? 1 : 0.5;
      if (z < len) { const took = g[i] * rate * k; g[i] -= took; carried += took * 0.25; }
      /* what it drags fills a cell up to 0.6 at most; a cell of the fade that already has more keeps it (the cap used
         to cut it to 0.6, so the first ball took a third of the oil off the boards just past the pattern) */
      else if (z < len + 3 && carried > 0) { const put = Math.min(carried, 0.02 * k, Math.max(0, 0.6 - g[i])); g[i] += put; carried -= put; }
    }
  }
  OIL.path.length = 0;
}
/* a strike line has dried when it has moved a left hook of this flick about three quarters of a board, which is when
   staying on it starts to cost strikes and a board left brings them back (about nine balls of a full hook on it; half
   a hook holds a game, a straight ball any number). Only a left hook: a backup ball's oil is the other way, and every
   one of Dez's lines says left */
const DRY_AT = 0.02;
export function dryLine(worn, flick) { return -Math.min(0, flick || 0) * worn >= DRY_AT; }
/* how worn the usual track is, 0..1: for Dez's warning */
export function trackWear(lane, board) {
  const L = laneOil(lane), fresh = makeGrid(L.pattern), c = Math.max(0, Math.min(COLS - 1, board - 1));
  let a = 0, b = 0;
  for (let r = 4; r < 18; r++) for (let dc = -1; dc <= 1; dc++) { const cc = c + dc; if (cc < 0 || cc >= COLS) continue; a += L.grid[r * COLS + cc]; b += fresh[r * COLS + cc]; }
  return b > 0 ? Math.max(0, 1 - a / b) : 0;
}
/* the lane's oil to the last bit, cell by cell (the probe's print; friends by link checks a game's oil with it) */
export function oilPrint(lane) { const g = laneOil(lane).grid; let h = fpStart(); for (let i = 0; i < g.length; i++) h = fpAdd(h, g[i]); return h >>> 0; }
/* the save: one byte a cell */
export function oilPack(lane) {
  const L = OIL.lanes[lane]; if (!L) return null;
  let s = ''; for (let i = 0; i < L.grid.length; i++) s += String.fromCharCode(Math.round(Math.max(0, Math.min(1, L.grid[i])) * 255));
  return { p: L.pattern, b: L.balls, g: btoa(s) };
}
export function oilUnpack(lane, o) {
  try {
    if (!o || !o.g || !o.p) return false;
    const s = atob(o.g); if (s.length !== COLS * ROWS) return false;
    const L = oilLane(lane, o.p); for (let i = 0; i < s.length; i++) L.grid[i] = s.charCodeAt(i) / 255;
    L.balls = o.b || 0; return true;
  } catch (e) { return false; }
}
