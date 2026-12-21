/* ---------- the A train ----------
   The alley is at Broadway Junction; from Place of Sands you get there the way anyone does, on the A from Far
   Rockaway. The ride is the transition both ways, the loading screen, and the reason it is night when you arrive.
   Three references, one layer each: The Warriors is the spine (the lit route on the map, the night, the arrival);
   the Cowboy Bebop film's opening is the inside of every shot (a slow pan across people doing small things); Edgar
   Wright is the joins (every cut on a sound, the cuts on the beat, one comic beat a ride, the way back faster).

   A ride is a list of shots. Each shot has a set (a diorama from sets.js, parked out past the towers), a camera move,
   a light, and the sounds it cuts on. Catching the train is a real timing beat: the doors closing are the swing bar,
   the last stretch before they meet is the green. Perfect gets the window seat, Good or Early the pole, Late the gag
   (the doors on his face, the empty platform, NEXT TRAIN 12 MIN) and the next train, standing. No fail; a worse seat.
   Loaded on its own, the game opens on the last two stops (the tunnel and the Junction); from Place of Sands
   (?from=pos) the whole ride plays, and the subway stair on the street is the ride home. */
import * as THREE from 'three';
import { scene, cam, hemi, sun, amb, PAL, INKS, UNIT, floorize, toonMat, inkChild } from '../core/render.js';
import { AU, BEAT } from '../core/audio.js';
import { FX } from '../core/fx.js';
import { INPUT } from '../core/input.js';
import { state, save } from '../core/state.js';
import { UI, BUB } from '../core/ui.js';
import { P, placePlayer, angleTo } from '../world/player.js';
import { rigWalk, rigIdle, rigFace } from '../world/rig.js';
import { ROOM } from '../world/hub.js';
import * as STREETMOD from '../world/street.js';
const STREET = STREETMOD.STREET, streetTrainBy = STREETMOD.streetTrainBy;       /* the el's train (street.js), when it is there */
import { buildJunction, buildMott, buildCar, buildStrip, buildSky, buildWater, buildJet, train, posTrain, doorsSet } from './sets.js';
import { figure, heroLook, figuresTick, walkTo, figurePose, look, PROPS, FIGS, figuresClear } from './people.js';
import { castReady, castLoad, castDrop, ALLEY_BODIES, RIDE_BODIES, CASTS } from '../world/cast.js';
import { jrWear } from '../world/jr.js';
import { subwayShot } from '../street/cams.js';
import { LINK } from './link.js';

const $ = (id) => document.getElementById(id);
const FONT = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
const Z0 = ROOM.z0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a, b, k) => a + (b - a) * k;
/* the subway's stair on the live street (street/subway.js makes it): its mouth, its foot, the line of its nosings
   and the way down it from where he stands. Without a street, the old stair's numbers and a straight line */
function stairOf() {
  const st = STREET.stair || { mouth: [-25.1, Z0 - 6.65], bottom: [-29, -2.4, Z0 - 6.65] }, m = st.mouth, b = st.bottom;
  return { m, b, yAt: st.yAt || ((x) => lerp(b[1], 0, clamp((x - b[0]) / (m[0] - b[0]), 0, 1))), way: st.way || ((x, z) => [[x, z], [b[0], b[2]]]) };
}
/* a walk between corners ([x, z] each): how long it is, and where he is and which way he faces u of the way along */
function wayLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function wayAt(pts, u, out) {
  let s = clamp(u, 0, 1) * wayLen(pts);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= d || i === pts.length - 1) { const t = d > 1e-6 ? Math.min(1, s / d) : 1; out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t); if (d > 0.05) out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }
    s -= d;
  }
  return out;
}
const WAY = { x: 0, z: 0, yaw: 0 };
/* the two shots on the stair are seen from the subway's postcard (street/cams.js), where the street's own lens was
   when he walked in: from up on the alley's side, looking down the steps. Without a street, the old low lens */
function stairLens(up) {
  if (!STREET.stair) { camPos.set(-22.6, 1.2, Z0 - 3.4); camLook.set(P.x, P.y + 1.15 + up, P.z); camFov = 46; return; }
  P.yVis = P.y; const s = subwayShot(true); camPos.set(s.pos[0], s.pos[1], s.pos[2]); camLook.set(s.look[0], s.look[1] + up, s.look[2]); camFov = 46;
}
/* the sets are parked out past the towers, each in its own slot */
const SLOT = { mott: [400, 0, 0], junction: [400, 0, 160], car: [600, 0, 0] };

export const RIDE = {
  on: false, mode: null, t: 0, shots: [], i: 0, st: 0, vant: 'window', ready: true, wantEnd: false, onEnd: null,
  built: false, sets: null, hero: null, result: null, beat: null, rail: 0, railP: 0.55, railT: 0, waitFn: null, cutWait: 0, homeward: false,
  strip: null, stripV: 0, stripX: 0, mapOn: false, mapLit: 0, mapBase: 0, mapN: 0, mapNext: 0,
  el: null, cv: null, cx: null, card: null, doorsEl: null, hint: null, fade: null,
};
const R = RIDE;
let base = null;                                             /* the street's light and fog, put back at the end */

/* ---------- the overlay: a fade, the map, the station card, the doors bar, the skip hint, a big word ---------- */
export function rideInit(stage) {
  const css = document.createElement('style');
  css.textContent = '#ride{position:absolute;inset:0;z-index:11;pointer-events:none;touch-action:none;-webkit-touch-callout:none;}#ride.on{pointer-events:auto;}'
    + '#ride .rfade{position:absolute;inset:0;background:#06090F;opacity:0;transition:opacity .28s linear;pointer-events:none;}#ride .rfade.on{opacity:1;}#ride .rfade.snap{transition:none;}'
    + '#rideMap{position:absolute;inset:0;width:100%;height:100%;display:none;}#rideMap.on{display:block;}'
    + '#rideCard{position:absolute;left:calc(16px + var(--left));bottom:calc(var(--bot) + 11vh + 14px);display:flex;align-items:center;gap:10px;background:#0A0D12;color:#F2E6CF;padding:7px 12px 7px 8px;border-radius:4px;font:800 18px/1 ' + FONT + ';letter-spacing:.08em;text-transform:uppercase;opacity:0;transform:translateX(-12px);transition:opacity .18s,transform .18s;white-space:nowrap;max-width:min(360px,calc(100vw - 32px - var(--left) - var(--right)));box-sizing:border-box;overflow:hidden;}'
    + '#rideCard.on{opacity:1;transform:none;}#rideCard i{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#0039A6;color:#fff;font:900 17px/1 ' + FONT + ';font-style:normal;flex:none;}#rideCard small{display:block;font:600 11px/1.25 ' + FONT + ';letter-spacing:.14em;color:#B9C4C9;margin-top:3px;text-transform:none;white-space:normal;}'
    + '#stage.calm #rideCard{bottom:calc(var(--bot) + 16px);}'
    + '#rideDoors{position:absolute;left:50%;bottom:calc(var(--bot) + 11vh + 22px);transform:translateX(-50%);width:min(80vw,340px);opacity:0;transition:opacity .15s;pointer-events:none;}#rideDoors.on{opacity:1;}#rideDoors.cut{transition:none;}#stage.calm #rideDoors{bottom:calc(var(--bot) + 30px);}'
    + '#rideDoors .call{display:flex;align-items:baseline;justify-content:center;gap:10px;margin-bottom:6px;text-shadow:0 2px 0 #000;white-space:nowrap;}#rideDoors .call b{font:800 26px/1 ' + FONT + ';letter-spacing:.08em;color:#F2E6CF;}#rideDoors .call span{font:700 13px/1 ' + FONT + ';letter-spacing:.1em;text-transform:uppercase;color:#E6D6B8;}'
    + '#rideDoors .bar{position:relative;height:22px;background:rgba(0,0,0,.62);border:2px solid rgba(242,230,207,.22);border-radius:11px;overflow:hidden;transition:box-shadow .12s,border-color .12s;}'
    + '#rideDoors .sweet{position:absolute;top:0;bottom:0;left:70%;width:16%;background:rgba(87,230,201,.32);border-left:2px solid #57E6C9;border-right:2px solid #57E6C9;display:grid;place-items:center;}#rideDoors .sweet i{font:800 10px/1 ' + FONT + ';letter-spacing:.12em;color:#57E6C9;font-style:normal;transition:opacity .12s;}'
    + '#rideDoors .tick{position:absolute;top:1px;bottom:1px;width:16px;margin-left:-8px;box-sizing:border-box;border-radius:4px;border:3px solid #F2E6CF;box-shadow:0 0 0 1.5px #0F1A2C,inset 0 0 0 1px rgba(20,12,24,.7);left:0;}'
    + '#rideDoors[data-call="now"] .bar{border-color:#57E6C9;box-shadow:0 0 14px rgba(87,230,201,.75);}#rideDoors[data-call="now"] .sweet{background:rgba(87,230,201,.78);}#rideDoors[data-call="now"] .sweet i{opacity:0;}'
    + '#rideDoors[data-call="now"] .call b,#rideDoors[data-res="perfect"] .call b{color:#57E6C9;}#rideDoors[data-call="late"] .call b,#rideDoors[data-res="late"] .call b{color:#FF7A1A;}'
    + '#rideHint{position:absolute;right:calc(16px + var(--right));bottom:calc(var(--bot) + 5.5vh - 6px);font:700 12px/1 ' + FONT + ';letter-spacing:.16em;text-transform:uppercase;color:#E6D6B8;opacity:0;transition:opacity .3s;text-shadow:0 1px 0 #000;}#rideHint.on{opacity:.75;}#ride.map #rideHint{color:#5A6670;text-shadow:none;}#stage.calm #rideHint{bottom:auto;top:calc(var(--top) + 16px);}';
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'ride'; el.hidden = true;
  el.innerHTML = '<canvas id="rideMap"></canvas><div id="rideCard"><i>A</i><div><span id="rideCardName"></span><small id="rideCardSub"></small></div></div>'
    + '<div id="rideDoors" data-call="hold"><div class="call"><b id="rdCall">DOORS</b><span id="rdTag"></span></div><div class="bar"><div class="sweet"><i>NOW</i></div><div class="tick" id="rdTick"></div></div></div>'
    + '<div id="rideHint"></div><div class="rfade" id="rideFade"></div>';
  stage.appendChild(el);
  R.el = el; R.cv = $('rideMap'); R.cx = R.cv.getContext('2d'); R.card = $('rideCard'); R.doorsEl = $('rideDoors'); R.hint = $('rideHint'); R.fade = $('rideFade');
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  el.addEventListener('pointerdown', (e) => { stop(e); ridePress(); });
  for (const ev of ['pointerup', 'pointermove', 'pointercancel', 'click', 'contextmenu']) el.addEventListener(ev, stop);
  /* keys and pads come through main.js (INPUT.onA and onB), so a key is one press, not two */
  window.addEventListener('resize', () => { if (R.on && R.mapOn) mapDraw(); });
}

/* ---------- the sets, built on the first ride ---------- */
function build() {
  if (R.built) return; R.built = true;
  const G = new THREE.Group(); G.name = 'ride'; scene.add(G); R.G = G;
  const S = R.sets = {};
  /* each set is built and merged at the origin (a merge bakes world matrices), then parked in its slot */
  S.mott = buildMott(); S.mott.train = posTrain(S.mott.group, { live: [1, 0] });     /* Place of Sands' own train, two cars to the bumper on its deck; his door, the JR car's middle one, is live */
  doorsSet(S.mott.train, 0); S.mott.group.position.set(...SLOT.mott); G.add(S.mott.group);
  for (const f of S.mott.floors) floorize(f);                                        /* (its texture read off the floor, where it is parked) */
  S.junction = buildJunction(); S.junction.train = train(S.junction.group, 0, 6.3, 3, { near: -1, night: true, dest: 'FAR ROCKAWAY' });
  doorsSet(S.junction.train, 0); S.junction.group.position.set(...SLOT.junction); G.add(S.junction.group);
  S.car = buildCar(); S.car.group.position.set(...SLOT.car); G.add(S.car.group);
  S.strips = {}; for (const k of ['peninsula', 'trestle', 'liberty', 'tunnel']) { const st = buildStrip(k, 48, STRIP_V[k]); st.group.visible = false; S.car.group.add(st.group); S.strips[k] = st; }
  S.water = buildWater(48); S.water.position.set(0, -3.2, 60); S.water.visible = false; S.car.group.add(S.water); floorize(S.water);     /* (the bay's glints read off the water's plane: the snap dragged them about) */
  S.jet = buildJet(S.car.group); S.jet.group.visible = false;
  S.sky = buildSky(); scene.add(S.sky);
  /* the bowler: his own rig for the ride (the player's stays parked on the street until the last shot) */
  R.hero = figure(G, { look: heroLook(), pose: 'stand', live: true, noCast: true }); jrWear(R.hero.rig);
  R.hero.rig.root.visible = false;
  /* the crew that gets on at Liberty Av: two in hi-vis, standing by the door, hidden until then */
  S.crew = [figure(S.car.group, { x: 4.9, z: 0.55, yaw: Math.PI + 0.5, look: look(30, { shirt: PAL.denim }), pose: 'strap', props: ['vest', 'hat'], live: true, act: 'shift' }),
    figure(S.car.group, { x: 6.4, z: -0.4, yaw: -0.4, look: look(31, { shirt: PAL.ox }), pose: 'lean', props: ['vest'], live: true, act: 'look' })];
  for (const f of S.crew) f.rig.root.visible = false;
  /* the rat on the Junction's platform, for the late rider */
  S.rat = new THREE.Group(); S.junction.group.add(S.rat);
  {     /* (a body, a head with its snout and ears, a tail: it was a dark box with a stick, and read as neither) */
    const fur = toonMat({ color: 0x4A423C }), pink = toonMat({ color: 0xC98A86 }), part = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); S.rat.add(o); return o; };
    inkChild(part(0.3, 0.13, 0.15, 0, 0.085, 0, fur), 1.08); inkChild(part(0.13, 0.1, 0.11, 0.19, 0.08, 0, fur), 1.1); part(0.06, 0.05, 0.06, 0.27, 0.065, 0, pink);
    for (const z of [-0.045, 0.045]) part(0.02, 0.05, 0.04, 0.16, 0.15, z, pink);
    S.rat.tail = part(0.34, 0.018, 0.018, -0.14, 0.06, 0, pink); S.rat.tail.geometry.translate(-0.17, 0, 0);     /* (it swings from its root) */
    for (const [x, z] of [[0.1, -0.06], [0.1, 0.06], [-0.1, -0.06], [-0.1, 0.06]]) part(0.03, 0.03, 0.03, x, 0.015, z, fur);
  }
  S.rat.visible = false;
  /* a build while any figure is still a box (its body not in yet): the next ride builds the sets again */
  R.boxes = FIGS.some((f) => f !== R.hero && !f.baked && !(f.rig.cast && f.rig.cast.built));
}
/* the sets out of the scene and forgotten (their people with them), so the next build makes them again, with bodies.
   Shared geometry (the unit boxes, the bodies', JR's) stays */
const CAST_KEYS = ALLEY_BODIES.concat(RIDE_BODIES);
function teardown() {
  for (const f of FIGS) castDrop(f.rig);
  figuresClear();
  const own = new Set(Object.values(UNIT));
  for (const root of [R.G, R.sets.sky]) {
    root.traverse((o) => { const k = INKS.indexOf(o); if (k >= 0) INKS.splice(k, 1); if (o.isMesh && !o.isSkinnedMesh && o.geometry && !own.has(o.geometry)) o.geometry.dispose(); });
    if (root.parent) root.parent.remove(root);
  }
  R.G = null; R.sets = null; R.hero = null; R.built = false; R.boxes = false;
}
/* every ride starts from the same sets: the trains at the platforms with their doors open, the gags' props hidden,
   the crew off the car, the hero calm (a skip can leave any of these where a shot had them) */
function resetSets() {
  const S = R.sets; if (!S) return;
  for (const p of [S.mott, S.junction]) { p.train.group.position.x = 0; doorsSet(p.train, 0); if (p.pigeon) p.pigeon.visible = false; if (p.board) p.board.visible = false; }
  S.rat.visible = false; for (const f of S.crew) f.rig.root.visible = false;
  S.jet.group.visible = false; S.water.visible = false;
  R.hero.walk = null; rigFace(R.hero.rig, 'calm'); R.hero.rig.neck.rotation.y = 0; R.hero.rig.root.visible = false;
}
const W = (slot, x, y, z) => new THREE.Vector3(SLOT[slot][0] + x, SLOT[slot][1] + y, SLOT[slot][2] + z);

/* ---------- light: a rig per time of day, lerped where a shot wants the sun to move ----------
   hemi [sky, ground, intensity] · sun [colour, intensity, direction] · amb [colour, intensity] · fog [colour, near, far]
   · sky [top, mid, horizon, sun direction x y z, sun size (0: none), sun colour, stars] */
const LIGHTS = {
  gold: { hemi: [0xFFE2B0, 0x8A6A4A, 0.75], sun: [0xFFD9A0, 1.25, -0.6, 0.55, -0.4], amb: [0x6A5A50, 0.35], fog: [0xEFC68A, 40, 170], sky: [0x4A8FC9, 0xB9D8E8, 0xF2C98A, -0.7, 0.24, -0.5, 3, 0xFFE0A0, 0] },
  shadows: { hemi: [0xFFD2A0, 0x7A5A4A, 0.7], sun: [0xFFC080, 1.2, -0.3, 0.32, 0.9], amb: [0x6A5A50, 0.32], fog: [0xE8B080, 40, 170], sky: [0x3A7FC0, 0xC8C8D8, 0xF2B070, 0.3, 0.16, 0.9, 3.5, 0xFFD080, 0] },
  sunset: { hemi: [0xFF9A5A, 0x3A2A4A, 0.6], sun: [0xFF8A3A, 1.15, 0.2, 0.14, 0.95], amb: [0x4A3A4A, 0.3], fog: [0xC8603A, 40, 190], sky: [0x3A3A6E, 0xC05A3A, 0xFFB347, 0.25, 0.14, 0.95, 4, 0xFF7A1A, 0] },
  sunsetLow: { hemi: [0xE07A4A, 0x2A1E3A, 0.5], sun: [0xFF6A2A, 1.0, 0.2, 0.06, 0.95], amb: [0x3A2A4A, 0.3], fog: [0x9A4A3A, 40, 190], sky: [0x2A2A5E, 0xA04A3A, 0xFF9A3A, 0.25, 0.05, 0.95, 4, 0xFF6A1A, 0.1] },
  dusk: { hemi: [0x2F7F8C, 0x2A1E2A, 0.55], sun: [0xA06A5A, 0.5, 0.3, 0.2, 0.9], amb: [0x2A3A58, 0.3], fog: [0x1F3550, 30, 130], sky: [0x0F1A3C, 0x1F6F7C, 0xC8603A, 0.3, 0.1, 0.95, 0, 0xFF7A1A, 0.35] },
  tunnel: { hemi: [0xBFD8E8, 0x4A4A4A, 0.85], sun: [0xE8F0FF, 0.35, 0.3, 1, 0.4], amb: [0x404850, 0.45], fog: [0x05070A, 6, 60], sky: [0x000000, 0x000000, 0x000000, 0, 1, 0, 0, 0, 0] },
  under: { hemi: [0xDFE8E0, 0x4A4A4A, 0.9], sun: [0xE8F0FF, 0.3, 0.2, 1, 0.3], amb: [0x3A4048, 0.45], fog: [0x0A0D12, 10, 70], sky: [0x000000, 0x000000, 0x050608, 0, 1, 0, 0, 0, 0] },
  nightEl: { hemi: [0x4FA3B2, 0x2A1E28, 0.45], sun: [0xB0A08A, 0.5, 0.2, 0.6, 0.8], amb: [0x2A3A58, 0.3], fog: [0x0B1626, 30, 120], sky: [0x070D1C, 0x14323B, 0x4A2A2A, 0, 0.1, 1, 0, 0, 0.9] },
  dawn: { hemi: [0xC06A7A, 0x2A2A4A, 0.5], sun: [0xFF9A6A, 0.8, 0.25, 0.03, 0.95], amb: [0x3A3A58, 0.3], fog: [0x9A5A6A, 40, 190], sky: [0x2A2A5E, 0xC04A6A, 0xFFC070, 0.25, 0.02, 0.95, 4, 0xFFA060, 0.3] },
  dawnUp: { hemi: [0xFFC8A0, 0x5A4A5A, 0.7], sun: [0xFFD0A0, 1.15, 0.25, 0.16, 0.95], amb: [0x5A4A50, 0.33], fog: [0xE8B090, 40, 190], sky: [0x4A7FC9, 0xE0B0A0, 0xFFE0A0, 0.25, 0.16, 0.95, 4, 0xFFD080, 0] },
  morning: { hemi: [0xCFE8FF, 0x8A7A6A, 0.85], sun: [0xFFF0D0, 1.3, 0.5, 0.6, 0.3], amb: [0x6A6A70, 0.36], fog: [0xD8E8F0, 40, 190], sky: [0x5AA0D8, 0xBFE0F0, 0xFFE0B0, 0.5, 0.5, 0.3, 2.5, 0xFFF0C0, 0] },
};
/* the round trip's weather: Place of Sands' sky, copied once from its page (index.html of Place of Sands 1.0: SKY, and
   updateDay's sun, hemisphere and haze), as a rig at any point of its day. Its three keys are lerped as it lerps them
   (by its day's halves, in its own 0-255 colours); its sun's height is its own, on the ride's bearing; the intensities
   are put on the ride's scale by eye (its sun x 1.35, its hemisphere x 2), so a set lit by it reads as Rockaway does */
const POS_SKY = [
  { top: 0x4C86B4, mid: 0x9CC2D2, hor: 0xD2E2E6, sun: 0xFFF6E2, int: 0.95, fog: 0xB8D2DC },
  { top: 0x446E9E, mid: 0xDEA56C, hor: 0xF2D2A2, sun: 0xFFD9A0, int: 0.9, fog: 0xE6C49C },
  { top: 0x232E4E, mid: 0xBC5A48, hor: 0xEC9866, sun: 0xFF9E62, int: 0.62, fog: 0xC07664 },
];
const lerpHex = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) { const x = (a >> s) & 255, y = (b >> s) & 255; o |= Math.round(x + (y - x) * t) << s; } return o; };
export function posRig(d) {
  d = Math.max(0, Math.min(1, d));
  const seg = d < 0.5 ? 0 : 1, f = d < 0.5 ? d / 0.5 : (d - 0.5) / 0.5, A = POS_SKY[seg], B = POS_SKY[seg + 1];
  const mid = lerpHex(A.mid, B.mid, f), sunC = lerpHex(A.sun, B.sun, f), int = A.int + (B.int - A.int) * f;
  const el = (1 - d) * 1.15 + 0.07, hx = -0.83, hz = -0.55, sx = hx * Math.cos(el), sy = Math.sin(el), sz = hz * Math.cos(el);
  return {
    hemi: [mid, lerpHex(0x8A7A6A, 0x3A2A3A, d), (0.42 - 0.16 * d) * 2],
    sun: [sunC, int * 1.35, sx, sy, sz],
    amb: [lerpHex(0x6A6A70, 0x4A3A4A, d), 0.34],
    fog: [lerpHex(A.fog, B.fog, f), 34 - 10 * d, 190 - 70 * d],
    sky: [lerpHex(A.top, B.top, f), mid, lerpHex(A.hor, B.hor, f), sx, sy, sz, 2.5 + 1.5 * d, sunC, 0],
  };
}
/* the ride's outdoor rigs by the hour they stand for (gold is the turnstile card's 4:31 pm), for a ride in that left
   Rockaway later in its day: a stop whose light is earlier than the day it left takes that day's light */
const RIG_HOUR = { gold: 16.5, shadows: 17.3, sunset: 18.5, sunsetLow: 19.0, dusk: 19.6, nightEl: 21 };
const MOTT_IN = ['turnstile', 'platform', 'doors', 'pullout', 'empty', 'board'];
/* the ride home goes on to Place of Sands (on its own, not hosted, its page in) */
const onward = () => R.mode === 'home' && !!R.outro && LINK.pos === 'ready';
const cA = new THREE.Color(), cB = new THREE.Color();
function applyLight(a, b, k, boost) {
  b = b || a; k = b === a ? 0 : sm(k);
  const mix = (ha, hb) => cA.setHex(ha).lerp(cB.setHex(hb), k);
  hemi.color.copy(mix(a.hemi[0], b.hemi[0])); hemi.groundColor.copy(mix(a.hemi[1], b.hemi[1])); hemi.intensity = lerp(a.hemi[2], b.hemi[2], k);
  sun.color.copy(mix(a.sun[0], b.sun[0])); sun.intensity = lerp(a.sun[1], b.sun[1], k); sun.position.set(lerp(a.sun[2], b.sun[2], k), lerp(a.sun[3], b.sun[3], k), lerp(a.sun[4], b.sun[4], k)).multiplyScalar(20);
  amb.color.copy(mix(a.amb[0], b.amb[0])); amb.intensity = lerp(a.amb[1], b.amb[1], k);
  if (boost) { cB.copy(hemi.color); hemi.color.setHex(0xE8E4DA).lerp(cB, 0.25); hemi.groundColor.setHex(0x7A7A74); hemi.intensity = Math.max(0.85, hemi.intensity + 0.3); amb.intensity += 0.15; }          /* inside the car its own lights are on: a warm white with a quarter of the hour's colour in it */
  if (scene.fog) { scene.fog.color.copy(mix(a.fog[0], b.fog[0])); scene.fog.near = lerp(a.fog[1], b.fog[1], k); scene.fog.far = lerp(a.fog[2], b.fog[2], k); }
  const u = R.sets.sky.material.uniforms, sa = a.sky, sb = b.sky;
  u.uTop.value.copy(mix(sa[0], sb[0])); u.uMid.value.copy(mix(sa[1], sb[1])); u.uHor.value.copy(mix(sa[2], sb[2]));
  u.uSun.value.set(lerp(sa[3], sb[3], k), lerp(sa[4], sb[4], k), lerp(sa[5], sb[5], k), lerp(sa[6], sb[6], k)); u.uSunCol.value.copy(mix(sa[7], sb[7])); u.uStars.value = lerp(sa[8], sb[8], k);
}
function saveBase() {
  if (base) return;
  base = { hemi: [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity], sun: [sun.color.getHex(), sun.intensity, sun.position.clone()], amb: [amb.color.getHex(), amb.intensity], fog: scene.fog ? [scene.fog.color.getHex(), scene.fog.near, scene.fog.far] : null };
}
function restoreBase() {
  if (!base) return;
  hemi.color.setHex(base.hemi[0]); hemi.groundColor.setHex(base.hemi[1]); hemi.intensity = base.hemi[2];
  sun.color.setHex(base.sun[0]); sun.intensity = base.sun[1]; sun.position.copy(base.sun[2]);
  amb.color.setHex(base.amb[0]); amb.intensity = base.amb[1];
  if (scene.fog && base.fog) { scene.fog.color.setHex(base.fog[0]); scene.fog.near = base.fog[1]; scene.fog.far = base.fog[2]; }
  base = null;
}

/* ---------- the camera: a shot gives where it is and what it looks at, in a set's own coordinates ---------- */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camFov = 50;
function lookAt(slot, p, l, fov) {
  camPos.set(SLOT[slot][0] + p[0], SLOT[slot][1] + p[1], SLOT[slot][2] + p[2]); camLook.set(SLOT[slot][0] + l[0], SLOT[slot][1] + l[1], SLOT[slot][2] + l[2]); camFov = fov || 50;
}
/* a glide from one framing to another over the shot (k 0..1); a push marked `hard` becomes a cut with Reduce motion */
function glide(slot, p0, l0, p1, l1, fov, k, hard) {
  if (FX.calm && hard) k = k < 0.5 ? 0 : 1; else k = sm(k);
  lookAt(slot, [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k), lerp(p0[2], p1[2], k)], [lerp(l0[0], l1[0], k), lerp(l0[1], l1[1], k), lerp(l0[2], l1[2], k)], fov);
}
/* a w by h thing at `at`, framed whole from along `dir`: as near as the screen's shape allows (a phone held upright
   stands further back), the letterbox's bars counted */
function fit(slot, at, dir, w, h, fov) {
  const f = (fovFor(fov) * Math.PI) / 360, asp = window.innerWidth / Math.max(1, window.innerHeight), pic = $('stage').classList.contains('boxed') ? 0.78 : 1;
  const d = Math.max(h / 2 / (Math.tan(f) * pic), w / 2 / (Math.tan(f) * asp)), L = Math.hypot(dir[0], dir[1], dir[2]);
  lookAt(slot, [at[0] + (dir[0] / L) * d, at[1] + (dir[1] / L) * d, at[2] + (dir[2] / L) * d], at, fov);
}
/* a narrow (portrait) screen gets a wider lens, so a shot framed for a landscape still has its subject in it */
function fovFor(f) { const a = window.innerWidth / Math.max(1, window.innerHeight); return f * (a < 0.8 ? 1.32 : a > 1.7 ? 0.94 : 1); }
function applyCam() {
  const fr = R.frameName && CAM[R.frameName];
  const r = R.rail > 0 && !FX.calm && !(fr && fr.out) ? R.rail * 0.012 : 0;         /* the car on its springs: a small sway while it runs (not for a lens outside it: the whole car crawled against the world) */
  /* (a slow bob, half what it was, and no rattle: the rattle's quick turns took the edges near the lens over a row and
     back between frames) */
  cam.position.copy(camPos); cam.position.y += Math.sin(R.t * 9.3) * r * 0.5; cam.position.x += Math.sin(R.t * 6.1) * r * 0.5;
  cam.lookAt(camLook); cam.rotation.z += Math.sin(R.t * 4.7) * r * 0.08;
  FX.applyCamera(fovFor(camFov));
  R.sets.sky.position.copy(cam.position);
}

/* ---------- sound ---------- */
const railOn = (v) => { R.rail = v; if (AU.rails) AU.rails(v); };

/* ---------- the station card, the map, the big words ---------- */
const STOPS = ['Far Rockaway–Mott Av', 'Beach 25 St', 'Beach 36 St', 'Beach 44 St', 'Beach 60 St', 'Beach 67 St', 'Beach 90 St', 'Broad Channel', 'Howard Beach–JFK Airport', 'Aqueduct Racetrack', 'Rockaway Blvd', '88 St', '80 St', 'Grant Av', 'Euclid Av', 'Broadway Junction'];
const BIG = { 0: 1, 7: 1, 8: 1, 14: 1, 15: 1 };
function card(name, sub) {
  if (!name) { R.card.classList.remove('on'); return; }
  $('rideCardName').textContent = name; $('rideCardSub').textContent = sub || ''; R.card.classList.add('on');
  clearTimeout(R.cardT); R.cardT = setTimeout(() => R.card.classList.remove('on'), 2200);
}
/* the map: the game's own insert, paper and ink, the A in its blue, the route lit a station at a time (from the far
   end on the way home). mapLit is how many stations are lit, counted from where the ride started */
function mapDraw() {
  const c = R.cv, x = R.cx, dpr = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#F2E6CF'; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(15,26,44,.06)'; for (let yy = 0; yy < h; yy += 24) x.fillRect(0, yy, w, 1); for (let xx = 0; xx < w; xx += 24) x.fillRect(xx, 0, 1, h);
  const port = h > w, m = Math.min(w, h), n = STOPS.length, pts = [];
  /* the route: from the bottom right (the end of the A) up and left to the Junction, with a bend at the bay */
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    let px, py;
    if (port) { px = w * 0.84 - w * 0.62 * (u < 0.45 ? u * 0.5 : 0.225 + (u - 0.45) * 1.4); py = h * 0.84 - h * 0.58 * u; }
    else { px = w * 0.9 - w * 0.78 * u; py = h * 0.78 - h * 0.48 * (u < 0.45 ? u * 0.45 : 0.2 + (u - 0.45) * 1.45); }
    pts.push([px, py]);
  }
  const dotR = (i) => (BIG[i] ? m * 0.016 : m * 0.011);
  const names = mapNames(x, pts, dotR, w, h, m, port);
  x.lineJoin = 'round'; x.lineCap = 'round';
  x.strokeStyle = '#B9C4C9'; x.lineWidth = m * 0.016; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
  const lit = R.mapLit, home = R.mode === 'home', on = (i) => (home ? i >= n - lit : i < lit), curI = home ? n - lit : lit - 1;
  x.strokeStyle = '#0039A6'; x.beginPath(); let first = true; for (let i = 0; i < n; i++) { if (!on(i)) { first = true; continue; } const p = pts[i]; if (first) { x.moveTo(p[0], p[1]); first = false; } else x.lineTo(p[0], p[1]); } x.stroke();
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i], big = BIG[i], cur = i === curI;
    x.beginPath(); x.arc(px, py, (big ? m * 0.016 : m * 0.011) + (cur ? m * 0.006 : 0), 0, 6.28); x.fillStyle = on(i) ? '#0039A6' : '#F2E6CF'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#0F1A2C'; x.stroke();
    if (cur) { x.beginPath(); x.arc(px, py, m * 0.034 + Math.sin(R.t * 8) * m * 0.004, 0, 6.28); x.strokeStyle = '#FF7A1A'; x.lineWidth = 3; x.stroke(); }
  }
  /* the names over the dots and the line, each where names.js put it */
  for (const L of names) { x.fillStyle = on(L.i) ? '#0F1A2C' : '#5A6670'; x.font = '800 ' + L.fs + 'px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(L.t, L.x, L.y); }
  /* the bullet and the legend, top left (the route's far end keeps clear of them) */
  const bx = w * 0.08, by = h * (port ? 0.09 : 0.14), r = m * 0.045;
  x.fillStyle = '#0039A6'; x.beginPath(); x.arc(bx, by, r, 0, 6.28); x.fill(); x.fillStyle = '#fff'; x.font = '900 ' + Math.round(r * 1.4) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', bx, by + r * 0.08);
  x.fillStyle = '#0F1A2C'; x.font = '800 ' + Math.round(m * 0.036) + 'px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(home ? 'ROCKAWAY-BOUND' : 'BROOKLYN-BOUND', bx + r * 1.5, by - m * 0.012);
  x.font = '600 ' + Math.round(m * 0.024) + 'px ' + FONT; x.fillStyle = '#5A6670'; x.fillText(home ? 'EXPRESS TO EUCLID AV · LOCAL TO MOTT AV' : 'LOCAL TO EUCLID AV · EXPRESS TO THE JUNCTION', bx + r * 1.5, by + m * 0.03);
}
/* where each big stop's name goes: the first place round its dot, nearest first, that touches nothing (another name, a
   dot, the line, the legend, the screen's edge, the skip hint's corner), a size smaller if none does. Worked out once a
   screen size: the map is drawn every frame */
let NAMES = null;
function mapNames(x, pts, dotR, w, h, m, port) {
  const key = w + 'x' + h; if (NAMES && NAMES.key === key) return NAMES.list;
  /* the bullet and its two lines (either way's, whichever is wider) */
  const r0 = m * 0.045, bx0 = w * 0.08, by0 = h * (port ? 0.09 : 0.14), wide = (f, ts) => { x.font = f; return Math.max(...ts.map((t) => x.measureText(t).width)); };
  const lw = Math.max(wide('800 ' + Math.round(m * 0.036) + 'px ' + FONT, ['ROCKAWAY-BOUND', 'BROOKLYN-BOUND']), wide('600 ' + Math.round(m * 0.024) + 'px ' + FONT, ['EXPRESS TO EUCLID AV · LOCAL TO MOTT AV', 'LOCAL TO EUCLID AV · EXPRESS TO THE JUNCTION']));
  const legend = { l: bx0 - r0, r: bx0 + r0 * 1.5 + lw, t: by0 - r0, b: by0 + m * 0.03 + m * 0.024 };
  const hint = { l: w - 150, r: w, t: h - Math.max(48, h * 0.11), b: h };
  const pad = 3, edge = 6, line = m * 0.008 + 2;
  const hits = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  const onDot = (bx) => pts.some(([px, py], j) => { const cx = Math.max(bx.l, Math.min(bx.r, px)), cy = Math.max(bx.t, Math.min(bx.b, py)); return Math.hypot(cx - px, cy - py) < dotR(j) + pad; });
  const onLine = (bx) => {
    for (let j = 0; j + 1 < pts.length; j++) {
      const [ax, ay] = pts[j], [bx2, by2] = pts[j + 1], len = Math.hypot(bx2 - ax, by2 - ay), steps = Math.max(1, Math.ceil(len / 3));
      for (let k = 0; k <= steps; k++) { const px = ax + (bx2 - ax) * k / steps, py = ay + (by2 - ay) * k / steps; if (px > bx.l - line && px < bx.r + line && py > bx.t - line && py < bx.b + line) return true; }
    }
    return false;
  };
  const list = [], boxes = [legend, hint];
  for (const i of [0, 15, 7, 14, 8]) {
    const t = STOPS[i].toUpperCase();
    let done = null;
    for (let fs = Math.round(m * 0.036); fs >= Math.round(m * 0.026) && !done; fs--) {
      x.font = '800 ' + fs + 'px ' + FONT; x.textBaseline = 'alphabetic';
      const mt = x.measureText(t), tw = mt.width, asc = mt.actualBoundingBoxAscent, desc = mt.actualBoundingBoxDescent, th = asc + desc;
      const [px, py] = pts[i], g = dotR(i) + pad * 2 + 4;                /* clear of its own dot, with room to spare */
      /* east, west, then the diagonals, then above and below */
      const at = [[px + g, py - th / 2], [px - g - tw, py - th / 2], [px + g * 0.7, py - g * 0.7 - th], [px - g * 0.7 - tw, py - g * 0.7 - th],
        [px + g * 0.7, py + g * 0.7], [px - g * 0.7 - tw, py + g * 0.7], [px - tw / 2, py - g - th], [px - tw / 2, py + g]];
      for (const [l, tp] of at) {
        const bx = { l: l - pad, r: l + tw + pad, t: tp - pad, b: tp + th + pad };
        if (bx.l < edge || bx.r > w - edge || bx.t < edge || bx.b > h - edge) continue;
        if (boxes.some((o) => hits(bx, o)) || onDot(bx) || onLine(bx)) continue;
        done = { i, t, fs, x: l, y: tp + asc }; boxes.push(bx); break;
      }
    }
    if (done) list.push(done);           /* a name with nowhere to go is left off rather than drawn over something */
  }
  NAMES = { key, list };
  return list;
}
function mapShow(on) { R.mapOn = on; R.cv.classList.toggle('on', !!on); R.el.classList.toggle('map', !!on); if (on) { clearTimeout(R.cardT); R.card.classList.remove('on'); mapDraw(); } }

/* ---------- the doors beat ---------- */
const DOOR_T = 1.9, GREEN = [0.70, 0.86], LEAD = 0.13 / DOOR_T;
const WAIT_MAX = 60;                                                 /* seconds the tunnel waits for the other side before it gives up */
function beatStart(tr) {
  R.beat = { tr, t: 0, k: 0, done: false, res: null, call: 'hold', armed: false };
  tr.group.position.x = 0; doorsSet(tr, 0);                         /* the train at the platform, open, whatever the last beat left */
  R.doorsEl.dataset.call = 'hold'; R.doorsEl.removeAttribute('data-res'); $('rdCall').textContent = 'DOORS'; $('rdTag').textContent = INPUT.mode === 'touch' ? 'tap as they close' : INPUT.names().a + ' as they close';
  $('rdTick').style.left = '0%'; R.doorsEl.classList.add('on'); clearTimeout(R.cardT); R.card.classList.remove('on');      /* the bar has the bottom of the picture to itself */
}
function beatTick(dt) {
  const b = R.beat; if (!b) return;
  b.t += dt; if (b.done) return;                                    /* the clock runs on after the call (the shot reads it) */
  if (b.t < 0.55) return;                                           /* the chime first; then they move */
  if (!b.armed) { b.armed = true; if (AU.doorsMove) AU.doorsMove(); }
  b.k = clamp((b.t - 0.55) / DOOR_T, 0, 1);
  doorsSet(b.tr, b.k);
  $('rdTick').style.left = (b.k * 100) + '%';
  const call = b.k >= GREEN[1] ? 'late' : b.k >= GREEN[0] - LEAD ? 'now' : 'hold';
  if (call !== b.call) { b.call = call; R.doorsEl.dataset.call = call; $('rdCall').textContent = call === 'now' ? 'NOW!' : call === 'late' ? 'LATE' : 'DOORS'; if (call === 'now') { AU.blip(1250, 0.07, 'triangle', 0.07, 1.1); FX.buzz(14); } }
  if (b.k >= 1) beatResolve('late');
}
function beatPress() {
  const b = R.beat; if (!b || b.done) return false;
  if (!b.armed) return true;                                        /* a tap before they move does nothing (and is not a skip) */
  const k = b.k, mid = (GREEN[0] + GREEN[1]) / 2;
  beatResolve(k > GREEN[1] ? 'late' : k >= GREEN[0] ? (Math.abs(k - mid) < 0.03 ? 'perfect' : 'good') : 'early');
  return true;
}
function beatResolve(res) {
  const b = R.beat; if (!b || b.done) return; b.done = true; b.res = res; b.tRes = b.t; R.result = res;
  R.doorsEl.dataset.res = res; R.doorsEl.removeAttribute('data-call');
  $('rdCall').textContent = { perfect: 'PERFECT', good: 'GOOD', early: 'EARLY', late: 'LATE' }[res];
  $('rdTag').textContent = { perfect: 'the window seat', good: 'on · at the pole', early: 'on · at the pole', late: 'the next one' }[res];
  R.vant = res === 'perfect' ? 'window' : res === 'late' ? 'late' : 'pole';
  if (res === 'late') { AU.sad(); FX.buzz(30); rigFace(R.hero.rig, 'shock', 3); if (AU.doorsShut) AU.doorsShut(); }
  else { AU.select(); FX.buzz(res === 'perfect' ? 20 : 10); rigFace(R.hero.rig, res === 'perfect' ? 'happy' : 'calm', 2); }
  state.rides = (state.rides || 0) + 1; if (res === 'perfect') state.rideWins = (state.rideWins || 0) + 1; save();
  clearTimeout(R.doorT); R.doorT = setTimeout(() => R.doorsEl.classList.remove('on'), 1100);
}

/* ---------- the shots ----------
   Each: { id, dur, light, to (a light to lerp to), start(), tick(k, dt), end(), beat (the doors: ends when the beat
   says), loop (the tunnel: until the other side is ready), cut (true: the cut waits for the music's beat), live (the
   real street, not a diorama), only ('late': a shot only a late rider sees), card: [name, sub], map: [from, to] } */
/* the look on the hero's head (where the lens is is the shot's): eased toward him so a walk is followed, not jerked */
const follow = new THREE.Vector3(), wantV = new THREE.Vector3();
function lookHero(slot, p, fallback, fov, dt, lift) {
  const h = R.hero.rig.root;
  if (h.visible) wantV.set(h.position.x - SLOT[slot][0], h.position.y + (lift != null ? lift : 1.25), h.position.z - SLOT[slot][2]); else wantV.set(fallback[0], fallback[1], fallback[2]);
  if (!R.followOn) { follow.copy(wantV); R.followOn = true; } else follow.lerp(wantV, Math.min(1, (dt || 0.016) * 6));
  lookAt(slot, p, [follow.x, follow.y, follow.z], fov);
}
function heroAt(slot, x, y, z, yaw, pose) { const h = R.hero; h.rig.root.visible = true; h.rig.root.position.copy(W(slot, x, y, z)); h.rig.root.rotation.y = yaw || 0; h.pose = pose || 'stand'; h.walk = null; figurePose(h, 0); }
/* how fast each strip goes by, m/s (its streaks are drawn for it: buildStrip) */
const STRIP_V = { peninsula: 11, trestle: 17, liberty: 10, tunnel: 24 };     /* (Liberty Av: slowing for Rockaway Blvd) */
function stripShow(kind) {
  const S = R.sets; if (!S) return;
  for (const k in S.strips) S.strips[k].group.visible = k === kind;
  S.water.visible = kind === 'trestle'; S.jet.group.visible = kind === 'trestle';
  R.strip = kind ? S.strips[kind] : null; R.stripV = STRIP_V[kind] || 0; R.stripX = 0;
}
/* the strip: a tile `len` long laid three times; the whole group slides and jumps back a tile at a time */
function stripTick(dt) {
  if (!R.strip) return; const len = R.strip.len;
  R.stripX -= R.stripV * dt * (R.homeward ? -1 : 1);
  /* the streaks: two frames' way at the frames' own pace, smoothed (one slow frame does not flash a long streak) */
  R.dtS = R.dtS ? R.dtS + (clamp(dt, 1 / 144, 1 / 24) - R.dtS) * 0.08 : clamp(dt, 1 / 144, 1 / 24);
  if (R.strip.streak) R.strip.streak.value = 2 * R.stripV * R.dtS;
  if (R.stripX < -len) R.stripX += len; if (R.stripX > len) R.stripX -= len;
  R.strip.group.position.x = R.stripX;
}
function stripBuildCopies() {
  /* a tile either side of the first, and the whole strip mirrored to the car's other side (the tunnel has both walls
     already); a mirrored clone's winding is turned by three.js, so it draws right way out */
  for (const k in R.sets.strips) {
    const st = R.sets.strips[k]; if (st.copied) continue; st.copied = true;
    const kids = st.group.children.slice();
    for (const s of [-1, 1]) for (const m of kids) { const c = m.clone(); c.position.x += s * st.len; st.group.add(c); }
    if (k === 'tunnel') continue;
    for (const m of st.group.children.slice()) { const c = m.clone(); c.scale.z = -1; st.group.add(c); }
  }
}
/* where the bowler is in the car, by how he caught the train: the window seat (up on his knees at the glass), at the
   pole, or squeezed by the door */
function riders(vant) {
  if (vant === 'window') heroAt('car', -1.68, 0, 1.02, 0.45, 'kneel');           /* at the window's near edge, turned up the line, to where it is going */
  else if (vant === 'pole') heroAt('car', -5.2, 0, -0.35, 0.9, 'strap');
  else heroAt('car', 5.25, 0, -1.02, -0.45, 'lean');
}
/* ---- the car's framings, in the car's own coordinates: [from, look at] at the start and the end of the move, the lens,
   and an upright phone's own where the narrow picture needs it ----
   behind  the window seat from across the car: the kid on his knees at the big window, the world round him
   pov     his view, out of the next window along and a little down, the sill at the foot of the picture
   povEl   his view out at Liberty Av, up a little: the roofs and their tanks against the sky (level with them, the
           window was a wall of brick passing); at night (povElN) not so far up, so the lit windows are in it
   face    his face at the glass, from outside the train (the hour's light on him, the lit car behind him)
   glass   in the tunnel, his face at the black glass, from along the car (for two and a half seconds it was the back
           of his head)
   pole    him at the pole, the car behind him (upright, from across the aisle: from the near side the pole ran down
           his cheek, and the reader's paper by it, edge on, pointed at his face)
   pan     across the far bench, the people under the windows, each doing one thing (the Bebop pan)
   down    down the car from in front of the poles, the windows full of the hour (from behind them the lens looked into
           the back of the man in headphones at the far pole: the whole of the pole rider's night el was his head)
   crew    the crew in at the door, from down the car, both of them in the picture
   door    the late rider squeezed by the door, its window behind him */
const CAM = {
  behind: { a: [[-0.5, 1.64, -0.9], [-1.72, 1.36, 1.5]], b: [[-0.62, 1.6, -0.62], [-1.72, 1.34, 1.5]], fov: 54 },
  pov: { a: [[-1.3, 1.55, 1.42], [1.2, 0.3, 9]], b: [[-1.2, 1.55, 1.42], [2.2, 0.3, 9]], fov: 54 },
  povEl: { a: [[-1.3, 1.5, 1.42], [1.4, 2.4, 9]], b: [[-1.2, 1.5, 1.42], [2.4, 2.4, 9]], fov: 54 },
  povElN: { a: [[-1.3, 1.5, 1.42], [1.4, 1.9, 9]], b: [[-1.2, 1.5, 1.42], [2.4, 1.9, 9]], fov: 54 },
  face: { a: [[-0.75, 1.52, 2.45], [-1.62, 1.4, 1.1]], b: [[-0.9, 1.5, 2.4], [-1.62, 1.4, 1.1]], fov: 44, out: true },
  glass: { a: [[-0.2, 1.45, 1.0], [-1.6, 1.4, 1.2]], b: [[-0.28, 1.45, 1.02], [-1.62, 1.4, 1.22]], fov: 50,
    P: { a: [[1.2, 1.48, 0.75], [-1.6, 1.32, 1.25]], b: [[1.1, 1.48, 0.78], [-1.62, 1.32, 1.27]], fov: 40 } },     /* (upright, from further down the car: nearer, his head ran off the picture's edge) */
  pole: { a: [[-3.0, 1.58, -0.65], [-5.2, 1.42, -0.35]], b: [[-3.2, 1.57, -0.6], [-5.25, 1.4, -0.33]], fov: 46,
    P: { a: [[-3.75, 1.52, 0.45], [-5.2, 1.4, -0.35]], b: [[-3.85, 1.51, 0.43], [-5.22, 1.39, -0.34]], fov: 46 } },     /* (upright, from across the aisle: his face, the pole beside it, not across it) */
  pan: { a: [[-4.25, 1.38, -1.0], [-3.65, 1.1, 1.5]], b: [[-2.55, 1.38, -1.0], [-2.35, 1.1, 1.5]], fov: 50 },
  pan2: { a: [[1.2, 1.38, -1.0], [1.9, 1.1, 1.5]], b: [[3.9, 1.38, -1.0], [4.6, 1.1, 1.5]], fov: 50 },
  down: { a: [[-4.5, 1.6, -0.45], [3.0, 1.25, 0.05]], b: [[-4.2, 1.6, -0.45], [3.5, 1.22, 0.05]], fov: 48 },
  crew: { a: [[1.6, 1.66, -0.05], [5.6, 1.3, 0.1]], b: [[1.85, 1.64, -0.05], [5.8, 1.28, 0.05]], fov: 46 },
  door: { a: [[3.35, 1.64, -0.3], [5.4, 1.38, -1.15]], b: [[3.5, 1.62, -0.32], [5.45, 1.36, -1.18]], fov: 48 },
};
RIDE.CAM = CAM;     /* (for the tests: the framings, to try one live) */
function frame(name, k, hard) {
  R.frameName = name;
  const port = window.innerHeight > window.innerWidth, c = CAM[name], f = (port && c.P) || c;
  glide('car', f.a[0], f.a[1], f.b[0], f.b[1], f.fov, k, hard);
}
/* a car shot's edit: [from k, framing] in turn, each cut on the rails' clack; a seat's own list, or the shot's */
function edit(list, k) {
  let i = 0; while (i + 1 < list.length && k >= list[i + 1][0]) i++;
  const a = list[i][0], b = i + 1 < list.length ? list[i + 1][0] : 1;
  if (R.cutI !== i) { if (R.cutI != null && AU.cut) AU.cut(); R.cutI = i; }
  frame(list[i][1], (k - a) / Math.max(1e-3, b - a));
}
const EDIT = {
  window: {
    peninsula: [[0, 'behind'], [0.48, 'pov']], trestle: [[0, 'pov'], [0.42, 'face'], [0.7, 'behind']], liberty: [[0, 'povEl'], [0.58, 'crew']], tunnel: [[0, 'glass']],
    tunnelH: [[0, 'glass']], libertyH: [[0, 'povElN']], trestleH: [[0, 'pov'], [0.45, 'face'], [0.72, 'behind']], peninsulaH: [[0, 'pov'], [0.55, 'behind']],
  },
  pole: {
    peninsula: [[0, 'pole'], [0.4, 'pan']], trestle: [[0, 'pan2'], [0.55, 'pole']], liberty: [[0, 'down'], [0.5, 'crew']], tunnel: [[0, 'pole']],
    tunnelH: [[0, 'pole']], libertyH: [[0, 'down']], trestleH: [[0, 'pan2'], [0.55, 'pole']], peninsulaH: [[0, 'pan'], [0.55, 'pole']],
  },
  late: {
    trestle: [[0, 'door']], liberty: [[0, 'door'], [0.55, 'crew']], tunnel: [[0, 'door']],
    tunnelH: [[0, 'door']], libertyH: [[0, 'door']], trestleH: [[0, 'door']], peninsulaH: [[0, 'door']],
  },
};
RIDE.EDIT = EDIT;
const carEdit = (id, k) => edit(EDIT[R.vant][id] || EDIT.pole[id], k);

/* a train pulling in or out, how far it goes in the shot (m). They swept 26 m in and 48 to 64 m out, up to 55 m/s by
   the lens: a window or a pillar passed a pixel in under a frame and the train strobed. Now the last metres of the stop
   (about 8 m/s at the cut, slowing: 6 m and 11 m/s still strobed the Junction's train's door edges) and the first of
   the start (16 m/s at most) */
const PULL_IN = 4.5, PULL = 18;
/* Place of Sands' clock: its day runs from four in the afternoon to a quarter past eight (its shop camera's, 16 + 4.25 x
   day hours), read to the minute */
export function posClock(d) {
  const h = 16 + 4.25 * Math.max(0, Math.min(1, d)), H = Math.floor(h), M = Math.floor((h - H) * 60 + 1e-6);
  return (H > 12 ? H - 12 : H) + ':' + String(M).padStart(2, '0') + (H >= 12 ? ' pm' : ' am');
}
function shotsFor(mode) {
  const S = R.sets, list = [], push = (s) => list.push(s);
  /* ---- the way in: the turnstile, the platform, the doors ---- */
  if (mode === 'in' || mode === 'watch') {
    push({ id: 'turnstile', dur: 1.5, light: 'gold', card: ['Far Rockaway–Mott Av', 'the end of the A · ' + (R.day != null ? posClock(R.day) : '4:31 pm')],
      start() { heroAt('mott', -7.65, 0, 0.05, 0, 'stand'); if (!R.hero.card) { PROPS.card(R.hero); R.hero.card = true; } if (AU.steelSteps) AU.steelSteps(3, 0); walkTo(R.hero, [SLOT.mott[0] - 7.65, 0, SLOT.mott[2] + 2.7], 1.35, null, 2.0); this.sw = this.cl = 0; },
      tick(k) { lookAt('mott', [-3.0, 1.7, 4.2], [-10, 1.05, 1.0], 44); if (k < 0.55) R.hero.rig.armR.rotation.x = -1.25 + Math.sin(k * 9) * 0.25; if (k > 0.2 && !this.sw) { this.sw = 1; if (AU.swipe) AU.swipe(); } if (k > 0.5 && !this.cl) { this.cl = 1; if (AU.turnstile) AU.turnstile(); FX.buzz(8); } } });     /* up off the stair and through the turnstiles, the street behind him, Mr. Teddy's booth up the platform */
    push({ id: 'platform', dur: 3.8, light: 'gold', cut: true,
      start() { heroAt('mott', S.mott.at.door - 10.85, 0, 3.3, Math.PI / 2, 'stand'); walkTo(R.hero, [SLOT.mott[0] + S.mott.at.door - 1.15, 0, SLOT.mott[2] + 3.75], 3.6, null, 2.6); if (AU.platform) AU.platform(); if (AU.conductor) AU.conductor(1.6); },
      tick(k, dt) { const D = S.mott.at.door, e = sm(k); lookHero('mott', [lerp(D + 1.2, D + 2.0, e), 1.6, 3.95], [lerp(D - 8, D - 2, e), 1.2, 3.4], window.innerHeight > window.innerWidth ? 46 : 52, dt, 1.1); } });     /* (he comes along the train toward us out from under the canopy, Jerome and his sax by the payphone behind him; the look on him, so a phone upright keeps him too) */
    push({ id: 'doors', dur: 4.4, light: 'gold', beat: 'mott',
      start() { heroAt('mott', S.mott.at.door - 0.9, 0, 3.35, 0, 'stand'); if (AU.chime) AU.chime(0.1); beatStart(S.mott.train); this.went = false; this.shut = 0; },
      tick(k, dt) {
        const b = R.beat, D = S.mott.at.door; lookAt('mott', [D - 4.57, 1.7, 2.2], [D - 0.62, 1.2, 3.9], 46);     /* from under the canopy's end, in front of its last column: him, the door, JR on the belt beside it */
        if (b && b.done && !this.went) { this.went = true; if (b.res !== 'late') { walkTo(R.hero, [SLOT.mott[0] + D - 0.1, 0, SLOT.mott[2] + 4.7], 0.34, (f) => walkTo(f, [SLOT.mott[0] + D - 0.05, 0.45, SLOT.mott[2] + 5.15], 0.2, null, 3.4), 3.4); if (AU.steelSteps) AU.steelSteps(2, 0); } }     /* to the edge, and up: their car's floor is 0.45 m over the deck */
        if (b && b.done && this.went && b.res !== 'late' && R.hero.walk == null) { R.hero.rig.root.visible = false; this.shut = Math.min(1, (this.shut || 0) + dt / 0.22); doorsSet(S.mott.train, b.k + (1 - b.k) * sm(this.shut)); }     /* in: they finish closing behind him */
        if (b && b.done && b.t - b.tRes > 0.8 && (b.res === 'late' ? b.t > 0.55 + DOOR_T + 0.9 : R.hero.walk == null)) this.over = true;     /* the call read for 0.8 s at least */
      } });
    /* late: the train pulls out, the empty platform, a pigeon lands, the board */
    push({ id: 'pullout', dur: 2.3, light: 'gold', only: 'late', start() { if (AU.trainOut) AU.trainOut(1); },
      tick(k) { const e = k * k, D = S.mott.at.door; S.mott.train.group.position.x = -e * PULL; lookAt('mott', [D - 4.57, 1.7, 2.2], [D - 0.62, 1.2, 3.9], 46); if (k > 0.3) R.hero.rig.neck.rotation.y = -0.6 * sm((k - 0.3) / 0.4); } });     /* (west, the way the line goes) */
    push({ id: 'empty', dur: 1.7, light: 'gold', only: 'late', cut: true,
      start() { S.mott.train.group.position.x = -400; S.mott.board.visible = true; S.mott.pigeon.visible = true; S.mott.pigeon.position.set(S.mott.at.door + 1.2, 3.2, 4.45); if (AU.pigeon) AU.pigeon(0.5); },     /* (gone by the cut: the empty platform is empty, and the board is in sight across the track) */
      tick(k) { const D = S.mott.at.door; lookAt('mott', [D + 9, 1.9, 3.9], [D - 7, 0.7, 3.2], 48); const pk = clamp((k - 0.2) / 0.5, 0, 1); S.mott.pigeon.position.set(D + 1.2 - pk * 0.6, 0.012 + 3.2 * (1 - sm(pk)) + Math.abs(Math.sin(pk * 12)) * 0.08 * (1 - pk), 4.45); } });     /* (the countdown has gone to 12 min) */
    push({ id: 'board', dur: 1.5, light: 'gold', only: 'late', cut: true,
      start() { S.mott.board.visible = true; if (AU.sadBlip) AU.sadBlip(); }, tick() { fit('mott', S.mott.ledAt, [0.3, -0.22, 2], 3.6, 1.3, 36); },      /* the countdown says it: A, 207 St, 12 min */
      end() { S.mott.board.visible = false; S.mott.pigeon.visible = false; S.mott.train.group.position.x = 0; doorsSet(S.mott.train, 0); } });
    push({ id: 'map1', map: [1, 7], dur: 1.1 });
    push({ id: 'peninsula', car: true, dur: 3.8, light: 'shadows', not: 'late', card: ['Beach 44 St', 'the peninsula · the ocean one side, the bay the other'], cut: true,
      start() { stripShow('peninsula'); riders(R.vant); railOn(1); R.railP = 0.62; },
      tick(k) { carEdit('peninsula', k); } });
    push({ id: 'trestle', car: true, dur: 4.2, light: 'sunset', to: 'sunsetLow', card: ['Broad Channel', 'the trestle over Jamaica Bay'], cut: true,
      start() { stripShow('trestle'); riders(R.vant); railOn(1); R.railP = 0.46; if (AU.gulls) AU.gulls(); S.jet.group.position.set(-40, 6, 70); },     /* (the late rider's first stop: no peninsula for him) */
      tick(k, dt) { S.jet.group.position.x += dt * 9; S.jet.group.position.y -= dt * 0.6; S.jet.blink.material.opacity = Math.floor(R.t * 2) % 2 ? 1 : 0.1; carEdit('trestle', k); } });
    push({ id: 'map2', map: [8, 13], dur: 0.9 });
    push({ id: 'liberty', car: true, dur: 3.2, light: 'dusk', card: ['Rockaway Blvd', 'the el over Liberty Ave · Ozone Park'], cut: true,
      start() { stripShow('liberty'); riders(R.vant); R.railP = 0.56; for (const f of S.crew) f.rig.root.visible = true; },
      tick(k) { carEdit('liberty', k); } });
  }
  /* ---- the tunnel and the Junction: the opening, and the end of the way in ---- */
  if (mode === 'in' || mode === 'watch' || mode === 'open') {
    push({ id: 'tunnel', car: true, dur: mode === 'open' ? 2.6 : 2.4, light: 'tunnel', loop: true, card: ['Grant Av', 'express to the Junction'], cut: true,
      start() { stripShow('tunnel'); R.railP = 0.3; railOn(1); if (mode === 'open') R.vant = state.rideWins ? 'window' : 'pole'; riders(R.vant); },
      tick() { carEdit('tunnel', Math.min(1, R.st / 2.4)); } });
    push({ id: 'map3', map: [14, 15], dur: 1.1 });
    push({ id: 'arrive', dur: 3.0, light: 'under', card: ['Broadway Junction', 'East New York · Brooklyn'], cut: true,
      start() { railOn(0); if (AU.brakes) AU.brakes(); if (AU.chime) AU.chime(1.1); doorsSet(S.junction.train, 1); S.junction.train.group.position.x = -PULL_IN; heroAt('junction', 0, 0, 4.6, Math.PI, 'stand'); R.hero.rig.root.visible = false; this.off = false; },
      tick(k, dt) {
        const tr = S.junction.train.group; if (k < 0.35) { const e = 1 - (1 - k / 0.35) * (1 - k / 0.35); tr.position.x = -PULL_IN * (1 - e); } else tr.position.x = 0;
        if (k >= 0.4 && !this.off) { this.off = true; doorsSet(S.junction.train, 0); R.hero.rig.root.visible = true; walkTo(R.hero, [SLOT.junction[0] + 0.6, 0, SLOT.junction[2] + 2.0], 0.75, (f) => walkTo(f, [SLOT.junction[0] + 18.3, 0, SLOT.junction[2] - 0.4], 5.2, null, 2.8), 2.2); if (AU.steelSteps) AU.steelSteps(2, 0.2); }
        const e = sm(k), p = [lerp(-4.6, -1.6, e), 1.32, 2.85];
        lookHero('junction', p, [0, 1.25, 4.6], 48, dt);
      } });
    push({ id: 'stairs', dur: 2.2, light: 'under', cut: true,
      start() { heroAt('junction', 19, 0, -1.2, Math.PI, 'stand'); walkTo(R.hero, [SLOT.junction[0] + 19, 0, SLOT.junction[2] - 3.0], 0.7, (f) => walkTo(f, [SLOT.junction[0] + 19, 2.4, SLOT.junction[2] - 5.7], 1.4, null, 2.0), 2.4); if (AU.steelSteps) AU.steelSteps(5, 0.6); if (AU.trainOut) AU.trainOut(-1); },
      /* from the top: he comes up the stair toward the lens, out of the platform's dark into the mezzanine's light, and
         it gives ground as he climbs (from behind him at the foot it was his back and a slab of grey) */
      tick(k, dt) { S.junction.train.group.position.x = -k * k * 8; const e = sm(k); lookHero('junction', [19.3, lerp(3.5, 3.65, e), lerp(-6.7, -7.7, e)], [19, 1.2, -3], 48, dt, 1.1); },     /* (the train behind him only starting off: from up here it is in the picture, and at 16 m/s its windows strobed) */
      end() { R.hero.rig.root.visible = false; S.junction.train.group.position.x = 0; } });
    push({ id: 'street', dur: 3.0, live: true,
      start() {
        /* the live street: the player comes up the subway stair into the night under the el, a J train crossing */
        const st = stairOf(), b = st.b, m = st.m; this.st = st;
        this.way = [[b[0], b[2]], [m[0], m[1]], [m[0] + 0.9, m[1]]];
        placePlayer(b[0], b[2], Math.PI / 2); P.y = b[1]; P.rig.root.position.y = b[1]; P.rig.root.visible = true; P.lock = true;
        if (streetTrainBy) streetTrainBy(1, 10); if (AU.streetArrive) AU.streetArrive();
      },
      tick(k, dt) {
        const st = this.st, m = st.m, e = Math.min(1, k / 0.78); wayAt(this.way, e, WAY);
        const y = st.yAt(WAY.x, WAY.z);
        P.x = WAY.x; P.z = WAY.z; P.y = y; P.rig.root.position.set(P.x, y, P.z); P.rig.root.rotation.y = Math.PI / 2;
        if (e < 1) rigWalk(P.rig, dt, 2.2, 4.6); else rigIdle(P.rig, R.t);
        P.shadow.position.set(P.x, y + 0.03, P.z);
        stairLens(e * 0.8);                                             /* the subway's postcard; it tilts up as he tops the stair: the sign and the globes over him */
      },
      end() { const w = this.way[this.way.length - 1]; P.lock = false; P.y = 0; P.rig.root.position.y = 0; placePlayer(w[0], w[1], Math.PI / 2); } });
  }
  /* ---- the way home: down the stair, the Junction, the doors, the night A, the sun over the bay, Mott Av ---- */
  if (mode === 'home') {
    push({ id: 'down', dur: 1.3, live: true,     /* (its length is set as it starts, by how far he has to walk: see start) */
      start() {
        /* from where he stands: down the steps if he walked onto them, to the mouth and down if he pressed B in
           front of it (from anywhere else, the mouth is where he starts). A longer way takes longer, at a walk:
           1.3 s from the sixth step, where the walk in leaves him (v0.2.42's length for the shot: the beat after
           it, not a second of railings), up to 4.4 s from the far edge of the prompt */
        const st = stairOf(), m = st.m, s0 = STREET.stair; this.st = st;
        const near = !!s0 && (st.yAt(P.x, P.z) < -0.01 || Math.hypot(P.x - (m[0] + 1.2), P.z - m[1]) < 4.2);
        this.way = near ? st.way(P.x, P.z) : st.way(m[0] + 0.6, m[1]);
        this.dur = clamp(wayLen(this.way) / 2.4, 1.3, 4.4); this.yaw = near ? P.yaw : -Math.PI / 2; this.out = [m[0] + 0.9, m[1]];
        P.lock = true; if (AU.steelSteps) AU.steelSteps(4, 0.3);
      },
      tick(k, dt) {
        const st = this.st, m = st.m; wayAt(this.way, sm(k), WAY);
        P.x = WAY.x; P.z = WAY.z; P.y = st.yAt(P.x, P.z); this.yaw = angleTo(this.yaw, WAY.yaw, dt * 10);
        P.rig.root.position.set(P.x, P.y, P.z); P.rig.root.rotation.y = this.yaw; rigWalk(P.rig, dt, 2.2, 4.6);
        P.shadow.position.set(P.x, P.y + 0.03, P.z);
        stairLens(0);
      },
      end() { P.y = 0; P.rig.root.position.y = 0; placePlayer(this.out[0], this.out[1], Math.PI / 2); P.rig.root.visible = false; } });
    push({ id: 'mezz', dur: 2.6, light: 'under', card: ['Broadway Junction', 'the A · Rockaway-bound'], cut: true,
      start() { heroAt('junction', 19, 2.4, -5.9, 0, 'stand'); walkTo(R.hero, [SLOT.junction[0] + 19, 0, SLOT.junction[2] - 3.0], 1.3, (f) => walkTo(f, [SLOT.junction[0] + 17.2, 0, SLOT.junction[2] + 2.3], 1.1, (g) => walkTo(g, [SLOT.junction[0] + 6, 0, SLOT.junction[2] + 2.5], 2.6, null, 3.0), 3.0), 2.2);     /* (off the stair and at a run for the train, toward the lens; he went at 7 m/s and out of the picture) */ if (AU.platform) AU.platform(true); if (AU.steelSteps) AU.steelSteps(5, 0); doorsSet(S.junction.train, 0); S.junction.train.group.position.x = 0; },
      tick(k, dt) { const e = sm(k); lookHero('junction', [lerp(19.6, 15.8, e), 1.5, lerp(1.6, 4.1, e)], [19, 1.5, -5], 48, dt); } });
    push({ id: 'doorsJ', dur: 4.4, light: 'under', beat: 'junction',
      start() { heroAt('junction', -0.9, 0, 3.1, 0, 'stand'); if (AU.chime) AU.chime(0.1); beatStart(S.junction.train); this.went = false; this.shut = 0; },
      tick(k, dt) {
        const b = R.beat; lookAt('junction', [-3.2, 1.6, 1.0], [0.2, 1.15, 4.7], 46);
        if (b && b.done && !this.went) { this.went = true; if (b.res !== 'late') { walkTo(R.hero, [SLOT.junction[0] - 0.1, 0, SLOT.junction[2] + 4.9], 0.42, null, 3.4); if (AU.steelSteps) AU.steelSteps(2, 0); } }
        if (b && b.done && this.went && b.res !== 'late' && R.hero.walk == null) { R.hero.rig.root.visible = false; this.shut = Math.min(1, (this.shut || 0) + dt / 0.22); doorsSet(S.junction.train, b.k + (1 - b.k) * sm(this.shut)); }
        if (b && b.done && b.t - b.tRes > 0.8 && (b.res === 'late' ? b.t > 0.55 + DOOR_T + 0.9 : R.hero.walk == null)) this.over = true;     /* the call read for 0.8 s at least */
      } });
    push({ id: 'pulloutJ', dur: 2.3, light: 'under', only: 'late', start() { if (AU.trainOut) AU.trainOut(1); },
      tick(k) { const e = k * k; S.junction.train.group.position.x = e * PULL; lookAt('junction', [-3.2, 1.6, 1.0], [0.2 + e * 6, 1.15, 4.7], 46); if (k > 0.3) R.hero.rig.neck.rotation.y = -0.6 * sm((k - 0.3) / 0.4); } });
    push({ id: 'ratJ', dur: 1.7, light: 'under', only: 'late', cut: true,
      start() { S.junction.train.group.position.x = 400; S.rat.visible = true; S.rat.position.set(-3.5, 0, 3.35); S.rat.rotation.set(0, 0.3, 0); },
      /* (down at its level, on its line along the edge: it runs up to the lens, sits up and sniffs at it, and is off.
         From up on the platform 13 m away it was a speck crossing the floor) */
      tick(k) {
        lookAt('junction', [3.25, 0.27, 3.3], [-3, 0.12, 3.4], 44); const r = S.rat;     /* (it runs a little on the slant, three-quarters on: head on it was a box with a snout) */
        if (k < 0.6) { const e = k / 0.6; r.position.set(lerp(-3.5, 2.3, 1 - (1 - e) * (1 - e)), Math.abs(Math.sin(k * 44)) * 0.03 * (1 - e), 3.35); r.rotation.set(0, 0.3, Math.sin(k * 44) * 0.05 * (1 - e)); }
        else if (k < 0.84) { const e = sm((k - 0.6) / 0.1); r.position.set(2.3, 0, 3.35); r.rotation.set(Math.sin(k * 70) * 0.05 * e, 0.3 + 0.3 * e, 0.55 * e); }     /* up on its haunches, the nose going */
        else { const e = (k - 0.84) / 0.16; r.rotation.set(0, 0.6 - (0.6 + Math.PI / 2) * Math.min(1, e * 3), 0); r.position.set(2.3, 0, 3.35 - Math.max(0, e - 0.25) * 2.6); }     /* and off, toward the wall */
        if (r.tail) r.tail.rotation.y = Math.sin(k * 30) * 0.4;
      } });
    push({ id: 'boardJ', dur: 1.5, light: 'under', only: 'late', cut: true,
      start() { S.junction.board.visible = true; if (AU.sadBlip) AU.sadBlip(); }, tick() { fit('junction', [3, 2.75, 1.3], [0.45, -0.22, 2], 1.75, 1.0, 36); },
      end() { S.junction.board.visible = false; S.rat.visible = false; S.junction.train.group.position.x = 0; doorsSet(S.junction.train, 0); } });
    push({ id: 'mapH1', map: [14, 13], dur: 1.0 });
    push({ id: 'tunnelH', car: true, dur: 2.4, light: 'tunnel', loop: true, card: ['Euclid Av', 'local from here'], cut: true,
      start() { R.homeward = true; stripShow('tunnel'); R.railP = 0.3; railOn(1); riders(R.vant); },
      tick() { carEdit('tunnelH', Math.min(1, R.st / 2.4)); } });
    push({ id: 'libertyH', car: true, dur: 2.8, light: 'nightEl', card: ['80 St', 'the el at night'], cut: true,
      start() { stripShow('liberty'); riders(R.vant); R.railP = 0.56; for (const f of S.crew) f.rig.root.visible = false; },
      tick(k) { carEdit('libertyH', k); } });
    push({ id: 'mapH2', map: [12, 8], dur: 0.9 });
    push({ id: 'trestleH', car: true, dur: 4.6, light: 'dawn', to: 'dawnUp', card: ['Broad Channel', 'the sun coming up over the bay'], cut: true,
      start() { stripShow('trestle'); riders(R.vant); R.railP = 0.46; if (AU.gulls) AU.gulls(); S.jet.group.position.set(60, 3, 70); },
      tick(k, dt) { S.jet.group.position.x -= dt * 9; S.jet.group.position.y += dt * 0.6; S.jet.blink.material.opacity = Math.floor(R.t * 2) % 2 ? 1 : 0.1; carEdit('trestleH', k); } });
    push({ id: 'peninsulaH', car: true, dur: 2.8, light: 'morning', not: 'late', card: ['Beach 60 St', 'the peninsula · morning'], cut: true,
      pick() { if (onward()) { this.light = 'dawnUp'; this.to = 'pos0'; } else { this.light = 'morning'; this.to = null; } },   /* going on: into Rockaway's day */
      start() { stripShow('peninsula'); riders(R.vant); R.railP = 0.62; },
      tick(k) { carEdit('peninsulaH', k); } });
    push({ id: 'mapH3', map: [7, 0], dur: 1.0 });
    push({ id: 'arriveH', dur: 3.8, light: 'morning', card: ['Far Rockaway–Mott Av', 'the end of the A · 6:50 am'], cut: true,
      pick() { const on = onward(); this.light = on ? 'pos0' : 'morning'; this.card = ['Far Rockaway–Mott Av', on ? 'the end of the A · the next day' : 'the end of the A · 6:50 am']; },
      start() { railOn(0); if (AU.brakes) AU.brakes(); if (AU.chime) AU.chime(1.1); doorsSet(S.mott.train, 1); S.mott.train.group.position.x = -PULL_IN; heroAt('mott', S.mott.at.door, 0.45, 5.15, Math.PI, 'stand'); R.hero.rig.root.visible = false; this.off = false; if (AU.gulls) AU.gulls(); },
      tick(k, dt) {
        const tr = S.mott.train.group, D = S.mott.at.door; if (k < 0.3) { const e = 1 - (1 - k / 0.3) * (1 - k / 0.3); tr.position.x = -PULL_IN * (1 - e); } else tr.position.x = 0;     /* (in from the west, to the bumper) */
        if (k >= 0.34 && !this.off) { this.off = true; doorsSet(S.mott.train, 0); R.hero.rig.root.visible = true; walkTo(R.hero, [SLOT.mott[0] + D - 0.1, 0, SLOT.mott[2] + 4.65], 0.22, (g) => walkTo(g, [SLOT.mott[0] + D - 0.6, 0, SLOT.mott[2] + 3.6], 0.7, (f) => walkTo(f, [SLOT.mott[0] + D - 9.8, 0, SLOT.mott[2] + 3.7], 4.4, null, 2.6), 2.2), 2.2);     /* (down out of the car first) */ if (AU.steelSteps) AU.steelSteps(2, 0.2); }
        /* the morning: from the edge up the line, the train sweeping in past the lens; he steps off and comes this way, for the stair */
        const e = sm(k); lookHero('mott', [lerp(D - 7.25, D - 7.5, e), 1.5, 4.35], [D, 1.3, 4.1], 48, dt);
      },
      end() { R.hero.rig.root.visible = false; } });
  }
  /* off Place of Sands' A: the Mott Av shots in its light at the day it left, and after them, never back up the day */
  if (mode === 'in' && R.day != null) {
    const h = 16 + 4.25 * R.day;
    for (const s of list) {
      if (MOTT_IN.includes(s.id)) { s.light = 'posIn'; s.to = null; continue; }
      if (s.light && RIG_HOUR[s.light] != null && RIG_HOUR[s.light] < h) s.light = 'posIn';
      if (s.to && RIG_HOUR[s.to] != null && RIG_HOUR[s.to] < h) s.to = s.light === 'posIn' ? null : 'posIn';
    }
  }
  return list;
}

/* only the set the lens is in is drawn (its statues are one draw that is never culled; its people are bodies): none on
   the live street */
const SETS = ['mott', 'junction', 'car'];
function showSet(s) {
  const S = R.sets; if (!S) return;
  let best = null, bd = Infinity;
  if (!s.live) for (const k of SETS) { const p = SLOT[k], d = (cam.position.x - p[0]) ** 2 + (cam.position.z - p[2]) ** 2; if (d < bd) { bd = d; best = k; } }
  for (const k of SETS) S[k].group.visible = k === best;
}

/* ---------- start, tick, end ---------- */
/* opts: { mode: 'in' | 'open' | 'watch' | 'home', onEnd(result), wait: () => boolean (the other side is ready),
   outro: { t, fn } (fn called t seconds before the last shot ends: the round trip's sky over the picture) } */
/* The ride waits for its bodies under its black, 3 s at most (it says true at once): past that it plays with boxes,
   and the next ride is built again once they are in */
export function rideStart(opts) {
  opts = opts || {}; if (R.on) rideStop();
  R.on = true; R.mode = opts.mode || 'open'; R.onEnd = opts.onEnd || null; R.waitFn = opts.wait || null; R.ready = !R.waitFn;
  R.outro = opts.outro ? { t: opts.outro.t || 0.4, fn: opts.outro.fn, done: false } : null;   /* the round trip: the last shot's last moments */
  R.day = typeof opts.day === 'number' && isFinite(opts.day) ? Math.max(0, Math.min(1, opts.day)) : null;   /* the round trip: Place of Sands' day, off its A */
  R.onBegin = opts.begin || null;
  R.t = 0; R.i = -1; R.st = 0; R.result = null; R.wantEnd = false; R.beat = null; R.rail = 0; R.railT = 0; R.homeward = false; R.cutWait = 0; R.mapLit = 1; R.hintOn = false;
  R.vant = R.mode === 'home' ? (state.rideWins ? 'window' : 'pole') : 'window';
  R.el.hidden = false; R.el.classList.add('on'); R.fade.classList.add('snap'); R.fade.classList.add('on');
  UI.hud(false); UI.hush(); BUB.clear(); P.lock = true; INPUT.locked = true; FX.letterbox(true); FX.lines(0);
  document.body.classList.add('ride-on');
  R.shots = []; R.hint.textContent = ''; R.hint.classList.remove('on');
  R.waiting = 0;
  if (!castReady(CAST_KEYS)) { castLoad(CAST_KEYS); R.waitEnd = performance.now() + 3000 - (R.buildMs || 500); R.waiting = 3; return true; }
  rideBegin();
  return true;
}
/* the sets (again, if the last build had boxes and the bodies are in now), and the first shot from the black */
function rideBegin() {
  R.waiting = 0;
  if (R.built && R.boxes && CAST_KEYS.every((k) => CASTS.B[k])) teardown();
  const t0 = performance.now(), fresh = !R.built;
  build(); stripBuildCopies(); resetSets(); R.G.visible = true;
  if (fresh) R.buildMs = Math.min(1500, performance.now() - t0);      /* the black is 3 s at most, the build in it */
  LIGHTS.pos0 = posRig(0); if (R.day != null) LIGHTS.posIn = posRig(R.day);   /* the round trip: Place of Sands' light */
  if (STREET.sky) STREET.sky.visible = false; R.sets.sky.visible = true;
  void R.fade.offsetWidth;                                          /* commit the black before the fade from it starts */
  requestAnimationFrame(() => { R.fade.classList.remove('snap'); R.fade.classList.remove('on'); });
  R.shots = shotsFor(R.mode);
  BEAT.ride = true;
  next();
  const b = R.onBegin; R.onBegin = null; if (b) try { b(); } catch (e) { console.error(e); }
}
/* 'tap to skip', once the ride is a second in (not on the doors, not on the live street, and not on the hosted ride
   in or the ride home, which are the loading screens) */
function hintShow(s) {
  const want = s && !s.beat && !s.live && R.t > 1.2 && R.mode !== 'in' && R.mode !== 'home';
  if (want === R.hintOn) return; R.hintOn = want;
  if (want) { R.hint.textContent = INPUT.mode === 'touch' ? 'tap to skip' : INPUT.names().a + ' to skip'; R.hint.classList.add('on'); } else R.hint.classList.remove('on');
}
function cur() { return R.shots[R.i]; }
function next() {
  const was = cur(); if (was) { if (was.end) try { was.end(); } catch (e) { console.error(e); } if (was.map) mapShow(false); if (was.beat) { clearTimeout(R.doorT); R.doorsEl.classList.add('cut'); R.doorsEl.classList.remove('on'); void R.doorsEl.offsetWidth; R.doorsEl.classList.remove('cut'); } }     /* the doors' call goes with its shot, at once (its fade ran over the map's first frames) */
  /* a shot only a late rider sees is skipped for the others (decided by the beat, after the list was made) */
  do { R.i++; } while (cur() && ((cur().only && cur().only !== R.vant) || (cur().not && cur().not === R.vant)));
  const s = cur(); R.st = 0; R.cutWait = 0; R.cutI = null; R.followOn = false; R.frameName = null;
  if (!s) { finish(); return; }
  s.over = false;
  if (s.pick) try { s.pick(); } catch (e) { console.error(e); }      /* a shot that chooses its light and card as it starts */
  if (s.live) { R.sets.sky.visible = false; if (STREET.sky) STREET.sky.visible = true; restoreBase(); }
  else { R.sets.sky.visible = true; if (STREET.sky) STREET.sky.visible = false; saveBase(); if (s.light) applyLight(LIGHTS[s.light], LIGHTS[s.to || s.light], 0, s.car); }
  if (s.map) { mapShow(true); R.mapN = Math.abs(s.map[1] - s.map[0]) + 1; R.mapBase = R.mode === 'home' ? STOPS.length - 1 - s.map[0] : s.map[0]; R.mapNext = 0; R.mapLit = R.mapBase; mapDraw(); }
  if (s.card) card(s.card[0], s.card[1]);
  if (s.start) try { s.start(); } catch (e) { console.error(e); }
  if (s.cut && AU.cut) AU.cut();
  hintShow(s);
}
export function rideTick(raw, beatPh) {
  if (!R.on) return;
  if (R.waiting > 0) { R.waiting = Math.max(0, (R.waitEnd - performance.now()) / 1000); if (castReady(CAST_KEYS) || R.waiting <= 0) rideBegin(); return; }     /* under the black (the clock, not the frames: a slow frame does not stretch it) */
  const s = cur(); if (!s) return;
  const dt = Math.min(0.05, raw);
  R.t += dt; R.st += dt;
  if (R.waitFn && !R.ready) { try { if (R.waitFn()) R.ready = true; } catch (e) { R.ready = true; } }
  if (!R.ready && s.loop && R.st > WAIT_MAX) R.ready = true;      /* a host that never answers does not keep the player in the tunnel */
  if (!R.hintOn && R.t > 1.2) hintShow(s);
  R.sets.sky.material.uniforms.uT.value = R.t;
  const k = clamp(R.st / s.dur, 0, 1);
  if (R.outro && !R.outro.done && R.i === R.shots.length - 1 && s.dur - R.st <= R.outro.t) { R.outro.done = true; try { R.outro.fn(); } catch (e) { console.error(e); } }
  if (s.light && s.to) applyLight(LIGHTS[s.light], LIGHTS[s.to], k, s.car);
  if (s.beat) beatTick(dt);
  stripTick(dt); figuresTick(dt, R.t);
  if (s.tick) try { s.tick(k, dt); } catch (e) { console.error(e); }
  if (s.map) {
    /* the dots light one at a time, a click each, over the first half of the shot; then it holds */
    const at = Math.floor(clamp(R.st / (s.dur * 0.55), 0, 1) * R.mapN);
    if (at > R.mapNext) { R.mapNext = at; if (AU.mapTick) AU.mapTick(at === R.mapN); }
    R.mapLit = R.mapBase + R.mapNext; mapDraw();
  }
  if (R.sets.car.sway) for (const g of R.sets.car.sway) g.rotation.x = Math.sin(R.t * 2.1 + g.position.x) * 0.22 * R.rail;
  /* the rails under the car: a clack a tie, faster on the trestle */
  if (R.rail > 0) { R.railT += dt; if (R.railT > R.railP) { R.railT -= R.railP; if (AU.railClack) AU.railClack(R.railP < 0.5 ? 0.6 : 0.4); } }
  if (!s.live) applyCam();
  else { cam.position.copy(camPos); cam.lookAt(camLook); FX.applyCamera(fovFor(camFov)); }
  showSet(s);
  /* the end of a shot: its clock, or what it did (the beat); the tunnel loops until the other side is ready; a cut
     waits for the music's beat (up to most of one) */
  let over = s.over || (!s.beat && k >= 1);
  if (s.loop && over && !R.ready) over = false;
  if (over && R.wantEnd && R.ready) { finish(); return; }
  if (over) {
    const nx = R.shots[R.i + 1];
    if (nx && nx.cut && !s.beat && typeof beatPh === 'number' && beatPh >= 0 && !FX.calm) { const ph = beatPh % 2; R.cutWait += dt; if (ph > 0.2 && R.cutWait < 0.62) return; }
    next();
  }
}
export function ridePress() {
  if (!R.on) return false;
  if (R.beat && !R.beat.done) return beatPress();
  const s = cur(); if (!s) return true;
  if (R.t < 1.0 || s.live || s.beat) return true;                  /* on the doors a second tap (the beat invites one) is not a skip */
  /* a skip: the beat is the one thing that stays, so before it a tap goes to the doors; after it, to the end (as soon
     as the other side is ready) */
  const bi = R.shots.findIndex((x, i) => i > R.i && x.beat);
  if (bi >= 0) { while (R.i < bi - 1) { const w = cur(); if (w && w.end) try { w.end(); } catch (e) {} if (w && w.map) mapShow(false); R.i++; } next(); AU.select(); return true; }
  R.wantEnd = true;
  if (R.ready) finish(); else { R.hintOn = true; R.hint.textContent = R.mode === 'home' ? 'Rockaway is still loading' : 'the alley is still opening'; R.hint.classList.add('on'); }
  return true;
}
function finish() {
  const s = cur(); if (s && s.end && !s.live) try { s.end(); } catch (e) {}
  const result = { res: R.result, vant: R.vant, mode: R.mode, t: +R.t.toFixed(1) };
  rideStop();
  /* a ride in that was skipped before its last shot still ends at the foot of the stair */
  if (R.mode !== 'home') { const m = stairOf().m; placePlayer(m[0] + 0.9, m[1], Math.PI / 2); }
  const cb = R.onEnd; R.onEnd = null; if (cb) try { cb(result); } catch (e) { console.error(e); }
}
export function rideStop() {
  if (!R.on) return;
  R.on = false; R.waiting = 0; R.beat = null; R.outro = null; railOn(0); BEAT.ride = false; if (AU.rideStop) AU.rideStop();
  restoreBase();
  if (R.sets) { R.sets.sky.visible = false; if (R.hero) R.hero.rig.root.visible = false; stripShow(null, 0); R.G.visible = false; }   /* the parked sets are not drawn from the alley */
  if (STREET.sky) STREET.sky.visible = true;
  R.el.classList.remove('on'); R.el.hidden = true; mapShow(false); R.card.classList.remove('on'); R.doorsEl.classList.remove('on'); R.hint.classList.remove('on');
  document.body.classList.remove('ride-on');
  FX.letterbox(false); P.lock = false; INPUT.locked = false; P.rig.root.visible = true; P.y = 0; P.yVis = 0; P.rig.root.position.y = 0;
}
/* for the tests: jump to a shot by id; the list of shots this ride has */
export function rideSeek(id) { const i = R.shots.findIndex(s => s.id === id); if (i < 0) return false; while (R.i < i - 1) { const w = cur(); if (w && w.end) try { w.end(); } catch (e) {} if (w && w.map) mapShow(false); R.i++; } next(); return true; }
export function rideShots() { return R.shots.map(s => s.id); }
export function rideShot() { const s = cur(); return s ? s.id : null; }
