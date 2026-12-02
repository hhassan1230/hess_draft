/* ---------- the cast's bodies: decoded, and coloured for a look ----------
   Place of Sands' rigged bodies (its NPC_PACK, split into src/world/cast/ by tools/cast-from-place-of-sands.py): one
   21-bone rig, ten bodies, flat vertex colours by region with a shade baked per vertex. This decodes them the way Place
   of Sands' npcBuild does, works out what the pose needs from the rest pose (which side is the box rig's left, where the
   palms are, how the limbs hang), and colours a body for a look with Place of Sands' own recolour, then into linear
   colour: this game is three r186, where vertex colours are linear (render.js mergeStatic converts the same way). */
import * as THREE from 'three';

export const BODY_KEYS = ['w_pony', 'w_bun', 'w_bob', 'w_cap', 'm_vest', 'm_shirt', 'm_coat', 'm_hat', 'm_cop', 'm_scarf'];

/* Place of Sands' palettes and its look builder (v60.1, verbatim) */
export const SK = [0xF0C8A6, 0xE2AE88, 0xCB8E64, 0xAE6F48, 0x8C5738, 0x6E4129, 0x55301E, 0xD6A07A];
export const HC = { dark: 0x1E1712, black: 0x0F0D0C, brown: 0x4A2F1E, gray: 0xA8A6A1, white: 0xDDD9D0, blonde: 0xD6B06A, red: 0x8E3B22, auburn: 0x6B2E1C };
export const CL = { coral: 0xE2705A, teal: 0x2F8C88, yellow: 0xF0C64A, sky: 0x6FAED9, navy: 0x2A4160, red: 0xB53A3A, white: 0xE9E6DD,
  green: 0x5E9E5B, purple: 0x7B5BA6, pink: 0xE79AB4, orange: 0xE4893A, denim: 0x33506E, khaki: 0xB9A27A, black: 0x26282C,
  gray: 0x8A8D92, lime: 0xA6C94A, mint: 0x9FD8C2, brown: 0x6A4A34, scrubs: 0x3FA7A0, cream: 0xE4D9C2, maroon: 0x7A2E36 };
export function L(skin, hair, hc, shirt, pants, x) {
  const o = { skin, hair, hc, shirt, pants, shoes: 0xE9E7E1 };
  if (x) for (const k in x) o[k] = x[k];
  return o;
}
export function mixHex(a, b, k) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return ((ar + (br - ar) * k) << 16) | ((ag + (bg - ag) * k) << 8) | (ab + (bb - ab) * k);
}

/* ---- the pack's encodings ---- */
function b64(s) { const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; }
const i16 = (s) => { const u = b64(s); return new Int16Array(u.buffer, 0, u.length >> 1); };
const u16 = (s) => { const u = b64(s); return new Uint16Array(u.buffer, 0, u.length >> 1); };

/* flat quaternion helpers (x, y, z, w at an offset), as Place of Sands has them */
function qMul(o, oi, a, ai, b, bi) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = ax * bw + aw * bx + ay * bz - az * by; o[oi + 1] = ay * bw + aw * by + az * bx - ax * bz; o[oi + 2] = az * bw + aw * bz + ax * by - ay * bx; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
function qRotV(q, qi, x, y, z, out) {
  const qx = q[qi], qy = q[qi + 1], qz = q[qi + 2], qw = q[qi + 3];
  const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
  out[0] = ix * qw + iw * -qx + iy * -qz - iz * -qy; out[1] = iy * qw + iw * -qy + iz * -qx - ix * -qz; out[2] = iz * qw + iw * -qz + ix * -qy - iy * -qx;
}

/* the skeleton, its bind, its clips, and what the pose needs from its rest */
export function decodeRig(R) {
  const N = R.bones.length, names = R.bones.map((b) => b.n), parents = new Int8Array(N), BONE = {};
  const bindQ = new Float32Array(N * 4), bindT = new Float32Array(N * 3), bindW = new Float32Array(N * 4), bindP = new Float32Array(N * 3), v = [0, 0, 0];
  const inv = [];
  for (let i = 0; i < N; i++) {
    const b = R.bones[i]; parents[i] = b.p; BONE[b.n] = i;
    bindQ.set(b.q, i * 4); bindT.set(b.t, i * 3);
    if (b.p < 0) { bindW.set(b.q, i * 4); bindP.set(b.t, i * 3); }
    else {
      qMul(bindW, i * 4, bindW, b.p * 4, bindQ, i * 4);
      qRotV(bindW, b.p * 4, b.t[0], b.t[1], b.t[2], v);
      bindP[i * 3] = bindP[b.p * 3] + v[0]; bindP[i * 3 + 1] = bindP[b.p * 3 + 1] + v[1]; bindP[i * 3 + 2] = bindP[b.p * 3 + 2] + v[2];
    }
    inv.push(new THREE.Matrix4().compose(new THREE.Vector3(bindP[i * 3], bindP[i * 3 + 1], bindP[i * 3 + 2]),
      new THREE.Quaternion(bindW[i * 4], bindW[i * 4 + 1], bindW[i * 4 + 2], bindW[i * 4 + 3]), new THREE.Vector3(1, 1, 1)).invert());
  }
  const hq = BONE.Head * 4;
  const headInv = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(bindW[hq], bindW[hq + 1], bindW[hq + 2], bindW[hq + 3])).invert();
  const clips = {};
  for (const name in R.clips) {
    const c = R.clips[name], q16 = i16(c.q), t16 = i16(c.t), F = c.frames;
    const q = new Float32Array(F * N * 4), t = new Float32Array(F * 3);
    for (let i = 0; i < F * N * 4; i++) q[i] = q16[i] / 32767;
    for (let i = 0; i < F * 3; i++) t[i] = t16[i] / 10000;
    clips[name] = { fps: c.fps, frames: F, dur: c.len, q, t };
  }
  const rest = clips.idle.q.subarray(0, N * 4), restT = clips.idle.t.subarray(0, 3);
  /* the rest pose in the model's own space: orientations and positions (the hips where the idle has them) */
  const standW = [], standP = [];
  for (let i = 0; i < N; i++) {
    const q = new THREE.Quaternion(rest[i * 4], rest[i * 4 + 1], rest[i * 4 + 2], rest[i * 4 + 3]);
    if (parents[i] >= 0) q.premultiply(standW[parents[i]]);
    standW.push(q);
    const t = parents[i] < 0 ? new THREE.Vector3(restT[0], restT[1], restT[2]) : new THREE.Vector3(bindT[i * 3], bindT[i * 3 + 1], bindT[i * 3 + 2]);
    standP.push(parents[i] < 0 ? t : t.applyQuaternion(standW[parents[i]]).add(standP[parents[i]]));
  }
  /* each bone's axes at bind, in the model's space (the columns of its bind rotation) */
  const axes = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(bindW[i * 4], bindW[i * 4 + 1], bindW[i * 4 + 2], bindW[i * 4 + 3])).elements;
    axes.push([[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]]);
  }
  /* the box rig's left is +x: whichever of the pack's sides has its upper arm there (Place of Sands' bug 1: the bodies'
     right arm sat where the old box rig's left was) */
  const lx = standP[BONE['Arm.L']].x, side = lx > 0 ? { L: 'L', R: 'R' } : { L: 'R', R: 'L' };
  const dir = (a, b) => standP[BONE[b]].clone().sub(standP[BONE[a]]).normalize();
  const limb = { armL: dir('Arm.' + side.L, 'ForeArm.' + side.L), armR: dir('Arm.' + side.R, 'ForeArm.' + side.R),
    legL: dir('UpperLeg.' + side.L, 'Leg.' + side.L), legR: dir('UpperLeg.' + side.R, 'Leg.' + side.R) };
  /* the palms: the item slot, in its hand bone's frame (by the pack's own side) */
  const palm = {};
  for (const s of ['L', 'R']) {
    const h = BONE['Hand.' + s], it = BONE['IteamSlot.' + s];
    palm[s] = standP[it].clone().sub(standP[h]).applyQuaternion(standW[h].clone().invert());
  }
  const span = standP[BONE['Shoulder.L']].distanceTo(standP[BONE['Shoulder.R']]);
  return { N, k: R.k, names, parents, BONE, bindQ, bindT, bindW, bindP, inv, headInv, clips, rest, restT, standW, standP, axes, side,
    hipH: standP[BONE.Hips].y, palm, limb, span };
}

/* one body: its geometry (shared by everyone who wears it), its regions, shades and the hull's positions */
export function decodeBody(D, RIG) {
  const n = D.n, p16 = i16(D.pos), pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = p16[i] / 10000;
  const si8 = b64(D.si), sw8 = b64(D.sw), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = si8[i * 2]; si[i * 4 + 1] = si8[i * 2 + 1]; const w0 = sw8[i] / 255; sw[i * 4] = w0; sw[i * 4 + 1] = 1 - w0; }
  const idx = u16(D.idx);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const nrm = geo.getAttribute('normal').array, hp = new Float32Array(n * 3), T = 0.016;
  for (let i = 0; i < n * 3; i++) hp[i] = pos[i] + nrm[i] * T;
  geo.computeBoundingSphere();
  return { key: D.key, n, geo, idx, body: D.body, hat: D.hat, gl: D.gl, reg: b64(D.reg), sh: b64(D.sh), si: si8,
    hullPos: new THREE.BufferAttribute(hp, 3), eye: D.eye, top: D.top, headW: D.headW, sphere: geo.boundingSphere };
}

/* Place of Sands' recolour (NpcBody.prototype.recolor, v60.1), into out (3 bytes a vertex, sRGB). One addition: a look
   may give the second shirt region a colour of its own (shirt2); Place of Sands always derives it from the shirt */
export function recolorSRGB(out, B, look) {
  const reg = B.reg, sh = B.sh, si = B.si, col = out, n = B.n;
  const skin = look.skin, hair = (look.hair === 'bald') ? mixHex(skin, 0x000000, 0.08) : (look.hc || HC.dark), shirt = look.shirt, pants = look.pants;
  const top2 = look.shirt2 != null ? look.shirt2 : mixHex(shirt, 0xFFFFFF, 0.45), tie = mixHex(shirt, 0x000000, 0.4), shoes = look.shoes || 0xE9E7E1;
  const hatc = look.hatc || CL.red, belt = 0x2A2622, eye = 0x17120F, accent = 0x9AA0A8, glasses = 0x14161A;
  const skirt = look.skirt || 0, shorts = !!look.shorts, longSleeves = look.sleeves === 'long';
  const pal = [skin, hair, eye, shirt, top2, tie, pants, shoes, belt, hatc, glasses, accent];
  const pos = B.geo.getAttribute('position').array;
  const kneeY = 0.33, hemY = 0.46;
  for (let i = 0; i < n; i++) {
    const r = reg[i], y = pos[i * 3 + 1], bone = si[i * 2];
    let c = pal[r];
    if (r === 6) {                              /* pants: shorts and skirts show skin below the hem */
      if (skirt) { c = (y < kneeY) ? skin : skirt; }
      else if (shorts && y < hemY) c = skin;
    } else if (r === 3 || r === 4 || r === 5) {  /* short sleeves: forearms are skin */
      if (!longSleeves && (bone === 5 || bone === 6 || bone === 10 || bone === 11)) c = skin;
    }
    const s = sh[i] / 64, cr = ((c >> 16) & 255) * s, cg = ((c >> 8) & 255) * s, cb = (c & 255) * s;
    col[i * 3] = cr > 255 ? 255 : cr; col[i * 3 + 1] = cg > 255 ? 255 : cg; col[i * 3 + 2] = cb > 255 ? 255 : cb;
  }
}
/* the same in linear colour, the way THREE.Color takes an sRGB value (one table: the transfer is per channel) */
let LUT = null;
export function recolorLinear(out, B, look) {
  if (!LUT) { LUT = new Float32Array(256); const c = new THREE.Color(); for (let v = 0; v < 256; v++) { c.setRGB(v / 255, 0, 0, THREE.SRGBColorSpace); LUT[v] = c.r; } }
  const tmp = new Uint8Array(B.n * 3);
  recolorSRGB(tmp, B, look);
  for (let i = 0; i < tmp.length; i++) out[i] = LUT[tmp[i]];
}
