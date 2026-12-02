/* ---------- lane five's trials: the room changes with the realm ----------
   Darkness turns the lights out and the pins, the ball and the lane's arrows glow, the way they do under a
   blacklight; in the astral realm the pins hover and, once hit, fall at a third of the weight (physics.js reads
   PHYS.astral). The rest of each trial is in match.js. Everything goes back the way it was when the trial ends. */
import { hemi, sun, amb } from '../core/render.js';
import { LIVE, laneGlow } from '../world/hub.js';
import { PHYS } from './physics.js';
import { dressBall } from './balls.js';

const BASE = { saved: false };
export const ATMOS = { id: null };
export function trialAtmos(id) {
  if (!BASE.saved) { BASE.saved = true; BASE.hemi = hemi.intensity; BASE.sun = sun.intensity; BASE.amb = amb.intensity; }
  const dark = id === 'dark';
  ATMOS.id = id || null;
  hemi.intensity = dark ? 0.05 : BASE.hemi; sun.intensity = dark ? 0.06 : BASE.sun; amb.intensity = dark ? 0.07 : BASE.amb;
  LIVE.dim = dark ? 1 : 0;
  for (const sp of LIVE.pendants) sp.visible = !dark && LIVE.pendOk !== false;
  laneGlow(dark);
  const pm = PHYS.pinMat;
  if (pm) { pm.emissive.setHex(dark ? 0xC8FFF2 : 0x000000); pm.emissiveIntensity = dark ? 0.75 : 1; pm.emissiveMap = dark ? pm.map : null; pm.needsUpdate = true; }
  if (dark) { const m = PHYS.ballMesh.material; m.emissive.setHex(0xFF4FA3); m.emissiveIntensity = 0.55; }
  else dressBall(PHYS.ballMesh);
  PHYS.astral = id === 'astral';
}
