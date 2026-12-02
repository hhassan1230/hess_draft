/* ---------- the lane cartoons: the SCORE-O-TRON 2000 ----------
   The alley's scoring system was installed in 1991 and named for the future. Its cartoons were drawn by Red Hook Ink &
   Paint, a Brooklyn studio founded in 1938, whose last three animators took the job in their eighties: so they move
   like 1940s shorts and talk like early-90s TV. One plays over the whole screen in a TV cabinet that fills a phone held
   either way: the film's grain, weave and dirt on the picture, the set's scanlines and glass on top. A tap skips it.
   In a game the match keeps running underneath (the pinsetter resets behind the cartoon); one watched from the menu
   holds the world still. The first cartoon of a session opens on its title card. */
import { AU } from '../core/audio.js';
import { FX } from '../core/fx.js';
import { INPUT } from '../core/input.js';
import { state, save } from '../core/state.js';
import { W, H, INK, COL, FONT, seg, lerp, E, rnd, text, Pen, oval, pin, MOTION, PLAY } from './kit.js';
import { makeSfx } from './sfx.js';
import { clipLoad } from './clip.js';
import { BOTTOMLESS } from './bottomless.js';
import { ITEXPLORED } from './itexplored.js';
import { MERCY } from './mercy.js';
import { TWOISLANDS } from './twoislands.js';
import { TAUNT } from './taunt.js';
import { ROLLCALL } from './rollcall.js';
import { NIBBLE } from './nibble.js';
import { GHOST } from './ghost.js';
import { NOTHUMBS } from './nothumbs.js';
import { EXPRESS } from './express.js';
import { HOMEVIDEO } from './homevideo.js';
import { OPERATORS } from './operators.js';
import { EMPLOYEE } from './employee.js';
import { HOTLINE } from './hotline.js';
import { PARDON } from './pardon.js';
import { SIDEDOOR } from './sidedoor.js';
import { CLIPPINGS } from './clippings.js';
import { FORECAST } from './forecast.js';
import { EULOGY } from './eulogy.js';
import { ROADTEST } from './roadtest.js';
import { OPENING } from './opening.js';
import { DOUBLEFEATURE } from './doublefeature.js';
import { SIGNEDFOR } from './signedfor.js';
import { HAMBONE } from './hambone.js';
import { DOORS } from './doors.js';
import { LIBRARY } from './library.js';
import { FIVEALARM } from './fivealarm.js';
import { PRESSCONF } from './pressconf.js';
import { TECHDIFF } from './techdiff.js';
import { CHANNELSURF } from './channelsurf.js';
import { CHAIN } from './chain.js';
import { MUSEUM } from './museum.js';
import { GLASS } from './glass.js';
import { LONGWAY } from './longway.js';
import { TENCOUNT } from './tencount.js';
import { DINNER } from './dinner.js';
import { REVISION } from './revision.js';
import { SPAREKEY } from './sparekey.js';
import { BUMPERS } from './bumpers.js';
import { STANDOFF } from './standoff.js';
import { WARSTORIES } from './warstories.js';
import { HALFTIME } from './halftime.js';
import { WITNESS } from './witness.js';
import { SKETCH } from './sketch.js';
import { isTrip, tripInit, tripCount, tripPick, tripPlayed } from './tripdeal.js';
import { TAKEANUMBER } from './takeanumber.js';
import { SERVICECHANGE } from './servicechange.js';
import { DEEPSTORAGE } from './deepstorage.js';
import { BREAKROOM } from './breakroom.js';

export const TOONS = { bottomless: BOTTOMLESS, itexplored: ITEXPLORED, mercy: MERCY, twoislands: TWOISLANDS, taunt: TAUNT, rollcall: ROLLCALL, nibble: NIBBLE, ghost: GHOST, nothumbs: NOTHUMBS, express: EXPRESS, homevideo: HOMEVIDEO, operators: OPERATORS, employee: EMPLOYEE, hotline: HOTLINE,
  pardon: PARDON, sidedoor: SIDEDOOR, clippings: CLIPPINGS, forecast: FORECAST, eulogy: EULOGY, roadtest: ROADTEST,
  opening: OPENING, doublefeature: DOUBLEFEATURE, signedfor: SIGNEDFOR, hambone: HAMBONE, doors: DOORS, library: LIBRARY,
  fivealarm: FIVEALARM, pressconf: PRESSCONF, techdiff: TECHDIFF, channelsurf: CHANNELSURF, chain: CHAIN, museum: MUSEUM, glass: GLASS, longway: LONGWAY, tencount: TENCOUNT, dinner: DINNER, revision: REVISION, sparekey: SPAREKEY, bumpers: BUMPERS, standoff: STANDOFF, warstories: WARSTORIES, halftime: HALFTIME, witness: WITNESS, sketch: SKETCH,
  takeanumber: TAKEANUMBER, servicechange: SERVICECHANGE, deepstorage: DEEPSTORAGE, breakroom: BREAKROOM };
const ORDER = ['bottomless', 'itexplored', 'mercy', 'twoislands', 'taunt', 'rollcall', 'nibble', 'ghost', 'nothumbs', 'express', 'homevideo', 'operators', 'employee', 'hotline', 'pardon', 'sidedoor', 'clippings', 'forecast', 'eulogy', 'roadtest', 'opening', 'doublefeature', 'signedfor', 'hambone', 'doors', 'library', 'fivealarm', 'pressconf', 'techdiff', 'channelsurf', 'chain', 'museum', 'glass', 'longway', 'tencount', 'dinner', 'revision', 'sparekey', 'bumpers', 'standoff', 'warstories', 'halftime', 'witness', 'sketch', 'takeanumber', 'servicechange', 'deepstorage', 'breakroom'];
/* what deals on what: the first play of each kind in a bowler's game always gets its cartoon, any later one one time
   in three (the design doc's "How they play"; the rest of the pools come as the cartoons do) */
const POOLS = { strike: ['bottomless', 'nothumbs', 'express', 'glass', 'longway', 'tencount', 'dinner'], gutter: ['itexplored', 'hotline', 'bumpers'], spare: ['mercy', 'homevideo', 'revision', 'sparekey'], split: ['twoislands', 'forecast', 'standoff'], nine: ['taunt', 'employee', 'warstories'], open: ['rollcall', 'operators', 'halftime'], few: ['nibble', 'eulogy', 'witness'], miss: ['ghost', 'roadtest', 'sketch'] };
/* special plays ("How they play": they outrank everything and deal every time): the outcome's tags, rarest first, what
   each deals, and the kind of ball it must be when the tag alone does not say (any ball thrown with focus is tagged
   focus; The Library is a focus throw that struck). A special pool deals each of its cartoons once a session (once it
   has played: one dealt and dropped, a lane left mid-reaction, is still to come); once it runs dry the play falls back
   to its ordinary pool and its odds. A pool deals in its own order: the streak's five escalate, one more each strike
   past the fourth (a fire, a press conference, the station off the air, every channel, a chain across Brooklyn) */
const SPECIAL = [['perfect', ['museum']], ['streak', ['fivealarm', 'pressconf', 'techdiff', 'channelsurf', 'chain']],
  ['fourbagger', ['hambone']], ['turkey', ['pardon']], ['messenger', ['signedfor']], ['focus', ['library'], 'strike'], ['splitmade', ['doors']],
  ['double', ['doublefeature']], ['brooklyn', ['sidedoor']], ['firststrike', ['opening']]];
/* the doc's "Fit": a cartoon about one kind of a ball, held back from its pool until that ball comes (then it goes
   first, once a session): The Clippings is a ringing 10 or 7, so it waits for a nine that rang */
const FITS = { nine: [['ringing', 'clippings']] };
const SPENT = new Set();
let DEALT = null;                         /* the last cartoon dealt and the ball it was dealt for, so it can know its ball */
const SEEN = new WeakMap();
/* the ball's trip home (tripdeal.js): one ball in every thirty the set follows the ball under the lanes. The count is in
   the save, so it carries from one evening to the next. A trip takes the place of its ball's ordinary cartoon (and does
   not use up that kind's first of the game); a special play keeps its own, and the trip is owed to the next ball. It is
   owed until it has played: one dealt and dropped (the lane left mid-reaction) is still to come */
const trip = () => (state.seen.trip = tripInit(state.seen.trip, Math.random));
export function dealCartoon(o, g) {
  if (!o || state.cartoons === false) return null;
  const owed = tripCount(trip(), Math.random); save();
  const tags = o.tags || [];
  let seen = g ? SEEN.get(g) : null; if (g && !seen) { seen = new Set(); SEEN.set(g, seen); }
  for (const [tag, ids, type] of SPECIAL) {
    if (!tags.includes(tag) || (type && o.type !== type)) continue;
    const id = ids.find((x) => !SPENT.has(x));
    if (id) { if (seen) seen.add(o.type); return dealt(id, o); }
  }
  if (owed) return dealt(tripPick(trip(), Math.random), o);
  const pool = POOLS[o.type]; if (!pool || !pool.length) return null;
  const first = seen ? !seen.has(o.type) : true; if (seen) seen.add(o.type);
  if (!first && Math.random() > 1 / 3) return null;
  const fit = (FITS[o.type] || []).find(([tag, id]) => tags.includes(tag) && !SPENT.has(id));
  if (fit) return dealt(fit[1], o);
  return dealt(fromBag(o.type, pool), o);
}
const dealt = (id, o) => { DEALT = { id, o }; return id; };
/* a pool deals every one of its cartoons once, in a shuffled order, before any comes round again, and never the same
   one twice running across the reshuffle (the design doc's rule) */
const BAGS = {}, LAST = {};
function fromBag(type, pool) {
  let bag = BAGS[type];
  if (!bag || !bag.length) {
    bag = BAGS[type] = pool.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = bag[i]; bag[i] = bag[j]; bag[j] = x; }
    if (bag.length > 1 && bag[bag.length - 1] === LAST[type]) { const x = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = x; }
  }
  const id = bag.pop(); LAST[type] = id; return id;
}
/* the menu's "watch": the next cartoon in the catalogue each time, starting at the newest (the four trips, which
   otherwise come one ball in thirty), then round through the rest */
let watchI = ORDER.indexOf('takeanumber');
export function watchLabel() { const S = TOONS[ORDER[watchI % ORDER.length]]; return 'No. ' + S.no + ' \u00b7 ' + S.title; }
export function watchPlay() { const id = ORDER[watchI++ % ORDER.length]; return cartoonPlay(id, { hold: true }); }

const ON_T = 0.26, TITLE_T = 1.05, OFF_T = 0.3, GUARD = 0.35;
export const CARTOON = {
  on: false, hold: false, covering: false, id: null, t: 0, title: false, freeze: -1, still: false, sessionSeen: false, onEnd: null, onOff: null,
  el: null, cv: null, cx: null, card: null, kc: null, tv: null, cab: null, grain: [], sfx: null, cueI: 0, ending: false, fadeT: 0,
};
const T = CARTOON;
/* for the tests, and for trying a trip: the count, and a way to owe one to the next ball */
T.trip = { state: trip, owe() { trip().owed = true; save(); } };

export function cartoonInit(stage) {
  const css = document.createElement('style');
  css.textContent = '#toon{position:absolute;inset:0;z-index:12;background:#04060A;opacity:0;transition:opacity .16s linear;touch-action:none;-webkit-touch-callout:none;}'
    + '#toon.on{opacity:1;}#toon canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}';
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'toon'; el.hidden = true;
  const cv = document.createElement('canvas'); el.appendChild(cv); stage.appendChild(el);
  /* the notch and the home indicator, as the page's own --top/--right/--bot/--left have them: the set keeps inside them */
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;padding:var(--top,0px) var(--right,0px) var(--bot,0px) var(--left,0px);';
  el.appendChild(probe); T.probe = probe;
  T.el = el; T.cv = cv; T.cx = cv.getContext('2d');
  T.card = document.createElement('canvas'); T.card.width = W; T.card.height = H; T.kc = T.card.getContext('2d');
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  el.addEventListener('pointerdown', (e) => { stop(e); cartoonSkip(); });
  for (const ev of ['pointerup', 'pointermove', 'pointercancel', 'click', 'contextmenu']) el.addEventListener(ev, stop);
  /* the film's grain: a few frames of it, made once */
  for (let k = 0; k < 4; k++) {
    const g = document.createElement('canvas'); g.width = 160; g.height = 120; const x = g.getContext('2d'), d = x.createImageData(160, 120);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); T.grain.push(g);
  }
  const redo = () => { if (T.on) { layout(); T.lastF = -1; try { draw(); } catch (e) {} } };
  window.addEventListener('resize', redo);   /* a paused set is redrawn too */
  try { if (document.fonts && document.fonts.load) for (const f of ['700 40px Caveat', '800 30px "Barlow Condensed"', '900 60px Fraunces']) document.fonts.load(f).catch(() => {}); } catch (e) {}
  /* the set's plate is drawn once a size: a font that arrives while it is up redraws it (it stayed the fallback face) */
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', redo); } catch (e) {}
  /* the rendered clips (clip.js), once the game's own loading is done: a cartoon whose clip is not in draws its card */
  setTimeout(() => clipLoad('strike'), 6000);
  /* #trip on the address: the first ball of this visit gets a trip (they come one ball in thirty otherwise) */
  try { if (location.hash === '#trip') trip().owed = true; } catch (e) {}
}

/* a cartoon's own hooks, where it has them (No Thumbs' clip): start(still, calm) as a play begins, tick(t, live, sfx)
   every frame with its own time (live false under a sheet and once it is ending), stop() when it is skipped or stops */
const hook = (S, k, ...a) => { if (S && S[k]) try { S[k](...a); } catch (e) { console.error(e); } };
/* opts: hold (the world stands still behind it), onOff (the set has begun to fade: what is behind it shows from here), onEnd (it is gone) */
export function cartoonPlay(id, opts) {
  const S = TOONS[id]; if (!S || !T.el) return false;
  opts = opts || {};
  if (T.on) cartoonStop();
  const mine = !!DEALT && DEALT.id === id;                       /* dealt for a ball (not watched from the menu) */
  PLAY.o = opts.o || (mine ? DEALT.o : null); if (mine) SPENT.add(id); DEALT = null;
  if (mine && isTrip(id)) { tripPlayed(trip(), id); save(); }       /* the trip that was owed has played */
  T.on = true; T.id = id; T.t = 0; T.hold = !!opts.hold; T.onEnd = opts.onEnd || null; T.onOff = opts.onOff || null; T.freeze = -1; T.still = false; T.cueI = 0; T.ending = false; T.fadeT = 0; T.stung = false;
  T.title = !T.sessionSeen && !isTrip(id); if (!isTrip(id)) T.sessionSeen = true;      /* a trip has its own opening: the evening's title card waits for the first ordinary cartoon */
  T.el.hidden = false; document.body.classList.add('toon-on'); T.lastF = -1; layout();
  requestAnimationFrame(() => { if (T.on && T.el) T.el.classList.add('on'); });
  T.sfx = makeSfx(); if (T.sfx) T.sfx.tvOn();
  T.hint = (state.seen.toonSkip || 0) < 3;
  hook(S, 'start', false, !!FX.calm);
  draw();
  return true;
}
/* a frame held still, for the tests and for picking a frame by eye */
export function cartoonStill(id, t, opts) {
  const S = TOONS[id]; if (!S || !T.el) return false;
  PLAY.o = (opts && opts.o) || null;
  T.on = true; T.still = true; T.id = id; T.hold = true; T.title = !!(opts && opts.title); T.onEnd = null; T.freeze = -1;
  T.el.hidden = false; T.el.classList.add('on'); document.body.classList.add('toon-on'); layout();
  hook(S, 'start', true, !!FX.calm);
  T.t = (T.title ? TITLE_T : 0) + t; draw();
  return true;
}
const showStart = () => (T.title ? TITLE_T : 0);
const showEnd = () => showStart() + TOONS[T.id].len;

export function cartoonSkip() {
  if (!T.on) return false;
  if (T.still) { cartoonStop(); return true; }
  if (T.ending || T.t < GUARD) return true;                    /* the tap that started it does not end it */
  T.freeze = T.t >= showStart() ? T.t - showStart() : -2;      /* the frame on the screen as it goes off */
  T.ending = true; T.t = showEnd(); hook(TOONS[T.id], 'stop');
  if (T.sfx) { T.sfx.kill(); T.sfx = makeSfx(); if (T.sfx) T.sfx.tvOff(); }
  if (!state.seen.toonSkip || state.seen.toonSkip < 3) { state.seen.toonSkip = 3; save(); }
  return true;
}
export function cartoonStop() {
  if (!T.on && T.el && T.el.hidden) return;
  hook(TOONS[T.id], 'stop');
  T.on = false; T.covering = false; T.still = false; T.ending = false; T.onOff = null;
  if (T.sfx) { T.sfx.kill(); T.sfx = null; }
  if (T.el) { T.el.classList.remove('on'); T.el.hidden = true; }
  /* the set's two screen-sized canvases are let go (about 10 MB on a phone at 2x); the next cartoon lays them out again */
  if (T.cv) { T.cv.width = 1; T.cv.height = 1; } if (T.cab) { T.cab.width = 0; T.cab.height = 0; } T.cab = null; T.tv = null;
  if (document.body.classList.contains('toon-on')) { document.body.classList.remove('toon-on'); try { window.dispatchEvent(new Event('toon-off')); } catch (e) {} }
}
/* per frame, from the main loop: live is false while a sheet is open over it */
export function cartoonTick(raw, live) {
  if (!T.on || T.still) return;
  const S = TOONS[T.id];
  if (!live) { T.covering = false; hook(S, 'tick', T.t - showStart(), false, T.sfx); return; }
  T.t += raw;
  hook(S, 'tick', T.t - showStart(), !T.ending, T.sfx);
  /* the cues: the title's sting, the cartoon's sounds, the set going off */
  const s0 = showStart(), tl = T.t - s0;
  if (T.title && !T.stung && T.t > 0.08) { T.stung = true; if (T.sfx) T.sfx.sting(); }
  if (!T.ending) while (T.cueI < S.cues.length && tl >= S.cues[T.cueI][0]) { const q = S.cues[T.cueI++]; const f = T.sfx && T.sfx[q[1]]; if (f) try { f.call(T.sfx, q[2]); } catch (e) {} }
  if (!T.ending && T.t >= showEnd()) { T.ending = true; T.freeze = S.len; if (T.sfx) T.sfx.tvOff(); if ((state.seen.toonSkip || 0) < 3) { state.seen.toonSkip = (state.seen.toonSkip || 0) + 1; save(); } }
  T.covering = T.t > 0.22 && !T.ending;
  if (T.ending && T.t >= showEnd() + OFF_T) {
    if (!T.fadeT) { T.fadeT = 1; T.el.classList.remove('on'); const off = T.onOff; T.onOff = null; if (off) try { off(); } catch (e) { console.error(e); } }
    else if (T.t >= showEnd() + OFF_T + 0.18) { const cb = T.onEnd; T.onEnd = null; cartoonStop(); T.stung = false; if (cb) try { cb(); } catch (e) { console.error(e); } return; }
  }
  /* the picture changes 24 times a second, so it is drawn 24 times a second; the set going on and off, every frame */
  const f = Math.floor(T.t * 24), trans = T.t < ON_T + 0.05 || T.ending;
  if (f === T.lastF && !trans) return;
  T.lastF = f; draw();
}

/* ---- the cabinet: a 4:3 screen in a set that fills the phone, with its controls below (held upright) or beside ---- */
function insets() {
  if (!T.probe) return [0, 0, 0, 0];
  const s = getComputedStyle(T.probe), n = (v) => Math.max(0, parseFloat(v) || 0);
  return [n(s.paddingTop), n(s.paddingRight), n(s.paddingBottom), n(s.paddingLeft)];
}
function layout() {
  const w = Math.max(200, window.innerWidth), h = Math.max(150, window.innerHeight), dpr = Math.min(2, window.devicePixelRatio || 1);   /* never a negative set */
  T.cv.width = Math.round(w * dpr); T.cv.height = Math.round(h * dpr); T.dpr = dpr;
  /* the room the set has: the screen inside the notch and the home indicator, less a hair */
  const [it, ir, ib, il] = insets(), m = 4, L = il + m, top = it + m, aw = Math.max(120, w - il - ir - m * 2), ah = Math.max(90, h - it - ib - m * 2);
  const portrait = h > w * 1.02;
  let tw, th, bez, sw, sh, panel, x, y;
  if (portrait) {
    /* upright the width is all there is, so the glass runs the width of the screen: the case's sides go off its edges,
       the bezel shows above and below, the panel under it (the picture was 329 x 247 on a 390-wide phone; now 382 x 287) */
    sw = aw; sh = sw * 0.75; bez = Math.max(10, Math.min(22, sw * 0.05)); panel = Math.max(78, sw * 0.34); th = sh + bez * 2 + panel;
    if (th > ah) { const k = ah / th; sw *= k; sh *= k; bez *= k; panel *= k; th = ah; }
    tw = sw + bez * 2; x = L + (aw - sw) / 2 - bez; y = top + (ah - th) / 2;
  } else {
    /* on its side the height is all there is: a thin bezel top and bottom, the panel at the side */
    bez = Math.max(8, Math.min(16, ah * 0.035)); th = ah; sh = th - bez * 2; sw = sh * 4 / 3; panel = Math.max(80, sh * 0.3); tw = sw + bez * 2 + panel;
    if (tw > aw) { const k = aw / tw; tw *= k; th *= k; bez *= k; sw *= k; sh *= k; panel *= k; }
    x = L + (aw - tw) / 2; y = top + (ah - th) / 2;
  }
  T.tv = { x, y, w: tw, h: th, bez, panel, portrait, sx: x + bez, sy: y + bez, sw, sh, vw: w, vh: h };
  /* the set, drawn once a size (the last one zeroed first: iOS counts a canvas against its memory until it is collected) */
  if (T.cab) { T.cab.width = 0; T.cab.height = 0; }
  const cab = document.createElement('canvas'); cab.width = T.cv.width; cab.height = T.cv.height; const c = cab.getContext('2d');
  c.scale(dpr, dpr); drawCabinet(c, T.tv); T.cab = cab;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawCabinet(c, tv) {
  const { x, y, w, h, bez, sx, sy, sw, sh, portrait } = tv, u = Math.min(sw, sh) / 100;
  /* the room is dark; the set lights it */
  c.fillStyle = '#04060A'; c.fillRect(0, 0, tv.vw, tv.vh);
  const gl = c.createRadialGradient(sx + sw / 2, sy + sh / 2, sw * 0.2, sx + sw / 2, sy + sh / 2, Math.max(tv.vw, tv.vh) * 0.8);
  gl.addColorStop(0, 'rgba(110,150,210,0.16)'); gl.addColorStop(1, 'rgba(110,150,210,0)'); c.fillStyle = gl; c.fillRect(0, 0, tv.vw, tv.vh);
  /* the case */
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2A2D35'); g.addColorStop(1, '#14161B');
  rr(c, x, y, w, h, Math.max(10, u * 7)); c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = '#000'; c.stroke();
  rr(c, x + 2, y + 2, w - 4, h - 4, Math.max(9, u * 6.5)); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,0.08)'; c.stroke();
  /* the bezel round the glass */
  rr(c, sx - bez * 0.45, sy - bez * 0.45, sw + bez * 0.9, sh + bez * 0.9, Math.max(8, u * 5)); c.fillStyle = '#0B0C10'; c.fill();
  /* the panel: speaker grille, the plate, two knobs, the lamp */
  const px = portrait ? sx : sx + sw + bez, py = portrait ? sy + sh + bez : sy, pw = portrait ? sw : tv.panel - bez, ph = portrait ? tv.panel - bez : sh;
  T.panel = { px, py, pw, ph };
  const gx = portrait ? px : px + pw * 0.12, gy = portrait ? py + ph * 0.12 : py + ph * 0.5, gw = portrait ? pw * 0.56 : pw * 0.76, gh = portrait ? ph * 0.62 : ph * 0.36;
  rr(c, gx, gy, gw, gh, 6); c.fillStyle = '#101216'; c.fill();
  c.fillStyle = '#05060A'; const slots = portrait ? 6 : 9; for (let i = 0; i < slots; i++) { const yy = gy + gh * (0.12 + 0.78 * i / (slots - 1)); rr(c, gx + gw * 0.06, yy - 1.5, gw * 0.88, 3, 1.5); c.fill(); }
  const kx = portrait ? px + pw * 0.66 : px + pw * 0.5, ky = portrait ? py + ph * 0.42 : py + ph * 0.18;
  const plate = (cx, cy, room) => {
    let fs = Math.max(11, Math.min(portrait ? pw * 0.062 : pw * 0.13, 26));
    c.font = 'italic 800 ' + fs + 'px ' + FONT.cond; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText('SCORE-O-TRON').width; if (tw > room) { fs *= room / tw; c.font = 'italic 800 ' + fs + 'px ' + FONT.cond; }   /* the name fits its side of the panel */
    const tg = c.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2); tg.addColorStop(0, '#F4F6FA'); tg.addColorStop(1, '#8A93A3');
    c.fillStyle = tg; c.fillText('SCORE-O-TRON', cx, cy); c.fillStyle = COL.ember; c.font = '800 ' + Math.round(fs * 0.62) + 'px ' + FONT.cond; c.fillText('2000', cx, cy + fs * 0.82);
  };
  if (portrait) {
    plate(px + pw * 0.78, py + ph * 0.2, pw * 0.38);
    for (const [k, xx] of [[0, px + pw * 0.7], [1, px + pw * 0.9]]) knob(c, xx, py + ph * 0.6, Math.min(ph * 0.17, pw * 0.07), k);
    lamp(c, px + pw * 0.615, py + ph * 0.6);
    /* hung from the ceiling, like the monitors over the lanes */
    const mx = x + w / 2, top = Math.max(0, y - Math.min(y, 400));
    if (y > 30) {
      const pg = c.createLinearGradient(mx - 9, 0, mx + 9, 0); pg.addColorStop(0, '#15171C'); pg.addColorStop(0.5, '#3A3E48'); pg.addColorStop(1, '#15171C');
      c.fillStyle = pg; c.fillRect(mx - 8, top, 16, y - top + 4);
      rr(c, mx - 34, y - 14, 68, 18, 5); c.fillStyle = '#23262E'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#000'; c.stroke();
    }
  } else {
    plate(px + pw * 0.5, py + ph * 0.08, pw * 0.9);
    knob(c, px + pw * 0.5, py + ph * 0.32, Math.min(pw * 0.2, ph * 0.08), 0);
    lamp(c, px + pw * 0.5, py + ph * 0.94);
  }
  T.hintAt = portrait ? [px + pw * 0.28, py + ph * 0.86] : [px + pw * 0.5, py + ph * 0.44];
}
function knob(c, x, y, r, k) {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#4A4E58'); g.addColorStop(1, '#16181D');
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#000'; c.stroke();
  const a = -Math.PI / 2 + (k ? 0.9 : -0.6); c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); c.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); c.lineWidth = Math.max(1.5, r * 0.14); c.strokeStyle = '#C9CED8'; c.stroke();
}
function lamp(c, x, y) {
  const g = c.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, 'rgba(255,90,80,1)'); g.addColorStop(0.4, 'rgba(255,60,50,0.6)'); g.addColorStop(1, 'rgba(255,60,50,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill();
}

/* ---- a frame ---- */
function draw() {
  const S = TOONS[T.id]; if (!S) return;
  MOTION.calm = !!FX.calm;                                        /* the cartoon's shakes, flashes and pushes follow Reduce motion */
  const k = T.kc, s0 = showStart();
  k.save(); k.setTransform(1, 0, 0, 1, 0, 0);
  /* the picture: the title, the cartoon, or the frame it went off on */
  if (T.title && T.t < s0 && !T.ending) titleCard(k, T.t, S);
  else {
    let tl = T.ending ? T.freeze : T.t - s0;
    if (tl === -2) titleCard(k, TITLE_T - 0.01, S);
    else { tl = Math.max(0, Math.min(S.len, tl)); try { S.draw(k, tl); } catch (e) { console.error(e); k.fillStyle = '#000'; k.fillRect(0, 0, W, H); } }
  }
  k.restore();
  film(k, T.t);
  composite();
}
/* the film: weave, flicker, grain, a speck of dirt now and then */
function film(k, t) {
  const f = Math.floor(t * 24), calm = FX.calm;
  k.save();
  if (!calm) { const fl = 0.02 + 0.03 * rnd(f, 3, 1); k.fillStyle = 'rgba(20,10,0,' + fl + ')'; k.fillRect(0, 0, W, H); }
  k.globalAlpha = 0.085; k.globalCompositeOperation = 'overlay'; k.drawImage(T.grain[calm ? 0 : f % T.grain.length], 0, 0, W, H);
  k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1;
  if (!calm && rnd(f, 5, 1) > 0.72) { const n = 1 + Math.floor(rnd(f, 5, 2) * 2); k.fillStyle = 'rgba(20,14,10,0.75)'; for (let i = 0; i < n; i++) { k.beginPath(); k.ellipse(rnd(f, 6, i) * W, rnd(f, 7, i) * H, 0.8 + rnd(f, 8, i) * 2.2, 0.8 + rnd(f, 9, i) * 1.6, rnd(f, 10, i) * 3, 0, Math.PI * 2); k.fill(); } }
  if (!calm && rnd(f, 11, 1) > 0.965) { const x = rnd(f, 12, 1) * W; k.fillStyle = 'rgba(255,250,235,0.35)'; k.fillRect(x, 0, 1.2, H); }
  const v = k.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  k.fillStyle = v; k.fillRect(0, 0, W, H);
  k.restore();
}
/* the set: the cabinet, then the picture on the glass, the set coming on or going off, the scanlines, the glass */
function composite() {
  const c = T.cx, tv = T.tv, d = T.dpr; if (!tv) return;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(T.cab, 0, 0); c.setTransform(d, 0, 0, d, 0, 0);
  const { sx, sy, sw, sh } = tv, r = Math.max(6, Math.min(sw, sh) * 0.045);
  c.save(); rr(c, sx, sy, sw, sh, r); c.clip();
  c.fillStyle = '#020304'; c.fillRect(sx, sy, sw, sh);
  /* on: a dot, a line, the picture; off: the other way */
  let vx = 1, vy = 1, white = 0, fade = 1;
  if (FX.calm) {
    /* Reduce motion: the picture fades up and down, without the white flash and the collapse to a line */
    if (T.t < ON_T && !T.still) fade = seg(T.t, 0, ON_T);
    if (T.ending) fade = 1 - seg(T.t - showEnd(), 0, 0.24);
  } else {
    if (T.t < ON_T && !T.still) { const a = seg(T.t, 0, 0.09), b = seg(T.t, 0.07, ON_T); vx = E.out3(a); vy = Math.max(0.012, E.out3(b)); white = 1 - b; }
    if (T.ending) { const o = T.t - showEnd(); const a = seg(o, 0, 0.13), b = seg(o, 0.11, 0.24); vy = Math.max(0.01, 1 - E.in3(a)); vx = Math.max(0.006, 1 - E.in3(b)); white = Math.max(a, 0) * (1 - seg(o, 0.24, OFF_T)); if (o > 0.26) { vx = 0; } }
  }
  if (vx > 0 && fade > 0) {
    c.globalAlpha = fade;
    const f = Math.floor(T.t * 24), wx = FX.calm ? 0 : (rnd(f, 21, 1) - 0.5) * sw * 0.0025, wy = FX.calm ? 0 : (rnd(f, 22, 1) - 0.5) * sh * 0.004;
    const dw = sw * vx, dh = sh * vy;
    c.imageSmoothingEnabled = true; c.drawImage(T.card, sx + (sw - dw) / 2 + wx, sy + (sh - dh) / 2 + wy, dw, dh);
    if (white > 0) { c.fillStyle = 'rgba(235,245,255,' + Math.min(0.9, white) + ')'; c.fillRect(sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh); }
    c.globalAlpha = 1;
  }
  /* the scanlines, the glass's falloff and its shine */
  c.fillStyle = 'rgba(0,0,0,0.16)'; const step = Math.max(2, sh / 160); for (let yy = sy; yy < sy + sh; yy += step) c.fillRect(sx, yy, sw, step * 0.42);
  const v = c.createRadialGradient(sx + sw / 2, sy + sh / 2, Math.min(sw, sh) * 0.42, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = v; c.fillRect(sx, sy, sw, sh);
  const gl = c.createLinearGradient(sx, sy, sx + sw * 0.6, sy + sh * 0.7); gl.addColorStop(0, 'rgba(255,255,255,0.09)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gl; c.fillRect(sx, sy, sw, sh);
  /* the station's bug, once the title has gone */
  if (!(T.title && T.t < showStart()) && vx >= 1 && vy >= 1 && fade >= 1) { c.globalAlpha = 0.45; c.font = '800 ' + Math.max(9, sh * 0.04) + 'px ' + FONT.cond; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillStyle = '#F2E6CF'; c.fillText('S-O-T 2000', sx + sw - sh * 0.05, sy + sh - sh * 0.04); c.globalAlpha = 1; }
  c.restore();
  rr(c, sx, sy, sw, sh, r); c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.stroke();
  if (T.hint && T.hintAt && !T.still) {
    const names = INPUT.names(), word = INPUT.mode === 'touch' ? 'TAP TO SKIP' : names.a.toUpperCase() + ' TO SKIP';
    let fs = Math.max(10, Math.min(14, sh * 0.045)); c.font = '700 ' + fs + 'px ' + FONT.cond;
    const room = (tv.portrait ? tv.w * 0.5 : tv.panel) - 10, tw = c.measureText(word).width;
    if (tw > room) { fs *= room / tw; c.font = '700 ' + fs + 'px ' + FONT.cond; }               /* it fits the panel */
    c.globalAlpha = 0.55; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#E6D6B8';
    c.fillText(word, T.hintAt[0], T.hintAt[1]); c.globalAlpha = 1;
  }
}

/* the name, fitted to the ribbon: it was set at 66 px whatever its length, and anything over about ten letters ran
   off both ends (OPERATORS ARE STANDING BY was cut to "ATORS ARE STANDI"). One line at 66 px when it fits the 440 px
   between the ribbon's folds; one line shrunk down to 40 px (two lines are never bigger); under that, two lines split at the space that keeps the
   longer short, at whatever size fits both inside the ribbon's 92 px (never under 30). Measured every frame, so a face
   that arrives late refits */
const RIB_W = 440, RIB_H = 84, TITLE_PX = 66, TITLE_ONE = 40, TITLE_MIN = 30;
function titleOnRibbon(c, s) {
  const o = { font: FONT.display, weight: 900, col: '#7A2E2E', outline: 0 };
  c.font = '900 ' + TITLE_PX + 'px ' + FONT.display;
  const w1 = c.measureText(s).width, one = Math.min(TITLE_PX, TITLE_PX * RIB_W / Math.max(1, w1));
  const sp = []; for (let i = 0; i < s.length; i++) if (s[i] === ' ') sp.push(i);
  if (one >= TITLE_ONE || !sp.length) { text(c, s, 0, -6, Math.max(TITLE_MIN, one), o); return; }
  let best = null;
  for (const i of sp) { const a = s.slice(0, i), b = s.slice(i + 1), w = Math.max(c.measureText(a).width, c.measureText(b).width); if (!best || w < best.w) best = { a, b, w }; }
  const px = Math.max(TITLE_MIN, Math.min(TITLE_PX, TITLE_PX * RIB_W / best.w, RIB_H / 2.1));
  text(c, best.a, 0, -6 - px * 0.52, px, o); text(c, best.b, 0, -6 + px * 0.52, px, o);
}
export const TITLE_FIT = { RIB_W, RIB_H, TITLE_MIN };          /* for the checks */

/* ---- the title card: rays, a ribbon, the name ---- */
export function titleCard(c, t, S) {
  const cx = W / 2, cy = H / 2 + 10;
  c.fillStyle = COL.honey; c.fillRect(0, 0, W, H);
  const calm = FX.calm, n = 24, a0 = calm ? 0 : t * 0.35;           /* Reduce motion: the rays hold still */
  c.fillStyle = COL.ember;
  for (let i = 0; i < n; i += 2) { const a = a0 + (i / n) * Math.PI * 2, b = a0 + ((i + 1) / n) * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 900, cy + Math.sin(a) * 900); c.lineTo(cx + Math.cos(b) * 900, cy + Math.sin(b) * 900); c.closePath(); c.fill(); }
  const g = c.createRadialGradient(cx, cy, 30, cx, cy, 420); g.addColorStop(0, 'rgba(255,240,200,0.55)'); g.addColorStop(1, 'rgba(60,20,0,0.25)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* the headpin, peeking over the ribbon from behind it */
  const peek = (calm ? E.out2 : E.back)(seg(t, 0.38, 0.6));          /* Reduce motion: no overshoot */
  if (peek > 0) pin(c, cx + 214, cy - 44 + (1 - peek) * 70, 70, { id: 2010, cap: true, look: [-0.6, 0.3], mouth: 'smile', brows: 'up' });
  const pop = E.back(seg(t, 0.06, 0.34)), s = calm ? 1 : lerp(0.2, 1, pop);
  c.save(); if (calm) c.globalAlpha *= seg(t, 0.06, 0.24); c.translate(cx, cy); c.scale(s, s);
  /* the ribbon */
  new Pen(c, 2001).m(-250, -46).q(0, -66, 250, -46).l(262, 46).q(0, 26, -262, 46).z().fill(COL.cream).ink(4);
  new Pen(c, 2002).m(-250, -46).l(-300, -24).l(-280, 6).l(-300, 36).l(-262, 46).z().fill('#E6D6B8').ink(3.5);
  new Pen(c, 2003).m(250, -46).l(300, -24).l(280, 6).l(300, 36).l(262, 46).z().fill('#E6D6B8').ink(3.5);
  titleOnRibbon(c, S.title.toUpperCase());
  c.restore();
  const k2 = seg(t, 0.2, 0.45);
  c.save(); c.globalAlpha = k2;
  text(c, 'SCORE-O-TRON 2000 PRESENTS', cx, 96, 22, { font: FONT.cond, weight: 800, col: INK });
  text(c, 'A RED HOOK INK & PAINT CARTOON · NO. ' + (S.no || 1), cx, H - 70, 20, { font: FONT.cond, weight: 800, col: INK });
  c.restore();
}
