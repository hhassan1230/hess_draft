/* ---------- the people in the alley ----------
   Built from the same rig. They idle, glance at you when you come close, say a line to the room now and then, and
   talk when you press B. The Curator keeps count of the realms. Each wears a Place of Sands body over the rig (cast.js):
   the box stands in until it is in. rig.talk says when they speak (the dialog, or a bubble's 2.6 s), so their arms
   gesture and their head stays on you. */
import * as THREE from 'three';
import { scene, PAL } from '../core/render.js';
import { buildRig, rigIdle, rigLook, rigFace, rigFaceTick } from './rig.js';
import { castWear } from './cast.js';
import { CAST, pick, fill } from './lore.js';
import { INTER, ROOM } from './hub.js';
import { solid } from './collide.js';
import { P } from './player.js';
import { BUB, DLG } from '../core/ui.js';
import { state } from '../core/state.js';

export const TOWN = [];
export const BYID = {};
const v = new THREE.Vector3();

export function buildNPCs() {
  for (const def of CAST) {
    const rig = buildRig({ skin: def.skin, shirt: def.shirt, pants: def.pants, hair: def.hair, h: def.k === 'kid' ? 0.72 : 1 });
    rig.root.position.set(def.x, 0, def.z); rig.root.rotation.y = def.yaw; scene.add(rig.root);
    if (def.body) castWear(rig, { body: def.body, look: def.look, kid: def.k === 'kid' });
    const n = { id: def.id, def, rig, x: def.x, z: def.z, yaw: def.yaw, idx: 0, ambT: 4 + Math.random() * 10, glance: 0 };
    TOWN.push(n); BYID[n.id] = n;
    solid(def.x, 0, def.z, 0.5, 1.7, 0.5, 'person', { noStand: true, noCam: true });
    INTER.push({ id: 'npc:' + def.id, kind: 'npc', x: def.x, y: 1.3, z: def.z, r: 1.7, label: 'Talk to ' + def.n, data: n });
  }
}
export function npcTalk(n, done) {
  const def = n.def; let lines = def.talk;
  if (def.k === 'curator') { if (state.realms >= 4) lines = def.done; else if (state.realms > 0) lines = [def.later[n.idx % def.later.length], def.talk[(n.idx + 1) % def.talk.length]]; }
  if (def.k === 'counter' && state.shoes) lines = def.shoes;
  const line = Array.isArray(lines) ? (def.k === 'curator' || def.k === 'counter' ? lines.slice(0, 2) : [lines[n.idx % lines.length]]) : [String(lines)];
  if (def.close && line[line.length - 1] !== def.close) line.push(def.close);     /* a line the dialog always ends on (Miss Pearl's) */
  n.idx++;
  rigFace(n.rig, 'happy', 3);
  n.rig.talk = 1; n.dlg = true;
  DLG.show(def.n, def.r, line.map(s => fill(s, 'bowler', state.realms)), () => { n.dlg = false; n.rig.talk = 0; if (done) done(); });
}
let shown = true;
export function npcTick(dt, t, quiet, seen) {          /* quiet: a game is on, nobody talks over it */
  /* out on the street the people inside are behind a wall and a door, and were still seventy draw calls a frame
     (seen: whether the room can be seen, when that is the lens's business and not where he stands: the front door's menu) */
  const inside = seen != null ? seen : P.z > ROOM.z0 - 0.4;
  if (inside !== shown) { shown = inside; for (const n of TOWN) n.rig.root.visible = inside; }
  if (!inside) return;
  for (const n of TOWN) {
    const r = n.rig;
    rigIdle(r, t + n.x);
    const dx = P.x - n.x, dz = P.z - n.z, d = Math.hypot(dx, dz);
    if (d < 6) {
      /* a glance: the head turns part way, the eyes the rest */
      let a = Math.atan2(dx, dz) - n.yaw; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
      if (Math.abs(a) < 1.8) { n.glance += (a * 0.6 - n.glance) * Math.min(1, dt * 4); } else n.glance += (0 - n.glance) * Math.min(1, dt * 4);
      r.neck.rotation.y = n.glance; rigLook(r, P.x, P.y + 1.3, P.z);
    } else { n.glance += (0 - n.glance) * Math.min(1, dt * 3); r.neck.rotation.y = n.glance; }
    rigFaceTick(r, dt);
    if (!n.dlg && r.talk > 0) r.talk = Math.max(0, r.talk - dt);       /* a bubble's line, said */
    n.ambT -= dt;
    if (n.ambT <= 0 && d < 9 && !DLG.open && !quiet) {
      if (BUB.anyOn()) { n.ambT = 2 + Math.random() * 3; continue; }           /* one bubble at a time: two heads near each other on the screen used to talk over each other */
      n.ambT = 12 + Math.random() * 14; const amb = n.def.amb || n.def.talk; BUB.say(n, fill(pick(amb), 'bowler', state.realms), 2.6); r.talk = 2.6;
    }
  }
}
/* where a bubble sits: over the head (the body's own, once it is on), on the screen */
export function projectHead(n, camera, W, H) {
  v.set(n.x, n.rig.cast && n.rig.cast.live ? n.rig.cast.topY + 0.12 : 1.95 * (n.rig.H || 1), n.z).project(camera);
  if (v.z > 1) return null;
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
}
