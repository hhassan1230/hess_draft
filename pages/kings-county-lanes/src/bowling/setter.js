/* ---------- the pinsetter ----------
   What a real alley does between balls, in a little over a second: the table comes down and lifts the pins still
   standing, the sweep bar drops in front of the deck and rakes everything that fell back into the pit, then the table
   sets the standing pins down on their spots, or lowers a fresh rack of ten. All of it is drawn over the stopped
   physics; the match re-racks the bodies when it is done. A tap, A or B skips to the end. */
import * as THREE from 'three';
import { scene, mat, PAL, UNIT } from '../core/render.js';
import { LANE, PIN_SPOTS, cushionKick } from '../world/hub.js';
import { PHYS, setEyes } from './physics.js';
import { AU } from '../core/audio.js';

const PIN_H = 0.381, TOP = 1.5, GRAB = 0.4, LIFT = 0.98, FRONT = 0.62, DUR = 1.3, UNDER = 20.15;      /* UNDER: where raked wood passes under the cushion (it hangs at 20.25) */
export const SETTER = { on: false, t: 0, dur: DUR, fresh: false, over: false, laneX: 0, table: null, bar: null, barZ0: 0, st: [], cue: 0, kicked: false };
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a, b, k) => a + (b - a) * k;
const UP = new THREE.Quaternion();

export function setterInit() {
  const w = LANE.w + 2 * LANE.gw + 0.12;
  const bar = new THREE.Group();
  const plank = new THREE.Mesh(UNIT.box, mat(PAL.ink2)); plank.scale.set(w, 0.24, 0.05); bar.add(plank);
  const edge = new THREE.Mesh(UNIT.box, mat(PAL.honey)); edge.scale.set(w, 0.035, 0.058); edge.position.y = 0.19; bar.add(edge);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(UNIT.box, mat(PAL.steel)); arm.scale.set(0.045, 1.3, 0.045); arm.position.set(s * (w / 2 - 0.04), 0.22, 0); bar.add(arm); }
  bar.visible = false; scene.add(bar); SETTER.bar = bar;
  const table = new THREE.Group();
  const slab = new THREE.Mesh(UNIT.box, mat(PAL.ink)); slab.scale.set(LANE.w + 0.16, 0.07, 1.1); table.add(slab);
  const rim = new THREE.Mesh(UNIT.box, mat(PAL.steel)); rim.scale.set(LANE.w + 0.2, 0.025, 1.14); rim.position.y = -0.012; table.add(rim);
  for (const s of [-1, 1]) { const post = new THREE.Mesh(UNIT.box, mat(PAL.steel)); post.scale.set(0.05, 1.4, 0.05); post.position.set(s * (LANE.w / 2 + 0.06), 0.07, 0); table.add(post); }
  table.visible = false; scene.add(table); SETTER.table = table;
}

/* fresh: sweep everything and lower a new rack (unless the game is over); otherwise carry the pins in `keep` */
export function setterStart(laneX, fresh, over, keep) {
  const L = LANE.len;
  SETTER.on = true; SETTER.t = 0; SETTER.laneX = laneX; SETTER.fresh = fresh && !over; SETTER.over = over; SETTER.cue = 0; SETTER.kicked = false;
  let front = L - FRONT;
  SETTER.st = PHYS.pins.map((p, i) => {
    const vis = p.group.visible, carried = !fresh && !!keep[i] && vis;
    p.vis.lean = p.vis.bob = p.vis.shiver = p.vis.spin = 0; p.vis.scale = 1; p.vis.hide = 0; p.mesh.scale.set(1, 1, 1); p.mesh.position.y = -PIN_H / 2;
    const s = { pos: p.group.position.clone(), q: p.group.quaternion.clone(), vis, carried, gone: false };
    if (vis && !carried) {
      if (s.pos.z < L - 3) { s.gone = true; p.group.visible = false; }      /* a pin way back up the lane: the machine never sees it */
      else front = Math.min(front, s.pos.z - 0.16);
    }
    if (carried) setEyes(p, 'calm');
    return s;
  });
  SETTER.barZ0 = front;
  SETTER.bar.visible = true; SETTER.table.visible = true;
  AU.machine(DUR - 0.05);
  setterTick(0);
}
/* jump to the last instant; the match's next tick finishes it */
export function setterSkip() { if (SETTER.on) { SETTER.t = Math.max(SETTER.t, SETTER.dur - 1e-4); setterTick(0); } }
export function setterStop() { SETTER.on = false; if (SETTER.bar) { SETTER.bar.visible = false; SETTER.table.visible = false; } }

/* returns true on the frame it finishes */
export function setterTick(dt) {
  if (!SETTER.on) return false;
  SETTER.t = Math.min(SETTER.dur, SETTER.t + dt);
  const t = SETTER.t, L = LANE.len, X = SETTER.laneX, back = LANE.deckEnd + 0.4, sets = !SETTER.over;
  /* the table: down, up with what stands, wait, down to set, away */
  let ty;
  if (t < 0.22) ty = lerp(TOP, GRAB, ease(t / 0.22));
  else if (t < 0.4) ty = lerp(GRAB, LIFT, ease((t - 0.22) / 0.18));
  else if (t < 0.95) ty = LIFT;
  else if (t < 1.17) ty = sets ? lerp(LIFT, GRAB, ease((t - 0.95) / 0.22)) : LIFT;
  else ty = lerp(sets ? GRAB : LIFT, TOP, ease((t - 1.17) / 0.13));
  SETTER.table.position.set(X, ty, L + 0.39);
  /* the bar: down in front of the deck, back to the pit, up and away */
  let by = 0, bz = SETTER.barZ0;
  if (t < 0.24) by = lerp(1.45, 0, ease(t / 0.24));
  else if (t < 0.32) by = 0;
  else if (t < 0.84) bz = lerp(SETTER.barZ0, back, ease((t - 0.32) / 0.52));
  else { bz = back; by = lerp(0, 1.45, ease((t - 0.84) / 0.22)); }
  SETTER.bar.position.set(X, by, bz); SETTER.bar.visible = by < 1.42;
  if (SETTER.cue === 0 && t >= 0.24) { SETTER.cue = 1; AU.clunk(); }
  if (SETTER.cue === 1 && t >= 1.17) { SETTER.cue = 2; if (sets && (SETTER.fresh || SETTER.st.some(s => s.carried))) AU.setDown(); }
  /* the pins */
  const lift = Math.max(0, ty - GRAB);
  for (let i = 0; i < 10; i++) {
    const p = PHYS.pins[i], s = SETTER.st[i], spot = PIN_SPOTS[i], g = p.group;
    if (SETTER.fresh && t >= 0.95) {
      /* the new rack, coming down under the table */
      g.visible = true; g.position.set(X + spot[0], PIN_H / 2 + 0.002 + (t < 1.17 ? lift : 0), L + spot[1]); g.quaternion.copy(UP);
      if (s.cue !== 'new') { s.cue = 'new'; setEyes(p, 'calm'); }
      continue;
    }
    if (s.carried) {
      /* gripped once the table is down, lifted, carried, then set on the spot */
      const k = t < 0.95 ? 0 : ease((t - 0.95) / 0.22), held = t >= 0.22 && t < 1.17;
      g.position.set(lerp(s.pos.x, X + spot[0], k), held ? PIN_H / 2 + 0.002 + lift : t >= 1.17 ? PIN_H / 2 + 0.002 : s.pos.y, lerp(s.pos.z, L + spot[1], k));
      g.quaternion.copy(s.q).slerp(UP, t < 0.22 ? 0 : ease((t - 0.22) / 0.3));
      continue;
    }
    if (!s.vis || s.gone) continue;
    /* raked: the bar's face pushes it back, over the edge, into the pit; once it is over, the pit's carpet takes it on
       back under the cushion (2.2 m/s), and it is gone when it gets there */
    let z = s.pos.z, y = s.pos.y;
    if (t >= 0.32) z = Math.max(z, bz + 0.12);
    if (t >= 0.32 && z > LANE.deckEnd) { s.slide = (s.slide || 0) + 2.2 * dt; z += s.slide; }
    if (z > LANE.deckEnd) y = lerp(s.pos.y, -0.45, ease((z - LANE.deckEnd) / 0.35));
    g.position.set(s.pos.x, y, z); g.quaternion.copy(s.q);
    g.visible = t < 0.86 && z < UNDER;
  }
  /* the bar arrives at the back: the cushion gives as the wood goes under it */
  if (!SETTER.kicked && t >= 0.84) { SETTER.kicked = true; cushionKick(PHYS.laneI, 0.6); }
  if (t >= SETTER.dur) { setterStop(); return true; }
  return false;
}
