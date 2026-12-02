/* ---------- the people on the ride ----------
   The same six-box rig as everyone in the alley, with the poses a subway needs: standing, sitting, leaning on a pole,
   on the phone, asleep against a shoulder, carrying something. Most of a platform is statues: a figure posed once and
   merged into the diorama's one static draw (`freeze`). The few that move are live rigs with a small idle each: a
   breath, a glance, a nod, a shift of weight. A pan across a platform reads as a crowd because every figure is doing
   one thing, not because every figure moves. */
import * as THREE from 'three';
import { UNIT, mat, PAL, INK, INKS, OUTLINES } from '../core/render.js';
import { buildRig, rigNeutral, rigWalk, rigFace, rigFaceTick, rigLook } from '../world/rig.js';
import { castBake, castDrop, castIsProp, castWear, castUpright } from '../world/cast.js';
import { BODY_KEYS } from '../world/castbody.js';

/* a wardrobe: skins, shirts, pants, hair; look(i) picks a deterministic outfit */
const SKINS = [PAL.skin, PAL.skin2, PAL.skin3, 0xA86E4C, 0x6E4A32, 0xD9A882];
const SHIRTS = [PAL.ox, PAL.teal, PAL.honey, PAL.paper, PAL.denim, PAL.forest, PAL.ember, PAL.pink, 0x2A4C8A, PAL.white, PAL.olive, 0x5B2A86];
const PANTS = [PAL.denim, PAL.ink2, PAL.olive, 0x3A3A3A, PAL.ox, 0x1E3A6E, PAL.paper2];
const HAIRS = [PAL.hair, 0x3B2A1E, 0x8A8A8A, 0x1E1612, 0x6B3F2A, 0xD9CDB4];
export function look(i, extra) {
  const L = { skin: SKINS[i % SKINS.length], shirt: SHIRTS[(i * 5 + 2) % SHIRTS.length], pants: PANTS[(i * 3 + 1) % PANTS.length], hair: HAIRS[(i * 7 + 3) % HAIRS.length], shoes: (i % 3) ? PAL.ink : PAL.paper };
  return Object.assign(L, extra || {});
}
/* the bowler himself, the way the alley dresses him */
export function heroLook() { return { skin: PAL.skin, shirt: PAL.ember, pants: PAL.ink2, hair: PAL.hair, shoes: PAL.paper, cap: PAL.ink }; }

/* ---- poses: a function of the rig and the time; each starts from neutral and adds a breath ---- */
const POSES = {
  stand(r, t) { r.body.position.y += Math.sin(t * 1.6) * 0.008; r.torso.rotation.x = 0.02 + Math.sin(t * 1.6) * 0.012; },
  /* hips down on the seat, legs out and down to the floor, hands in the lap */
  sit(r, t) {
    r.body.position.y = r.sitY = 0.5 * r.H; r.legL.rotation.x = r.legR.rotation.x = -1.05; r.legL.rotation.z = 0.06; r.legR.rotation.z = -0.06;
    r.armL.rotation.x = r.armR.rotation.x = -0.55; r.armL.rotation.z = -0.3; r.armR.rotation.z = 0.3;
    r.torso.rotation.x = 0.06 + Math.sin(t * 1.5) * 0.012;
  },
  /* asleep on the next shoulder: head over to one side, eyes shut */
  sleep(r, t) { POSES.sit(r, t); r.neck.rotation.z = 0.55; r.neck.rotation.x = 0.25; r.torso.rotation.z = 0.12; r.torso.rotation.x = 0.1 + Math.sin(t * 0.9) * 0.02; },
  /* a kid sitting, legs not reaching the floor, swinging */
  sitKid(r, t) { r.body.position.y = r.sitY = 0.52; r.legL.rotation.x = -1.4 + Math.sin(t * 2.2) * 0.25; r.legR.rotation.x = -1.4 - Math.sin(t * 2.2) * 0.25; r.armL.rotation.x = r.armR.rotation.x = -0.4; },
  /* on the phone: an arm up, the head down */
  phone(r, t) { POSES.stand(r, t); r.armR.rotation.x = -2.0; r.armR.rotation.z = 0.45; r.neck.rotation.x = 0.42; r.neck.rotation.y = -0.1; },
  sitPhone(r, t) { POSES.sit(r, t); r.armR.rotation.x = -1.6; r.armR.rotation.z = 0.35; r.neck.rotation.x = 0.4; },
  /* leaning on a pole: weight on one leg, a shoulder to the pole */
  lean(r, t) { POSES.stand(r, t); r.torso.rotation.z = -0.16; r.body.rotation.z = 0.06; r.legL.rotation.z = 0.26; r.legL.rotation.x = -0.1; r.armR.rotation.z = 0.5; r.armL.rotation.x = -0.6; },
  /* holding a strap over the head */
  strap(r, t) { POSES.stand(r, t); r.armR.rotation.x = -2.9; r.armR.rotation.z = 0.15; r.body.rotation.z = Math.sin(t * 0.7) * 0.03; },
  /* carrying something under one arm, the other hand on it */
  carry(r, t) { POSES.stand(r, t); r.armR.rotation.x = -0.45; r.armR.rotation.z = 0.18; r.armL.rotation.x = -1.2; r.armL.rotation.z = -0.45; },
  /* a cooler between two, carried by its handles: one arm down and out */
  haul(r, t) { POSES.stand(r, t); r.armR.rotation.x = -0.15; r.armR.rotation.z = 0.55; r.torso.rotation.z = -0.07; },
  /* waving with the whole arm (the kid on the platform, the pins' kind of wave) */
  wave(r, t) { POSES.stand(r, t); r.armL.rotation.x = -2.6 + Math.sin(t * 7) * 0.35; r.armL.rotation.z = -0.5; r.neck.rotation.x = -0.15; },
  /* the window seat the way a kid takes it: up on his knees on the bench, turned to the glass behind it, forearms on the
     sill, nose to the window (hips over the knees, shins back along the seat) */
  kneel(r, t) {
    r.body.position.y = r.sitY = 0.95 * r.H; r.legL.rotation.x = r.legR.rotation.x = 0.06; r.kneeL = r.kneeR = 1.5; r.legL.rotation.z = 0.06; r.legR.rotation.z = -0.06;
    r.torso.rotation.x = 0.16 + Math.sin(t * 1.3) * 0.012;
    r.armL.rotation.x = r.armR.rotation.x = -0.72; r.armL.rotation.z = -0.22; r.armR.rotation.z = 0.22; r.elbowL = r.elbowR = 1.25;
    r.neck.rotation.x = -0.12 + Math.sin(t * 0.7) * 0.03; r.neck.rotation.y = Math.sin(t * 0.45) * 0.12;
  },
  /* looking out of the window, an elbow on the sill */
  window(r, t) { POSES.sit(r, t); r.neck.rotation.y = 0.75; r.armL.rotation.x = -1.3; r.armL.rotation.z = -0.9; r.torso.rotation.y = 0.2; },
  /* the hands on the board, feet apart: a surfer's stand */
  surf(r, t) { POSES.stand(r, t); r.legL.rotation.z = 0.18; r.legR.rotation.z = -0.18; r.armL.rotation.x = -0.5; r.armL.rotation.z = -0.5; },
  /* reading a paper held up in both hands */
  read(r, t) { POSES.sit(r, t); r.armL.rotation.x = r.armR.rotation.x = -1.7; r.armL.rotation.z = -0.25; r.armR.rotation.z = 0.25; r.neck.rotation.x = 0.3; },
  /* a conductor in the cab window: standing, one hand up on the handle */
  cab(r, t) { POSES.stand(r, t); r.armR.rotation.x = -1.9; r.armR.rotation.z = 0.2; },
  /* the sax on the platform: both arms forward and up, the hands together in front of the chest, a slow sway */
  sax(r, t) {
    POSES.stand(r, t); r.armL.rotation.x = r.armR.rotation.x = -1.15; r.armL.rotation.z = -0.38; r.armR.rotation.z = 0.38; r.elbowL = r.elbowR = 0.85;
    r.torso.rotation.x = -0.06 + Math.sin(t * 1.1) * 0.03; r.body.rotation.y = Math.sin(t * 0.8) * 0.08; r.neck.rotation.x = -0.12 + Math.sin(t * 1.1) * 0.04;
  },
};

/* ---- props, hung on a hand or set on the floor ----
   Every prop is marked (userData.prop): a body keeps it drawn where the box's own meshes go. What hangs on a box hand
   hangs on its grip, a group that undoes the hand's own scale, so it is the size it is written in (metres): JR's
   MetroCard too, since v0.2.31 */
const grip = (hand) => {
  if (!hand.userData.grip) { const g = new THREE.Group(); g.scale.set(1 / hand.scale.x, 1 / hand.scale.y, 1 / hand.scale.z); g.userData.prop = 1; hand.add(g); hand.userData.grip = g; }
  return hand.userData.grip;
};
const isHand = (o) => o.isMesh && o.parent && o.parent.userData.hand === o;
const P = (parent, w, h, d, color, x, y, z, o) => {
  if (isHand(parent)) parent = grip(parent);
  const m = new THREE.Mesh(UNIT.box, mat(color, o)); m.scale.set(w, h, d); m.position.set(x, y, z); m.userData.color = color; m.userData.prop = 1; parent.add(m); return m;
};
export const PROPS = {
  /* a surfboard standing on the floor at the right side, leaning in a little, a stripe across it; the right hand on its
     inner rail, a little over the hip (the reach) */
  board(f) {
    const H = f.rig.H, b = P(f.rig.root, 0.26, 2.1, 0.07, PAL.paper, -0.48 * H, 0, 0.12 * H); P(b, 0.6, 0.12, 1.2, PAL.teal, 0, 0.5, 0); b.rotation.z = -0.06;
    const t = new THREE.Object3D(); t.position.set(0.5, 0.52, 0); b.add(t); f.rig.reach = { side: 'R', target: t };
  },
  /* a bodega bag: a small bag swinging from the hand */
  bag(f) { P(f.rig.handL, 0.26, 0.3, 0.16, PAL.white, 0, -0.26, 0); },
  phone(f) { P(f.rig.handR, 0.07, 0.14, 0.02, PAL.ink, 0, 0.02, 0.08); },
  /* a cooler on the ground beside the feet (the figure hauls it) */
  cooler(f) { const c = P(f.rig.root, 0.62, 0.42, 0.4, 0x2E7DA6, -0.5 * f.rig.H, 0, 0.05); P(c, 1.04, 0.14, 1.04, PAL.white, 0, 0.42, 0); P(c, 0.3, 0.5, 0.06, PAL.white, 0, 0.5, 0); },
  /* a hi-vis vest over the shirt, a stripe across it (the box's: a body wears it as its shirt, riderCast) */
  vest(f) { const v = P(f.rig.torso, 0.5 * f.rig.H, 0.52 * f.rig.H, 0.3 * f.rig.H, PAL.ember, 0, 0.02 * f.rig.H, 0); P(v, 1.02, 0.14, 1.02, PAL.paper, 0, 0.38, 0); P(v, 1.02, 0.14, 1.02, PAL.paper, 0, 0.62, 0); v.userData.boxOnly = 1; },
  /* a hard hat (the box's: a body wears a fitted cap in its yellow instead, riderCast) */
  hat(f) { for (const m of [P(f.rig.head, 0.4 * f.rig.H, 0.14 * f.rig.H, 0.38 * f.rig.H, PAL.honey, 0, 0.3 * f.rig.H, 0), P(f.rig.head, 0.46 * f.rig.H, 0.03 * f.rig.H, 0.44 * f.rig.H, PAL.honey, 0, 0.3 * f.rig.H, 0.02)]) m.userData.boxOnly = 1; },
  /* a newspaper in both hands: held in the left (off the arm, onto its hand), the right on its right edge */
  paper(f) {
    const m = P(f.rig.armL, 0.6, 0.5, 0.02, PAL.paper, 0.15, -0.72, 0.02); grip(f.rig.handL).attach(m);
    const t = new THREE.Object3D(); t.position.set(-0.5, 0.5, 0); m.add(t); f.rig.reach = { side: 'R', target: t };
  },
  /* headphones, sized to a body's head (the box head is glued to it at its width; its crown is near 0.56 of that, the
     ears near 0.28): at the box's own 0.3 and 0.12 the band sat across a body's eyes like a censor's bar */
  cans(f) { P(f.rig.head, 0.42, 0.05, 0.12, PAL.ink, 0, 0.56, 0); for (const sx of [-1, 1]) P(f.rig.head, 0.07, 0.14, 0.13, PAL.ink, sx * 0.2, 0.28, 0); },
  /* a backpack */
  pack(f) { P(f.rig.torso, 0.36 * f.rig.H, 0.44 * f.rig.H, 0.18 * f.rig.H, PAL.forest, 0, 0.06 * f.rig.H, -0.2 * f.rig.H); },
  /* a kite on a string from the left hand, over the head: an upright group at the hand (castUpright), the kite 2.4 m
     up and 0.6 m out, the string from the fist to it */
  kite(f) {
    const g = new THREE.Group(); g.userData.prop = 1; g.userData.upright = 1; grip(f.rig.handL).add(g);
    const k = P(g, 0.5, 0.5, 0.02, PAL.pink, 0.6, 2.4, 0.3); k.rotation.z = Math.PI / 4;
    const to = new THREE.Vector3(0.6, 2.4, 0.3); P(g, 0.015, to.length(), 0.015, PAL.paper, 0, 0, 0).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.normalize());
    f.kite = k; castUpright(f.rig);
  },
  /* a MetroCard in the right hand, for the turnstile */
  card(f) { P(f.rig.handR, 0.09, 0.055, 0.004, PAL.honey, 0, -0.11, 0); },             /* pinched at the fingertips, half out of them */
  /* a cup of coffee */
  cup(f) { P(f.rig.handR, 0.08, 0.1, 0.08, PAL.paper, 0, -0.02, 0.06); },
  /* an alto sax, in boxes of honey, from the right hand, kept upright (castUpright): the body, the bow, the bell, the
     neck up to the mouthpiece */
  sax(f) {
    const g = new THREE.Group(); g.userData.prop = 1; g.userData.upright = 1; grip(f.rig.handR).add(g); const HON = PAL.honey;
    P(g, 0.07, 0.36, 0.07, HON, 0.03, -0.24, 0.02).rotation.z = 0.12; P(g, 0.12, 0.08, 0.1, HON, 0.05, -0.29, 0.03); P(g, 0.12, 0.17, 0.12, HON, 0.1, -0.27, 0.05);
    P(g, 0.035, 0.15, 0.035, HON, 0.0, 0.1, 0.0).rotation.x = 0.7; P(g, 0.025, 0.05, 0.025, PAL.ink, 0.0, 0.2, -0.08);
    P(g, 0.075, 0.02, 0.075, PAL.ink, 0.03, -0.12, 0.02); P(g, 0.075, 0.02, 0.075, PAL.ink, 0.04, -0.02, 0.02);
    castUpright(f.rig);
  },
};

/* ---- who a rider is: a Place of Sands body and a look from the figure's own (a pure rule of its index) ----
   The body by index (kids, h under 0.8, as kids); the figure's skin, shirt, pants, shoes and hair colour; the hair style
   by index from the body's kind; every third a hat in its pants' colour. A hi-vis vest is the body's own shirt, a hard
   hat a fitted cap in its yellow; under headphones, no hat and no big hair. */
const MEN_HAIR = ['short', 'short', 'afro', 'short', 'locs', 'fade', 'bald'], WOMEN_HAIR = ['long', 'long', 'afro', 'long'], HATS = ['cap', 'beanie', 'capback', 'sun', 'visor'];
export function riderCast(i, opts) {
  opts = opts || {};
  const kid = (opts.h || 1) < 0.8, body = kid ? ['w_pony', 'm_shirt'][i % 2] : BODY_KEYS[(i * 7) % 10], L = opts.look || look(0);
  const lk = { skin: L.skin, shirt: L.shirt, pants: L.pants, shoes: L.shoes, hc: L.hair, hair: body[0] === 'm' ? MEN_HAIR[i % 7] : WOMEN_HAIR[i % 4] };
  if (i % 3 === 2) { lk.hat = HATS[((i / 3) | 0) % 5]; lk.hatc = L.pants; }
  const pr = opts.props || [];
  if (pr.includes('vest')) { lk.shirt = 0xFF7A1A; lk.shirt2 = 0xF2E6CF; }
  if (pr.includes('hat')) { lk.hat = 'cap'; lk.hatc = PAL.honey; }                     /* the box's hard hat goes with the box */
  else if (pr.includes('cans')) {                                                      /* headphones on the head itself: no hat, no big hair */
    delete lk.hat; delete lk.hatc; if (lk.hair === 'afro' || lk.hair === 'locs') lk.hair = body[0] === 'm' ? 'short' : 'long';
  }
  return { body, look: lk, kid };
}

/* ---- a figure: a rig with a pose, props and (if live) an idle, wearing a body (unless noCast) ----
   opts: { x, y, z, yaw, look, pose, props:[names], live, h, act:'look'|'nod'|'shift'|'wag', face, id, cast, noCast } */
export const FIGS = [];
let FIG_I = 0;
export function figure(parent, opts) {
  opts = opts || {};
  const rig = buildRig(Object.assign({ h: opts.h || 1 }, opts.look || look(0)));
  rig.root.position.set(opts.x || 0, opts.y || 0, opts.z || 0); rig.root.rotation.y = opts.yaw || 0; parent.add(rig.root);
  const f = { rig, id: opts.id || null, pose: opts.pose || 'stand', props: opts.props || [], h: opts.h || 1, ph: (opts.ph != null ? opts.ph : (opts.x || 0) * 1.7 + (opts.z || 0) * 0.9), live: !!opts.live, act: opts.act || null, t: 0, walk: null, kite: null, target: null };
  for (const p of opts.props || []) if (PROPS[p]) PROPS[p](f);
  if (opts.face) rigFace(rig, opts.face, 1e9);
  figurePose(f, 0);
  FIGS.push(f);
  if (!opts.noCast) castWear(rig, opts.cast || riderCast(FIG_I++, opts));
  return f;
}
/* set the pose for time t (from neutral), then the figure's small action on top */
export function figurePose(f, t) {
  const r = f.rig; rigNeutral(r);
  (POSES[f.pose] || POSES.stand)(r, t + f.ph);
  if (f.act === 'look') { const k = Math.sin((t + f.ph) * 0.45); r.neck.rotation.y += (k > 0.3 ? 0.55 : k < -0.5 ? -0.4 : 0) * 1; }       /* a glance one way, then the other, with a pause between */
  else if (f.act === 'nod') r.neck.rotation.x += Math.max(0, Math.sin((t + f.ph) * 2.6)) * 0.18;
  else if (f.act === 'shift') { r.body.rotation.z += Math.sin((t + f.ph) * 0.6) * 0.04; r.body.position.x = Math.sin((t + f.ph) * 0.6) * 0.03; }
  else if (f.act === 'wag') r.neck.rotation.y += Math.sin((t + f.ph) * 3.2) * 0.25;
  else if (f.act === 'bob') { r.body.position.y += Math.abs(Math.sin((t + f.ph) * 3.4)) * 0.03; r.neck.rotation.x += Math.sin((t + f.ph) * 3.4) * 0.08; }      /* nodding to the headphones */
  if (f.kite) { f.kite.position.x = 0.6 + Math.sin((t + f.ph) * 1.3) * 0.25; f.kite.position.y = 2.4 + Math.sin((t + f.ph) * 0.9) * 0.2; f.kite.rotation.z = Math.PI / 4 + Math.sin((t + f.ph) * 1.1) * 0.3; }
  if (f.target) rigLook(r, f.target.x, f.target.y, f.target.z);
  if (!r.cast || !r.cast.live) castUpright(r);                      /* a box's sax upright too (a body's glue does its own) */
}
/* per frame for the live figures: a walking figure walks, the rest idle in their pose */
export function figuresTick(dt, t) {
  for (const f of FIGS) {
    if (!f.live) continue;
    f.t += dt; rigFaceTick(f.rig, dt);                               /* a face held for a while (the hero's at the doors) comes back to calm */
    if (f.walk) {
      const w = f.walk; w.t += dt; const k = Math.min(1, w.t / w.dur);
      f.rig.root.position.set(w.a[0] + (w.b[0] - w.a[0]) * k, w.a[1] + (w.b[1] - w.a[1]) * k, w.a[2] + (w.b[2] - w.a[2]) * k);
      f.rig.root.rotation.y = Math.atan2(w.b[0] - w.a[0], w.b[2] - w.a[2]);
      rigWalk(f.rig, dt, w.speed || 2.6, 4.6);
      if (k >= 1) { f.walk = null; if (w.done) w.done(f); }
      continue;
    }
    figurePose(f, f.t);
  }
}
/* send a live figure from where it is to b over dur seconds, walking */
export function walkTo(f, b, dur, done, speed) { const p = f.rig.root.position; f.walk = { a: [p.x, p.y, p.z], b, t: 0, dur, done, speed }; f.live = true; }
/* a statue: mark the rig's meshes static, so the diorama's mergeStatic takes them (one draw call for a whole platform).
   A figure wearing a body bakes it, posed, into two static meshes (the skin with its own colours, and its ink); what it
   carries stays, and the box's own meshes go. A body not in yet never comes: the box is the statue */
const own = (o) => { if (o.userData.color == null && o.material && o.material.color) o.userData.color = o.material.color.getHex(); };
export function freeze(f) {
  f.live = false;
  const r = f.rig, baked = castBake(r);
  castDrop(r);
  if (!baked) { r.root.traverse((o) => { if (o.isMesh) { o.userData.st = true; own(o); } }); return; }
  const props = [], drop = [];
  r.root.traverse((o) => { if (o.isMesh) (castIsProp(r, o) ? props : drop).push(o); });
  for (const p of props) { p.userData.st = true; own(p); }
  for (const o of drop) for (const c of [...o.children]) if (!drop.includes(c)) r.root.attach(c);     /* what a box hand held (its grip), off the hand */
  for (const o of drop) { if (o.parent) o.parent.remove(o); const k = INKS.indexOf(o); if (k >= 0) INKS.splice(k, 1); }
  const skin = new THREE.Mesh(baked.skin, mat(0xffffff, { vcol: true })); skin.userData.st = true; skin.userData.ownColor = true;
  const hull = new THREE.Mesh(baked.hull, INK); hull.userData.st = true; hull.userData.ink = 1; hull.visible = OUTLINES; INKS.push(hull);
  r.root.add(skin); r.root.add(hull); f.baked = true;
}
export function figuresClear() { FIGS.length = 0; FIG_I = 0; }
export function figureRemove(f) { const i = FIGS.indexOf(f); if (i >= 0) FIGS.splice(i, 1); if (f.rig.root.parent) f.rig.root.parent.remove(f.rig.root); }
