/* ============================================================
   KINGS COUNTY LANES — Brooklyn, one evening in deep autumn
   A low-poly bowling alley you can walk around, with a lane
   that runs on real physics. Made in Brooklyn Games.
   Boot: save → renderer → room → people → lane → input → the front door (menu/menu.js) → loop.
   ============================================================ */
import './bowling/exact.js';                 /* first: Math's sin, cos, atan2, hypot and pow made exact before anything is built (friends by link) */
import * as THREE from 'three';
import { state, COMFORT, BUILD, EVENING, loadSave, save, saveNow, startOver, once, freshEvening, later } from './core/state.js';
import { initThree, scene, cam, renderer, canvas, makeGrain, setOutlines, setWobble, gpuWatch, RES, PAL, draw, CRISP } from './core/render.js';
import { bindInput, INPUT, IN, PADS, dropInput } from './core/input.js';
import { navSheet, sheetNavTick, sheetNavPress, sheetNavKey, sheetNavBack, sheetTopSince, NAVB } from './core/sheetnav.js';
import { bagIsOpen, bagClose } from './bowling/bag.js';
import { TV } from './core/tv.js';
import { PADCHECK } from './core/padcheck.js';
import { AU, BEAT, MUSIC } from './core/audio.js';
import { FX, TIME } from './core/fx.js';
import { $, sheet, anySheetOpen, probeUp, closeAll, UI, DLG, BUB, PANELS, buildMenu, drawScore } from './core/ui.js';
import { GOV, govApply, govBoot, govTick, govSave, WAKE, statsTick } from './core/gov.js';
import { buildHub, hubTick, INTER, LANES, LIVE, ROOM, LANE, laneMonitor } from './world/hub.js';
import { buildStreet, streetTick, streetCarBy, streetShown, streetLow } from './world/street.js';
import { SUBWAY, subwayIn } from './street/subway.js';
import { buildPlayer, playerTick, P, placePlayer, playerFace, playerShoes } from './world/player.js';
import { JR, jrTick, jrGhost } from './world/jr.js';
import { castTick, castLoad, CAST_TEST, RIDE_BODIES } from './world/cast.js';
import { hubCamTick, hubCamReset, CAMH } from './world/camera.js';
import { buildNPCs, npcTick, npcTalk, projectHead, TOWN } from './world/npcs.js';
import { ALLEY, TROPHIES, REALMS, TRIALS, pick, fill } from './world/lore.js';
import { initPhysics, PHYS, rack, settlePins, throwBall, physTick, atRest, readPins, stopBall, setLane } from './bowling/physics.js';
import { oilLane, wear } from './bowling/oil.js';
import { BALLS, byId, current as curBall, unlocked, nextBall as nextRackBall, choose as chooseBall, statBars, dressBall, earnShort } from './bowling/balls.js';
import { classify } from './bowling/outcomes.js';
import { throwInit, throwKeyA, THROW, setBoard, throwAbort } from './bowling/throw.js';
import { MATCH, matchInit, matchStart, matchQuit, matchTick, matchPressB, matchBDown, matchAgain, matchLeave, matchPause, matchCoach, matchFresh, matchCartoons, deckStory, laneLabel, laneMode, passGo, idleMonitors, matchEndNow, matchPassNow } from './bowling/match.js';
import { dailyDone, dailyNum, dailyLabel } from './bowling/daily.js';
import { frameMarks } from './bowling/scoring.js';
import { BCAM, bcamSet } from './bowling/cameras.js';
import { returnInit, returnTick } from './bowling/ballreturn.js';
import { cartoonInit, cartoonTick, cartoonPlay, cartoonStill, cartoonStop, cartoonSkip, CARTOON, watchPlay, watchLabel, toonsEager, toonLoadAll, cartoonFresh } from './cartoons/player.js';
import { MENU, MENU_TEST, menuInit, menuOpen, menuClose, menuTick, menuSelect, menuBack, menuKey, menuInside, menuOutside, menuMuffle, menuRefresh } from './menu/menu.js';
import { RIDE, rideInit, rideStart, rideTick, ridePress, rideStop, rideSeek, rideShots, rideShot } from './ride/ride.js';
import { LINK, linkRead, posPrefetch, posVeil, posGo } from './ride/link.js';

const stage = $('stage');
/* hosted: inside Place of Sands (?from=pos), the title never shows, the whole ride in plays, and the stair is the way
   back. The two pages talk through postMessage: this one says ready, arrived and exit; the other says enter (play
   the ride in again) and resume-ready (it can take the player back, which lets the ride home out of the tunnel) */
/* hosted: Place of Sands frames this page with ?from=pos and says when to enter. Only a page that frames it hosts it:
   the same address opened on its own (a new tab, a link) is the game standalone, at the front door, and the stair home
   ends there; before, it waited on a black curtain for a frame that was not there */
const FRAMED = (() => { try { return window.parent != null && window.parent !== window; } catch (e) { return true; } })();
const HOST = { on: /[?&]from=pos\b/.test(location.search) && FRAMED, auto: /[?&]enter\b/.test(location.search), resumeReady: false, post(kcl, data) { try { if (window.parent && window.parent !== window) window.parent.postMessage(Object.assign({ kcl }, data || {}), '*'); } catch (e) {} } };
let clock = null, tAcc = 0, beatPh = 0, lastBeatSt = -1, bulbPulse = 0, posT = 0, nearest = null, lastHint = '', ambT = 6;
let trophyIdx = 0, handoverDone = false;
let laneArm = null;        /* a lane pressed once while a game is saved on another lane: the prompt asks, the next press starts it */
const LANE_ARM_MS = 4000;
const laneArmed = (i) => !!laneArm && laneArm.i === i && Date.now() - laneArm.t < LANE_ARM_MS;
const CONFIRM_GAP = 400;          /* a confirm's second press no sooner than this after the first: a bounce or a double tap can't confirm */

function boot() {
  window.__cpxBeforeGame = !!window.CPX;                            /* the prompt module started before any of this (index.html) */
  if (!HOST.on && !FRAMED) linkRead();                               /* off Place of Sands' A: ?ride=in&day=, read once and taken off */
  loadSave(); COMFORT.load(); COMFORT.apply(); TV.init();
  $('sigBuild').textContent = BUILD;
  initThree($('gl')); makeGrain();
  gpuWatch(() => saveNow());
  setOutlines(state.ink !== false); setWobble(state.wobble !== false);
  FX.haptics = state.haptics;
  let sysCalm = false; try { sysCalm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  FX.setCalm(state.calm != null ? state.calm : sysCalm);
  buildHub((G, S, ST, SS) => buildStreet(G, S, ST, SS)); buildPlayer(); buildNPCs();
  FX.init(); cartoonInit(stage); rideInit(stage);
  initPhysics(); dressBall(PHYS.ballMesh); returnInit(); throwInit(); matchInit();
  bindInput(); bindUI(); bindBallCard(); bindVisibility(); bindHost();
  if (HOST.on) castLoad(RIDE_BODIES, { now: true });               /* hosted, the ride in is the first thing: its bodies come now */
  /* a mouse and a keyboard: start on the keys, so a desktop does not open on a thumb-stick it cannot use (the first touch
     switches to touch, the first keypress back) */
  try { if (matchMedia('(hover: hover) and (pointer: fine)').matches && !navigator.maxTouchPoints) INPUT.setMode('keys'); } catch (e) {}
  INPUT.home = INPUT.mode;                                   /* what a pad that goes hands back to (a console keeps waiting for its pad) */
  INPUT.onPadPress = () => { AU.start(); TV.fs(false); };      /* and while Big screen is on, full screen (a pad press may not count: tv.js) */                  /* each press asks for the sound (a browser may count only some presses) */
  INPUT.onLost = () => { matchPause(); UI.say('The controller went quiet.', 2.8); };      /* a throw being made is called off, not thrown */
  cpxOn('back', () => { if (anySheetOpen()) pressB('pad'); });      /* Back caught by the guard (a remote's Back, a Switch's B): a pad's B on the top sheet */
  govBoot(); GOV.liveFn = () => (state.started || MENU.on) && !anySheetOpen() && !document.hidden && !CARTOON.on;      /* the front door is the game too: the picture is sized to the phone there */   /* the cartoon's frames are not the scene's */ GOV.onStage = (s) => { LIVE.pendOk = s < GOV.max; for (const sp of LIVE.pendants) sp.visible = LIVE.pendOk && !LIVE.dim; };
  $('stats').classList.toggle('on', !!state.stats);
  hubCamReset();
  if (location.hash === '#stats') { state.stats = true; $('stats').classList.add('on'); }
  /* the front door: the menu is written on the alley's entrance and the things inside (menu/menu.js) */
  menuInit({ lane: menuLane, walk: menuWalk, opts: settingsOpts, players: () => { bowlersShow(); lastHint = ''; }, ball: () => {} });
  PADCHECK.init(); INPUT.checkOpen = () => PADCHECK.isOpen();
  if (/^#check$/i.test(location.hash || '')) setTimeout(() => PADCHECK.open(), 0);      /* #check on the address: the controller test straight away */
  padHintSync(); cpxOn('change', padHintSync); cpxCall('titleReady');     /* the prompt: its line on the title, its flash on an Xbox counted from here */
  requestAnimationFrame(loop);
  /* the title card was up before the game was (index.html's inline script): it goes, and the evening starts on the
     sidewalk. A tap on Bowl now while it loaded still goes straight to a lane, as it always did */
  const B = window.__BKBOOT;
  if (B && B.done) { B.done(); const p = B.pending; B.pending = null; if (HOST.on) { titleAway(true); hostBoot(); } else if (LINK.rideIn) { titleAway(true); rideInBoot(); } else if (p === 'bowlNow') { titleAway(true); bowlNow(); } else { titleAway(); menuOpen({ intro: true }); } }
  else { document.documentElement.classList.remove('booting'); if (HOST.on) { titleAway(true); hostBoot(); } else if (LINK.rideIn) { titleAway(true); rideInBoot(); } else { titleAway(); menuOpen({ intro: true }); } }
  /* a test hook; it does nothing unless a test calls it */
  window.__BK = { BCAM, state, P, MATCH, PADS, INPUT, endNow: matchEndNow, startOver: eveningAgain, passNow: matchPassNow, topSince: sheetTopSince, TV, check: PADCHECK, fx: FX, ui: UI, evening: EVENING, PHYS, THROW, JR, start: startGame, bowlNow, lane: (i) => matchStart(i, false), bowl: testBowl, lanes: lanesOpen, pickLane: startLane, quit: () => matchQuit(true), again: matchAgain, leave: matchLeave, pass: passGo, board: (b) => setBoard(b, true), sim: testSim, snapshot, go: (x, z) => placePlayer(x, z, P.yaw), press: pressB, TIME, GOV, cam, scene, cast: CAST_TEST, info: () => renderer.info.render,
    toon: { play: (id) => cartoonPlay(id || 'bottomless', { hold: true }), still: cartoonStill, stop: cartoonStop, T: CARTOON },
    menu: Object.assign({ M: MENU, open: menuOpen, close: menuClose, select: menuSelect, back: menuBack }, MENU_TEST),
    ride: { link: LINK, start: (mode, opts) => startRide(mode, opts), press: ridePress, stop: rideStop, seek: rideSeek, shots: rideShots, shot: rideShot, home: rideHome, R: RIDE, HOST } };
  if (location.hash === '#probe') import('./bowling/probe.js').then((m) => m.probeSheet());      /* the probe (friends by link): loaded only here */
}


/* ---------- the A train: in from Rockaway, the opening, the way home ---------- */
/* hosted: the page waits dark for the other page to say enter (so it can be opened early, out of sight); then the
   whole ride in, with the beat at Mott Av. `&enter` on the address starts it at boot instead */
function hostBoot() { $('curtain').classList.add('on'); if (HOST.auto) rideIn(); }
function rideIn() {
  $('curtain').classList.remove('on'); hostPark(false);
  startRide('in', { onEnd: (res) => { afterRide(res); HOST.post('arrived', { res: res.res, vant: res.vant }); } });
}
/* off Place of Sands' A: the ride in at once, in Rockaway's light at its day (ride.js), the station's sign on its sky
   until the ride's first shot is up; the first arrival still gets the alley's lines (begin, not startGame's quick start) */
function rideInBoot() {
  begin();
  startRide('in', { day: LINK.day, begin: () => {
    const c = $('rideIn'); if (!c) return;
    c.classList.add('gone'); setTimeout(() => document.documentElement.classList.remove('ride-in'), 700);
  } });
}
/* behind the curtain (before enter, and after exit) the game is parked: no input, no sound, the record paused */
function hostPark(on) {
  HOST.parked = on; INPUT.locked = on; P.lock = on; MUSIC.hold = on; MUSIC.sync();
  try { if (AU.ctx) { if (on) { if (AU.ctx.state === 'running') AU.ctx.suspend(); } else AU.start(); } } catch (e) {}
}
/* the menu's ride, and the tests': the whole ride, ending on the street */
function startRide(mode, opts) {
  if (MENU.on) menuClose();
  if (!state.started) startGame(true);
  if (MATCH.on) matchQuit(false);
  closeAll(); DLG.hide(); UI.hud(false);
  return rideStart(Object.assign({ mode: mode || 'watch', onEnd: (res) => afterRide(res) }, opts || {}));
}
/* off the train and up the stair: the street, the prompts, and the first time, how to get about */
function afterRide(res) {
  UI.hud(true); hubCamReset(); lastHint = ''; state.pos = { x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3) }; save();
  if (res && res.mode === 'home') return;
  if (LINK.rideIn && !handoverDone) { handoverDone = true; handoverSay(); }      /* off Place of Sands' A on an Xbox: hold Menu, said on the street */
  if (once('opening')) {
    state.seen.hubHow = 1;
    ['Broadway Junction. The alley is up the block, under the sign.', ALLEY.intro[0], howLine(true), ALLEY.intro[1]].forEach((line, i) => later(() => { if (!MATCH.on && state.started && !RIDE.on) UI.say(line, 3.6); }, 500 + i * 3900));
  }
  else UI.say(pick(['Evening. The alley is up the block.', 'The carpet remembers you.', 'Lane five is still open.']), 2.6);
}
/* the prompt module (vendor/controller-prompt.js, started by core/cpx.js): every call checked, it may not have started */
function cpxCall(fn, ...a) { try { return window.CPX && typeof window.CPX[fn] === 'function' ? window.CPX[fn](...a) : undefined; } catch (e) { return undefined; } }
function cpxOn(ev, fn) { cpxCall('on', ev, () => { try { fn(); } catch (e) {} }); }
const isXbox = () => { try { return /Xbox/i.test(navigator.userAgent); } catch (e) { return false; } };
/* the title's line: the hand-over on an Xbox until the pad reaches the page (then A presses Bowl now, and the line goes) */
function padHintSync() {
  const h = $('padHint'); if (!h) return;
  const l = cpxCall('view') && cpxCall('view').pad !== 'in' ? String(cpxCall('plaqueLine') || '') : '';
  if (h.textContent !== l) h.textContent = l; h.hidden = !l;
}
/* the ride in never shows the title, so on an Xbox the hand-over is said on the street: from 2.6 s, up to three times
   12 s apart, while no pad has reached the page and nothing is open over the alley (Place of Sands' kit, off its A) */
function handoverSay() {
  if (!isXbox() || !window.CPX) return;
  let n = 0; const g = EVENING.gen;
  const say = () => {
    if (g !== EVENING.gen || n >= 3 || (cpxCall('view') || {}).pad === 'in') return;
    if (!anySheetOpen() && !DLG.open && !RIDE.on && !CARTOON.on && !MENU.on) { const w = cpxCall('words'); const l = w && w.plaque && w.plaque.wait; if (l) { UI.say(l, 4); n++; } }
    setTimeout(say, 12000);
  };
  setTimeout(say, 2600);
}
/* the stair on the street: the ride home. Hosted, it ends with the other page taking the player back; on its own it
   goes on to Place of Sands when its page is beside this one (the tunnel waits for it, a minute at most, as for a host:
   ride/link.js), under its sky; anything else ends the evening, back at the front door */
function rideHome() {
  if (RIDE.on) return;
  if (MATCH.on) matchQuit(false);
  closeAll(); DLG.hide(); UI.hush();
  UI.hud(false);
  if (HOST.on) HOST.post('leaving');                              /* the other page can get ready (and say so) while the ride plays */
  const onward = !HOST.on;
  if (onward) posPrefetch();
  rideStart({ mode: 'home', wait: HOST.on ? () => HOST.resumeReady : () => LINK.pos !== 'loading',
    outro: onward ? { t: 0.4, fn: () => { if (LINK.pos === 'ready') posVeil(0.4); } } : null, onEnd: (res) => {
    state.pos = null; save();
    if (onward && LINK.pos === 'ready') { state.started = false; saveNow(); posGo(); return; }   /* Rockaway, the next day */
    if (HOST.on) { $('curtain').classList.add('on'); HOST.resumeReady = false; hostPark(true); HOST.post('exit', { res: res.res, vant: res.vant, score: state.best || 0, games: state.games || 0, realms: state.realms || 0, playT: Math.round(state.playT || 0) }); return; }
    /* a new evening: the front door */
    state.started = false; UI.hud(false); menuOpen({ cut: true });
  } });
}
function bindHost() {
  /* back from Place of Sands to this page as the browser kept it: the front door, a new evening (not the ride's end) */
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted || !LINK.left) return;
    LINK.left = false; posVeil(-1);
    if (RIDE.on) rideStop();
    state.started = false; UI.hud(false); if (!MENU.on) menuOpen({ cut: true });
  });
  window.addEventListener('message', (e) => {
    const d = e && e.data; if (!d || typeof d !== 'object' || !d.pos) return;
    if (d.pos === 'resume-ready') HOST.resumeReady = true;
    else if (d.pos === 'enter' && HOST.on && !RIDE.on) rideIn();
  });
  if (HOST.on) HOST.post('ready', { build: BUILD });
}

/* ---------- the title card: up while the scripts arrive, gone once the alley is open ---------- */
function titleAway(now) {
  const t = $('title'); if (t.hidden) return; bowlersShow();
  if (now) { t.hidden = true; return; }
  t.classList.add('leaving'); setTimeout(() => { t.hidden = true; t.classList.remove('leaving'); }, 520);
}
/* the bowlers pill on the lane sheet: how many are passing the phone in the next game */
function bowlersShow() {
  const n = Math.max(1, Math.min(4, state.players || 1));
  document.querySelectorAll('#bowlers button').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  $('bowlersNote').textContent = n > 1 ? INPUT.passWord() + ' after each frame' : '';
}
/* the evening begins: the sound, the HUD, the clock (from the front door, Bowl now, or a test) */
function begin() {
  AU.start(); BEAT.start(); MUSIC.start(); AU.setMusic(state.music);
  sheet('title', false); state.started = true; WAKE.on(); UI.hud(true); UI.btnLabels();
  FX.buzz(12);
}
function startGame(quick) {
  if (MENU.on) { menuClose(); P.lock = false; }                   /* the front door held him still; a test's start lets him go */
  begin();
  if (quick === true) { if (!HOST.on) { state.seen.opening = 1; save(); } return; }        /* straight onto a lane: the caller starts it (hosted, the first arrival by train still gets the alley's lines) */
  if (state.match) { resumeFromRecap(); return; }
  hello(true); hubCamReset();
}
/* the first time in: the alley, how to get about and onto a lane, then lane five; after that, a line */
function hello(door) {
  if (once('opening')) {
    state.seen.hubHow = 1;
    [ALLEY.intro[0], howLine(door), ALLEY.intro[1]].forEach((line, i) => later(() => { if (!MATCH.on && state.started && !MENU.on) UI.say(line, 3.6); }, 500 + i * 3900));
  }
  else UI.say(pick(['Evening.', 'The carpet remembers you.', 'Lane five is still open.']), 2.4);
}
/* ---------- the front door hands over ----------
   onto a lane: the lens is already on the line-up (the menu glided there), so the match's first frame is the menu's
   last; a saved game gets its recap first, over that same shot */
function menuLane(i, resume, lens) {
  menuClose(); begin(); state.seen.opening = 1; save();
  if (resume && state.match && state.match.lane === i) { resumeFromRecap(lens); return; }
  startLane(i, false); lensFrom(lens);
}
function lensFrom(lens) { if (!lens || !MATCH.on) return; BCAM.pos.copy(lens.pos); BCAM.look.copy(lens.look); BCAM.fov = lens.fov; bcamSet('approach', { blend: 0.35 }); }
/* walking around instead: he is where he stood, at the ball return; the alley's cameras take over */
function menuWalk() {
  menuClose(); begin(); P.lock = false; hubCamReset(); hello(false);
}
/* back out to the sidewalk and its signs (the menu sheet's Out front) */
function frontDoor() {
  if (MATCH.on || MENU.on) return;
  UI.hush(); DLG.hide(); BUB.clear(); sheet('menu', false); sheet('card', false);
  menuOpen({ cut: true });
}
/* how to get about, in the words of whatever is in the hand; door: on the way in, with the door to find first */
function howLine(door) {
  const m = INPUT.mode, n = INPUT.names(), look = state.cams !== 'fixed';       /* the fixed cameras (the default) turn by themselves */
  const go = door ? ' Head in the door, walk up to a lane and ' : ' Walk up to a lane, the counter or a person and ';
  return m === 'touch' ? (look ? 'Left thumb walks, right thumb looks around.' : 'Left thumb walks; the cameras follow you.') + go + 'tap the prompt.'
    : m === 'pad' ? (look ? 'Left stick walks, right stick looks.' : 'Left stick walks; the cameras follow you.') + go + 'press ' + n.b + '.'
    : (look ? 'WASD walks, drag to look.' : 'WASD walks; the cameras follow you.') + go + 'press ' + n.b + '.';
}
/* Bowl now: the very first time, straight onto lane 3 (nothing to choose yet); after that, the lane sheet */
function bowlNow() {
  if (state.match) { startGame(); return; }                   /* a game on the go: the recap, then the lane */
  if (!(state.games > 0) && !(state.seen.throws > 0)) { startLane(2); return; }
  lanesOpen();
}
/* the lane sheet: your game if there is one, a plain game, today's lane, the Museum; and how many are bowling */
function lanesOpen() {
  const m = state.match, list = $('laneList'), cards = [];
  const over = (i) => (m && m.lane !== i ? ' <em>· ends your game on lane ' + (m.lane + 1) + '</em>' : m && m.lane === i ? ' <em>· starts your game over</em>' : '');
  if (m) {
    const fr = Math.min(10, ((m.game && m.game.frameIdx) || 0) + 1), n = m.players ? m.players.length : 1;
    cards.push({ i: m.lane, resume: true, n: m.lane + 1, t: 'Keep your game', s: 'Lane ' + (m.lane + 1) + ' · frame ' + fr + (n > 1 ? ' · bowler ' + ((m.cur || 0) + 1) + ' is up' : ''), top: true });
  }
  cards.push({ i: 2, n: 3, t: 'A game', s: 'Ten frames on house oil' + (state.best ? ' · your best ' + state.best : '') + over(2), top: !m });
  const d = dailyDone();
  cards.push({ i: 0, n: 1, t: 'Today\'s lane', s: 'Daily #' + dailyNum() + ' · ' + dailyLabel() + ', the same for everybody' + (d ? ' · your card ' + d.score : '') + over(0) });
  const r = Math.min(3, state.realms || 0), T = TRIALS[REALMS[r].id];
  cards.push(state.realms < 4 ? { i: 4, n: 5, t: 'The Museum', s: REALMS[r].title + ': ' + T.rule.toLowerCase() + ' · realm ' + (r + 1) + ' of 4' }
    : { i: 4, n: 5, t: 'The Museum', s: 'All four realms back · a game under the mural' + over(4) });
  list.innerHTML = cards.map((c, k) => '<button class="lanecard' + (c.top ? ' top' : '') + '" data-k="' + k + '"><i class="n">' + c.n + '</i><div><b>' + c.t + '</b><span>' + c.s + '</span></div><i class="go">▸</i></button>').join('');
  list.onclick = (e) => { const b = e.target.closest('.lanecard'); if (!b) return; const c = cards[+b.dataset.k]; AU.start(); startLane(c.i, !!c.resume); };
  bowlersShow(); sheet('lanes', true);
}
/* onto a lane, from the title, the sheet or the menu: shoes on (Pearl throws them over the counter), at the foul line */
function startLane(i, resume) {
  sheet('lanes', false); sheet('menu', false); laneArm = null;
  if (MENU.on) menuClose();
  if (!state.started) startGame(true);
  if (MATCH.on) matchQuit(false);
  if (!state.shoes) { state.shoes = true; save(); playerShoes(true); }
  const L = LANES[i]; placePlayer(L.x, -3.6, 0); hubCamReset();
  matchStart(i, !!resume && !!state.match && state.match.lane === i);
}
/* the recap: the last balls, as panels, then back on the lane with the pins where they were */
function resumeFromRecap(lens) {
  const m = state.match, log = (m.log || []).slice(-3);
  const items = log.map(e => ({ img: e.shot, cap: (e.p ? 'Bowler ' + e.p + ' · frame ' : 'Frame ') + e.f + ' · ball ' + e.b, big: e.word, cls: e.cls, bg: e.shot ? '' : 'var(--plum)' }));
  if (!items.length) items.push({ cap: 'Lane ' + (m.lane + 1), big: 'FRAME ' + Math.min(10, m.game.frameIdx + 1), bg: 'var(--plum)' });
  if (!lens) { placePlayer(LANES[m.lane].x, -3.6, 0); hubCamReset(); }           /* from the front door the lens is already on the lane */
  PANELS.show(items, { kicker: 'Previously, on lane ' + (m.lane + 1), go: 'Pick it up', done: () => { matchStart(m.lane, true); lensFrom(lens); } });
}

/* ---------- B does what the prompt says ---------- */
function pressB(how) {
  /* the probe's sheet: Enter presses its focused button (the browser does, for a button that has the focus), every other
     B (E, J, a pad's B, Back) is Close; nothing reaches the front door behind it */
  if (probeUp()) { if (how === 'enter') { const f = document.activeElement; if (!(f && f.tagName === 'BUTTON' && $('probe').contains(f))) sheetNavPress(); } else sheetNavBack(); return; }
  if (RIDE.on) { ridePress(); return; }                                 /* on the train, a press is the doors or a skip */
  if (MENU.on) { if (how === 'pad') menuBack(); else menuSelect(); return; }       /* the front door: a pad's B goes back, E / Enter press */
  if (bagIsOpen() || (how === 'pad' && navSheet() && navSheet().id !== 'pass')) { sheetNavBack(); return; }     /* a pad's B on the sheet on top: as the table (core/sheetnav.js); the rack first, and B's keys (E, J) put the rack away too */
  if (CARTOON.on) { if (!anySheetOpen()) cartoonSkip(); return; }      /* nothing behind the set answers while it is on */
  if (PANELS.on) { PANELS.key(); return; }
  if (DLG.open) { DLG.advance(); return; }
  if (passGo()) return;
  /* an information card is opened with a press, and a press puts it away (Esc and the cross still do); Enter on one of
     its own buttons is that button's */
  if (!$('card').hidden) { const f = document.activeElement; if (!(how === 'enter' && f && f.tagName === 'BUTTON' && $('card').contains(f))) { sheet('card', false); $('cardArt').style.background = ''; } return; }
  if (anySheetOpen() || !state.started) return;
  if (MATCH.on) { matchPressB(); return; }
  if (!nearest) { playerFace('happy', 0.8); AU.pop(); return; }
  const it = nearest; P.idleT = 0;
  if (it.kind === 'lane') {
    const resume = state.match && state.match.lane === it.data;
    /* a game saved on another lane: the first press asks (the prompt says so for a few seconds), the second starts here */
    if (state.match && !resume && laneMode(it.data) !== 'trial' && laneArmed(it.data) && Date.now() - laneArm.t < CONFIRM_GAP) return;      /* too soon to be a second press */
    if (state.match && !resume && laneMode(it.data) !== 'trial' && !laneArmed(it.data)) { laneArm = { i: it.data, t: Date.now() }; lastHint = ''; AU.pop(); FX.buzz(6); return; }
    laneArm = null;
    matchStart(it.data, !!resume);
  }
  else if (it.kind === 'subway') { rideHome(); }
  else if (it.kind === 'door') { const goIn = it.data === 'in'; curtain(() => { placePlayer(0, goIn ? ROOM.z0 + 3.4 : ROOM.z0 - 2.3, goIn ? 0 : Math.PI); hubCamReset(); AU.bell(); UI.say(goIn ? pick(['The bell over the door. Pearl looks up.', 'Warm in here. Fridges humming.']) : pick(['Cold out. The marquee buzzes.', 'The B41 does not stop here either.']), 2.4); }); }
  else if (it.kind === 'npc') { P.lock = true; CAMH.talk = { x: it.data.x, z: it.data.z }; npcTalk(it.data, () => { P.lock = false; CAMH.talk = null; }); }
  else if (it.kind === 'shoes') { if (!state.shoes) { state.shoes = true; save(); playerShoes(true); AU.coin(); UI.say('Shoes. They squeak. That is the point of them.', 2.8); playerFace('happy', 2); } else UI.say('You have the shoes. Pearl is watching the carpet.', 2.4); }
  else if (it.kind === 'juke') {
    AU.start(); if (MUSIC.live && MUSIC.list.length > 1) { MUSIC.next(); UI.say('Now playing: ' + MUSIC.title(), 2.6); }
    else if (!state.music) { AU.setMusic(true); MUSIC.sync(); save(); UI.say('The record drops. ' + (MUSIC.live ? MUSIC.title() : 'House beat.'), 2.6); }
    else { AU.setMusic(false); MUSIC.sync(); save(); UI.say('Quiet. Just the fridges.', 2.2); }
    AU.coin(); FX.buzz(8);
  }
  else if (it.kind === 'trophy') {
    /* the studio's games, and, once there is one, the house record on an index card taped to the glass */
    const list = state.best > 0 ? TROPHIES.concat([{ art: '🗒', kicker: 'Trophy case · taped to the glass', title: 'House record: ' + state.best, body: 'Your best game, on an index card in Pearl\'s handwriting. It stays up until somebody beats it. That is also you.' + (state.strikes ? ' Strikes so far: ' + state.strikes + '.' : '') }]) : TROPHIES;
    const t = list[trophyIdx++ % list.length]; UI.card(t.kicker, t.title, t.body, t.art);
  }
  else if (it.kind === 'arcade') { AU.coin(); UI.card('The cabinet · Pixel Poster', 'INSERT COIN', 'A WebAR arcade cabinet that climbs out of a poster. This one is bolted to the carpet and eats quarters. The high score is Kiara\'s, until the power goes.', '🕹'); }
  else if (it.kind === 'balls') { AU.select(); ballCard(curBall().id); }
  else if (it.kind === 'vend') { AU.coin(); UI.say(pick(['It took the dollar. It is thinking about the chips.', 'Quarter water: 25¢. Tea can: 50¢. Nacho cheese: do not.', 'The machine hums the house beat, a half step flat.']), 3); }
}
function updateNear() {
  if (!state.started || MATCH.on || DLG.open || anySheetOpen() || P.lock) { if (lastHint) { UI.hint(''); lastHint = ''; } nearest = null; return; }
  let best = null, bd = 1e9;
  for (const it of INTER) {
    const d = Math.hypot(P.x - it.x, P.z - it.z); if (d > it.r || d > bd) continue;
    best = it; bd = d;
  }
  nearest = best;
  let label = best ? best.label : '';
  if (best && best.kind === 'lane') label = laneArmed(best.data) && state.match ? 'Sure? Ends your game on lane ' + (state.match.lane + 1) + ' · ' + (INPUT.mode === 'touch' ? 'tap' : 'press') + ' again' : laneLabel(best.data);
  if (best && best.kind === 'subway') label = HOST.on ? 'Take the A back to Rockaway' : 'Take the A home · calls it a night';
  if (label !== lastHint) { lastHint = label; UI.hint(label || ''); UI.bLabel(best ? (best.kind === 'npc' ? 'talk' : best.kind === 'lane' ? 'bowl' : 'act') : 'act'); }
}

/* ---------- the menu and the sheets ---------- */
function openMenu() {
  if (!state.started || PANELS.on || RIDE.on || !$('pass').hidden || !$('ending').hidden) return;
  bagClose();                     /* the rack goes away as the menu opens (a pad's Start; Esc already put it away first), so nothing changes ball behind the sheet */
  if (!$('menu').hidden) { sheet('menu', false); return; }
  matchPause();                   /* a menu opened mid-approach: the approach is called off (the clock would run on behind the sheet and the ball let go late) */
  DLG.hide(); buildMenu(settingsOpts()); sheet('menu', true);
}
/* what the settings rows need to do their work: the menu sheet's, and Pearl's clipboard's at the front door */
function settingsOpts() {
  return { setOutlines, setWobble, setHaptics: (v) => { FX.haptics = v; if (v) FX.buzz(18); }, setCalm: (v) => FX.setCalm(v), calm: () => FX.calm, bowling: () => MATCH.on, fresh: matchFresh, setPlayers: () => { bowlersShow(); lastHint = ''; if (matchFresh()) matchStart(MATCH.lane.i, false); }, watchCartoon: watchPlay, watchLabel, setCartoons: matchCartoons, frontDoor: true, rideA: MATCH.on ? null : () => startRide('watch'),
    padCheck: () => PADCHECK.open(),
    trip: () => (state.cartoons !== false && !(MATCH.on && MATCH.mode === 'trial') ? CARTOON.trip : null) };      /* the ball's trip home: the row that puts one on the next ball (none with Lane cartoons off, or on lane five) */
}
function bindUI() {
  $('bowlNow').addEventListener('click', () => { titleAway(true); bowlNow(); });
  $('lanesClose').addEventListener('click', lanesClose);
  $('menuFront').addEventListener('click', frontDoor);
  $('menuLanes').addEventListener('click', () => { sheet('menu', false); lanesOpen(); });
  /* in the alley, the prompt is a button on glass: a short, still tap on it is B. The touch goes on to the stick and the
     look as usual, so a thumb that lands on it to walk away just walks */
  const pr = $('prompt'); let tapP = null;
  pr.addEventListener('pointerdown', (e) => { tapP = !MATCH.on && INPUT.mode === 'touch' && pr.classList.contains('on') ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
  pr.addEventListener('pointerup', (e) => {
    const p = tapP; tapP = null;
    if (!p || p.id !== e.pointerId || MATCH.on || !pr.classList.contains('on') || anySheetOpen() || DLG.open) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12 || e.timeStamp - p.t > 600) return;
    pressB();
  });
  pr.addEventListener('pointercancel', () => { tapP = null; });
  $('bowlers').addEventListener('click', (e) => { const b = e.target.closest('button[data-n]'); if (!b) return; state.players = +b.dataset.n; save(); bowlersShow(); AU.start(); AU.select(); });
  $('endCopy').addEventListener('click', copyStrip);
  $('menuReset').addEventListener('click', twice($('menuReset'), () => startOver(eveningAgain)));
  $('menuClose').addEventListener('click', () => sheet('menu', false));
  $('menuCoach').addEventListener('click', () => { sheet('menu', false); matchCoach(); });
  $('menuQuit').addEventListener('click', () => { sheet('menu', false); if (MATCH.on) { const trial = MATCH.mode === 'trial'; matchQuit(true); UI.say(trial ? 'The Curator will wait. The realm is not going anywhere.' : 'Your game is saved on the lane. Come back to it.', 2.8); hubCamReset(); } });
  $('cardClose').addEventListener('click', () => sheet('card', false));
  $('btnMenu').addEventListener('click', openMenu);
  $('endAgain').addEventListener('click', matchAgain);
  $('endClose').addEventListener('click', () => { matchLeave(); hubCamReset(); });
  $('endLanes').addEventListener('click', () => { matchLeave(); hubCamReset(); lanesOpen(); });
  $('endShare').addEventListener('click', shareCard);
  $('dlg').addEventListener('pointerdown', (e) => { e.stopPropagation(); DLG.advance(); });
  document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', (e) => { if (e.target === s && s.id !== 'title' && s.id !== 'ending' && s.id !== 'pass') { if (s.id === 'lanes') lanesClose(); else sheet(s.id, false); } }));
  INPUT.onB = pressB; INPUT.onBDown = matchBDown;
  NAVB.menu = () => INPUT.onMenu(); NAVB.lanes = lanesClose; NAVB.card = () => { sheet('card', false); $('cardArt').style.background = ''; };
  NAVB.ending = () => $('endClose').click(); NAVB.pass = () => passGo();
  const oldA = INPUT.onA; INPUT.onA = (down) => { if (RIDE.on) { if (down) { IN.aBuf = 0; ridePress(); } return; } if (oldA) oldA(down); };     /* on the train, A (Space, the pad's A) is the doors or a skip, and not a jump saved up for the street */
  INPUT.onMenu = () => { if (RIDE.on) return; if (MENU.on) { menuBack(); return; } if (!$('lanes').hidden) { lanesClose(); return; } if (!$('title').hidden) return; if (!$('menu').hidden || !$('card').hidden) closeAll(); else if (!anySheetOpen()) openMenu(); };
  MATCH.onQuit = () => {
    hubCamReset(); UI.hud(true);
    /* someone who came in through Bowl now has never walked the room: the first time they step off a lane, how to */
    if (!state.seen.hubHow) later(() => { if (!MATCH.on && !MENU.on && state.started && !anySheetOpen() && !DLG.open && once('hubHow')) UI.say(howLine(false), 3.8); }, 3000);
  };
  const oldSet = INPUT.setMode.bind(INPUT); INPUT.setMode = (m) => { oldSet(m); UI.btnLabels(); bowlersShow(); };
  /* the front door takes A, the arrows and Tab while it is up (B and Esc come through pressB and onMenu) */
  const onA = INPUT.onA; INPUT.onA = (down) => { if (MENU.on) { IN.aBuf = 0; if (down) menuSelect(); return; } if (INPUT.mode === 'pad' && navSheet()) { IN.aBuf = 0; if (down) sheetNavPress(); return; } if (INPUT.mode === 'pad' && PANELS.on) { IN.aBuf = 0; if (down) PANELS.key(); return; } onA && onA(down); };      /* not a jump saved up for the first frame in the alley */
  const onKey = INPUT.onKey; INPUT.onKey = (k, sh) => { if (MENU.on && menuKey(k)) return; if (sheetNavKey(k)) return; onKey && onKey(k, sh); };      /* a sheet's arrows walk its controls */
  /* the probe's sheet (#probe) takes every key and press while it is up, ahead of the front door: A or Space presses the
     focused button, the arrows or the d-pad walk them, Esc or Start is Close, Q changes nothing (the review's finding 1) */
  NAVB.probe = () => { const c = $('probeClose'); if (c) c.click(); };
  const pA = INPUT.onA; INPUT.onA = (down) => { if (probeUp()) { IN.aBuf = 0; if (down) sheetNavPress(); return; } pA && pA(down); };
  const pKey = INPUT.onKey; INPUT.onKey = (k, sh) => { if (probeUp()) { sheetNavKey(k); return; } pKey && pKey(k, sh); };
  const pMenu = INPUT.onMenu; INPUT.onMenu = () => { if (probeUp()) { sheetNavBack(); return; } pMenu && pMenu(); };
  const pBall = INPUT.onBall; INPUT.onBall = (dir) => { if (probeUp()) return; pBall && pBall(dir); };
}
/* the ball rack: the one you have, the next one along, stats, and what is still to earn */
function ballCard(id) {
  const b = byId(id), mine = curBall().id === b.id, locked = BALLS.filter(x => !unlocked(x));
  const more = locked.length ? '<p class="sub" style="font-size:13px">Still to earn: ' + locked.map(x => x.name + ' (' + earnShort(x) + ')').join(' · ') + '</p>' : '';
  const trick = '<p class="sub" style="font-size:13px"><b>Focus throw · ' + b.trick.name + ':</b> ' + b.trick.does + '.</p>';
  const btns = '<div class="btnrow"><button class="btn sm' + (mine ? ' ghost' : '') + '" data-act="take" data-id="' + b.id + '"' + (mine ? ' disabled' : '') + '>' + (mine ? 'In your hands' : 'Take this one') + '</button><button class="btn sm ghost" data-act="next" data-id="' + b.id + '">Next ball ▸</button></div>';
  UI.card(b.kicker, b.name, '<p>' + b.body + '</p>' + statBars(b) + trick + more + btns, '🎳');
  $('cardArt').style.background = '#' + ('000000' + b.colors[0].toString(16)).slice(-6);
}
function bindBallCard() {
  $('cardBody').addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    /* pressed from the keyboard (Enter): the new card's Next ball has the focus, so Enter goes on round the rack (with the
       focus lost to the page, Enter is a press, and a press puts the card away) */
    if (t.dataset.act === 'next') { AU.select(); ballCard(nextRackBall(t.dataset.id).id); if (!e.detail) { const n = $('cardBody').querySelector('[data-act="next"]'); if (n) n.focus(); } }
    else if (t.dataset.act === 'take') { chooseBall(t.dataset.id); dressBall(PHYS.ballMesh); menuRefresh('shop'); AU.coin(); FX.buzz(10); sheet('card', false); $('cardArt').style.background = ''; UI.say(pick(['Pearl slides it across. "Bring it back."', 'It fits. Mostly.', 'A good ball. Do not tell the others.']), 2.4); }
  });
  $('cardClose').addEventListener('click', () => { $('cardArt').style.background = ''; });
}
/* the lane sheet goes; if the evening has not started (Bowl now while it loaded, then no lane after all), the front door
   comes up, or there would be nothing on the screen to tap */
function lanesClose() { sheet('lanes', false); if (!state.started && !MENU.on) menuOpen(); }
/* a cut to black and back, for the door */
function curtain(fn) { const c = $('curtain'); c.classList.add('on'); P.lock = true; later(() => { try { fn(); } finally { c.classList.remove('on'); P.lock = false; } }, 340); }
/* Start over asks twice */
function twice(el, fn) { let armed = 0; const label = el.textContent; return () => { if (armed && Date.now() - armed < CONFIRM_GAP) return; if (armed && Date.now() - armed < 4000) { fn(); return; } armed = Date.now(); el.textContent = INPUT.mode === 'touch' ? 'Sure? Tap again' : 'Sure? Press again'; AU.pop(); setTimeout(() => { el.textContent = label; armed = 0; }, 4000); }; }

/* Start over in the same page (spec 1.7): the old evening stopped where it stands (a ball, a cartoon, the train, a
   sheet, a toast queued), state a fresh visit's with the switches kept (state.js freshEvening, which also makes every
   timer of the old evening do nothing), and the evening back at the front door. No page load, so an Xbox pad stays */
const SPAWN = { x: P.x, z: P.z, yaw: P.yaw };
/* the HUD's words as the page first had them (Lane –, Frame 1, Score 0): put back, element by element */
const HUD0 = Array.from(document.querySelectorAll('#hud [id]')).map((e) => [e.id, e.textContent, e.hidden]);
function hudFresh() { for (const [id, t, h] of HUD0) { const e = document.getElementById(id); if (e) { if (!e.children.length) e.textContent = t; e.hidden = h; } } }                       /* where a fresh visit puts him (player.js), before a save moves him */
function eveningAgain() {
  throwAbort();
  if (RIDE.on) rideStop();
  if (MATCH.on) matchQuit(false);
  cartoonStop(); bagClose();
  ['menu', 'card', 'lanes', 'ending', 'pass'].forEach((id) => sheet(id, false)); PADCHECK.close();
  DLG.hide(); PANELS.reset(); BUB.clear(); UI.hush(); UI.hint(''); UI.hint2(''); $('prompt').innerHTML = ''; $('hint2').textContent = ''; $('toast').textContent = ''; FX.fadeWords(); FX.letterbox(false); FX.lines(0);
  $('curtain').classList.remove('on'); P.lock = false;
  freshEvening();
  nearest = null; lastHint = ''; laneArm = null; trophyIdx = 0; posT = 0; ambT = 6; tAcc = 0;
  for (const n of TOWN) { n.idx = 0; n.dlg = false; }
  cartoonFresh(); playerShoes(false); dressBall(PHYS.ballMesh); placePlayer(SPAWN.x, SPAWN.z, SPAWN.yaw);
  for (let i = 0; i < LANES.length; i++) if (i !== 0 && i !== 4) laneMonitor(i, ['LANE ' + (i + 1), 'OPEN']);
  idleMonitors();
  try { if (CARTOON.trip) CARTOON.trip.state(); } catch (e) {}        /* the trip home's deal, drawn as a fresh visit draws it at the front door */
  hudFresh();
  UI.hud(false); UI.btnLabels(); bowlersShow(); $('stats').classList.toggle('on', !!state.stats);
  saveNow();
  hubCamReset(); menuOpen({ intro: true }); menuRefresh();
}

/* the daily strip, to the clipboard (from the click itself, which the browser needs); if the clipboard is shut, the
   strip is selected for a long-press copy */
function copyStrip() {
  const ta = $('endStrip'), btn = $('endCopy'), text = ta.value;
  const said = (ok) => { btn.textContent = ok ? 'Copied' : 'Selected · copy it'; AU.select(); setTimeout(() => { btn.textContent = 'Copy the card'; }, 2400); };
  const fallback = () => { ta.hidden = false; ta.focus(); ta.select(); try { ta.setSelectionRange(0, text.length); } catch (e) {} let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} said(ok); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => said(true), fallback); else fallback(); } catch (e) { fallback(); }
}
/* the card you can share: the score, the frames, the alley's name, on a canvas (every bowler's, when there were several) */
function shareCard() {
  const g = MATCH.game; if (!g) return;
  const list = MATCH.players.length > 1 ? MATCH.players.map(p => p.game) : [g], multi = list.length > 1;
  const c = document.createElement('canvas'); c.width = 900; c.height = multi ? 230 + list.length * 86 : 500; const x = c.getContext('2d');
  x.fillStyle = '#2B1B33'; x.fillRect(0, 0, 900, c.height);
  for (let i = 0; i < 900; i += 42) { x.fillStyle = ['#E3A93C', '#D2662B', '#7A2E2E'][(i / 42) % 3]; x.fillRect(i, 0, 42, 14); }
  x.fillStyle = '#F2E6CF'; x.font = '800 20px "Barlow Condensed",Arial'; x.fillText('MADE IN BROOKLYN GAMES PRESENTS', 60, 70);
  x.font = '700 72px Fraunces,Georgia,serif'; x.fillText('Kings County Lanes', 60, 150);
  const frames = (gg, fx0, y) => { const tot = gg.totals(); let fx = fx0; for (let i = 0; i < 10; i++) { x.strokeStyle = '#F2E6CF'; x.lineWidth = 2; x.strokeRect(fx, y, 58, 56); x.fillStyle = '#F2E6CF'; x.font = '700 15px "Barlow Condensed",Arial'; x.fillText(frameMarks(gg.frames[i], i).filter(Boolean).join(' '), fx + 6, y + 20); x.font = '800 20px "Barlow Condensed",Arial'; x.fillStyle = '#E3A93C'; x.fillText(tot[i] != null ? String(tot[i]) : '', fx + 6, y + 47); fx += 63; } };
  if (multi) {
    x.fillStyle = '#F2E6CF'; x.font = '600 24px "Space Grotesk",Arial'; x.fillText('Lane ' + MATCH.lane.num + ' · ' + list.length + ' bowlers · ' + new Date().toLocaleDateString(), 60, 196);
    list.forEach((gg, k) => { const y = 226 + k * 86; x.fillStyle = '#F2E6CF'; x.font = '800 18px "Barlow Condensed",Arial'; x.fillText('BOWLER ' + (k + 1), 60, y + 22); x.fillStyle = '#E3A93C'; x.font = '800 40px "Barlow Condensed",Arial'; x.fillText(String(gg.score()), 60, y + 62); frames(gg, 200, y); });
  } else {
    x.font = '800 150px "Barlow Condensed",Arial'; x.fillStyle = '#E3A93C'; x.fillText(String(g.score()), 60, 320);
    x.fillStyle = '#F2E6CF'; x.font = '600 24px "Space Grotesk",Arial'; x.fillText('Lane ' + MATCH.lane.num + ' · ' + new Date().toLocaleDateString(), 60, 370);
    frames(g, 60, 400);
  }
  const top = Math.max(...list.map(gg => gg.score()));
  c.toBlob((blob) => {
    const file = new File([blob], 'kings-county-lanes.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Kings County Lanes', text: multi ? 'Top score ' + top + ' at Kings County Lanes.' : 'I bowled a ' + g.score() + ' at Kings County Lanes.' }).catch(() => {}); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kings-county-lanes.png'; a.click(); }
  }, 'image/png');
}

/* ---------- the background: stop the clock, hush, save ---------- */
function bindVisibility() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { matchPause(); dropInput(); try { if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend(); } catch (e) {} MUSIC.sync(); saveNow(); }
    else { try { if (AU.ctx && AU.ctx.state !== 'running') { AU.ctx.resume(); AU.armWake(); } } catch (e) {} MUSIC.sync(); clock = null; WAKE.on(); }     /* and if the phone will not give the sound back until a tap, the next tap */
  });
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('blur', () => matchPause());         /* Alt-Tab with Space held: the keyup never comes */
}

/* ---------- the snapshot for the recap: taken right after a render, scaled down ---------- */
function snapshot(w) {
  try { const c = document.createElement('canvas'); w = w || 192; c.width = w; c.height = Math.round(w * RES.y / RES.x); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6); } catch (e) { return null; }
}

/* ---------- the beat, read off whatever is playing ---------- */
function readBeat(dt) {
  let ph = MUSIC.live ? MUSIC.phase() : BEAT.phase();
  if (ph >= 0) { const st = Math.floor(ph); if (st !== lastBeatSt) { lastBeatSt = st; if (st % 2 === 0) bulbPulse = 1; } beatPh = ph; }
  else beatPh = (beatPh + dt / (30 / 88)) % 32;
  bulbPulse = Math.max(0, bulbPulse - dt * 3.2);
}

/* ---------- the loop ---------- */
function loop() {
  requestAnimationFrame(loop);
  PADS.tick();
  try { PADCHECK.tick(Math.min(0.25, clock ? performance.now() / 1000 - clock : 0)); } catch (e) {}      /* real time: the 0.7 s hold is the same at 10 frames a second */
  const now = performance.now() / 1000; if (!clock) clock = now;
  const real = now - clock, raw = Math.min(0.05, real); clock = now;
  sheetNavTick(raw);                                         /* a pad on the sheets: the focus kept in the one on top, the d-pad walks it */
  if (probeUp()) return;                                     /* the probe's sheet: nothing behind it moves or draws (its run has the page to itself) */
  TIME.update(raw);
  const dt = raw * TIME.scale; tAcc += dt;
  govTick(real);
  AU.frame(raw); readBeat(raw);
  const free = state.started && !anySheetOpen();
  const live = free && !MENU.on && !(CARTOON.on && CARTOON.hold);       /* a cartoon watched from the menu holds the world still */
  if (!live) AU.rollLevel(0, raw);          /* a ball paused under a sheet stops rumbling */
  cartoonTick(raw, free);
  if (MENU.on) {
    /* the front door: the lens is the menu's; the people inside idle (and say nothing) when it can see them */
    menuTick(raw, tAcc); npcTick(dt, tAcc, true, menuInside()); FX.update(dt, raw, tAcc);
  } else if (live) {
    if (!DLG.open && !PANELS.on) state.playT += raw;
    if (RIDE.on) { rideTick(raw, beatPh); }
    else if (MATCH.on) { matchTick(dt, raw, tAcc); returnTick(dt); }
    else {
      playerTick(dt, tAcc, CAMH.lookYaw);
      hubCamTick(dt);
      posT += raw; if (posT > 4 && P.ground) { posT = 0; state.pos = { x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3) }; save(); }
      if (SUBWAY.walkIn && P.ground && !P.lock && subwayIn(P)) rideHome();      /* six steps down the subway's stair, the stair has him: the ride home, from where he stands */
    }
    npcTick(dt, tAcc, MATCH.on || RIDE.on, RIDE.on ? false : undefined); updateNear();      /* on the train the alley's people are out of sight and say nothing */
    BUB.update(raw, (n) => projectHead(n, cam, window.innerWidth, window.innerHeight));
    FX.update(dt, raw, tAcc);
  }
  /* the room's insides draw only from inside (or the doorway); the street's signs redraw only from outside. At the
     front door it is where the lens is that counts, and whether the doors are open */
  hubTick(dt, tAcc, beatPh, bulbPulse, MENU.on ? menuInside() : P.z > ROOM.z0 - 0.4); streetTick(raw, tAcc, bulbPulse, MENU.on ? menuOutside() : P.z < ROOM.z0 + 0.2);
  if (LIVE.street) { const see = streetSeen(); if (LIVE.street.visible !== see) { LIVE.street.visible = see; streetShown(see); } }
  streetLow(MENU.on || RIDE.on);                     /* the fronts' low parts: away while the lens is in the room */
  jrGhost(P.rig, live && !RIDE.on && !MATCH.on && P.z < ROOM.z0 - 0.3 && P.y > -0.3);      /* out on the street, his shape shows through whatever hides him (not down the subway's stair: its walls would have him all stipple) */
  ambientTick(raw, live || MENU.on);
  MUSIC.tick(raw, CARTOON.on ? 0.3 : MATCH.on && MATCH.phase === 'react' ? 0.75 : 1, CARTOON.on ? 1400 : MATCH.on && MATCH.phase === 'react' ? 3200 : MENU.on ? menuMuffle() : 20000);
  BEAT.setLevel(CARTOON.on ? 0.12 : THEATER_SLOW() ? 0.3 : 0.55);
  jrTick(live || MENU.on ? raw : 0);                           /* JR takes the poses set this frame (and holds still under a sheet) */
  castTick(live || MENU.on ? raw : 0);                         /* and so does the cast, the box people's bodies */
  CRISP.want = MENU.on;                                      /* the front door's words at the screen's pixels while it is the menu (render.js CRISP) */
  if (!CARTOON.covering) draw();                             /* nothing to draw under a cartoon that covers the screen */
  if (MATCH.wantShot) { const tag = MATCH.wantShot; MATCH.wantShot = null; const s = snapshot(192); if (s) MATCH.shots[tag] = s; }
  statsTick(real, () => 'tri ' + renderer.info.render.triangles + ' · calls ' + renderer.info.render.calls + ' · ' + (MATCH.on ? MATCH.phase : CAMH.zone));
}
function THEATER_SLOW() { return TIME.scale < 0.9; }
/* is any of the street in the picture? At the front door, yes. On the ride, only for its shots on the street (its
   sets stand hundreds of metres off). Walking outside, yes. From inside it shows through the glass doors, and over
   the front wall too (the room has no roof to hide the blade's back, above it): so, whenever the front wall is in
   the lens's view. But on a lane not from more than 20 m off it: not from the foul line, which looks the other way
   (the street was a quarter of every frame's triangles there), nor from the pins' end, where the doors are a few
   pixels and the frames are the game's busiest. Put away, the sky goes dark with it (streetShown) */
const FRONT = new THREE.Box3(new THREE.Vector3(ROOM.x0 - 0.5, 0, ROOM.z0 - 0.3), new THREE.Vector3(ROOM.x1 + 0.5, 14, ROOM.z0 + 0.3)), SEE_F = new THREE.Frustum(), SEE_M = new THREE.Matrix4();
function streetSeen() {
  if (MENU.on) return true;
  if (RIDE.on) return Math.abs(cam.position.x) < 120;
  if (!MATCH.on && P.z < ROOM.z0 + 0.2) return true;
  if (MATCH.on && Math.hypot(cam.position.x, cam.position.z - ROOM.z0) > 20) return false;
  cam.updateMatrixWorld(); SEE_M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); SEE_F.setFromProjectionMatrix(SEE_M);
  return SEE_F.intersectsBox(FRONT);
}
/* the room is never empty: a crash from a far lane now and then while you are in the alley; a car going by outside */
function ambientTick(raw, live) {
  if (!live || MATCH.on || DLG.open || RIDE.on) return;
  ambT -= raw; if (ambT > 0) return;
  const inside = MENU.on ? MENU.pos.z > ROOM.z0 : P.z > ROOM.z0;
  if (inside) AU.farCrash(); else { const c = streetCarBy(); AU.carBy(c && c.dir, c && c.d); }      /* outside, the car goes by in the far lane as it is heard; with someone standing in that lane it stays a sound */
  ambT = (inside ? 9 : 11) + Math.random() * (inside ? 13 : 15);
}

/* a whole throw simulated at once, nothing drawn, for the physics probes: o is a release ({x, angle, speed, spin, roll,
   boost}), opts {lane, mask, oil:'house'|false (fresh oil first), wear:true}. Returns what the deck read. */
function testSim(o, opts) {
  opts = opts || {}; const lane = opts.lane != null ? opts.lane : 2;
  setLane(LANES[lane].x, lane); if (opts.oil) oilLane(lane, opts.oil);
  const before = opts.mask || [1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  rack(before); settlePins();
  throwBall(Object.assign({ z: 0.05, roll: 0.45, boost: 1.4 }, o));
  let t = 0;
  while (t < 9) {
    physTick(1 / 120); t += 1 / 120;
    const b = PHYS.ball.position, since = PHYS.firstHit ? PHYS.t - PHYS.firstHit : 0;
    if ((PHYS.t > 1.0 && atRest()) || PHYS.t > 6.5 || since > 3.4 || (PHYS.gutter && b.z > LANE.deckEnd && PHYS.t > 2.6) || (b.z > LANE.deckEnd + 0.3 && !PHYS.firstHit && PHYS.t > 2.2 && !PHYS.pins.some(p => p.swatted))) break;   /* a swatted pin is let land */
  }
  const after = readPins(); PHYS.events.length = 0;
  if (opts.wear) wear(lane);
  const out = classify(before, after, 0, PHYS.gutter, PHYS.crossedHead ? PHYS.headX : 0, null, deckStory());
  stopBall();
  return { type: out.type, word: out.word, down: out.down, standing: after.join(''), headX: +PHYS.headX.toFixed(3), gutter: PHYS.gutter, t: +PHYS.t.toFixed(2), entry: +PHYS.entry.toFixed(4), drive: +PHYS.drive.toFixed(2), tags: out.tags.join(','), story: (() => { const s = deckStory().last; return s ? s.pin + 1 + '@' + s.t.toFixed(2) + (s.ballHit ? 'B' : '') + (s.by != null ? '<' + (s.by + 1) : '') : ''; })() };
}
/* a scripted throw for tests: power 0..1, angle rad, spin -1..1 */
function testBowl(power, angle, spin) {
  if (!MATCH.on || MATCH.phase !== 'aim') return false;
  THROW.phase = 'draw'; THROW.t0 = performance.now() - 1000 * THROW.T_RUN * 0.69; THROW.power = power == null ? 0.8 : power; THROW.nudge = angle || 0; THROW.spin = spin || 0; THROW.keyHold = true; THROW.k = 0.69; THROW.keyT = 1.05 * THROW.power;
  MATCH.phase = 'draw';
  /* let go at exactly k 0.69 (the release reads the clock, and a slow frame must not make a test ball late) */
  setTimeout(() => { if (THROW.phase === 'draw') { THROW.spin = spin || 0; THROW.nudge = angle || 0; THROW.power = power == null ? 0.8 : power; THROW.k = 0.69; THROW.t0 = performance.now() - 1000 * THROW.T_RUN * 0.69 / (THROW.focus ? 0.55 : 1); throwKeyA(false); } }, 30);
  return true;
}

/* under a test driver the lane cartoons all load before the game starts, as they did when the page imported them all
   (cartoons/player.js); a player's page loads each as it is dealt */
if (toonsEager()) toonLoadAll().then(boot, boot); else boot();
