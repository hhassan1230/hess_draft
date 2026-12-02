/* ---------- collision for the walkable alley ----------
   Everything you can bump into or stand on is an axis-aligned box in SOLIDS: {x,z} its centre, {w,d} its size, y its
   base, h its height, surf what it sounds like. No physics engine here; the lane has one, the room does not need one.
   (Place of Sands' solid / groundAt / resolve, in a module.) */
export const SOLIDS = [];
export const R_PLAYER = 0.34, STEP = 0.42;

export function solid(x, y, z, w, h, d, surf, extra) {
  const s = { x, y, z, w, h, d, surf: surf || 'wood' }; if (extra) Object.assign(s, extra); SOLIDS.push(s); return s;
}
export function clearSolids() { SOLIDS.length = 0; PITS.length = 0; GUIDES.length = 0; }

/* where the floor is lower than the street: the subway's stair well. A pit is its footprint and its floor's height;
   the steps down into it are solids standing on that floor, like any others */
export const PITS = [];
export function pit(x0, x1, z0, z1, y) { const p = { x0, x1, z0, z1, y }; PITS.push(p); return p; }
export function floorAt(x, z) { for (const p of PITS) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p.y; return 0; }

/* where a walk is turned toward a way in. The subway's mouth is 1.7 m of walking room between two posts, on a
   sidewalk 8 m wide: a walk that was not lined up with it stopped dead on a post or slid off past the railing, and
   under a fixed lens no direction of the stick is the stair's. So in a box in front of a way in (g: x0 x1 z0 z1,
   at height y; it runs along x, dir +1 or -1; zc its middle, lane how far off the middle he may keep, pass how far
   off it he still fits through, gate the line he must be lined up by), a walk going its way at all (within 45
   degrees) is walked a metre on down his own side of the middle; wide of the opening, across to it first and no
   further on than the gate. Any other walk is his own. g.on = false turns one off */
export const GUIDES = [];
export function guide(g) { GUIDES.push(g); return g; }
export function guideWalk(x, z, y, wx, wz, out) {
  out.x = wx; out.z = wz;
  const m = Math.hypot(wx, wz); if (m < 0.05) return out;
  for (const g of GUIDES) {
    if (g.on === false || x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1 || Math.abs(y - g.y) > 0.3 || wx * g.dir < 0.7 * m) continue;
    const off = z - g.zc, tz = g.zc + Math.max(-g.lane, Math.min(g.lane, off)) - z;
    let tx = g.dir;
    if (Math.abs(off) > g.pass) tx = g.dir > 0 ? Math.min(tx, g.gate - x) : Math.max(tx, g.gate - x);
    const d = Math.hypot(tx, tz); if (d > 1e-3) { out.x = tx / d * m; out.z = tz / d * m; }
    return out;
  }
  return out;
}

/* the highest top under the feet (within a step up), or the floor */
export function groundAt(x, z, feet, floorY) {
  let best = floorY || 0, bestS = null;
  for (const s of SOLIDS) {
    if (s.noStand) continue;
    if (Math.abs(x - s.x) > s.w / 2 + R_PLAYER * 0.6 || Math.abs(z - s.z) > s.d / 2 + R_PLAYER * 0.6) continue;
    const top = s.y + s.h;
    if (top <= feet + STEP && top > best) { best = top; bestS = s; }
  }
  return { y: best, s: bestS };
}

/* push a circle out of every box it overlaps at this height; returns the corrected x,z */
export function resolve(px, pz, feet, out) {
  let x = px, z = pz;
  for (let pass = 0; pass < 2; pass++) {
    for (const s of SOLIDS) {
      const top = s.y + s.h;
      if (top <= feet + STEP || s.y >= feet + 1.5) continue;         /* walk onto low things, under high things */
      const hw = s.w / 2 + R_PLAYER, hd = s.d / 2 + R_PLAYER;
      const dx = x - s.x, dz = z - s.z;
      if (Math.abs(dx) >= hw || Math.abs(dz) >= hd) continue;
      const ox = hw - Math.abs(dx), oz = hd - Math.abs(dz);
      if (ox < oz) x += (dx < 0 ? -ox : ox) ; else z += (dz < 0 ? -oz : oz);
    }
  }
  out.x = x; out.z = z; return out;
}

/* is the straight line from a to b clear of solids (for the camera)? returns the fraction along it that is clear.
   skipLow: things lower than this do not count; minSize: nor do things narrower than this both ways (a pole, a
   column: the street's lens lets one hide him for a step, it does not come in for it) */
export function visClear(ax, ay, az, bx, by, bz, skipLow, minSize) {
  let tMin = 1;
  for (const s of SOLIDS) {
    if (s.noCam) continue;
    if (skipLow && s.y + s.h < (skipLow)) continue;
    if (minSize && s.w < minSize && s.d < minSize) continue;
    const t = rayBox(ax, ay, az, bx - ax, by - ay, bz - az, s.x - s.w / 2, s.x + s.w / 2, s.y, s.y + s.h, s.z - s.d / 2, s.z + s.d / 2);
    if (t >= 0 && t < tMin) tMin = t;
  }
  return tMin;
}
function rayBox(ox, oy, oz, dx, dy, dz, x0, x1, y0, y1, z0, z1) {
  let t0 = 0, t1 = 1;
  const axes = [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]];
  for (const [o, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; }
    let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const tmp = a; a = b; b = tmp; }
    if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return -1;
  }
  return t0;
}
