/* ---------- the front door: the menu that is the place ----------
   No title card over the game: the evening starts on the sidewalk, the lens on the alley's entrance, and the menu is
   written on things there (BioShock Infinite's way). PLAY is the gold leaf on the doors; PRO SHOP and OPTIONS are
   the posters in the sidelights. Tap one and the lens goes there through the world: through the doors as they swing
   in, over the carpet, and stops where that part of the menu lives.
   - PLAY: behind the bowler at the ball return, under a console that comes down out of the ceiling. Its CRT has the
     games (your saved one, a game, today's lane, the Museum and its four realms); its three buttons are the way out,
     how many are bowling, and walking around instead. Pick a game and the console goes back up while the lens glides
     to that lane's line-up and the bowler walks over: the match takes it from there.
   - PRO SHOP: the cubbies between the jukebox and the vending machine, a ball and a shelf tag in each. A tag takes
     that ball, or says what it still costs (tickets, realms: the game's own rules).
   - OPTIONS: Pearl's clipboard at the end of her counter. Tabs for sound, controls, picture and your totals; the
     rows are the menu's own settings (ui.js settingsRows), ticked in her hand.
   The very first time, PLAY goes straight through to lane 3 (nothing to choose yet; the playbook's ten seconds).
   A tap is a ray from the lens (three.js raycasting) into the surfaces of where the lens is; the uv it lands on is a
   point on that surface's canvas, and faces.js wrote down which button is there. A near miss takes the nearest button
   within a thumb's width. Keys and pads move a focus between the buttons by where they are on the screen.
   The flights are splines (centripetal Catmull-Rom through a few waypoints, the look on its own spline), eased in and
   out on the game's own clock: no tween library, and a tap mid-flight hurries it. Reduce motion cuts instead.
   Everything stays in the world: the PSX snap, the toon ramp, the ink and the night are the game's own. Only the
   words on the faces get more of the screen's pixels than the picture has, while the menu is up (render.js CRISP). */
import * as THREE from 'three';
import { cam, canvas, scene } from '../core/render.js';
import { state, save, BUILD, startOver } from '../core/state.js';
import { INPUT, PADS } from '../core/input.js';
import { AU, BEAT, MUSIC } from '../core/audio.js';
import { FX } from '../core/fx.js';
import { UI, $, settingsRows } from '../core/ui.js';
import { ROOM, LANES } from '../world/hub.js';
import { P, placePlayer, playerShadow } from '../world/player.js';
import { rigIdle, rigWalk, rigFace, rigHold } from '../world/rig.js';
import { jrSync } from '../world/jr.js';
import { REALMS, TRIALS, pick } from '../world/lore.js';
import { BALLS, unlocked, current as curBall, choose as chooseBall, dressBall, earnLine, earnStamp } from '../bowling/balls.js';
import { dailyDone, dailyNum, dailyLabel } from '../bowling/daily.js';
import { Game } from '../bowling/scoring.js';
import { stanceX, DEFAULT_BOARD } from '../bowling/throw.js';
import { approachPose } from '../bowling/cameras.js';
import { PROPS, doorsOpen, CONS_AT, SHOP_AT, shopStubs, shopLamp, buildMenuBall } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Z0 = ROOM.z0;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const pad2 = (n) => (n < 10 ? '0' : '') + n;
const SPOT = { x: -0.32, z: -3.2 };                 /* where he stands while the menu is up: at the ball return, lane 3's side */

export const MENU = {
  on: false, at: null, fly: null, pos: V(0, 2, Z0 - 10), look: V(0, 2, Z0), fov: 54, roll: 0, yawLast: null,
  focus: null, hover: null, press: null, pressT: 0, pending: null, keys: false, ptr: null,
  page: 'bowl', tab: 'audio', armed: null, labels: {},
  cons: 0, consWant: 0, door: 0, doorWant: 0, crt: 0, bellT: 0,
  walk: null, idle: 0, hinted: false, ph: 0, blinkT: 0, blink: false, padT: 0, padDir: '', hooks: null, curtainT: 0,
};

/* ---------- framing: the lens that puts a w x h thing at c in frame, seen from dir (the thing toward the lens) ----------
   o.fov and o.fill are [upright, on its side]; the shift puts the thing off centre, in fractions of the frame */
function fit(c, w, h, dir, o) {
  const a = window.innerWidth / Math.max(1, window.innerHeight), k = clamp((a - 0.75) / 0.6, 0, 1);
  const fov = lerp(o.fov[0], o.fov[1], k), fill = lerp(o.fill[0], o.fill[1], k);
  const tv = Math.tan(fov * Math.PI / 360), th = tv * a;
  const ww = Array.isArray(w) ? lerp(w[0], w[1], k) : w, hh = Array.isArray(h) ? lerp(h[0], h[1], k) : h;
  const cc = Array.isArray(c) ? c[0].clone().lerp(c[1], k) : c.clone();
  const d = Math.max(hh / 2 / (tv * fill), ww / 2 / (th * fill));
  const D = dir.clone().normalize(), pos = cc.clone().addScaledVector(D, d), look = cc.clone();
  const sx = o.shift ? lerp(o.shift[0][0], o.shift[1][0], k) : 0, sy = o.shift ? lerp(o.shift[0][1], o.shift[1][1], k) : 0;
  if (sx || sy) {
    const fwd = D.clone().negate(), right = V(0, 0, 0).crossVectors(fwd, UP).normalize(), up = V(0, 0, 0).crossVectors(right, fwd);
    look.addScaledVector(right, -sx * 2 * d * th).addScaledVector(up, -sy * 2 * d * tv);
  }
  return { pos, look, fov };
}
/* the lens at pos, turned and zoomed so every point in pts is in frame with a margin (the shot is composed, not
   fitted: the over-the-shoulder at the console wants him and it both). bias shifts the picture, in fractions of it */
function compose(pos, pts, o) {
  o = o || {};
  const a = window.innerWidth / Math.max(1, window.innerHeight);
  let y0 = 1e9, y1 = -1e9, p0 = 1e9, p1 = -1e9;
  for (const q of pts) { const dx = q.x - pos.x, dy = q.y - pos.y, dz = q.z - pos.z, yaw = Math.atan2(dx, dz), pit = Math.atan2(dy, Math.hypot(dx, dz)); y0 = Math.min(y0, yaw); y1 = Math.max(y1, yaw); p0 = Math.min(p0, pit); p1 = Math.max(p1, pit); }
  const m = 1 + (o.margin || 0.12), hy = (y1 - y0) / 2 * m, hp = (p1 - p0) / 2 * m;
  const vh = Math.max(hp, Math.atan(Math.tan(hy) / a));
  const fov = clamp(vh * 360 / Math.PI, o.min || 30, o.max || 70), tv = Math.tan(fov * Math.PI / 360);
  const b = o.bias || [0, 0], yaw = (y0 + y1) / 2 + b[0] * Math.atan(tv * a) * 2, pit = (p0 + p1) / 2 + b[1] * fov * Math.PI / 180;
  const look = V(pos.x + Math.sin(yaw) * Math.cos(pit), pos.y + Math.sin(pit), pos.z + Math.cos(yaw) * Math.cos(pit));
  return { pos: pos.clone(), look, fov };
}
/* a mesh's centre and the way it faces, in the world (the console's as it will be once it is down) */
function faceOf(mesh, down) {
  const G = PROPS.cons && PROPS.cons.group, y = G ? G.position.y : 0;
  if (down && G) { G.position.y = CONS_AT.down; G.updateMatrixWorld(true); }
  mesh.updateMatrixWorld(true);
  const c = V(0, 0, 0), n = V(0, 0, 0); mesh.getWorldPosition(c); mesh.getWorldDirection(n);
  if (down && G) { G.position.y = y; G.updateMatrixWorld(true); }
  return { c, n };
}
const POSE = {
  /* the entrance and the marquee over it, from the road, a little below them: on a phone upright the width decides
     (the marquee across), on its side the height (sidewalk to the top of BOWL) */
  street() { return fit(V(0, 2.62, Z0 - 0.6), 5.95, 5.5, V(0.035, -0.105, -1), { fov: [54, 46], fill: [0.95, 0.93], shift: [[0, -0.1], [0, -0.01]] }); },
  /* behind him and under the console: its screen and buttons fill the width upright; on its side a longer lens, the
     console right of centre so he stands on the left */
  /* over his shoulder: the console in the top of the picture, his head and shoulders under it at the left, the lane
     beyond. Upright the lens stands back so the console's width fits; on its side it comes in, beside his left ear */
  play() {
    const a = window.innerWidth / Math.max(1, window.innerHeight), k = clamp((a - 0.75) / 0.6, 0, 1);
    const pos = V(lerp(-0.66, -0.08, k), lerp(2.04, 2.26, k), lerp(-6.25, -4.85, k));
    const G = PROPS.cons.group, y = G.position.y; G.position.y = CONS_AT.down; G.updateMatrixWorld(true);
    const pts = []; for (const [lx, ly] of [[-0.68, 0.62], [0.68, 0.62], [-0.68, -0.6], [0.68, -0.6]]) pts.push(G.localToWorld(V(lx, ly, 0.33)));
    G.position.y = y; G.updateMatrixWorld(true);
    /* upright: his head and both shoulders; on its side, his head only (a dark shape at the bottom), so the console is big */
    if (k < 0.5) pts.push(V(SPOT.x, 1.9, SPOT.z), V(SPOT.x + 0.3, 1.32, SPOT.z), V(SPOT.x - 0.3, 1.32, SPOT.z));
    else pts.push(V(SPOT.x + 0.05, 1.86, SPOT.z), V(SPOT.x + 0.05, 1.6, SPOT.z));
    return compose(pos, pts, { margin: lerp(0.07, 0.06, k), min: 36, max: 62, bias: [0, lerp(0.02, 0, k)] });
  },

  /* the cubbies and the sign over them upright; on its side the cubbies alone, so the tags are as big as they can be */
  shop() { const x = SHOP_AT.x - 0.2; return fit([V(x, 1.92, SHOP_AT.z), V(x, 1.73, SHOP_AT.z)], 1.32, [2.44, 1.87], V(-1, -0.03, 0.05), { fov: [56, 46], fill: [0.9, 0.96] }); },      /* four rows of cubbies since v0.2.57: upright the sign over them too; on its side the four rows fill the height, the sign out of the frame whole (not sliced along its foot) */
  options() { const f = faceOf(PROPS.clip.mesh); return fit(f.c, 0.42, 0.6, f.n.clone().add(V(0, 0, 0.06)), { fov: [52, 44], fill: [0.86, 0.88], shift: [[0, 0.03], [0, 0]] }); },
};
/* the line-up shot on a lane, the one the match will use (cameras.js) */
function lanePose(i, board) { const pos = V(0, 0, 0), look = V(0, 0, 0); const fov = approachPose(LANES[i].x, stanceX(board), -3.9, pos, look); return { pos, look, fov }; }
const WP = {
  out: () => ({ pos: V(0.05, 1.56, Z0 - 2.7), look: V(0, 1.45, Z0 + 4) }),
  in: () => ({ pos: V(0, 1.62, Z0 + 1.05), look: V(0, 1.62, Z0 + 7.5) }),
  inBack: () => ({ pos: V(0, 1.64, Z0 + 1.5), look: V(0, 1.55, Z0 + 8) }),
  outBack: () => ({ pos: V(0.02, 1.72, Z0 - 2.3), look: V(0, 1.9, Z0 + 4) }),
};
function route(from, to) {
  const here = { pos: MENU.pos.clone(), look: MENU.look.clone(), fov: MENU.fov }, end = POSE[to]();
  if (from === 'street') {
    const mid = to === 'play' ? { pos: V(-0.35, 2.0, -7.7), look: V(-0.75, 2.45, -2.6) }
      : to === 'shop' ? { pos: V(3.9, 1.85, -8.1), look: V(12, 1.6, -4.6) } : { pos: V(-3.3, 1.85, -9.3), look: V(-7.6, 1.4, -8.6) };
    return [here, WP.out(), WP.in(), mid, end];
  }
  if (to === 'street') {
    const mid = from === 'play' ? { pos: V(-0.3, 2.0, -8.0), look: V(-0.3, 1.5, 0) }
      : from === 'shop' ? { pos: V(4.6, 1.9, -8.4), look: V(7, 1.5, -1) } : { pos: V(-4.2, 1.9, -8.5), look: V(-6.5, 1.5, -1.5) };
    return [here, mid, WP.inBack(), WP.outBack(), end];
  }
  return [here, { pos: here.pos.clone().lerp(end.pos, 0.5).add(V(0, 0.5, 0)), look: here.look.clone().lerp(end.look, 0.5) }, end];
}

/* ---------- the flight ----------
   A flight that goes through the front door eases out of its shot, slows to a walk through the doorway (the doors
   start to swing as soon as it sets off, so they are open when it gets there) and picks up again inside: a Hermite
   curve through (0, 0), (kD, the door), (1, 1), steep where there is room and shallow at the door. Any other flight
   is a plain ease in and out */
const DOOR_Z = Z0 - 0.15, DOOR_K = 0.45, DOOR_SLOPE = 0.5;
function hermite(t, y0, y1, m0, m1, dx) { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * dx * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * dx * m1; }
function doorProgress(cp, inbound) {
  let uD = -1, prev = cp.getPointAt(0).z;
  for (let i = 1; i <= 200; i++) { const z = cp.getPointAt(i / 200).z; if ((prev - DOOR_Z) * (z - DOOR_Z) <= 0) { uD = i / 200; break; } prev = z; }
  if (uD < 0) return null;
  const kD = inbound ? DOOR_K : 1 - DOOR_K, m = DOOR_SLOPE;
  return (k) => (k <= kD ? hermite(k / kD, 0, uD, 0, m, kD) : hermite((k - kD) / (1 - kD), uD, 1, m, 0, 1 - kD));
}
function flyTo(pts, dur, done, to, door) {
  const cp = new THREE.CatmullRomCurve3(pts.map(p => p.pos), false, 'centripetal'), cl = new THREE.CatmullRomCurve3(pts.map(p => p.look), false, 'centripetal');
  cp.arcLengthDivisions = 160; cl.arcLengthDivisions = 160;
  MENU.fly = { cp, cl, fovs: pts.map(p => p.fov || MENU.fov), dur, t: 0, speed: 1, done, to, door: door || 0, prog: door ? doorProgress(cp, door > 0) : null };
  MENU.focus = null; MENU.hover = null; setCursor(false);
  AU.whoosh(0.7);
}
function flyTick(raw) {
  const f = MENU.fly; if (!f) return;
  f.t += raw * f.speed;
  const k = Math.min(1, f.t / f.dur), u = f.prog ? clamp(f.prog(k), 0, 1) : ease(k);
  f.cp.getPointAt(u, MENU.pos); f.cl.getPointAt(u, MENU.look);
  const n = f.fovs.length - 1, s = u * n, i = Math.min(n - 1, Math.floor(s)); MENU.fov = lerp(f.fovs[i], f.fovs[i + 1], s - i);
  if (f.to === 'play' && k > 0.42) MENU.consWant = 1;
  if (k >= 1) { MENU.fly = null; if (f.to) MENU.at = f.to; if (f.done) f.done(); }
}
/* a gentle bank into the turns, from how fast the look swings round */
function bankTick(raw) {
  const yaw = Math.atan2(MENU.look.x - MENU.pos.x, MENU.look.z - MENU.pos.z);
  let want = 0;
  if (MENU.fly && MENU.yawLast != null && raw > 0) { let d = yaw - MENU.yawLast; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; want = clamp(-d / raw * 0.05, -0.07, 0.07); }
  MENU.yawLast = yaw; MENU.roll += ((FX.calm ? 0 : want) - MENU.roll) * Math.min(1, raw * 5);
}
function applyLens() {
  cam.position.copy(MENU.pos); cam.lookAt(MENU.look); if (MENU.roll) cam.rotateZ(MENU.roll);
  FX.applyCamera(MENU.fov);
}
/* a cut through black, for reduce motion (and the way in from the game) */
function curtain(fn) {
  const c = $('curtain'); c.classList.add('on');
  MENU.curtainT = 0.34; MENU.curtainFn = () => { try { fn(); } finally { c.classList.remove('on'); } };
}

/* ---------- going places ---------- */
function go(to) {
  if (MENU.fly || !MENU.at || MENU.at === to) return;
  const from = MENU.at; MENU.armed = null;
  if (from === 'play') MENU.consWant = 0;
  if (FX.calm) { curtain(() => { const p = POSE[to](); MENU.pos.copy(p.pos); MENU.look.copy(p.look); MENU.fov = p.fov; MENU.at = to; if (to === 'play') { MENU.consWant = 1; MENU.cons = 1; } arrive(to); }); return; }
  MENU.at = null;
  const dur = to === 'street' ? 2.5 : from === 'street' ? 2.8 : 1.5;
  flyTo(route(from, to), dur, () => arrive(to), to, to === 'street' ? -1 : from === 'street' ? 1 : 0);
}
function arrive(to) {
  const p = POSE[to](); MENU.pos.copy(p.pos); MENU.look.copy(p.look); MENU.fov = p.fov;      /* the shot as it is now (the phone may have turned on the way) */
  MENU.page = 'bowl'; MENU.idle = 0;
  MENU.focus = defFocus(to); refresh();
  if (to === 'shop') AU.select();
}
function defFocus(at) {
  if (at === 'street') return 'play';
  if (at === 'play') return MENU.page === 'museum' ? museumData().act : state.match ? 'keep' : 'game';
  if (at === 'shop') return 'ball:' + curBall().id;
  if (at === 'options') return 'tab:' + MENU.tab;
  return null;
}
/* first time ever: nothing to choose yet, so PLAY goes straight through to lane 3 */
const firstTime = () => !(state.games > 0) && !(state.seen.throws > 0) && !state.match;
/* onto a lane: the console goes up, the lens glides to that lane's line-up, he walks over; the match takes it there */
function goLane(i, resume) {
  if (MENU.fly) return;
  const from = MENU.at; MENU.at = null; MENU.consWant = 0; MENU.armed = null;
  const m = state.match, board = resume && m ? (m.board || state.board || DEFAULT_BOARD) : (state.board || DEFAULT_BOARD);
  const end = lanePose(i, board), hx = LANES[i].x + stanceX(board) + 0.3;
  const done = () => { MENU.walk = null; MENU.hooks.lane(i, !!resume, { pos: MENU.pos.clone(), look: MENU.look.clone(), fov: MENU.fov }); };
  if (FX.calm) { curtain(() => { placePlayer(hx, -3.9, 0); MENU.pos.copy(end.pos); MENU.look.copy(end.look); MENU.fov = end.fov; applyLens(); done(); }); return; }
  let pts, dur;
  if (from === 'street') { pts = [{ pos: MENU.pos.clone(), look: MENU.look.clone(), fov: MENU.fov }, WP.out(), WP.in(), { pos: V(LANES[i].x * 0.4 + 0.1, 2.5, -8.3), look: V(LANES[i].x, 0.9, 4) }, end]; dur = 3.0; }
  else { const here = { pos: MENU.pos.clone(), look: MENU.look.clone(), fov: MENU.fov }; pts = [here, { pos: here.pos.clone().lerp(end.pos, 0.45).add(V(0, 0.35, -0.3)), look: here.look.clone().lerp(end.look, 0.6) }, end]; dur = Math.abs(LANES[i].x - P.x) > 2 ? 1.7 : 1.25; }
  flyTo(pts, dur, done, null, from === 'street' ? 1 : 0);
  MENU.walk = { x0: P.x, z0: P.z, x1: hx, z1: -3.9, t: 0, dur: dur * (from === 'street' ? 0.6 : 0.85), delay: from === 'street' ? dur * 0.3 : 0.15 };
}
function walkAround() {
  MENU.consWant = 0; MENU.at = null;
  const fin = () => MENU.hooks.walk();
  if (FX.calm || MENU.cons < 0.05) fin(); else MENU.afterCons = fin;
}

/* ---------- what each button does ---------- */
function act(id) {
  MENU.idle = 0;
  const at = MENU.at;
  if (at === 'street') { if (id === 'play') { if (firstTime()) goLane(2, false); else go('play'); } else if (id === 'shop' || id === 'options') go(id); return; }
  if (at === 'play') {
    if (id === 'out') { if (MENU.page === 'museum') { page('bowl'); return; } go('street'); return; }
    if (id === 'bowlers') { state.players = Math.max(1, Math.min(4, state.players || 1)) % 4 + 1; save(); AU.select(); MENU.armed = null; refresh(); MENU.hooks.players && MENU.hooks.players(); return; }
    if (id === 'walk') { walkAround(); return; }
    if (id === 'keep' && state.match) { goLane(state.match.lane, true); return; }
    if (id === 'game' || id === 'daily') { const i = id === 'game' ? 2 : 0; if (state.match && !armedNow(id)) { arm(id); return; } goLane(i, false); return; }
    if (id === 'museum') { page('museum'); return; }
    if (id === 'trial' || id === 'mural') { if (id === 'mural' && state.match && !armedNow(id)) { arm(id); return; } goLane(4, false); return; }
    if (/^realm\d$/.test(id)) { const i = +id.slice(5), r = Math.min(4, state.realms || 0); if (i === r && r < 4) { goLane(4, false); return; } UI.say(i < r ? REALMS[i].title + ': back in its frame.' : i > r ? 'Locked. The realms come back in order: ' + REALMS[r].title + ' first.' : 'The Museum is whole.', 2.8); AU.pop(); return; }
  }
  if (at === 'shop') {
    if (id === 'back') { go('street'); return; }
    const b = BALLS.find(x => 'ball:' + x.id === id); if (!b) return;
    if (!unlocked(b)) { AU.blip(220, 0.12, 'square', 0.05, 0.8); FX.buzz(12); UI.say(b.name + ': ' + earnLine(b), 3.8); shake(id); return; }
    if (curBall().id === b.id) { UI.say(b.name + '. Already in your hands.', 2); AU.pop(); return; }
    chooseBall(b.id); if (PROPS.ball) dressBall(PROPS.ball, b); MENU.hooks.ball && MENU.hooks.ball(b);
    AU.coin(); FX.buzz(10); UI.say(b.name + '. ' + b.feel + ' Focus throw: ' + b.trick.name + ', ' + b.trick.does + '.', 4.2); hop(id); refresh(); return;
  }
  if (at === 'options') {
    if (id === 'back') { go('street'); return; }
    if (id === 'reset') { if (armedNow('reset')) { startOver(); return; } arm('reset'); return; }
    if (id.startsWith('tab:')) { MENU.tab = id.slice(4); MENU.armed = null; paperSound(); refresh(); return; }
    if (id.startsWith('row:')) { const r = clipRows()[+id.slice(4)]; if (r && r.click) { r.click(); AU.select(); refresh(); } }
  }
}
function page(p) { MENU.page = p; MENU.armed = null; MENU.crt = 0.18; AU.blip(1900, 0.05, 'square', 0.03, 0.6); MENU.focus = MENU.keys ? defFocus('play') : null; refresh(); }
/* a choice that would end a saved game asks first: the row says so for four seconds, a second press goes */
function arm(id) { MENU.armed = { id, t: 4 }; AU.pop(); FX.buzz(6); refresh(); }
function armedNow(id) { return MENU.armed && MENU.armed.id === id && MENU.armed.t > 0; }
function paperSound() { AU.hit(2600, 0.08, 0.05, 'bandpass', 1.2, 1.6); AU.hit(1200, 0.12, 0.03, 'bandpass', 0.8, 0.9); }
/* the shop's balls: a hop for the one you took, a shiver for one you cannot have yet */
const ANIM = {};
function hop(id) { ANIM[id] = { k: 'hop', t: 0 }; }
function shake(id) { ANIM[id] = { k: 'shake', t: 0 }; }

/* ---------- what the surfaces say ---------- */
function gameLine(m) {
  const g = Game.from(m.game), n = m.players ? m.players.length : 1, fr = Math.min(10, (g.frameIdx || 0) + 1);
  return 'LANE ' + (m.lane + 1) + ' · FRAME ' + fr + (n > 1 ? ' · BOWLER ' + ((m.cur || 0) + 1) + ' UP' : ' · ' + g.liveScore() + ' SO FAR');
}
function endsLine(i) { const m = state.match; return !m ? '' : m.lane === i ? 'TAP AGAIN · STARTS YOUR GAME OVER' : 'TAP AGAIN · ENDS YOUR GAME ON LANE ' + (m.lane + 1); }
function crtRows() {
  const rows = [], m = state.match, n = Math.max(1, Math.min(4, state.players || 1)), who = n > 1 ? ' · ' + n + ' BOWLERS' : '', d = dailyDone();
  if (m) rows.push({ id: 'keep', title: 'KEEP BOWLING', sub: gameLine(m) });
  rows.push(armedNow('game') ? { id: 'game', title: 'A GAME', sub: endsLine(2), warn: true } : { id: 'game', title: 'A GAME', sub: 'LANE 3 · TEN FRAMES ON HOUSE OIL' + who });
  rows.push(armedNow('daily') ? { id: 'daily', title: 'TODAY’S LANE', sub: endsLine(0), warn: true } : { id: 'daily', title: 'TODAY’S LANE', sub: 'DAILY #' + dailyNum() + ' · ' + (d ? 'YOUR CARD ' + d.score : dailyLabel().toUpperCase()) });
  rows.push({ id: 'museum', title: 'THE MUSEUM ▸', sub: (state.realms || 0) >= 4 ? 'ALL FOUR REALMS BACK · LANE 5' : 'REALM ' + ((state.realms || 0) + 1) + ' OF 4 · LANE 5 · THE CURATOR WAITS' });
  return rows;
}
function museumData() {
  const r = Math.min(4, state.realms || 0), whole = r >= 4, R = REALMS[Math.min(3, r)];
  const mural = armedNow('mural');
  return {
    done: r, realms: REALMS.map(x => ({ hue: '#' + ('000000' + x.hue.toString(16)).slice(-6) })),
    title: whole ? 'THE MUSEUM IS WHOLE' : ['I', 'II', 'III', 'IV'][r] + ' · ' + R.title.toUpperCase(),
    rule: whole ? (mural ? endsLine(4) : 'ALL FOUR REALMS ARE BACK IN THEIR FRAMES') : TRIALS[R.id].rule.toUpperCase() + ' · ' + TRIALS[R.id].balls + ' BALLS',
    act: whole ? 'mural' : 'trial', label: whole ? '▶ A GAME UNDER THE MURAL' : '▶ BOWL THE TRIAL',
  };
}
function tagStatus(b) {
  if (!unlocked(b)) return { text: earnStamp(b), kind: 'lock' };
  if (curBall().id === b.id) return { text: 'IN YOUR HANDS', kind: 'own' };
  return { text: (b.earn ? 'EARNED' : 'FREE') + ' · TAKE IT', kind: 'take' };
}
const TABS = [{ id: 'audio', label: 'SOUND' }, { id: 'controls', label: 'CONTROLS' }, { id: 'picture', label: 'VIDEO' }, { id: 'you', label: 'STATS' }];
const TAB_TITLE = { audio: 'SOUND', controls: 'CONTROLS', picture: 'VIDEO', you: 'YOUR TOTALS' };
/* the clipboard is small: Pearl writes the long ones short */
const CLIP_LABEL = { 'Camera in the alley': 'Camera', 'Bowlers (pass the phone)': 'Bowlers', 'Bowlers (pass the controller)': 'Bowlers', 'Controller test': 'Pad test', 'Left-handed layout': 'Left-handed', 'Performance readout': 'FPS readout', 'Strikes \u00b7 Brooklyns \u00b7 Gutters': 'X \u00b7 Bklyn \u00b7 Gutter', 'Realms restored on lane five': 'Realms back', 'Daily lane \u00b7 last card': 'Daily card', 'Time in the alley': 'Time here' };
function clipRows() { return settingsRows(MENU.hooks.opts()).filter(r => !r.head && r.tab === MENU.tab); }

/* draw what changed (one station's surfaces, or all of them), and the list a screen reader reads */
function refresh(only) {
  if (!PROPS.door) return;
  const at = MENU.at, foc = MENU.keys ? MENU.focus : null, press = MENU.press, all = !only, L = MENU.labels;
  if (all || only === 'street') {
    /* the doors and the posters */
    const m = state.match, D = PROPS.door.surf;
    D.st.sub = m ? ['YOUR GAME', 'LANE ' + (m.lane + 1) + ' · FR ' + Math.min(10, (Game.from(m.game).frameIdx || 0) + 1)] : state.games > 0 ? ['BEST ' + (state.best || 0), 'LANES OPEN'] : ['COME IN', 'WE’RE OPEN'];
    D.st.build = BUILD; D.st.focus = at === 'street' && foc === 'play'; D.st.press = press === 'play'; D.st.ph = MENU.ph; D.redraw();
    for (const S of PROPS.sides) { S.st.focus = at === 'street' && foc === S.st.kind; S.st.press = press === S.st.kind; S.st.ph = MENU.ph; S.redraw(); }
    /* the readerboard never changes, but it was drawn before its face came in: again on a whole refresh (the fonts' arrival) */
    if (all && PROPS.reader) PROPS.reader.redraw();
    L.play = m ? 'Play: keep bowling or pick a game' : 'Play'; L.shop = 'Pro shop'; L.options = 'Options';
  }
  if (all || only === 'play') {
    /* the console */
    const C = PROPS.cons, mus = MENU.page === 'museum';
    C.crt.st.header = mus ? ['THE MUSEUM · LANE 5', Math.min(4, state.realms || 0) + ' OF 4'] : ['LANES 3 · 4', 'SESSION ' + pad2((state.games || 0) + 1)];
    C.crt.st.page = mus ? 'museum' : 'bowl'; C.crt.st.rows = mus ? [] : crtRows(); C.crt.st.museum = mus ? museumData() : null;
    C.crt.st.focus = at === 'play' ? foc : null; C.crt.st.press = press; C.crt.st.blink = MENU.blink; C.crt.st.noise = MENU.crt > 0 ? 1 : 0; C.crt.redraw();
    const n = Math.max(1, Math.min(4, state.players || 1));
    C.strip.st.buttons = [{ id: 'out', label: mus ? '◂ BACK' : '◂ OUT', col: '#7A2430' }, { id: 'bowlers', label: n === 1 ? '1 BOWLER' : n + ' BOWLERS', col: '#6B6A2A' }, { id: 'walk', label: 'WALK AROUND', col: '#B4512A' }];
    C.strip.st.focus = at === 'play' ? foc : null; C.strip.st.press = press; C.strip.redraw();
    if (mus) { const M = C.crt.st.museum; for (let i = 0; i < 4; i++) L['realm' + i] = 'Realm ' + (i + 1) + ': ' + REALMS[i].title; L[M.act] = M.label.replace('▶ ', ''); }
    else for (const r of C.crt.st.rows) L[r.id] = r.title.replace('▸', '').trim() + ', ' + r.sub.toLowerCase();
    L.out = mus ? 'Back' : 'Out to the street'; L.bowlers = 'Bowlers: ' + n; L.walk = 'Walk around the alley';
  }
  if (all || only === 'shop') {
    /* the shop: each tag says what its ball costs, the lamp over the one in your hands is lit, the locked ones are dark */
    for (const c of PROPS.shop.cells) {
      const T = c.tag; T.st.focus = at === 'shop' && foc === T.st.id; T.st.press = press === T.st.id;
      if (c.ball) {
        const b = c.ball, s = tagStatus(b); T.st.name = b.short || b.name.toUpperCase(); T.st.stats = b.stats; T.st.status = s; T.st.seed = b.id.length * 7;
        c.mesh.material.color.setHex(unlocked(b) ? 0xffffff : 0x3a3a3a);
        L[T.st.id] = b.name + ': ' + s.text.toLowerCase();
      } else T.st.note = 'YOUR TICKETS: ' + (state.tickets || 0);
      T.redraw();
    }
    if (all && PROPS.shop.sign) PROPS.shop.sign.redraw();          /* its sign is lettered once, as the tags are not: again when the faces arrive */
    shopLamp(curBall().id);
    if (MENU.stubs !== (state.tickets || 0)) { MENU.stubs = state.tickets || 0; shopStubs(MENU.stubs); }
  }
  if (all || only === 'options') {
    /* the clipboard: the rows are the menu's own (ui.js), this tab's */
    const K = PROPS.clip.surf, rows = clipRows();
    K.st.tabs = TABS; K.st.tab = MENU.tab; K.st.title = TAB_TITLE[MENU.tab];
    K.st.rows = rows.map((r, i) => ({ id: 'row:' + i, label: (CLIP_LABEL[r.label] || r.label).toUpperCase(), val: String(r.val).replace(' \u25b8', '').replace('Fixed angles', 'Fixed'), on: r.on === true || r.on === false ? r.on : null, act: !!r.click }));
    K.st.foot = MENU.tab === 'you' ? [{ id: 'back', label: '◂ THE DOOR' }, { id: 'reset', label: armedNow('reset') ? 'SURE? TAP AGAIN' : 'START OVER', side: 'right', warn: true }] : [{ id: 'back', label: '◂ BACK TO THE DOOR' }];
    K.st.focus = at === 'options' ? foc : null; K.st.press = press; K.redraw();
    for (const t of TABS) L['tab:' + t.id] = t.label.toLowerCase() + ' settings';
    rows.forEach((r, i) => { if (r.click) L['row:' + i] = r.label + ': ' + r.val; }); L.reset = 'Start over';
  }
  L.back = 'Back to the door';
  mirror();
}
/* the same buttons, as buttons, for a screen reader (out of sight; arrows and Enter drive the ones on screen) */
function mirror() {
  const nav = $('menu3d'); if (!nav) return;
  const ids = MENU.on && MENU.at ? regionsHere().map(r => r.id) : [];
  const key = MENU.at + '|' + ids.map(id => id + '=' + MENU.labels[id]).join(';');
  if (nav.dataset.key === key) return; nav.dataset.key = key;
  nav.innerHTML = '';
  for (const id of ids) { if (!MENU.labels[id]) continue; const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = MENU.labels[id]; b.addEventListener('click', () => { MENU.idle = 0; act(id); }); nav.appendChild(b); }
}

/* ---------- where the buttons are ---------- */
const STATION_SURFS = {
  street: () => [PROPS.door.surf].concat(PROPS.sides),
  play: () => [PROPS.cons.crt, PROPS.cons.strip],
  shop: () => PROPS.shop.cells.map(c => c.tag),
  options: () => [PROPS.clip.surf],
};
function hitMeshes() {
  const at = MENU.at; if (!at) return [];
  const list = []; for (const S of STATION_SURFS[at]()) list.push(...S.meshes);
  if (at === 'shop') for (const c of PROPS.shop.cells) if (c.mesh) list.push(c.mesh);
  return list;
}
const tmpV = V(0, 0, 0);
/* a region's centre in the world: its uv on whichever mesh shows that part of the canvas */
function regionWorld(S, r, out) {
  const u = (r.x + r.w / 2) / S.W, v = 1 - (r.y + r.h / 2) / S.H;
  let m = S.meshes[0];
  for (const mm of S.meshes) { const u0 = mm.userData.u0 || 0, du = mm.userData.du || 1; if (u >= u0 && u <= u0 + du) { m = mm; break; } }
  const u0 = m.userData.u0 || 0, du = m.userData.du || 1, ul = clamp((u - u0) / du, 0, 1), p = m.geometry.parameters;
  out.set((ul - 0.5) * p.width, (v - 0.5) * p.height, 0); m.updateMatrixWorld(true); return m.localToWorld(out);
}
function toScreen(w) { const p = w.clone().project(cam), r = canvas.getBoundingClientRect(); return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height, z: p.z }; }
function regionsHere() {
  const at = MENU.at; if (!at) return [];
  const out = [];
  for (const S of STATION_SURFS[at]()) for (const r of S.regions) { const s = toScreen(regionWorld(S, r, tmpV)); if (s.z < 1) out.push({ id: r.id, S, r, x: s.x, y: s.y }); }
  return out;
}
const RC = new THREE.Raycaster(), NDC = new THREE.Vector2();
/* the button under a point of the screen (a ray into the surfaces here; a near miss takes the nearest within 30 px) */
function hitAt(cx, cy) {
  const rect = canvas.getBoundingClientRect();
  NDC.set((cx - rect.left) / rect.width * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  cam.updateMatrixWorld(); RC.setFromCamera(NDC, cam);
  const meshes = hitMeshes(); for (const m of meshes) m.updateMatrixWorld(true);
  for (const h of RC.intersectObjects(meshes, false)) {
    const m = h.object;
    if (m.userData.hit) return m.userData.hit;
    const S = m.userData.surf; if (!S || !h.uv) continue;
    const r = S.at(h.uv.x * S.W, (1 - h.uv.y) * S.H, S.W * 0.03);
    if (r) return r.id;
  }
  let best = null, bd = 30;
  for (const r of regionsHere()) { const d = Math.hypot(r.x - cx, r.y - cy); if (d < bd) { bd = d; best = r.id; } }
  return best;
}
/* keys and pads: to the nearest button that way on the screen */
function moveFocus(dx, dy) {
  const list = regionsHere(); if (!list.length) return;
  const cur = list.find(r => r.id === MENU.focus);
  if (!cur) { setFocus(defFocus(MENU.at) || list[0].id); return; }
  let best = null, bs = 1e9;
  for (const r of list) {
    if (r.id === cur.id) continue;
    const vx = r.x - cur.x, vy = r.y - cur.y, d = Math.hypot(vx, vy); if (d < 2) continue;
    const dot = (vx * dx + vy * dy) / d; if (dot < 0.42) continue;
    const s = d * (2.2 - dot * 1.2); if (s < bs) { bs = s; best = r; }
  }
  if (best) setFocus(best.id);
}
function setFocus(id) { if (id === MENU.focus && MENU.keys) return; MENU.focus = id; MENU.keys = true; AU.tick(20); refresh(MENU.at); }
function setCursor(on) { $('stage').classList.toggle('hot', !!on); }

/* ---------- input ---------- */
function startSound() { AU.start(); BEAT.start(); MUSIC.start(); AU.setMusic(state.music); }
function press(id) {
  if (!id || MENU.fly || MENU.pending || MENU.curtainT > 0) return;
  MENU.press = id; MENU.pending = id; MENU.pressT = 0.11; MENU.idle = 0;
  AU.select(); FX.buzz(8); refresh(MENU.at);
}
const handlers = {
  down(e) {
    startSound(); MENU.idle = 0;
    MENU.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    if (e.pointerType !== 'mouse' && MENU.keys) { MENU.keys = false; refresh(); }
    if (MENU.fly) MENU.fly.speed = 3.2;                     /* a tap mid-flight hurries it along */
  },
  move(e) {
    if (e.pointerType !== 'mouse' || MENU.fly || !MENU.at) return;
    const id = hitAt(e.clientX, e.clientY);
    if (id !== MENU.hover) { MENU.hover = id; setCursor(!!id); if (id && id !== MENU.focus) { MENU.focus = id; MENU.keys = true; refresh(); } }
  },
  up(e, cancel) {
    const p = MENU.ptr; MENU.ptr = null;
    if (!p || cancel || p.id !== e.pointerId || MENU.fly || !MENU.at) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 16 || performance.now() - p.t > 800) return;
    const id = hitAt(e.clientX, e.clientY);
    if (id) press(id);
  },
};
/* B and A (or Enter, E, Space, a pad's A) press what has the focus; a pad's B, Esc or Backspace goes back */
export function menuSelect() {
  if (!MENU.on) return; startSound(); MENU.idle = 0;
  if (MENU.fly) { MENU.fly.speed = 3.2; return; }
  if (!MENU.keys || !MENU.focus) { MENU.keys = true; MENU.focus = MENU.focus || defFocus(MENU.at); refresh(); return; }
  press(MENU.focus);
}
export function menuBack() {
  if (!MENU.on || MENU.fly || !MENU.at) return; MENU.idle = 0;
  if (MENU.at === 'play' && MENU.page === 'museum') { page('bowl'); return; }
  if (MENU.at !== 'street') { AU.pop(); go('street'); }
}
export function menuKey(k) {
  if (!MENU.on) return false; startSound(); MENU.idle = 0;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) { if (!MENU.fly) moveFocus(dirs[k][0], dirs[k][1]); return true; }
  if (k === 'tab') { const list = regionsHere(); if (list.length) { const i = list.findIndex(r => r.id === MENU.focus); setFocus(list[(i + 1) % list.length].id); } return true; }
  if (k === 'backspace') { menuBack(); return true; }
  return false;
}
function padTick(raw) {
  const x = PADS.mx, z = PADS.mz, dir = Math.abs(x) > 0.5 ? (x > 0 ? 'r' : 'l') : Math.abs(z) > 0.5 ? (z > 0 ? 'd' : 'u') : '';
  if (!dir) { MENU.padDir = ''; return; }
  MENU.padT -= raw;
  if (dir !== MENU.padDir || MENU.padT <= 0) { MENU.padT = dir === MENU.padDir ? 0.16 : 0.38; MENU.padDir = dir; if (!MENU.fly) moveFocus(dir === 'r' ? 1 : dir === 'l' ? -1 : 0, dir === 'd' ? 1 : dir === 'u' ? -1 : 0); }
}

/* ---------- him, while the menu is up: at the ball return with a ball, looking up at the console when it is down ---------- */
const hand = V(0, 0, 0), hand2 = V(0, 0, 0);
function heTick(dt, t) {
  const r = P.rig, W = MENU.walk;
  if (W) {
    if (W.delay > 0) { W.delay -= dt; rigIdle(r, t); }
    else {
      W.t += dt; const k = Math.min(1, W.t / W.dur), e = k * k * (3 - 2 * k), x = lerp(W.x0, W.x1, e), z = lerp(W.z0, W.z1, e);
      const sp = Math.hypot(x - P.x, z - P.z) / Math.max(1e-3, dt), far = Math.hypot(W.x1 - W.x0, W.z1 - W.z0) > 1.6;
      /* a step or two: he shuffles onto his mark facing the pins; across the room: he walks it, and turns to the lane at the end */
      const want = far && k < 0.8 ? Math.atan2(W.x1 - W.x0, W.z1 - W.z0) : 0;
      let d = want - P.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; P.yaw += d * Math.min(1, dt * 9);
      if (sp > 0.05) rigWalk(r, dt, Math.min(4.6, sp), 4.6); else rigIdle(r, t);
      P.x = x; P.z = z;
    }
  } else rigIdle(r, t);
  rigHold(r);
  r.neck.rotation.x = -0.22 * MENU.cons;
  r.root.position.set(P.x, 0, P.z); r.root.rotation.y = P.yaw;
  playerShadow(P.x, P.z);
  if (PROPS.ball) { r.root.updateMatrixWorld(true); jrSync(r); r.handR.getWorldPosition(hand); r.handL.getWorldPosition(hand2); hand.lerp(hand2, 0.5); PROPS.ball.position.copy(hand); PROPS.ball.visible = true; }
  /* he dithers away when the lens is on top of him */
  if (P.fadeU) { const near = cam.position.distanceTo(hand.set(P.x, 1.2, P.z)); P.fadeU.value = clamp((near - 0.75) / 1.1, 0.15, 1); }
}

/* ---------- the console, the doors, the shop's balls ---------- */
function consTick(raw) {
  const C = PROPS.cons; if (!C) return;
  const want = MENU.consWant, before = MENU.cons;
  if (FX.calm) MENU.cons = want; else MENU.cons += clamp(want - MENU.cons, -raw / 0.75, raw / 1.1);
  const k = MENU.cons, moving = MENU.cons !== before;
  /* down on a motor: it eases out of the hatch, runs a few centimetres past and settles back; up, straight */
  const e = want > 0.5 ? (k < 0.82 ? 1.045 * ease(k / 0.82) : 1.045 - 0.045 * ease((k - 0.82) / 0.18)) : k * k * (3 - 2 * k);
  C.group.position.y = lerp(CONS_AT.up, CONS_AT.down, e);
  C.group.visible = k > 0.001 || want > 0;
  if (moving && !C.moving) { C.moving = true; AU.machine(want > 0.5 ? 1.0 : 0.8); }
  if (!moving && C.moving) { C.moving = false; if (want > 0.5) { AU.clunk(); C.on = 0; } else if (MENU.afterCons) { const f = MENU.afterCons; MENU.afterCons = null; f(); } }
  /* the CRT warms up once it is down: a line that opens into the picture, a flash, then the glow */
  if (want > 0.5 && k >= 1) C.on = Math.min(1, (C.on || 0) + raw / 0.32); else C.on = Math.max(0, (C.on || 0) - raw / 0.18);
  const on = C.on, s = C.screen;
  s.scale.y = on < 0.35 ? Math.max(0.02, on / 0.35 * 0.06) : 0.06 + (on - 0.35) / 0.65 * 0.94;
  s.material.emissiveIntensity = on <= 0 ? 0 : 1 + 1.6 * (1 - on);
  if (on > 0 && !C.hum) { C.hum = true; AU.blip(15700, 0.4, 'sine', 0.012, 1.0); AU.hit(5200, 0.06, 0.03, 'highpass', 1, 1.4); }
  if (on <= 0) C.hum = false;
}
/* the doors: open from the moment a flight sets off for them, shut again once the lens is well past */
function doorTick(raw) {
  const f = MENU.fly, z = MENU.pos.z;
  MENU.doorWant = f && f.door ? (f.door > 0 ? (z < Z0 + 3.2 ? 1 : 0) : (z > Z0 - 4.6 ? 1 : 0)) : 0;
  const before = MENU.door;
  MENU.door += clamp(MENU.doorWant - MENU.door, -raw / 0.7, raw / 0.42);
  if (FX.calm) MENU.door = MENU.doorWant;
  if (MENU.door > 0 && before === 0) { AU.bell(); AU.blip(180, 0.5, 'sawtooth', 0.012, 1.4); }
  if (MENU.door !== before) doorsOpen(MENU.door);
}
function shopTick(raw) {
  for (const c of PROPS.shop.cells) {
    if (!c.mesh) continue;
    const a = ANIM['ball:' + c.ball.id], base = c.mesh.userData.restY;
    c.mesh.rotation.y += raw * (c.ball.id === curBall().id ? 0.9 : 0.15);
    if (!a) { c.mesh.position.y = base; c.mesh.position.x = c.x; continue; }
    a.t += raw;
    if (a.k === 'hop') { const k = Math.min(1, a.t / 0.55); c.mesh.position.y = base + Math.sin(k * Math.PI) * 0.07; if (k >= 1) delete ANIM['ball:' + c.ball.id]; }      /* a smaller hop since v0.2.57: the shelf over it is closer */
    else { const k = Math.min(1, a.t / 0.4); c.mesh.position.x = c.x + Math.sin(k * 40) * 0.012 * (1 - k); if (k >= 1) delete ANIM['ball:' + c.ball.id]; }
  }
}

/* ---------- open, tick, close ---------- */
export function menuInit(hooks) {
  MENU.hooks = hooks;
  buildMenuBall(scene);
  window.addEventListener('resize', () => { if (MENU.on && MENU.at && !MENU.fly) { const p = POSE[MENU.at](); MENU.pos.copy(p.pos); MENU.look.copy(p.look); MENU.fov = p.fov; } });
  /* the signs are drawn in the page's faces, which only download once something asks for them (canvas text does not):
     ask, and draw them again when they are in (until then they are in the fallback, Arial Narrow and the like) */
  try {
    if (document.fonts) {
      const want = ['800 24px "Barlow Condensed"', '700 24px "Barlow Condensed"', '700 24px Caveat'];
      Promise.all(want.map(f => document.fonts.load(f).catch(() => null))).then(() => refresh(), () => {});
      document.fonts.addEventListener('loadingdone', () => refresh());
    }
  } catch (e) {}
}
/* o.intro: the first shot of the evening, the lens craning down from the roofline; o.cut: through black (from a game) */
export function menuOpen(o) {
  o = o || {};
  MENU.on = true; MENU.at = null; MENU.fly = null; MENU.page = 'bowl'; MENU.armed = null; MENU.walk = null; MENU.idle = 0; MENU.hinted = false;
  MENU.press = MENU.pending = null; MENU.curtainFn = null; MENU.curtainT = 0; MENU.afterCons = null; MENU.roll = 0; MENU.yawLast = null;
  MENU.consWant = 0; MENU.cons = 0; MENU.door = 0; doorsOpen(0); if (PROPS.cons) { PROPS.cons.on = 0; PROPS.cons.group.visible = false; PROPS.cons.group.position.y = CONS_AT.up; }
  MENU.keys = INPUT.mode !== 'touch'; MENU.focus = 'play';
  INPUT.menu = handlers; $('stage').classList.add('menu'); UI.hud(false); UI.hint(''); UI.hint2('');
  const stand = () => { placePlayer(SPOT.x, SPOT.z, 0); P.lock = true; P.yaw = 0; if (PROPS.ball) { dressBall(PROPS.ball, curBall()); PROPS.ball.visible = true; } };
  const shot = () => { const p = POSE.street(); MENU.pos.copy(p.pos); MENU.look.copy(p.look); MENU.fov = p.fov; };
  const land = () => { shot(); MENU.at = 'street'; MENU.focus = 'play'; refresh(); };
  if (o.cut) {
    /* the fade to black is over the picture that is up (the alley's camera), not the menu's last shot */
    MENU.pos.copy(cam.position); cam.getWorldDirection(MENU.look); MENU.look.add(cam.position); MENU.fov = cam.fov; P.lock = true;
    curtain(() => { stand(); land(); });
  } else {
    stand();
    if (o.intro && !FX.calm) {
      const S = POSE.street();
      MENU.pos.set(3.2, 9.6, Z0 - 7.5); MENU.look.set(2.2, 6.4, Z0 + 1); MENU.fov = S.fov + 6;
      flyTo([{ pos: MENU.pos.clone(), look: MENU.look.clone(), fov: MENU.fov }, { pos: V(1.6, 5.2, Z0 - 9.0), look: V(0.6, 3.6, Z0), fov: S.fov + 3 }, S], 2.6, land, 'street');
    } else land();
  }
  refresh(); applyLens();
}
export function menuClose() {
  if (!MENU.on) return;
  MENU.on = false; MENU.at = null; MENU.fly = null; MENU.walk = null; MENU.press = MENU.pending = null; MENU.afterCons = null;
  if (MENU.curtainFn) { MENU.curtainFn = null; MENU.curtainT = 0; $('curtain').classList.remove('on'); }
  INPUT.menu = null; $('stage').classList.remove('menu'); setCursor(false);
  MENU.consWant = 0; MENU.cons = 0; if (PROPS.cons) { PROPS.cons.group.position.y = CONS_AT.up; PROPS.cons.group.visible = false; PROPS.cons.on = 0; }
  MENU.door = 0; doorsOpen(0);
  if (PROPS.ball) PROPS.ball.visible = false;
  if (P.fadeU) P.fadeU.value = 1;
  BEAT.tone(2600);
  mirror();
}
/* a curtain's cut, a flight's end, the console going up and a press can each hand the evening over (a lane, a walk):
   the tick stops there, or what is left of it would put the menu's ball back in his hands and the menu's lens back on */
export function menuTick(raw, t) {
  if (!MENU.on) return;
  if (MENU.curtainT > 0) { MENU.curtainT -= raw; if (MENU.curtainT <= 0 && MENU.curtainFn) { const f = MENU.curtainFn; MENU.curtainFn = null; f(); if (!MENU.on) return; } }
  flyTick(raw); if (!MENU.on) return;
  bankTick(raw); doorTick(raw); consTick(raw); if (!MENU.on) return;
  shopTick(raw); heTick(raw, t); padTick(raw);
  applyLens();
  if (MENU.armed) { MENU.armed.t -= raw; if (MENU.armed.t <= 0) { MENU.armed = null; refresh(); } }
  if (MENU.pending) { MENU.pressT -= raw; if (MENU.pressT <= 0) { const id = MENU.pending; MENU.pending = null; MENU.press = null; refresh(); act(id); if (!MENU.on) return; } }
  /* the channel changing on the CRT; the cursor blinking; the focus ring's bulbs chasing */
  if (MENU.crt > 0) { MENU.crt -= raw; refresh('play'); }
  MENU.blinkT += raw; if (MENU.blinkT > 0.45) { MENU.blinkT = 0; MENU.blink = !MENU.blink; if (MENU.at === 'play') refresh('play'); }
  if (MENU.keys && MENU.focus && MENU.at === 'street') { const was = (MENU.ph / 4) | 0; MENU.ph += raw * 26; if (((MENU.ph / 4) | 0) !== was) refresh('street'); }
  /* the beat through the door: muffled on the sidewalk, open once it is open or you are in */
  const inside = MENU.pos.z > Z0 + 0.2, k = inside ? 1 : MENU.door;
  BEAT.tone(lerp(650, 2600, k));
  /* nothing tapped for a while on the sidewalk the first time: say what the signs are, once */
  MENU.idle += raw;
  if (!MENU.hinted && MENU.at === 'street' && MENU.idle > 7 && !MENU.fly) { MENU.hinted = true; UI.say(INPUT.mode === 'touch' ? 'Tap the doors to bowl. The posters either side are the pro shop and the options.' : INPUT.mode === 'pad' ? 'Left and right pick a sign; ' + INPUT.names().a + ' goes in.' : 'Arrows pick a sign; Enter goes in.', 4.2); }
}
/* is the room seen (the lens in it, or the doors open)? is the street? (what hub.js and street.js draw) */
export function menuInside() { return MENU.pos.z > Z0 - 0.6 || MENU.door > 0.02; }
export function menuOutside() { return MENU.pos.z < Z0 + 2.5; }
export function menuMuffle() { return MENU.pos.z > Z0 + 0.2 ? 20000 : lerp(900, 20000, MENU.door); }
/* what is written on the signs, again (a ball taken at the counter, a setting changed from the menu sheet) */
export function menuRefresh(scope) { refresh(scope); }
/* for tests: where a button is on the screen, the lens's station, a straight go */
export const MENU_TEST = { where: (id) => { const r = regionsHere().find(x => x.id === id); return r ? { x: Math.round(r.x), y: Math.round(r.y) } : null; }, go, act, refresh, POSE };
