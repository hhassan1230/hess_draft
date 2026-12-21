/* ---------- JR ----------
   JR from Far Rockaway, the hero of Place of Sands, is the one who bowls here. His model is Place of Sands' own
   (jrpack.js, pulled from it by tools/jr-from-place-of-sands.py): one skinned mesh in the game's toon ramp, its ink hull
   on the same skeleton, the 26 blendshapes of his face on both, and his clips. It loads after the game has booted;
   until it is in (or if it never comes) the box rig stands in, the way it did in Place of Sands.

   Nothing that poses the bowler was rewritten. The match, the front door, the alley and the A train still pose the
   six-box rig (rig.js); JR hangs under that rig's root and each of his bones takes its part's turn: his hips from the
   body, his spine from the torso, his head from the neck, his upper arms and thighs from the arms and legs. Each is
   turned from his standing pose by as much as its part is from neutral, in the character's own axes, so a swing forward
   is a swing forward whatever the Biped's bone axes are; an upper arm or a thigh is then pointed where the box's points.
   Where the rig is only walking or idling (rigWalk or rigIdle, and nothing set after them), a chain plays his own walk,
   run or idle instead; a part set after them (the ball held to the chest, the swing) takes the rig's pose over his clip.
   A change of source is crossfaded. He has what the box has not: knees (bent as a thigh comes forward, a seat, the
   slide), elbows and a seat height, which a pose can ask for (r.kneeL, r.kneeR, r.elbowL, r.elbowR, r.sitY). His face
   follows the rig's (calm, happy, wide, sad, grit, shock) with Place of Sands' expressions, and he blinks. The rig's
   hands are moved into his palms, so the ball and whatever else is held follows his hands. */
import * as THREE from 'three';
import { RAMP, PAL, INKS, OUTLINES, psxify, crisp, renderer, scene, cam } from '../core/render.js';

export const JR = { ready: false, failed: false, lib: null, list: [], H: 1.8, frame: 0, dt: 0 };      /* H: as tall as the box he replaces, as in Place of Sands */
const waiting = [];
let loading = null;

export function jrLoad() {
  if (loading) return loading;
  loading = import('./jrpack.js').then((m) => buildLib(m.JR_PACK, m.JR_FACE)).then((lib) => {
    JR.lib = lib; JR.ready = true;
    for (const w of waiting.splice(0)) jrAttach(w.rig, w.opts);
  }).catch((e) => { JR.failed = true; console.warn('JR did not load; the stand-in stays', e); });
  return loading;
}
/* dress a rig as JR: now if he is in, or as soon as he is */
export function jrWear(rig, opts) {
  if (!rig || rig.jr) return rig && rig.jr;
  if (JR.ready) return jrAttach(rig, opts);
  if (!waiting.some(w => w.rig === rig)) waiting.push({ rig, opts: opts || {} });
  jrLoad(); return null;
}

/* ---- the pack, decoded once ---- */
function b64(s) { const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; }
const f32 = (s) => new Float32Array(b64(s).buffer), i16 = (s) => new Int16Array(b64(s).buffer), u16 = (s) => new Uint16Array(b64(s).buffer);
const T_INK = 1.3;                               /* the hull's thickness, in the model's cm, as in Place of Sands (1.5 cm on him) */
const PS = JR.H / 2.0;                           /* metres to one of Place of Sands' units: JR is 2.0 there */
/* bones the chains are built from (Place of Sands' Biped names) */
const NAMES = { root: 'BipKid', pelvis: 'BipKid Pelvis', spine: 'BipKid Spine', spine1: 'BipKid Spine1', neck: 'BipKid Neck', head: 'BipKid Head',
  eyeL: 'Bone Eyelid L', eyeR: 'Bone Eyelid R', clavL: 'BipKid L Clavicle', armL: 'BipKid L UpperArm', foreL: 'BipKid L Forearm', handL: 'BipKid L Hand', fingL: 'BipKid L Finger2',
  clavR: 'BipKid R Clavicle', armR: 'BipKid R UpperArm', foreR: 'BipKid R Forearm', handR: 'BipKid R Hand', fingR: 'BipKid R Finger2',
  thighL: 'BipKid L Thigh', calfL: 'BipKid L Calf', footL: 'BipKid L Foot', thighR: 'BipKid R Thigh', calfR: 'BipKid R Calf', footR: 'BipKid R Foot' };
const EYE_SHUT = [0.635, 0.312, 0.635, -0.312];   /* the eyelid bones' closed orientation (from Place of Sands, lifted from the idle clip) */

/* decoding him is about a twentieth of a second of work on a desktop, more on a phone: it is done a face shape at a
   time between frames, so the front door's crane does not stall while he arrives */
const breathe = () => new Promise((r) => setTimeout(r, 0));
async function buildLib(pack, face) {
  const N = pack.names.length, L = { pack, N, B: {} };
  for (const k in NAMES) { L.B[k] = pack.names.indexOf(NAMES[k]); if (L.B[k] < 0) throw new Error('JR has no ' + NAMES[k]); }
  L.parents = pack.parents;
  /* the mesh (as Place of Sands' jrBuild has it) */
  const m = pack.mesh, n = m.n; L.n = n;
  const pos = f32(m.pos);
  const n16 = i16(m.nrm), nrm = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nrm[i] = n16[i] / 32767;
  const uv16 = u16(m.uv), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = uv16[i] / 65535;
  const si8 = b64(m.si), si = new Uint16Array(n * 4); for (let i = 0; i < n * 4; i++) si[i] = si8[i];
  const sw8 = b64(m.sw), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const s = sw8[i * 4] + sw8[i * 4 + 1] + sw8[i * 4 + 2] + sw8[i * 4 + 3] || 1; for (let k = 0; k < 4; k++) sw[i * 4 + k] = sw8[i * 4 + k] / s; }
  const idx = u16(m.idx);
  L.attr = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nrm, 3), uv: new THREE.BufferAttribute(uv, 2),
    skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4) };
  L.index = new THREE.BufferAttribute(idx, 1);
  const hp = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) hp[i] = pos[i] + nrm[i] * T_INK;
  L.hullPos = new THREE.BufferAttribute(hp, 3);
  /* his face: the 26 blendshapes become morph targets on the skin and on the hull alike, so the line follows the mouth.
     The hull's copy of a shape is pushed out along the moved face's own normals, and thinned where the face bends too
     tight for the ink (Place of Sands v31) */
  L.faceIdx = {}; L.morph = []; L.hullMorph = [];
  if (face && face.n === n) {
    const fpd = new Float32Array(n * 3), fnd = new Float32Array(n * 3), fnr = new Float32Array(n * 3), fte = new Float32Array(n), fpr = face.pairs ? u16(face.pairs) : new Uint16Array(0);
    faceNormals(pos, idx, fnr);
    for (let fi = 0; fi < face.names.length; fi++) {
      const name = face.names[fi];
      await breathe();
      L.faceIdx[name] = fi;
      const fs = face.shapes[name], fvi = u16(fs.i), fdq = i16(fs.d), farr = new Float32Array(n * 3);
      for (let k = 0; k < fs.k; k++) { const v = fvi[k] * 3, o = k * 3; farr[v] += fdq[o] * fs.s; farr[v + 1] += fdq[o + 1] * fs.s; farr[v + 2] += fdq[o + 2] * fs.s; }
      for (let k = 0; k < n * 3; k++) fpd[k] = pos[k] + farr[k];
      faceNormals(fpd, idx, fnd);
      const harr = new Float32Array(farr);
      for (let k = 0; k < n * 3; k++) harr[k] += (fnd[k] - fnr[k]) * T_INK;
      fte.fill(0);
      for (let k = 0; k < n; k++) { const hx = farr[k * 3], hy = farr[k * 3 + 1], hz = farr[k * 3 + 2], hl = Math.sqrt(hx * hx + hy * hy + hz * hz); if (hl > 0.2) fte[k] = T_INK * 0.67 * Math.min(1, (hl - 0.2) / 1.8); }
      for (let k = 0; k < fpr.length; k += 2) {
        const pa = fpr[k], pb = fpr[k + 1], sx = fpd[pa * 3] - fpd[pb * 3], sy = fpd[pa * 3 + 1] - fpd[pb * 3 + 1], sz = fpd[pa * 3 + 2] - fpd[pb * 3 + 2], sep = Math.sqrt(sx * sx + sy * sy + sz * sz) * 0.5;
        if (sep > fte[pa]) fte[pa] = Math.min(T_INK * 0.75, sep); if (sep > fte[pb]) fte[pb] = Math.min(T_INK * 0.75, sep);
      }
      for (let k = 0; k < n; k++) { const th = -fte[k]; if (th < 0) { harr[k * 3] += fnd[k * 3] * th; harr[k * 3 + 1] += fnd[k * 3 + 1] * th; harr[k * 3 + 2] += fnd[k * 3 + 2] * th; } }
      L.morph.push(new THREE.BufferAttribute(farr, 3)); L.hullMorph.push(new THREE.BufferAttribute(harr, 3));
    }
  }
  L.faceN = L.morph.length;
  /* the shoes: how much each vertex rides the feet and toes, in the vertex colour (the rentals are laid over where that is
     more than half, so the edge follows the skin weights round the ankle, not the triangles) */
  const footSkin = [L.B.footL, L.B.footR, pack.names.indexOf('BipKid L Toe0'), pack.names.indexOf('BipKid R Toe0')].map(b => pack.skin.bones.indexOf(b)).filter(i => i >= 0);
  const shoe = new Float32Array(n * 3); let shoeN = 0;
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (footSkin.includes(si[i * 4 + k])) w += sw[i * 4 + k]; shoe[i * 3] = shoe[i * 3 + 1] = shoe[i * 3 + 2] = w; if (w >= 0.5) shoeN++; }
  L.shoeN = shoeN;
  /* one skin and one hull, shared by every JR (the bowler and the rider on the A): the face shapes' textures once */
  L.geo = new THREE.BufferGeometry();
  for (const k in L.attr) L.geo.setAttribute(k, L.attr[k]);
  L.geo.setAttribute('color', new THREE.BufferAttribute(shoe, 3)); L.geo.setIndex(L.index);
  if (L.morph.length) { L.geo.morphAttributes.position = L.morph; L.geo.morphTargetsRelative = true; }
  L.hgeo = new THREE.BufferGeometry();
  L.hgeo.setAttribute('position', L.hullPos); L.hgeo.setAttribute('skinIndex', L.attr.skinIndex); L.hgeo.setAttribute('skinWeight', L.attr.skinWeight); L.hgeo.setIndex(L.index);
  if (L.hullMorph.length) { L.hgeo.morphAttributes.position = L.hullMorph; L.hgeo.morphTargetsRelative = true; }
  /* the albedo, read like every texture (render.js TEXEL): flat texels up close, averaged far off. It is a JPEG in a data: URL; a page that will not take a data:
     image (a strict content policy) gets it decoded from its bytes instead, which asks nothing of the network */
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace; crisp(tex);
  const img = new Image();
  img.onload = () => { tex.image = img; tex.needsUpdate = true; };
  img.onerror = () => {
    try {
      const bytes = b64(pack.tex.slice(pack.tex.indexOf(',') + 1));
      createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }), { imageOrientation: 'flipY' })
        .then((bm) => { tex.image = bm; tex.flipY = false; tex.needsUpdate = true; }).catch(() => {});
    } catch (e) { /* he stays untextured */ }
  };
  img.src = pack.tex;
  L.tex = tex;
  /* the skeleton at rest, and the clips */
  L.restT = new Float32Array(N * 3); L.restQ = new Float32Array(N * 4); L.restS = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { L.restT.set(pack.rest.t[i], i * 3); L.restQ.set(pack.rest.q[i], i * 4); L.restS.set(pack.rest.s[i], i * 3); }
  L.skinBones = pack.skin.bones; L.inv = f32(pack.skin.inv); L.axes = pack.axes;
  L.clips = {};
  for (const k in pack.clips) { const c = pack.clips[k]; L.clips[k] = { fps: c.fps, frames: c.frames, q: i16(c.q), tb: c.tb, t: i16(c.t), ts: c.ts, dur: (c.frames - 1) / c.fps }; }
  /* the standing pose every rig pose turns him from, and its character-space orientations */
  L.stand = newPose(N); sample(L, L.clips.stand || L.clips.idle, 0, false, L.stand);
  L.standC = charQuats(L, L.stand); L.standCi = L.standC.map(q => q.clone().invert());
  L.standPos = charPositions(L, L.stand);
  L.hipH = L.standPos[L.B.pelvis].y;             /* his hips' height standing, in the model's cm */
  /* which way each upper arm and thigh points, standing: his arms hang wider and further back than the box's */
  const dirOf = (a, b) => L.standPos[b].clone().sub(L.standPos[a]).normalize();
  L.limb = { armL: dirOf(L.B.armL, L.B.foreL), armR: dirOf(L.B.armR, L.B.foreR), legL: dirOf(L.B.thighL, L.B.calfL), legR: dirOf(L.B.thighR, L.B.calfR) };
  /* the hands: a point in the palm (most of the way to the knuckles), in each hand bone's own frame */
  L.palm = {};
  for (const s of ['R', 'L']) {
    const h = L.B['hand' + s], f = L.B['fing' + s], hp_ = L.standPos[h], fp = L.standPos[f];
    const palm = hp_.clone().lerp(fp, 0.85);
    L.palm[s] = palm.sub(hp_).applyQuaternion(L.standCi[h]);       /* model-space offset → the hand bone's frame */
  }
  return L;
}
function faceNormals(p, idx, out) {
  out.fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    out[a] += nx; out[a + 1] += ny; out[a + 2] += nz; out[b] += nx; out[b + 1] += ny; out[b + 2] += nz; out[c] += nx; out[c + 1] += ny; out[c + 2] += nz;
  }
  for (let i = 0; i < out.length; i += 3) { const l = Math.sqrt(out[i] * out[i] + out[i + 1] * out[i + 1] + out[i + 2] * out[i + 2]); if (l > 0) { out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; } }
}
const newPose = (N) => ({ q: new Float32Array(N * 4), t: new Float32Array(N * 3) });
/* a clip at a time (seconds) into out; loop wraps, else clamps (Place of Sands' jrSample) */
function sample(L, clip, time, loop, out) {
  const N = L.N, F = clip.frames; let f = time * clip.fps;
  if (loop) { f = f % F; if (f < 0) f += F; } else f = Math.max(0, Math.min(F - 1, f));
  const i0 = Math.floor(f), i1 = loop ? (i0 + 1) % F : Math.min(F - 1, i0 + 1), u = f - i0, q = clip.q, oq = out.q;
  for (let n = 0; n < N; n++) {
    const a = (i0 * N + n) * 4, b = (i1 * N + n) * 4;
    let x1 = q[b], y1 = q[b + 1], z1 = q[b + 2], w1 = q[b + 3]; const x0 = q[a], y0 = q[a + 1], z0 = q[a + 2], w0 = q[a + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, z = z0 + (z1 - z0) * u, w = w0 + (w1 - w0) * u, l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
    oq[n * 4] = x / l; oq[n * 4 + 1] = y / l; oq[n * 4 + 2] = z / l; oq[n * 4 + 3] = w / l;
  }
  out.t.set(L.restT);
  const tb = clip.tb, ta = clip.t, M = tb.length, ts = clip.ts;
  for (let k = 0; k < M; k++) {
    const a = (i0 * M + k) * 3, b = (i1 * M + k) * 3, o = tb[k] * 3;
    out.t[o] = (ta[a] + (ta[b] - ta[a]) * u) / ts; out.t[o + 1] = (ta[a + 1] + (ta[b + 1] - ta[a + 1]) * u) / ts; out.t[o + 2] = (ta[a + 2] + (ta[b + 2] - ta[a + 2]) * u) / ts;
  }
}
/* out = nlerp(A, B, w) (Place of Sands' jrMix) */
function mix(N, A, B, w, out) {
  for (let n = 0; n < N * 4; n += 4) {
    let x1 = B.q[n], y1 = B.q[n + 1], z1 = B.q[n + 2], w1 = B.q[n + 3]; const x0 = A.q[n], y0 = A.q[n + 1], z0 = A.q[n + 2], w0 = A.q[n + 3];
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = x0 + (x1 - x0) * w, y = y0 + (y1 - y0) * w, z = z0 + (z1 - z0) * w, ww = w0 + (w1 - w0) * w, l = Math.sqrt(x * x + y * y + z * z + ww * ww) || 1;
    out.q[n] = x / l; out.q[n + 1] = y / l; out.q[n + 2] = z / l; out.q[n + 3] = ww / l;
  }
  for (let n = 0; n < N * 3; n++) out.t[n] = A.t[n] + (B.t[n] - A.t[n]) * w;
}
/* turn bone i of a pose about one of the world's axes as it was at bind (Place of Sands' jrTwist) */
function twist(L, pose, i, axis, ang) {
  if (!ang || i < 0) return;
  const ax = L.axes[i][axis], h = ang * 0.5, s = Math.sin(h), bx = ax[0] * s, by = ax[1] * s, bz = ax[2] * s, bw = Math.cos(h);
  const q = pose.q, o = i * 4, x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
  q[o] = w * bx + x * bw + y * bz - z * by; q[o + 1] = w * by - x * bz + y * bw + z * bx; q[o + 2] = w * bz + x * by - y * bx + z * bw; q[o + 3] = w * bw - x * bx - y * by - z * bz;
}
/* every bone's orientation and position in the model's own space, for a pose */
function charQuats(L, pose, into) {
  const out = into || [];
  for (let i = 0; i < L.N; i++) { const q = (out[i] || (out[i] = new THREE.Quaternion())).fromArray(pose.q, i * 4); if (L.parents[i] >= 0) q.premultiply(out[L.parents[i]]); }
  return out;
}
function charPositions(L, pose) {
  const C = charQuats(L, pose), P = [];
  for (let i = 0; i < L.N; i++) {
    const t = new THREE.Vector3().fromArray(pose.t, i * 3), p = L.parents[i];
    P.push(p >= 0 ? t.applyQuaternion(C[p]).add(P[p]) : t);
  }
  return P;
}

/* ---- materials: the game's toon ramp and PSX snap; the player's share his fade (the dither when the lens is on him) ---- */
function skinMat(fade, rent) {
  const m = new THREE.MeshToonMaterial({ color: 0xFFFFFF, map: JR.lib.tex, gradientMap: RAMP, vertexColors: true });
  m.userData.fade = fade;
  psxify(m);
  /* the vertex colour is how much a vertex rides his feet (not a colour); where that is over half, and he has the
     rentals on (uRent.a), their colour is laid over the shading of his own sneakers (their soles and seams), not
     multiplied into their colours */
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.uRent = rent;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uRent;')
      .replace('#include <color_fragment>', '{ float rk = smoothstep(0.42, 0.58, vColor.r) * uRent.a; if (rk > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))) * uRent.rgb * 1.7, rk); }');
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'jrskin' + key();
  return m;
}
/* the ink's push for nearness (inkMat): near and far in metres from the lens, extra the push's growth at near (a uniform,
   so the checks can set it to 0, the push before v0.2.60) */
export const INK = { near: 0.9, far: 2.2, extra: { value: 1.6 } };
function inkMat(fade) {
  const m = new THREE.MeshBasicMaterial({ color: PAL.dark, side: THREE.BackSide });
  m.userData.fade = fade;
  psxify(m);
  const base = m.onBeforeCompile;
  /* the ink a little further from the lens along the line of sight, so the folds of his face do not show it (Place of
     Sands v35.10, scaled to him); the PSX snap still comes after. Up close (v0.2.60) the push grows with nearness, so a
     close-up (his face at the glass, the tunnel's glass, the pole seat) has no line down his nose: nearer than INK.far
     metres it rises smoothly to 1 + INK.extra times the push at INK.near and under. At INK.far and beyond smoothstep is
     1 and the factor 1.0 exactly: the push of before, to the bit */
  const push = (0.035 * PS).toFixed(4);
  m.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.inkExtra = INK.extra;
    sh.vertexShader = 'uniform float inkExtra;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz += normalize(mvPosition.xyz) * ' + push + ' * (1.0 + inkExtra * (1.0 - smoothstep(' + INK.near.toFixed(2) + ', ' + INK.far.toFixed(2) + ', length(mvPosition.xyz)))); gl_Position = projectionMatrix * mvPosition;');
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'jrink' + key();
  return m;
}

/* the stipple: his shape in honey, every other pixel, where something stands between him and the lens. It is drawn
   after the world and before his skin, and only where the world is NEARER than he is (the depth test turned round),
   a hand's breadth toward the lens so that the ground under his shoes and a wall at his shoulder do not count. No
   fog, no shading: it is a mark on the picture, not a thing in the street */
function ghostMat() {
  const m = new THREE.MeshBasicMaterial({ color: PAL.honey, fog: false, depthFunc: THREE.GreaterDepth, depthWrite: false });
  psxify(m);
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz -= normalize(mvPosition.xyz) * 0.14; gl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 0.5) discard;');
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'jrghost' + key();
  return m;
}
/* on or off, for the JR on this rig (the player's, out on the street). Made the first time it is wanted: a third
   mesh on his skeleton, of his skin's own triangles without the face's shapes */
export function jrGhost(rig, on) {
  const J = rig && rig.jr; if (!J || !J.live) return;
  if (!J.ghost) {
    if (!on) return;
    const g = new THREE.BufferGeometry(), src = J.L.geo;
    for (const k of Object.keys(src.attributes)) g.setAttribute(k, src.attributes[k]);
    g.setIndex(src.index);
    const ghost = new THREE.SkinnedMesh(g, ghostMat());
    ghost.bind(J.mesh.skeleton, new THREE.Matrix4()); ghost.frustumCulled = false; ghost.userData.jr = 'ghost';
    ghost.renderOrder = 1; J.mesh.renderOrder = 2; J.hull.renderOrder = 2;
    J.pivot.add(ghost); J.ghost = ghost;
  }
  if (J.ghost.visible !== on) J.ghost.visible = on;
}

/* ---- one JR on one rig ---- */
const RIG_NEUTRAL = { armL: new THREE.Euler(0, 0, -0.08), armR: new THREE.Euler(0, 0, 0.08) };
function jrAttach(rig, opts) {
  if (rig.jr) return rig.jr;
  const L = JR.lib, N = L.N; opts = opts || {};
  const bones = [];
  for (let i = 0; i < N; i++) {
    const b = new THREE.Bone(); b.name = L.pack.names[i];
    b.position.fromArray(L.restT, i * 3); b.quaternion.fromArray(L.restQ, i * 4); b.scale.fromArray(L.restS, i * 3);
    bones.push(b); if (L.parents[i] >= 0) bones[L.parents[i]].add(b);
  }
  const skel = new THREE.Skeleton(L.skinBones.map(i => bones[i]), L.skinBones.map((_, k) => new THREE.Matrix4().fromArray(L.inv, k * 16)));
  /* his materials: the fade is the rig's (the player's dither), or one of his own held at 1, so the two JRs share a
     program; the rentals' colour is his own */
  const fade = opts.fade || { value: 1 }, rent = { value: new THREE.Vector4(1, 1, 1, 0) };
  const mesh = new THREE.SkinnedMesh(L.geo, skinMat(fade, rent));
  mesh.add(bones[0]); mesh.bind(skel, new THREE.Matrix4()); mesh.frustumCulled = false;
  const hull = new THREE.SkinnedMesh(L.hgeo, inkMat(fade));
  hull.bind(skel, new THREE.Matrix4()); hull.frustumCulled = false; hull.visible = OUTLINES; hull.userData.ink = 1; INKS.push(hull);
  const sc = JR.H / L.pack.height, pivot = new THREE.Group(); pivot.scale.setScalar(sc); pivot.add(mesh); pivot.add(hull);
  pivot.visible = false; rig.root.add(pivot);
  const J = {
    rig, L, bones, mesh, hull, pivot, rent, sc, out: newPose(N), from: newPose(N), K: newPose(N), A: newPose(N), B: newPose(N), C: [], KC: [], mode: [], D: {},
    hold: new Float32Array(CHAINS.length), live: false,
    fade: 0, fadeDur: 0.15, sig: '', walkPh: 0, walkD: 0, spd: 0, px: NaN, pz: NaN, frame: -1, idleT: 0, airT: 0, blink: 0, blinkT: 2 + Math.random() * 2,
    face: new Float32Array(L.faceN), want: new Float32Array(L.faceN), shoes: null,
  };
  for (let i = 0; i < N; i++) J.C.push(new THREE.Quaternion());
  for (const name of PARTS) J.D[name] = new THREE.Quaternion();
  /* the rig's hands go where his are: the turn that takes his hand's frame to the box hand's, at rest */
  J.corr = {
    R: L.standCi[L.B.handR].clone().multiply(new THREE.Quaternion().setFromEuler(RIG_NEUTRAL.armR)),
    L: L.standCi[L.B.handL].clone().multiply(new THREE.Quaternion().setFromEuler(RIG_NEUTRAL.armL)),
  };
  J.out.q.set(L.stand.q); J.out.t.set(L.stand.t);
  rig.jr = J; JR.list.push(J);
  const shoes = typeof opts.shoes === 'function' ? opts.shoes() : opts.shoes;
  if (shoes != null) jrShoes(rig, shoes);
  /* he comes on once his programs are built (the skinning and his 26 face shapes: compiled where the browser can, off
     the frame), and then the box goes: its meshes onto a layer the lens does not draw (the ink setting still flips
     their visibility, and no longer shows them); what a hand holds (a prop) stays */
  const on = () => {
    if (J.live) return;
    J.live = true; pivot.visible = true;
    const held = (o) => { for (let p = o.parent; p; p = p.parent) if (p === rig.handR || p === rig.handL) return true; return false; };
    rig.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !held(o)) o.layers.set(30); });
    sync(J);
  };
  let wait = null;
  try { if (renderer && renderer.compileAsync && cam && scene) wait = renderer.compileAsync(pivot, cam, scene); } catch (e) { wait = null; }
  if (wait) wait.then(on, on); else on();
  return J;
}
/* the shoes he has on: a colour for the rentals, null for his own */
export function jrShoes(rig, color) {
  const J = rig && rig.jr; if (!J) return;
  const c = new THREE.Color(color == null ? 0xFFFFFF : color);
  J.rent.value.set(c.r, c.g, c.b, color == null ? 0 : 1); J.shoes = color;
}

/* ---- per frame: the clocks, the face, then the pose ---- */
export function jrTick(dt) {
  JR.dt = dt;
  for (const J of JR.list) if (shown(J.rig.root)) sync(J);         /* a rig off the screen (the rider between rides) waits */
  JR.frame++;
}
/* pose him from his rig now (the match calls this before it puts the ball in his hand) */
export function jrSync(rig) { const J = rig && rig.jr; if (J) sync(J); }
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

const FACES = {
  focus: { kidBrowLeftAngry: 0.55, kidBrowRightAngry: 0.55, MouthHappyClosedTeeth: 0.35, KidEyesLeftBig: 0.2, KidEyesRightBig: 0.2 },
  happy: { MouthHappy: 1, kidBrowLeftHappy: 0.8, kidBrowRightHappy: 0.8 },
  wide: { KidEyesLeftBig: 0.8, KidEyesRightBig: 0.8, MouthOpenNeutral: 0.35, kidBrowLeftHappy: 0.3, kidBrowRightHappy: 0.3 },
  terror: { MouthTerror: 1, kidBrowLeftTerror: 1, kidBrowRightTerror: 1, KidEyesLeftBig: 0.7, KidEyesRightBig: 0.7 },
  sad: { MouthSad: 1, kidBrowLeftSad: 1, kidBrowRightSad: 1 },
};
const FACE_OF = { calm: null, happy: 'happy', wide: 'wide', shock: 'terror', sad: 'sad', grit: 'focus' };
/* once a frame, at its first pose (the match poses him before it reads his hand): his clocks, and his face */
function advance(J, dt) {
  const r = J.rig, L = J.L;
  /* his steps go by the ground he covers (the rig's root, in its parent: a train's car moves under him without
     walking him), or by the rig's own pace where it walks him on the spot */
  const p = r.root.position; let moved = Math.hypot(p.x - J.px, p.z - J.pz); J.px = p.x; J.pz = p.z;
  if (!(moved < 0.6)) moved = 0;                                    /* the first frame, or a cut */
  if (r.loco === 'walk') {
    const d = r.walkD || 0; let nom = d - J.walkD; if (nom < 0 || nom > 1) nom = 0; J.walkD = d;
    /* a walk the rig did not move on this frame (a pose left as it was, under a lock) settles toward standing */
    const go = moved > 1e-4, sp = dt > 0 ? (go ? moved / dt : nom > 0 ? r.locoSpeed || 0 : 0) : J.spd;
    J.spd += (Math.min(6, sp) - J.spd) * Math.min(1, dt * 10);
    J.walkPh += (go ? moved : nom) / (1.5 * PS + 0.22 * J.spd);       /* metres a cycle: Place of Sands' stride, in his size here */
  } else { J.walkD = r.walkD || 0; J.spd = 0; }
  if (r.loco === 'idle') J.idleT += dt; else J.idleT = 0;
  for (let c = 0; c < J.hold.length; c++) if (J.hold[c] > 0) J.hold[c] -= dt;
  if (r.loco === 'air') J.airT += dt; else J.airT = 0;
  J.blinkT -= dt; if (J.blinkT <= 0) { J.blink = 0.16; J.blinkT = 2.2 + Math.random() * 2.8; }
  if (J.blink > 0) J.blink -= dt;
  if (J.fade > 0) J.fade -= dt;
  /* the face eases toward the rig's, quicker in than out */
  if (L.faceN) {
    const w = J.want; w.fill(0);
    const e = FACES[FACE_OF[r.face] || ''];
    if (e) for (const k in e) { const i = L.faceIdx[k]; if (i != null) w[i] = Math.max(w[i], e[k]); }
    for (let i = 0; i < L.faceN; i++) { let v = J.face[i]; const t = w[i]; v += (t - v) * Math.min(1, dt * (t > v ? 15 : 9)); if (Math.abs(v - t) < 0.003) v = t; J.face[i] = v; }
  }
}

/* the chains: which bones follow which part of the rig, and the bone each one hangs from in the rig's sense */
const CHAINS = [
  { part: 'body', root: 'root' },
  { part: 'torso', root: 'spine', anchor: 'pelvis' },
  { part: 'neck', root: 'neck', anchor: 'spine1' },
  { part: 'armL', root: 'clavL', anchor: 'spine1' },
  { part: 'armR', root: 'clavR', anchor: 'spine1' },
  { part: 'legL', root: 'thighL', anchor: 'pelvis' },
  { part: 'legR', root: 'thighR', anchor: 'pelvis' },
];
const PARTS = ['body', 'torso', 'neck', 'armL', 'armR', 'legL', 'legR'];
/* the box's limbs at neutral: straight down, the arms in a touch */
const DOWN = new THREE.Vector3(0, -1, 0);
const BOX_N = { armL: DOWN.clone().applyEuler(new THREE.Euler(0, 0, -0.08)), armR: DOWN.clone().applyEuler(new THREE.Euler(0, 0, 0.08)), legL: DOWN, legR: DOWN };
/* an upper arm or a thigh: the rig's turn from neutral, then a little more, so the limb points the way the box's does
   (the same turn from his own hang would leave an arm raised in front of him out to the side). At rest it hangs his
   own way; the correction fades in over the first half-radian or so of a swing */
const lb = new THREE.Vector3(), lv = new THREE.Vector3(), lt = new THREE.Vector3(), lq = new THREE.Quaternion();
function limbTurn(L, part, rot, D) {
  const a0 = L.limb[part], bn = BOX_N[part];
  const bd = lb.copy(DOWN).applyEuler(rot), v = lv.copy(a0).applyQuaternion(D);
  const w = Math.max(0, 1 - bd.angleTo(bn) / 0.9);
  const t = lt.copy(a0).sub(bn).multiplyScalar(w).add(bd).normalize();
  return lq.setFromUnitVectors(v, t).multiply(D);
}
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion(), qI = new THREE.Quaternion();
const va = new THREE.Vector3(), vb = new THREE.Vector3(), eu = new THREE.Euler();
let chainOf = null;
function chainMap(L) {
  /* every bone's chain: the chain whose root it is under first, walking up */
  const roots = CHAINS.map(c => L.B[c.root]), of = new Int8Array(L.N);
  for (let i = 0; i < L.N; i++) { let k = i, c = -1; while (k >= 0 && c < 0) { c = roots.indexOf(k); k = L.parents[k]; } of[i] = c < 0 ? 0 : c; }
  return of;
}
/* this frame's pose for J, from its rig */
function sync(J) {
  const r = J.rig, L = J.L, N = L.N, B = L.B;
  if (!J.live) return;
  if (!chainOf) chainOf = chainMap(L);
  if (J.frame !== JR.frame) {
    if (J.frame >= 0 && JR.frame - J.frame > 1) { J.fade = 0; J.sig = ''; J.px = NaN; J.hold.fill(0); }      /* back on the screen: from where he is now, not from where he was left */
    J.frame = JR.frame; advance(J, JR.dt);
  }
  /* the clip the rig's walking or idling asks for */
  const K = J.K; let kind = r.loco || '';
  if (kind === 'walk') {
    /* his walk and his run, a cycle each per walkPh, mixed by speed (Place of Sands' numbers, in Place of Sands' units) */
    const sp = J.spd / PS, C = L.clips, ph = J.walkPh;
    sample(L, C.walk, ph * C.walk.frames / C.walk.fps, true, J.A); sample(L, C.run, ph * C.run.frames / C.run.fps, true, J.B);
    mix(N, J.A, J.B, Math.max(0, Math.min(1, (sp - 2.4) / 2.6)), K);
    if (sp < 2.0) mix(N, L.stand, K, Math.max(0.25, Math.min(1, (sp - 0.5) / 1.5)), K);     /* a slow shuffle is a smaller stride, not a slow-motion one */
  } else if (kind === 'idle') {
    const C = L.clips.idle, it = J.idleT % C.dur;
    sample(L, C, it, false, K);
  } else if (kind === 'air') {
    const C = L.clips.flip; sample(L, C, Math.min(0.2, J.airT * 1.2), false, K);
    const vy = r.locoVy || 0, peak = Math.max(0, 1 - Math.abs(vy) / 4.5), fall = Math.max(0, Math.min(1, (-vy - 1.5) / 7));
    twist(L, K, B.thighL, 0, -0.5 * peak * 0.8); twist(L, K, B.thighR, 0, -0.5 * peak * 0.8); twist(L, K, B.calfL, 0, 0.9 * peak * 0.8); twist(L, K, B.calfR, 0, 0.9 * peak * 0.8);
    twist(L, K, B.armL, 2, fall * 1.1); twist(L, K, B.armR, 2, -fall * 1.1);
  } else if (kind === 'clip' && L.clips[r.locoClip]) {
    const C = L.clips[r.locoClip]; sample(L, C, (r.locoT || 0) % C.dur, false, K);          /* the jig ends where it starts */
  } else kind = '';
  const KC = kind ? charQuats(L, K, J.KC) : null;
  /* each chain: his own clip where the rig left that part as the walk or idle had it, else the rig's pose. A part the
     pose sets over the walk or idle keeps the chain on the rig for a moment after it last did (a side-step's leg is
     back at zero every half step: it is still a side-step) */
  const snap = r.locoSnap, mode = J.mode; mode.length = 0;
  let sig = '', anyClip = false;
  for (let c = 0; c < CHAINS.length; c++) {
    let over = false;
    if (kind && kind !== 'clip' && snap) {
      const p = r[CHAINS[c].part], o = c * 3;
      if (Math.abs(p.rotation.x - snap[o]) > 1e-5 || Math.abs(p.rotation.y - snap[o + 1]) > 1e-5 || Math.abs(p.rotation.z - snap[o + 2]) > 1e-5) over = true;
      if (c === 0 && (Math.abs(p.position.y - snap[21]) > 1e-5 || Math.abs(p.position.x - snap[22]) > 1e-5 || Math.abs(p.position.z - snap[23]) > 1e-5)) over = true;
    }
    if (over) J.hold[c] = 0.3;
    const clip = !!kind && !over && !(J.hold[c] > 0);
    mode.push(clip); sig += clip ? 'k' : 'r'; if (clip) anyClip = true;
  }
  /* a crossfade when a chain changes hands, or the clip under the chains that play one does; not when only the rig's
     own walk or idle comes and goes under chains the pose has all taken (the slide into the release) */
  if (anyClip) sig = kind + (kind === 'clip' ? r.locoClip : '') + sig;
  if (sig !== J.sig) { if (J.sig) { J.from.q.set(J.out.q); J.from.t.set(J.out.t); J.fade = J.fadeDur; } J.sig = sig; }
  /* the parts' turns from neutral */
  /* (an arm a pose wants placed differently on him than on the box, r.jrArmL / r.jrArmR, turns by that instead: his
     arms are short and his head is big, so a hand to the face is a different reach) */
  const D = J.D, rotOf = (name) => (name === 'armR' && r.jrArmR) || (name === 'armL' && r.jrArmL) || r[name].rotation;
  for (const name of PARTS) { D[name].setFromEuler(rotOf(name)); if (RIG_NEUTRAL[name]) D[name].multiply(qa.setFromEuler(RIG_NEUTRAL[name]).invert()); }
  /* walk the bones parent first */
  const S = L.stand, SC = L.standC, SCi = L.standCi, C = J.C, out = J.out, H = r.H || 1;
  /* knees: as the pose asks (r.kneeL, r.kneeR), or bent as a thigh comes up in front (a seat, the slide); elbows as asked */
  const knee = (x, hint) => Math.max(hint || 0, x < -0.25 ? Math.min(1.7, (-x - 0.25) * 1.25) : 0);
  const kneeL = mode[5] ? 0 : knee(r.legL.rotation.x, r.kneeL), kneeR = mode[6] ? 0 : knee(r.legR.rotation.x, r.kneeR);
  const elbowL = mode[3] ? 0 : r.elbowL || 0, elbowR = mode[4] ? 0 : r.elbowR || 0;
  for (let i = 0; i < N; i++) {
    const c = chainOf[i], ch = CHAINS[c], clip = mode[c], p = L.parents[i], src = clip ? K : S;
    let want = null;                                        /* the bone's orientation in the model's space, when a rule sets it */
    if (i === B[ch.root] || (!clip && (i === B.spine1 || i === B.head || i === B.armL || i === B.armR))) {
      if (clip) {
        /* the chain's own clip, kept the way it hangs from its anchor in that clip (the Biped hangs the thighs from the
           spine and the clavicles from the neck; the rig hangs them from the hips and the chest) */
        if (ch.anchor) { const a = B[ch.anchor]; want = qb.copy(C[a]).multiply(qc.copy(KC[a]).invert()).multiply(KC[i]); }
        else want = qb.copy(KC[i]);
      } else {
        const F = ch.anchor ? qc.copy(C[B[ch.anchor]]).multiply(SCi[B[ch.anchor]]) : qc.identity();
        let d = D[ch.part];
        if (i === B.spine || i === B.neck) d = qd.copy(qI).slerp(d, 0.5);
        else if (i === B.clavL || i === B.clavR) d = qI;
        else if (i === B.armL || i === B.armR || i === B.thighL || i === B.thighR) d = limbTurn(L, ch.part, rotOf(ch.part), d);
        want = qb.copy(F).multiply(d).multiply(SC[i]);
      }
    }
    if (want) {
      if (p >= 0) qa.copy(C[p]).invert().multiply(want); else qa.copy(want);
      qa.toArray(out.q, i * 4);
    } else {
      out.q[i * 4] = src.q[i * 4]; out.q[i * 4 + 1] = src.q[i * 4 + 1]; out.q[i * 4 + 2] = src.q[i * 4 + 2]; out.q[i * 4 + 3] = src.q[i * 4 + 3];
    }
    out.t[i * 3] = src.t[i * 3]; out.t[i * 3 + 1] = src.t[i * 3 + 1]; out.t[i * 3 + 2] = src.t[i * 3 + 2];
    if (i === B.calfL && kneeL) twist(L, out, i, 0, kneeL);
    if (i === B.calfR && kneeR) twist(L, out, i, 0, kneeR);
    if (i === B.foreL && elbowL) twist(L, out, i, 0, -elbowL);
    if (i === B.foreR && elbowR) twist(L, out, i, 0, -elbowR);
    C[i].fromArray(out.q, i * 4); if (p >= 0) C[i].premultiply(C[p]);
  }
  /* the hips: down and over with the rig's body, scaled from the rig's hips to his; on a seat (r.sitY) they are where
     the rig's are, on the seat */
  if (!mode[0]) {
    const k = (L.hipH * J.sc) / (0.86 * H), b = r.body.position;
    out.t[B.root * 3] = S.t[B.root * 3] + (b.x * k) / J.sc;
    out.t[B.root * 3 + 1] = S.t[B.root * 3 + 1] + (r.sitY != null ? b.y - L.hipH * J.sc : (b.y - 0.86 * H) * k) / J.sc;
    out.t[B.root * 3 + 2] = S.t[B.root * 3 + 2] + (b.z * k) / J.sc;
  }
  /* blinks, where his clip is not blinking for him */
  if (J.blink > 0 && !(kind === 'idle' && mode[2])) eyes(L, out, Math.sin(Math.max(0, J.blink) / 0.16 * Math.PI));
  /* a crossfade from where he was */
  if (J.fade > 0) { let k = 1 - J.fade / J.fadeDur; k = k * k * (3 - 2 * k); mix(N, J.from, out, k, out); }
  /* onto the bones */
  const bones = J.bones;
  for (let i = 0; i < N; i++) { bones[i].quaternion.fromArray(out.q, i * 4); bones[i].position.fromArray(out.t, i * 3); }
  if (L.faceN) { const a = J.mesh.morphTargetInfluences, h = J.hull.morphTargetInfluences; for (let i = 0; i < L.faceN; i++) { a[i] = J.face[i]; if (h) h[i] = J.face[i]; } }
  r.root.updateMatrixWorld(true);
  glueHand(J, 'R', r.handR); glueHand(J, 'L', r.handL);
}
/* eyelids toward shut by k */
function eyes(L, pose, k) {
  for (const i of [L.B.eyeL, L.B.eyeR]) {
    const o = i * 4, q = pose.q; let x1 = EYE_SHUT[0], y1 = EYE_SHUT[1], z1 = EYE_SHUT[2], w1 = EYE_SHUT[3];
    if (q[o] * x1 + q[o + 1] * y1 + q[o + 2] * z1 + q[o + 3] * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    const x = q[o] + (x1 - q[o]) * k, y = q[o + 1] + (y1 - q[o + 1]) * k, z = q[o + 2] + (z1 - q[o + 2]) * k, w = q[o + 3] + (w1 - q[o + 3]) * k, l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
    q[o] = x / l; q[o + 1] = y / l; q[o + 2] = z / l; q[o + 3] = w / l;
  }
}
/* the rig's hand (and what it holds) moved into his palm */
function glueHand(J, s, hand) {
  if (!hand || !hand.parent) return;
  const bone = J.bones[J.L.B['hand' + s]];
  va.copy(J.L.palm[s]).applyMatrix4(bone.matrixWorld);                     /* the palm, in the world */
  bone.getWorldQuaternion(qa).multiply(J.corr[s]);                         /* his hand's turn, in the box hand's frame */
  hand.parent.getWorldQuaternion(qb).invert();
  hand.quaternion.copy(qb.multiply(qa));
  hand.position.copy(hand.parent.worldToLocal(va));
  hand.updateMatrixWorld(true);
}
