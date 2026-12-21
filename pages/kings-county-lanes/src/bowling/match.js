/* ---------- a game on a lane ----------
   The state machine: aim → draw → roll → settle → react → sweep → aim, ten frames, then the card. It owns the bowler's
   body while he is on the approach, the cameras, the HUD, the save after every ball, and the log of what happened
   (with a snapshot of each ball) that the recap is cut from.
   Three kinds of game: a game (one to four bowlers passing the phone, a frame each), the daily lane (lane 1, today's
   oil, the first game you finish there on your own is the day's card) and a realm trial (lane 5, the Museum: a few
   balls under one realm's rule; make it and the realm goes back in its frame). */
import * as THREE from 'three';
import { state, save, saveNow, once, later } from '../core/state.js';
import { INPUT, IN } from '../core/input.js';
import { UI, $, sheet, drawScore, countScore, PANELS, BUB, anySheetOpen, DLG } from '../core/ui.js';
import { FX, TIME } from '../core/fx.js';
import { AU } from '../core/audio.js';
import { Game } from './scoring.js';
import { PHYS, setLane, rack, settlePins, throwBall, physTick, readPins, stopBall, eyesTick, syncMeshes, pinDownLook, deckRack, deckState, replayStart, replayStop, replayTick, pinFaces, predictBall } from './physics.js';
import { returnStart, returnTake, returnStop, returnHold, returnPop } from './ballreturn.js';
import { THROW, throwBegin, throwCancel, throwAbort, throwTick, throwKeyA, boardName, boardThrough, markMiss, guideBend, setSweet, DEFAULT_BOARD, stanceX, hookSpin } from './throw.js';
import { oilLane, oilPack, oilUnpack, wear, trackWear, dryLine } from './oil.js';
import { BALLS, applyBall, ownBall, sweetFor, dressBall, nextBall as nextRackBall, choose as chooseBall, unlocked, byId } from './balls.js';
import { bagInit, bagShow, bagHide, bagClose, bagIsOpen } from './bag.js';
import { classify } from './outcomes.js';
import { theaterPlay, theaterTick, theaterStop, THEATER } from './theater.js';
import { BCAM, bcamSet, bcamTick } from './cameras.js';
import { SETTER, setterInit, setterStart, setterTick, setterSkip, setterStop } from './setter.js';
import { LANE, LANES, LIVE, PIN_SPOTS, laneMonitor, redrawPortal, portalFlare } from '../world/hub.js';
import { PAL, scene } from '../core/render.js';
import { P, placePlayer, playerShadow } from '../world/player.js';
import { rigNeutral, rigFace, rigWalk, rigIdle, rigMark, rigHold, HOLD } from '../world/rig.js';
import { jrSync } from '../world/jr.js';
import { pick, fill, LINES, CHALLENGES, REALMS, TRIALS, RIVALS, endLines } from '../world/lore.js';
import { dailyKey, dailyNum, dailyPattern, dailyLabel, dailyDone, dailyRecord, dailyCard, dayDate } from './daily.js';
import { trialAtmos } from './trials.js';
import { CARTOON, cartoonPlay, cartoonStop, cartoonSkip, dealCartoon, cartoonWarm } from '../cartoons/player.js';
import { isTrip } from '../cartoons/tripdeal.js';
import { returnSpot } from '../world/floorplan.js';

const JR_IN = 0.18;                      /* upright, how long JR takes to dither in at the pull (the fade block in matchTick) */
export const MATCH = {
  on: false, lane: null, game: null, phase: 'idle', t: 0, focus: 0, armed: false, jrIn: 1, jrBall: false, log: [], shots: {}, before: null, outcome: null,
  mode: 'game', players: [], cur: 0, trial: null, frameDone: false, day: null, rec: null, snapScore: false,
  bowlerZ: -3.9, startZ: -3.9, pose: 'hold', poseT: 0, settleT: 0, hitDone: false, camT: 0, wantShot: null, onQuit: null, slowUsed: false, resumeHint: false, skipHint: false,
  maskKey: '', maskT: 0, noHitT: 0, slideFrom: 0, slideT: 1, relArm: 0, stepPh: 0, stepSide: 0, sweepShort: false,
  home: 0, homePop: false,      /* seconds left of the tag after a trip (the lens on the return while the ball comes out of the hood), and whether it is out yet */
};
const hand = new THREE.Vector3();
const CHASE_FADE = 0.25;                              /* how long the bowler takes to dither out once the ball is rolling */
const HAND = 0.3, SLIDE_Z = -0.35;                    /* his right hand hangs this far right of his middle · where the slide ends */
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/* a red cape for a messenger pin (the pinsetter is setter.js) */
let CAPE = null;
/* the Boardwalk 13's bumpers: a neon rail along each gutter of the lane in play, up while its trick is armed and thrown */
let RAILS = null;
function buildRails() {
  const m = new THREE.MeshBasicMaterial({ color: 0xFF4FA3, transparent: true, opacity: 0.9 });
  RAILS = [-1, 1].map(() => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, LANE.deckEnd - 0.2), m); r.visible = false; scene.add(r); return r; });
}
function railsShow(on) {
  if (!RAILS) return;
  for (let i = 0; i < 2; i++) { const r = RAILS[i], sd = i ? 1 : -1; r.visible = !!on; if (on && MATCH.lane) r.position.set(MATCH.lane.x + sd * (LANE.w / 2 + 0.02), 0.05, (LANE.deckEnd - 0.2) / 2); }
}
function railsFlash() { if (RAILS) { RAILS[0].material.color.setHex(0xFFFFFF); clearTimeout(MATCH.railT); MATCH.railT = setTimeout(() => RAILS && RAILS[0].material.color.setHex(0xFF4FA3), 140); } }
function buildRigging() {
  const cs = new THREE.Shape(); cs.moveTo(-0.035, 0); cs.lineTo(0.035, 0); cs.lineTo(0.06, -0.2); cs.lineTo(-0.06, -0.2); cs.closePath();
  CAPE = new THREE.Mesh(new THREE.ShapeGeometry(cs), new THREE.MeshBasicMaterial({ color: PAL.red, side: THREE.DoubleSide }));
  CAPE.position.set(0, 0.1, 0.045); CAPE.rotation.x = 0.35; CAPE.visible = false;
}

export function matchInit() {
  THROW.onRelease = onRelease; buildRigging(); buildRails(); deckMapBuild();
  /* the bag: a tap on the chip opens the rack (bag.js), Q or a pad's Y hands over the next ball */
  bagInit({ onPick: (id) => takeBall(id, 'tray'), canOpen: () => MATCH.on && MATCH.phase === 'aim' && !anySheetOpen() && !DLG.open });
  INPUT.onBall = (dir) => { if (anySheetOpen() || DLG.open) return; if (bagIsOpen()) bagClose(); if (MATCH.on && MATCH.phase === 'aim' && THROW.phase === 'aim') takeBall(nextRackBall(heldBall().id, dir).id, 'cycle'); };
  /* the line, said in boards, while you move it */
  THROW.onBoard = () => { if (MATCH.on && MATCH.phase === 'aim') aimLine(); };
  THROW.onTap = () => { if (MATCH.on && MATCH.phase === 'aim') { if (INPUT.mode === 'touch') UI.hint2('Slide to aim · pull down and hold to throw'); else aimLine(); } };
  /* let go too soon (throw.js EARLY): not a throw. He stops and steps back to the top, the line stays, and it says why */
  THROW.onEarly = () => {
    if (!backToLine()) return;
    const n = state.seen.early = (state.seen.early || 0) + 1; save();
    const touch = INPUT.mode === 'touch', names = INPUT.names();
    UI.hint2(touch ? 'Too soon · hold while he runs up, flick when it says NOW' : 'Too soon · hold ' + names.a + ' until it says NOW');
    FX.buzz(6); AU.blip(300, 0.08, 'triangle', 0.05, 0.8);
    coach(touch && ((state.seen.throws || 0) < 3 || n <= 2 || MATCH.coachAgain));
  };
  THROW.onAbort = () => { if (backToLine()) aimLine(); };
  /* a swipe up, the way other bowling games throw: not a throw here. Say how, and show it */
  THROW.onSwipeUp = (back) => {
    if (!MATCH.on || MATCH.phase !== 'aim') return;
    UI.hint2(back ? 'Back to ' + boardName(THROW.board) + ' · pull down first, hold, then flick up at NOW' : 'Pull down first, hold while he runs up, then flick up at NOW');
    FX.buzz(6); AU.blip(300, 0.08, 'triangle', 0.05, 0.8);
    if (INPUT.mode === 'touch') { MATCH.coachAgain = true; coach(true); }
  };
  setterInit();
  INPUT.onA = (down) => { if (down && passGo()) return; if (down && matchSkip()) return; if (MATCH.on && (MATCH.phase === 'aim' || MATCH.phase === 'draw')) throwKeyA(down); };
  /* a tap on the lane while the alley reacts (or the machine sweeps) skips it; every other touch is the throw's */
  const g = INPUT.gesture, throwDown = g.down;
  g.down = (e) => { if (matchSkip()) return; throwDown(e); };
  $('passGo').addEventListener('click', () => passGo());
  /* a game saved on a lane: its deck shows the pins where they stood */
  const m = state.match; if (m && m.game && Array.isArray(m.game.standing)) deckRack(m.lane, m.game.standing);
  idleMonitors();
}

/* ---- the bowlers: one to four, a Game each; MATCH.game is whoever is up ---- */
const solo = () => MATCH.players.length < 2;
const owner = () => MATCH.cur === 0;             /* the phone's owner: the totals, the best game and the strike line are bowler 1's */
/* how a bowler throws, for the line-up to read: the flick last thrown at a full rack and at a leave (0, straight). A
   saved one, or bowler 1's from the last game, so the first ball of a game reads the ball they throw */
function styleOf(s, i) {
  const t = s && typeof s === 'object' ? s : i === 0 ? state.style : null;
  return { full: (t && +t.full) || 0, leave: (t && +t.leave) || 0 };
}
/* the ball in the hands of whoever is up: each bowler keeps their own (bowler 1's is the one the shop handed over), the
   house ball for one not yet earned */
function heldBall() { const p = MATCH.players[MATCH.cur]; return ownBall((p && p.ball) || state.ball); }
/* the trick that goes with it: its own, but in the Museum's trials every ball's focus throw is the House Special
   (v0.2.58). A realm tests the bowler, not the bag, and its tips were written for the throw; the ball's own line (its
   weight, cover, hook and green) still goes there, so the Teal 11 for the Lost is still a choice */
function heldTrick() { return MATCH.trial ? BALLS[0].trick : heldBall().trick; }
/* Side Pocket wants a leave: on a full rack it is not offered, and the meter keeps for the next ball (v0.2.58: armed
   there, every pin the ball sent flying found another, and the spare ball struck 70% of the time) */
function pocketWaits() { return heldTrick().id === 'sidepocket' && !!MATCH.game && MATCH.game.standing.every(Boolean); }
function canSpend() { return MATCH.focus >= 1 && !MATCH.armed && !pocketWaits(); }
function readyHint() { if (canSpend()) UI.hint(heldTrick().name + ' ready', INPUT.names().b); else if (MATCH.focus >= 1 && !MATCH.armed && pocketWaits()) UI.hint('Side Pocket waits for a leave', false); }
/* he has it: the mesh wears it, the green is its green, the chip, B and the prompt name its trick */
function ballInHand() {
  const b = heldBall();
  dressBall(PHYS.ballMesh, b);
  THROW.SWEET = sweetFor(b, state.shoes); setSweet(THROW.SWEET);
  UI.bLabel(heldTrick().b);
  bagShow(b, canSpend(), MATCH.trial ? heldTrick() : null);
}
/* a ball from the bag, while lining up: in his hands, and the line-up reads it at once */
function takeBall(id, how) {
  if (!MATCH.on || MATCH.phase !== 'aim' || (THROW.phase !== 'aim' && THROW.phase !== 'line')) return false;
  const b = ownBall(id), p = MATCH.players[MATCH.cur]; if (!p) return false;
  const same = heldBall().id === b.id;
  p.ball = b.id; if (owner()) chooseBall(b.id);          /* bowler 1's ball is the shop's choice too: the next game starts with it */
  const waits = MATCH.armed && pocketWaits(); if (waits) disarm();      /* armed with another ball, then the Teal 11 on a full rack: Side Pocket waits, and the meter comes back */
  ballInHand(); aimLine(); railsShow(MATCH.armed && heldTrick().id === 'bumpers');
  readyHint();
  if (!same) { AU.ballSwap(); FX.buzz(8); UI.say(b.name + ': ' + b.feel + (MATCH.trial ? '' : waits ? ' Side Pocket waits for a leave: your focus keeps.' : MATCH.armed ? ' Focus: ' + b.trick.name + '.' : ' Its trick: ' + b.trick.name + '.'), 2.8); }
  else if (how === 'tray') AU.select();
  if (!state.seen.bagged) { state.seen.bagged = 1; save(); }
  saveMatch();
  return true;
}
/* a trick armed and not thrown: put away, the meter full again (it was full to arm it) */
function disarm() {
  MATCH.armed = false; THROW.focus = false; MATCH.focus = 1; UI.focus(1, true);
  const aw = MATCH.armWord; MATCH.armWord = null; if (aw && aw.isConnected) aw.remove();
}
function usePlayer(i) {
  MATCH.first = null;                       /* one bowler's kept first ball never deals for the next */
  MATCH.cur = i; const p = MATCH.players[i];
  MATCH.game = p.game; MATCH.focus = p.focus || 0; THROW.strikeBoard = p.board || state.board || DEFAULT_BOARD; MATCH.chal = p.chal || null;
  MATCH.snapScore = true;
  UI.focus(MATCH.focus, MATCH.focus >= 1);
  playersShow();
}
/* the meter a bowler keeps: a trick armed and not thrown costs nothing (it was full to arm it), and a ball thrown and not
   yet scored (left mid-roll) changes nothing: its Perfect's bonus, or the trick spent on it, come with the score (settle) */
function keptFocus() { return MATCH.armed ? 1 : MATCH.preFocus != null ? MATCH.preFocus : MATCH.focus; }
function storePlayer() { const p = MATCH.players[MATCH.cur]; if (!p) return; p.game = MATCH.game; p.focus = keptFocus(); p.board = THROW.strikeBoard; p.chal = MATCH.chal; }
function playersShow() {
  const multi = MATCH.on && MATCH.players.length > 1;
  $('chipPlayer').hidden = !multi; $('chipLane').hidden = multi;
  if (multi) $('nPlayer').textContent = String(MATCH.cur + 1);
}
function nextUp() { const n = MATCH.players.length; for (let k = 1; k <= n; k++) { const j = (MATCH.cur + k) % n; if (!MATCH.players[j].game.over) return j; } return -1; }
const frameName = (g) => (g.frameIdx === 9 ? 'tenth frame' : 'frame ' + (g.frameIdx + 1));

/* ---- which kind of game a lane holds, what its prompt says, what its monitor shows when nobody is on it ---- */
export function laneMode(laneI) { const l = LANES[laneI]; if (l && l.portal && state.realms < 4) return 'trial'; if (laneI === 0) return 'daily'; return 'game'; }
export function laneLabel(i) {
  if (state.match && state.match.lane === i) return 'Pick up your game on lane ' + (i + 1);
  const mode = laneMode(i), n = Math.max(1, Math.min(4, state.players || 1)), who = n > 1 ? ' · ' + n + ' bowlers' : '';
  const ends = state.match && mode !== 'trial' ? ' · ends your game on lane ' + (state.match.lane + 1) : '';    /* one game at a time: say so before the tap */
  if (mode === 'trial') return 'Lane 5 · the Museum: ' + REALMS[Math.min(3, state.realms)].title;
  if (mode === 'daily') { const d = dailyDone(); return 'Bowl lane 1 · today\'s lane' + (d ? ' · your card: ' + d.score : '') + who + ends; }
  return 'Bowl lane ' + (i + 1) + who + ends;
}
export function idleMonitors() {
  const inPlay = MATCH.on && MATCH.lane ? MATCH.lane.i : -1, d = dailyDone(), m = state.match;
  if (inPlay !== 0) laneMonitor(0, ['LANE 1 · TODAY\'S LANE', d ? 'CARD ' + d.score : dailyPattern().ft + ' FT']);
  if (inPlay !== 4) laneMonitor(4, ['LANE 5 · THE MUSEUM', state.realms >= 4 ? 'WHOLE' : state.realms + ' OF 4']);
  /* a game saved on a lane: its frame and score stay up on that lane's monitor, so it can be seen from across the room */
  if (m && m.lane !== inPlay && m.game && LANES[m.lane]) { const g = Game.from(m.game), n = m.players ? m.players.length : 1; laneMonitor(m.lane, [(n > 1 ? 'BOWLER ' + ((m.cur || 0) + 1) : 'LANE ' + (m.lane + 1)) + ' · FRAME ' + Math.min(10, g.frameIdx + 1), String(g.liveScore())]); }
}

export function matchStart(laneI, resume) {
  cartoonStop(); MATCH.toon = null; MATCH.swept = false; MATCH.home = 0;
  const lane = LANES[laneI]; MATCH.lane = lane; MATCH.on = true; BCAM.laneX = lane.x; BCAM.bowler = P; BCAM.aimX = THROW.x0;
  setLane(lane.x, laneI);
  const saved = resume && state.match && state.match.lane === laneI ? state.match : null;
  MATCH.mode = saved ? (saved.mode || 'game') : laneMode(laneI);
  if (MATCH.mode === 'trial') deckRack(laneI, false);                   /* a trial leaves a game saved on another lane alone */
  else {
    const old = state.match && state.match.lane !== laneI ? state.match.lane : -1;
    for (const l of LANES) deckRack(l.i, l.i === laneI ? false : undefined);    /* live pins here; a game left on another lane is replaced by this one */
    if (old >= 0 && old !== 0 && old !== 4) laneMonitor(old, ['LANE ' + (old + 1), 'OPEN']);                 /* and its monitor goes back to OPEN (lanes 1 and 5 keep their own lines) */
  }
  MATCH.log = saved ? (saved.log || []) : [];
  MATCH.day = saved ? (saved.day || null) : (MATCH.mode === 'daily' ? dailyKey() : null);
  const pattern = MATCH.mode === 'daily' ? dailyPattern() : 'house';
  if (saved) {
    const list = saved.players && saved.players.length ? saved.players : [{ game: saved.game, focus: saved.focus, board: saved.board, chal: saved.chal }];
    MATCH.players = list.map((p, i) => ({ game: Game.from(p.game), focus: p.focus || 0, board: p.board || state.board || DEFAULT_BOARD, chal: p.chal || null, style: styleOf(p.style, i), ball: typeof p.ball === 'string' ? p.ball : state.ball }));
    MATCH.cur = Math.max(0, Math.min(saved.cur || 0, MATCH.players.length - 1));
    if (MATCH.players[MATCH.cur].game.over) { const j = nextUp(); if (j >= 0) MATCH.cur = j; }
    if (!oilUnpack(laneI, saved.oil)) oilLane(laneI, pattern);
  } else {
    const n = MATCH.mode === 'trial' ? 1 : Math.max(1, Math.min(4, state.players || 1));
    const keep = MATCH.keepBalls || []; MATCH.keepBalls = null;
    MATCH.players = []; for (let i = 0; i < n; i++) MATCH.players.push({ game: new Game(), focus: 0, board: state.board || DEFAULT_BOARD, chal: null, style: styleOf(null, i), ball: (i > 0 && typeof keep[i] === 'string' && keep[i]) || state.ball });
    MATCH.cur = 0;
    oilLane(laneI, pattern);
  }
  if (MATCH.players.length === 1 && MATCH.mode !== 'trial' && !MATCH.players[0].chal) MATCH.players[0].chal = newChallenge();
  usePlayer(MATCH.cur);
  MATCH.dezSaid = false; MATCH.rec = null; MATCH.frameDone = false; MATCH.recorded = false;
  MATCH.trial = MATCH.mode === 'trial' ? newTrial() : null;
  trialAtmos(MATCH.trial ? MATCH.trial.id : null);
  MATCH.armed = false; MATCH.preFocus = null; MATCH.first = null; MATCH.shots = {};
  INPUT.setBowl(true); P.lock = true; BUB.clear(); UI.hush();
  UI.hud(true); UI.focusOn(true); UI.focus(MATCH.focus, MATCH.focus >= 1); UI.bLabel(heldTrick().b); UI.hint('');
  $('nLane').textContent = String(lane.num);
  playersShow();
  MATCH.sayQ = []; MATCH.sayNow = null;
  nextBall(true);
  if (MATCH.mode !== 'trial' && state.cartoons !== false) cartoonWarm();      /* the first of each kind of ball's cartoons, ahead of their balls */
  /* what the alley says as you step up, one line after another (then what the first ball itself had to say: a tip) */
  const T = MATCH.trial, says = [];
  /* the first time on any lane, how to throw comes first (starting the approach holds the rest for the next ball) */
  if (INPUT.mode !== 'touch' && !state.seen.firstlane3) says.push(['← → to line up on the arrows. Hold ' + INPUT.names().a + ' while he runs up and let go when the bar says NOW.', 5.5, null, 'teach', 'firstlane3']);
  if (T) { says.push(['The Curator: "' + T.say + '"', 4.6]); if (T.leaves) says.push([T.leaves[0].tip, 3.6, ballKey()]); }
  else if (MATCH.mode === 'daily' && !saved) says.push(['Today\'s lane: ' + dailyLabel() + '. Same oil for everybody until midnight.' + (dailyDone() && solo() ? ' Your card is in; this one is practice.' : ''), 3.8]);
  else if (!solo()) says.push(saved ? ['Bowler ' + (MATCH.cur + 1) + ' is up.', 3.4, ballKey()] : [MATCH.players.length + ' bowlers. Bowler 1 is up. ' + (INPUT.mode === 'pad' ? 'Pass the controller' : 'Pass the phone') + ' after each frame.', 3.4]);
  if (MATCH.chal && !T && solo() && !saved && !state.seen.chalTip) says.push(['★ This game\'s challenge: ' + MATCH.chal.text.charAt(0).toLowerCase() + MATCH.chal.text.slice(1) + '. Make it and Pearl puts a ticket on the counter.', 4.8, null, 'rack', 'chalTip']);
  if (!state.shoes && !MATCH.shoeSaid) says.push(['Pearl is looking at your sneakers. They slide on the approach: the green is half the size until you rent a pair at the counter.', 4.4, null, 'rack', '~shoes']);
  sayQueue(says.concat(MATCH.sayQ));
  saveMatch();
}
export function matchQuit(toHub) {
  if (!MATCH.on) return;
  storePlayer();
  MATCH.on = false; MATCH.phase = 'idle'; throwCancel();
  replayStop(); THEATER.done = null; theaterStop();          /* the reaction ends here, without its done call (which would start the sweep and the cartoon) */
  glowTick(1e9); stopBall(); setterStop(); returnStop(); cartoonStop(); MATCH.toon = null; MATCH.swept = false; MATCH.home = 0; TIME.hold = 1; FX.letterbox(false); FX.lines(0); AU.crowd(0.1, 1); facecam(false);   /* a crowd mid-cheer, or the speed lines of a ball paused in flight, do not follow you into the room */
  sheet('pass', false); coach(false); MATCH.coachAgain = false; deckMap(false); MATCH.sayQ = []; MATCH.sayNow = null; UI.hush();     /* a tip said on the lane does not follow you into the room */
  for (const p of PHYS.pins) p.group.visible = false;
  const trial = MATCH.mode === 'trial';
  if (trial) { trialAtmos(null); deckRack(MATCH.lane.i); if (MATCH.trial && MATCH.trial.won) redrawPortal(); }                  /* lane five's deck goes back to ten */
  else deckRack(MATCH.lane.i, MATCH.game && !MATCH.game.over ? MATCH.game.standing : undefined);   /* the deck stays as the game left it */
  INPUT.setBowl(false); P.lock = false; P.fade = 1; if (P.fadeU) P.fadeU.value = 1; P.rig.root.visible = true; MATCH.jrIn = 1; MATCH.jrBall = false; UI.focusOn(false); drawScore(null); UI.bLabel('act'); UI.hint2(''); $('chal').classList.remove('on'); bagHide(); railsShow(false);
  $('swing').classList.remove('on'); $('chipPlayer').hidden = true; $('chipLane').hidden = false; $('chipScore').hidden = false; $('lFrame').textContent = 'Frame';
  rigNeutral(P.rig); rigFace(P.rig, 'calm');
  if (toHub !== false) { placePlayer(MATCH.lane.x, -3.6, Math.PI); }
  if (!trial) saveMatch();
  MATCH.trial = null;
  idleMonitors();
  MATCH.onQuit && MATCH.onQuit();
}
/* the save, after every ball: every bowler's card, who is up, the oil as it is now */
function saveMatch() {
  if (MATCH.mode === 'trial') return;                          /* a trial is a few balls; it is not kept */
  storePlayer();
  if (!MATCH.players.some(p => !p.game.over)) { state.match = null; saveNow(); return; }
  const lane = MATCH.lane.i, up = !solo() && MATCH.frameDone ? nextUp() : MATCH.cur, U = MATCH.players[up];
  state.match = {
    lane, mode: MATCH.mode, day: MATCH.day, cur: up,
    players: MATCH.players.map(p => ({ game: p.game.toJSON(), focus: p.focus, board: p.board, chal: p.chal, style: p.style, ball: p.ball })),
    game: U.game.toJSON(), focus: U.focus, board: U.board, chal: U.chal,       /* whoever is up, the way v0.1 kept a game */
    log: MATCH.log.slice(-6), t: Date.now(), oil: oilPack(lane),
  };
  saveNow();
}
function hudUpdate() {
  const g = MATCH.game; if (!g) return;
  const T = MATCH.trial;
  if (T) {
    const n = T.over ? T.ball : Math.min(T.max, T.ball + 1);
    $('lFrame').textContent = 'Ball'; $('nFrame').textContent = n + '/' + T.max; $('chipScore').hidden = true; drawScore(null);
    laneMonitor(MATCH.lane.i, ['LANE 5 · THE MUSEUM', 'BALL ' + n + '/' + T.max], false);
    return;
  }
  $('lFrame').textContent = 'Frame'; $('chipScore').hidden = false;
  $('nFrame').textContent = String(Math.min(10, g.frameIdx + 1)) + (g.ball && !g.over ? '·' + (g.ball + 1) : '');
  countScore(g.liveScore(), MATCH.snapScore); MATCH.snapScore = false;
  drawScore(g, solo() ? state.bestTotals : null);
  laneMonitor(MATCH.lane.i, [(solo() ? 'LANE ' + MATCH.lane.num : 'BOWLER ' + (MATCH.cur + 1)) + ' · FRAME ' + Math.min(10, g.frameIdx + 1), String(g.liveScore())], false);
}

/* ---- a ball begins: pins racked, bowler at the top of the approach, the guide out ---- */
function nextBall(first) {
  returnTake();                                                   /* he has the ball: it is not on the rack, or on its way there */
  if (MATCH.trial) trialPrep();
  const g = MATCH.game, T = MATCH.trial;
  rack(g.standing); settlePins(); PHYS.ballMesh.scale.set(1, 1, 1);
  MATCH.dropT = first || T ? 0.22 : 0;                 /* the machine lowers every other rack (setter.js); a game's first and a trial's drop in */
  MATCH.before = g.standing.slice();
  MATCH.phase = 'aim'; MATCH.t = 0; MATCH.hitDone = false; MATCH.slowUsed = false; MATCH.shots = {}; MATCH.maskKey = ''; MATCH.maskT = 0; MATCH.noHitT = 0; MATCH.slideT = 1;
  MATCH.bowlerZ = MATCH.startZ; MATCH.backArm = null; setPose('hold');
  MATCH.trick = null; railsShow(false);
  THROW.SWEET = sweetFor(heldBall(), state.shoes);                     /* the ball's own green (balls.js); sneakers slide on the approach: half of it */
  throwBegin(MATCH.lane.x, false, g.ball === 0 ? THROW.strikeBoard : null);       /* a new frame starts from your strike line; a second ball from where the first went */
  ballInHand();
  P.x = MATCH.lane.x + THROW.xs + HAND; placePlayer(P.x, MATCH.startZ, THROW.angle); P.lock = true; P.fade = 1;
  BCAM.aimX = THROW.x0; bcamSet('approach');
  hudUpdate(); chalShow();
  const names = INPUT.names();
  let line;
  if (T) {
    const lv = T.leaves && T.leaves[T.ball % T.leaves.length];
    line = lv ? 'The ' + lv.pins.join('-') : 'Ball ' + (T.ball + 1) + ' of ' + T.max;
    if (lv && T.ball > 0) sayFirst([lv.tip, 3.4, ballKey()]);
  } else line = g.ball === 0 ? (g.frameIdx === 9 ? 'Tenth frame' : 'Frame ' + (g.frameIdx + 1)) : (g.standing.filter(x => x).length + ' standing');
  if (!solo()) line = 'Bowler ' + (MATCH.cur + 1) + ' · ' + line.charAt(0).toLowerCase() + line.slice(1);
  aimLine(line.charAt(0).toUpperCase() + line.slice(1));
  UI.hint(''); readyHint();
  if (MATCH.sayQ) MATCH.sayQ = MATCH.sayQ.filter(l => !l[2] || l[2] === ballKey());        /* what was for the ball that went goes with it */
  /* someone ten balls in who has never hooked one hears how, once (on a first ball: a spare wants it straight) */
  if (!T && g.ball === 0 && !state.seen.hooked && (state.seen.throws || 0) >= 10) tipOnce('hookTip', [INPUT.mode === 'touch' ? 'To hook it, flick up and off to one side instead of straight up. It bends the way your thumb goes.' : INPUT.mode === 'pad' ? 'To hook it, squeeze a trigger while he runs up. It bends that way.' : 'To hook it, hold A or D while he runs up. It bends that way.', 4.8, ballKey()]);
  /* once you have hooked a few, Mo says where a hook starts: the house ball's boards, so on the house ball (on house
     oil; test/feel/hook.mjs holds him to them) */
  if (!T && g.ball === 0 && state.seen.hooked && (state.seen.throws || 0) >= 3 && heldBall().id === 'house') tipOnce('moHook', ['Mo, from the bench: on the House 15, hook it left. A full hook starts on board 7, half a hook on 12. Straight, 15.', 5, ballKey()]);
  if (!T && g.ball > 0 && !g.standing.every(Boolean) && INPUT.mode === 'touch') tipOnce('mapTip', ['The map up top shows the pins that are left, and lights the ones your line reaches. Slide until the one you want lights up.', 4.4, ballKey()]);
  if (!T && solo() && g.frameIdx === 0 && g.ball === 0 && state.bestTotals) tipOnce('ghostTip', ['The small numbers under the frames are your best game, frame by frame.', 4, ballKey()]);
  if (!T && canSpend()) tipOnce('focusTip', [(INPUT.mode === 'touch' ? 'Focus is full. Tap B before you pull' : 'Focus is full. Press ' + names.b + ' before the throw') + ': time slows down, the green gets wider, and your ball does its trick. The ' + heldBall().name + '\'s is ' + heldBall().trick.name + ': ' + heldBall().trick.does + '.', 5.6, ballKey()]);
  /* Side Pocket on a leave, once: where the shot is (v0.2.58: a thin hit, or a bank off the wall, never a full one) */
  if (!T && MATCH.focus >= 1 && heldTrick().id === 'sidepocket' && g.standing.filter(Boolean).length >= 2 && !g.standing.every(Boolean)) tipOnce('pocketTip', ['Side Pocket: cut the near pin thin and it slides into the next one. Send a corner pin into the wall and it banks back across.', 5.2, ballKey()]);
  /* the bag, once a few balls are in: where it is, and why you would reach for another ball */
  if (!T && !state.seen.bagged && (state.seen.throws || 0) >= 4) tipOnce('bagTip', [(INPUT.mode === 'touch' ? 'Your ball is under the pin map. Tap it for the rack' : INPUT.names().y + ' changes ball') + ': every ball rolls its own line, and has its own trick for when focus is full.', 5, ballKey()]);
  coach(INPUT.mode === 'touch' && ((state.seen.throws || 0) < 2 || MATCH.coachAgain));
}
/* ---- what the alley says while you line up: one line after another, and only while you are lining up. Starting the
   approach pauses them (the line on screen comes back if it was barely up); a line meant for one ball is dropped once
   that ball has gone ---- */
function ballKey() { return MATCH.trial ? 't' + MATCH.trial.ball : MATCH.cur + ':' + MATCH.game.frameIdx + '.' + MATCH.game.ball; }
function sayQueue(lines) { MATCH.sayQ = lines.slice(); MATCH.sayT = 0.5; MATCH.sayNow = null; }
function sayFirst(line) { (MATCH.sayQ = MATCH.sayQ || []).unshift(line); MATCH.sayT = 0; }
/* a tip said once ever: queued while it has not been said (and is not already waiting), and marked when it is said, so
   leaving the lane before it comes round does not lose it. A tip about this ball carries its key: if the ball goes
   before the tip comes round, it is dropped unsaid and asked again on the next ball it fits */
function tipOnce(key, line) { if (state.seen[key] || (MATCH.sayQ || []).some(l => l[4] === key)) return; line[4] = key; sayFirst(line); }
function sayTick(raw) {
  if (MATCH.phase !== 'aim' || !MATCH.sayQ || !MATCH.sayQ.length) return;
  if ((MATCH.sayT -= raw) > 0) return;
  /* a line for another ball is dropped; one that waits for a full rack (tag 'rack': the star line, the sneakers) stays
     queued through a spare, and until the first ball anyone throws (the thumb is teaching it) */
  const full = !!MATCH.game && MATCH.game.standing.every(Boolean) && (state.seen.throws || 0) >= 1, q = MATCH.sayQ;
  let line = null;
  for (let i = 0; i < q.length;) {
    const l = q[i];
    if (l[2] && l[2] !== ballKey()) { q.splice(i, 1); continue; }
    if (l[3] === 'rack' && !full) { i++; continue; }
    line = l; q.splice(i, 1); break;
  }
  if (!line) return;
  UI.say(line[0], line[1]); MATCH.sayNow = { line, at: performance.now() }; MATCH.sayT = line[1] + 0.25;
  if (line[4] === '~shoes') MATCH.shoeSaid = true;                         /* said once a visit */
  else if (line[4] && !state.seen[line[4]]) { state.seen[line[4]] = 1; save(); }
}
function sayPause() {
  const n = MATCH.sayNow; MATCH.sayNow = null;
  if (n && (performance.now() - n.at) / 1000 < Math.min(1.5, n.line[1])) (MATCH.sayQ = MATCH.sayQ || []).unshift(n.line);
  UI.hush(); MATCH.sayT = 0.6;
}
/* where the ball in the green on this line meets what is standing (a straight ball down the drawn line, a hook along its
   ghost: aimSays): on a full rack the pocket (or the Brooklyn side, or the nose), otherwise the first pin it gets to. A
   line that misses it all says which board would not: the one through the middle of the front pin of what is left (of a
   row, the nearest), and which way to slide to get there */
const AIM = { hit: -1, miss: false, path: [], bend: null };
/* the 1-3 pocket, as the ball crosses the headpin's line: this far right of its middle (x runs to the bowler's left) */
export const POCKET = [-0.16, -0.03];
/* the readout under the lane: the frame (or the leave, or who is up: set with the ball and kept while the line moves),
   the board, and in bold what the line reaches */
function aimLine(prefix) {
  if (prefix != null) MATCH.aimPrefix = prefix;
  const n = aimNote(); UI.hint2((MATCH.aimPrefix ? MATCH.aimPrefix + ' · ' : '') + boardName(THROW.board), n);
}
function aimNote() { const n = aimSays(); guideBend(AIM.bend); markMiss(AIM.miss); deckMap(); return n; }
function aimSays() {
  AIM.hit = -1; AIM.miss = false; AIM.path.length = 0; AIM.bend = null;
  const st = MATCH.game && MATCH.game.standing; if (!st) return '';
  /* the ball this bowler throws at this kind of rack. A straight one goes down the drawn line, as it always did; a hook
     (or a ball with a lean of its own) is rolled as a ghost on the lane's oil, and the words say which they read */
  const full = st.every(Boolean), bowler = MATCH.players[MATCH.cur], flick = (bowler && bowler.style && bowler.style[full ? 'full' : 'leave']) || 0;
  const ghost = aimGhost(flick, THROW.board), say = (w) => (ghost ? ghost.say + w : w);
  const t = Math.tan(THROW.angle + THROW.nudge), R = PHYS.ballR + 0.06, at = ghost ? (z) => ghost.g.at(z) : (z) => THROW.x0 + t * z;
  if (ghost) { const x0 = THROW.x0; AIM.bend = (z) => { const x = ghost.g.at(z); return x == null ? null : x - (x0 + t * z); }; }      /* the line on the lane bends with it */
  if (ghost && ghost.g.at(LANE.len - 0.42) == null) { AIM.miss = true; return say('into the gutter'); }
  /* every standing pin the line runs through (the map lights them), and the first of them */
  let hit = -1, hz = 1e9;
  for (let i = 0; i < 10; i++) { if (!st[i]) continue; const s = PIN_SPOTS[i], z = LANE.len + s[1], x = at(z); if (x != null && Math.abs(x - s[0]) < R) { AIM.path.push(i); if (z < hz) { hz = z; hit = i; } } }
  AIM.hit = hit;
  if (full) {
    const x = at(LANE.len);
    if (Math.abs(x) <= 0.03) return say('on the nose');
    if (x > POCKET[0] && x < POCKET[1]) return say('the pocket');                 /* light or flush, the 1 and the 3 */
    if (x > 0 && x < 0.16) return say('the Brooklyn side');
  }
  if (hit >= 0) return say('on the ' + (hit + 1) + ' pin');
  let key = -1, kz = 1e9, kd = 1e9;
  for (let i = 0; i < 10; i++) {
    if (!st[i]) continue; const s = PIN_SPOTS[i], z = LANE.len + s[1], x = at(z), d = x == null ? 1e9 : Math.abs(x - s[0]);
    if (z < kz - 0.05 || (z < kz + 0.05 && d < kd)) { kz = z; kd = d; key = i; }
  }
  AIM.miss = true;
  if (key < 0) return say('misses what is standing');
  const b = ghost ? ghostBoard(flick, PIN_SPOTS[key][0], kz) : boardThrough(PIN_SPOTS[key][0], kz);
  return say(b === THROW.board ? 'misses what is standing' : 'misses · try board ' + b + (b > THROW.board ? ' ←' : ' →'));
}
/* the ghost of the ball this bowler throws from a board: the flick they last threw at this kind of rack, on the ball in
   hand, at a 0.8 pull (the hook keeps its line at any pull). null when it goes straight */
function aimGhost(flick, board) {
  const speed = 5.4 + 4.6 * 0.8;
  const o = applyBall({ x: stanceX(board), speed, angle: THROW.angle + THROW.nudge, spin: hookSpin(flick, speed), roll: 0.45, boost: 1.4, power: 0.8, focus: !!MATCH.armed }, heldBall(), heldTrick().id);
  const bends = o.trick === 'opinions' || o.trick === 'bumpers';          /* a trick that moves it on the lane is rolled too */
  if (Math.abs(o.spin) < 0.05 && !bends) return null;
  return { g: predictBall(o, MATCH.lane.i), say: o.trick === 'opinions' ? 'opinions: ' : o.trick === 'bumpers' ? 'bumpers: ' : flick ? 'your hook: ' : 'it hooks: ' };
}
/* the board whose ghost passes closest to a pin, within a dozen boards of this one */
function ghostBoard(flick, px, pz) {
  let best = THROW.board, bd = 1e9;
  for (let b = Math.max(3, THROW.board - 12); b <= Math.min(37, THROW.board + 12); b++) {
    const g = aimGhost(flick, b), x = g ? g.g.at(pz) : stanceX(b) + Math.tan(THROW.angle + THROW.nudge) * pz;
    if (x != null && Math.abs(x - px) < bd) { bd = Math.abs(x - px); best = b; }
  }
  return best;
}
/* the pins that stand, drawn the way the bowler sees them, with the ones the line runs through lit: on a full rack the
   1-3-5-9 of a pocket line, on a leave the pin you want. Up while lining up and through the approach (the pins
   themselves are a few pixels at the far end of the lane) */
function deckMapBuild() {
  const el = $('deckMap'); if (el.children.length) return;
  for (let i = 0; i < 10; i++) { const s = PIN_SPOTS[i], d = document.createElement('i'); d.style.left = (11 + Math.round((0.4572 - s[0]) / 0.1524) * 7) + 'px'; d.style.top = (11 + Math.round(3 - s[1] / 0.264) * 11) + 'px'; el.appendChild(d); }
}
function deckMap(on) {
  const el = $('deckMap'), st = MATCH.game && MATCH.game.standing;
  const show = on !== false && MATCH.on && !!st && (MATCH.phase === 'aim' || MATCH.phase === 'draw');
  el.classList.toggle('on', show); if (!show) return;
  for (let i = 0; i < 10; i++) { const d = el.children[i]; d.classList.toggle('up', !!st[i]); d.classList.toggle('hit', AIM.path.includes(i)); d.classList.toggle('first', i === AIM.hit); }
}
/* the thumb that shows the throw, for the first two balls on a phone, and again when the menu's Show me the throw asks
   for it (until the next ball is thrown) */
function coach(on) { $('coach').classList.toggle('on', !!on); }
/* Lane cartoons turned off from the menu: one already dealt for this ball is dropped, and one on the set (paused under
   the menu, which keys and pads can open over it) goes off; the machine behind it carries on to the next ball */
export function matchCartoons(on) {
  if (on) return;
  MATCH.toon = null;
  if (CARTOON.on) cartoonStop();
  returnHold(false);                                             /* a trip that will not play now: the ball comes on home */
}
/* no ball thrown yet in this game (not a trial): the menu's bowlers can change it now rather than from the next game */
export function matchFresh() { return MATCH.on && MATCH.mode !== 'trial' && MATCH.phase === 'aim' && MATCH.players.every(p => p.game.frameIdx === 0 && !p.game.frames[0].length); }
export function matchCoach() {
  if (!MATCH.on) return;
  MATCH.coachAgain = true;
  if (MATCH.phase === 'aim') coach(true);
}
function setPose(name) { MATCH.pose = name; MATCH.poseT = 0; }

/* B on the approach: a focus throw, if the meter is full */
/* the page went to the background (a call, the lock button) while he was on the approach: that is not a throw */
export function matchPause() {
  if (!MATCH.on || (MATCH.phase !== 'aim' && MATCH.phase !== 'draw')) return;
  if (throwAbort() && backToLine()) aimLine();
}
/* an approach that was not a throw: he steps back to the top, the ball unsquashed, the focus prompt back if it is ready,
   the coach back for a beginner */
function backToLine() {
  if (!MATCH.on || (MATCH.phase !== 'aim' && MATCH.phase !== 'draw')) return false;
  MATCH.phase = 'aim'; MATCH.backArm = P.rig.armR.rotation.x; setPose('hold'); PHYS.ballMesh.scale.set(1, 1, 1);
  ballInHand();    /* the chip went when the approach started: back on the line, the rack is a tap away again */
  readyHint();     /* as at the line (nextBall): the trick by name */
  if (INPUT.mode === 'touch' && ((state.seen.throws || 0) < 2 || MATCH.coachAgain)) coach(true);
  return true;
}
/* Dez on a dried line (oil.js dryLine): nothing about it to a ball the lane does not move (a cover that rides the oil,
   the Boardwalk 13's); otherwise, when the Boardwalk is on the player's rack, he names it; else one of his three */
export function matchDezLine(worn, flick) {
  if (!dryLine(worn, flick)) return null;
  const b = heldBall(); if (b.cover && b.cover.rides) return null;
  return pick(unlocked(byId('boardwalk')) ? LINES.dryBoardwalk : LINES.dry);
}
export function matchPressB() {
  if (!MATCH.on) return false;
  if (matchSkip()) return true;
  if (MATCH.phase === 'aim' && MATCH.focus >= 1 && !MATCH.armed) {
    if (pocketWaits()) { UI.say('Side Pocket wants a leave. Keep it for the next ball.', 2.4); AU.pop(); return true; }
    const b = heldBall(), tr = heldTrick();
    MATCH.armed = true; THROW.focus = true; MATCH.focus = 0; UI.focus(0, false); UI.hint('');
    UI.say(MATCH.trial && b.trick !== tr ? 'The Curator: "In the Museum, every ball throws the house special."' : tr.say, 2.8); AU.bell(); AU.trick(tr.id); FX.flash('#57E6C9', 0.25, 400); rigFace(P.rig, 'grit', 6);
    const nm = tr.name.toUpperCase();   /* a long name ('HOUSE SPECIAL') is set smaller: at full size it ran off a 390 phone. Upright it sits under the rack chip, not over it */
    MATCH.armWord = FX.word(nm, { cls: 'trick' + (nm.length > 9 ? ' long' : ''), sub: b.name + ' · focus', hold: 1.1, y: window.innerHeight > 500 ? 36 : null });
    bagShow(b, false, MATCH.trial ? tr : null); railsShow(tr.id === 'bumpers'); aimLine();          /* the line-up rolls it with its trick */
    return true;
  }
  return true;
}

/* the reaction can be skipped once its word has landed, and the machine once it has started: a tap, A or B */
const SKIP_AFTER = 0.7;
/* B going down on glass on the lane: a skip happens now (as a tap on the lane does); a focus throw is armed on the lift,
   and only by a press that began while lining up. 'tap' when the lift should press B, 'done' when nothing is left to do */
export function matchBDown() {
  if (CARTOON.on) { cartoonSkip(); return 'done'; }
  if (!MATCH.on) return 'tap';
  if (matchSkip()) return 'done';
  return MATCH.phase === 'aim' ? 'tap' : 'done';
}
export function matchSkip() {
  if (CARTOON.on) return cartoonSkip();                        /* watched from the menu off the lane, too */
  if (!MATCH.on) return false;
  if (MATCH.phase === 'sweep') {
    if (MATCH.home > 0) { if (MATCH.home < HOME_T - 0.25) { MATCH.home = 0; if (!MATCH.homePop) returnHold(false); if (!MATCH.swept) bcamSet('rack'); } return true; }       /* the tag: a tap ends it once it has been seen, and is not a throw either way */
    if (SETTER.on && SETTER.t > 0.12) { setterSkip(); return true; }
    return false;
  }
  if (MATCH.phase !== 'react' || !THEATER.on || THEATER.t < SKIP_AFTER) return false;
  if (!state.seen.skipped) { state.seen.skipped = 1; save(); }
  FX.fadeWords(); replayStop(); theaterStop();
  return true;
}
/* say so on the frame line the first few times, until it has been used once (from the tick, on the theater's clock) */
function skipHintTick() {
  if (MATCH.skipHint !== 'want' || THEATER.t < SKIP_AFTER) return;
  MATCH.skipHint = 'shown'; state.seen.skipHint = (state.seen.skipHint || 0) + 1; save();
  UI.hint2(INPUT.mode === 'touch' ? 'Tap to skip' : INPUT.names().a + ' to skip');
}

/* ---- the ball leaves the hand: on the line, where the swing has it, a little above the boards ---- */
function onRelease(o) {
  MATCH.preFocus = MATCH.armed ? 1 : MATCH.focus;                   /* the meter before this ball, kept until it is scored (storePlayer) */
  MATCH.phase = 'roll'; MATCH.t = 0; MATCH.armed = false; coach(false); MATCH.coachAgain = false; deckMap(false);
  state.seen.throws = (state.seen.throws || 0) + 1;
  if (Math.abs(o.flick || 0) > 0.1) state.seen.hooked = 1;          /* a tenth of a flick (the spin it gives depends on the pull) */
  if (MATCH.sayQ) MATCH.sayQ = MATCH.sayQ.filter(l => { if (l[3] !== 'teach') return true; if (l[4]) state.seen[l[4]] = 1; return false; });     /* a ball thrown: how to throw one need not come round again */
  if (MATCH.game.ball === 0) { THROW.strikeBoard = THROW.board; if (owner()) state.board = THROW.board; }      /* remember the strike line */
  const bowler = MATCH.players[MATCH.cur];                         /* and how this kind of rack was thrown (a tenth of a flick is a hook) */
  if (bowler) {
    bowler.style = bowler.style || styleOf(null, MATCH.cur);
    bowler.style[MATCH.game.standing.every(Boolean) ? 'full' : 'leave'] = Math.abs(o.flick || 0) > 0.1 ? o.flick : 0;
    if (owner()) state.style = { full: bowler.style.full, leave: bowler.style.leave };
  }
  AU.thunk(o.power); UI.hint2(''); PHYS.ballMesh.scale.set(1, 1, 1);
  const bm = PHYS.ballMesh;
  /* the ball is thrown from the foul line, the same place every time, so the same throw leaves the same pins (and a
     real ball matches __BK.sim's). Only its picture starts where his hand has it, a little behind and above the
     line, and catches up as it rolls: where the hand was on the last frame drawn never moves the ball */
  o.z = 0.05;
  o.leadZ = Math.max(-0.6, Math.min(0, bm.position.z - o.z));
  o.dropY = Math.max(0, Math.min(0.6, bm.position.y - PHYS.ballR));
  MATCH.relArm = P.rig.armR.rotation.x; MATCH.slideFrom = P.z; MATCH.slideT = 0;
  setPose('release');
  /* the ball in his hands, and its trick if focus was spent: what was thrown rides on the release (o.ball, o.trick) */
  const thrown = applyBall(Object.assign({}, o), heldBall(), heldTrick().id);
  MATCH.trick = thrown.trick && thrown.trick !== 'house' ? thrown.trick : null; MATCH.trickSaid = false;
  o.ball = thrown.ball; o.trick = thrown.trick;
  throwBall(thrown);
  if (MATCH.trick === 'express') { AU.chime(); UI.say('Stand clear of the closing doors.', 1.6); }
  if (MATCH.trick === 'bumpers') railsShow(true);
  AU.whoosh(0.9 + o.power * 0.5); AU.slide(state.shoes); FX.cue('release', o.power, 10 + o.power * 10);
  /* the armed trick's name goes when the ball does: a quick throw had it, PERFECT and the trick's own word in a pile */
  const aw = MATCH.armWord; MATCH.armWord = null; if (aw && aw.isConnected) { aw.classList.add('out'); setTimeout(() => aw.remove(), 420); }
  if (o.perfect) { FX.word('PERFECT', { cls: 'mint', hold: 0.8, y: window.innerHeight > 500 ? 30 : 47 });          /* a phone on its side has the pins at about 30%: there the word goes between them and the ball, not over them */ AU.bell(); MATCH.focus = Math.min(1, MATCH.focus + 0.12); UI.focus(MATCH.focus, MATCH.focus >= 1); }
  else if (o.late) UI.say('Late. The slide ran out.', 1.8);
  else if (o.err > 0 && (state.seen.timingTip || 0) < 3) {          /* the first few misses say which way the timing sends it */
    state.seen.timingTip = (state.seen.timingTip || 0) + 1;
    UI.say(o.k < THROW.sweet[0] ? 'Early, so it drifts right. Wait for NOW.' : 'Late, so it pulls left. Go as soon as it says NOW.', 2.6);
  }
  MATCH.wantShot = 'release';
  MATCH.camT = 0; bcamSet('chase', { blend: 0.75 });
  if (o.focus) { FX.sparkle(PHYS.ball.position.x, 0.2, 0.2, 10, 0x57E6C9, 0.6); }
}

/* ---- a trick's moment on the lane: its word once a ball, its sound every time, and a spark where it happened ---- */
function trickWord(text, deck) {
  if (MATCH.trickSaid) return; MATCH.trickSaid = true;
  /* upright, the deck is at about 45%: the word goes over it. On its side the deck is at 30-55%: a trick at the pins
     (deck) has its word on the lane in front of them, one halfway down the lane above the ball */
  let y = window.innerHeight > 500 ? 26 : deck ? 63 : 32;
  const t = $('toast');   /* the line said when it was armed can still be up (the purple one steers early): the word goes under it, not over it */
  if (t && t.classList.contains('on')) { const r = t.getBoundingClientRect(); if (r.height) y = Math.max(y, (r.bottom + 34) / window.innerHeight * 100); }
  FX.fadeWords();         /* a bank off the rails comes while PERFECT is still up: the trick's word has the screen */
  FX.word(text, { cls: 'trick pop', hold: 0.75, y });
}
/* the two tricks that happen halfway down the lane show on the ball itself, a pink glow that fades: sparks left on the
   lane there were flown through by the chase camera half a second later, pink smears over the foot of the screen */
function ballGlow(hex, sec) {
  const m = PHYS.ballMesh && PHYS.ballMesh.material; if (!m || !m.emissive) return;
  if (!MATCH.glow) MATCH.glow = { hex0: m.emissive.getHex(), i0: m.emissiveIntensity };
  MATCH.glow.t = MATCH.glow.sec = sec; m.emissive.setHex(hex); m.emissiveIntensity = 0.9;
}
function glowTick(raw) {
  const g = MATCH.glow; if (!g) return; const m = PHYS.ballMesh.material;
  g.t -= raw;
  if (g.t <= 0) { m.emissive.setHex(g.hex0); m.emissiveIntensity = g.i0; MATCH.glow = null; return; }
  m.emissiveIntensity = Math.max(g.i0, 0.9 * g.t / g.sec);
}
function trickEvent(ev) {
  const b = PHYS.ball.position;
  if (ev.k === 'steer') { AU.steer(); ballGlow(0xFF4FA3, 0.9); trickWord('OPINIONS'); }
  else if (ev.k === 'bank') { AU.boing(); railsFlash(); ballGlow(0xFF4FA3, 0.45); FX.buzz(12); trickWord('BOING'); }
  else if (ev.k === 'swat') { AU.swat(); FX.sparkle(ev.x, 0.3, ev.z, 12, 0xD9822B, 0.6); FX.buzz(10); trickWord('SWAT!', true); }
  else if (ev.k === 'carom') { AU.clack(); FX.sparkle(ev.x, 0.2, ev.z, 8, 0x57E6C9, 0.5); trickWord('SIDE POCKET', true); }
  else if (ev.k === 'firsthit' && MATCH.trick === 'express') { AU.horn(); trickWord('EXPRESS', true); }
  else if (ev.k === 'firsthit' && MATCH.trick === 'astral') { AU.shimmer(); FX.flash('#57E6C9', 0.3, 420); FX.sparkle(b.x, 0.3, b.z, 18, 0x57E6C9, 0.7); trickWord('ASTRAL', true); }
}

/* ---- per frame ---- */
export function matchTick(dt, raw, t) {
  if (!MATCH.on) return;
  MATCH.t += raw; MATCH.poseT += raw;
  sayTick(raw); glowTick(raw);
  BCAM.aimX += (THROW.x0 - BCAM.aimX) * Math.min(1, raw * 11);
  const g = MATCH.game;
  if (MATCH.phase === 'aim' || MATCH.phase === 'draw') {
    throwTick(dt, raw);
    /* the approach starts: the screen clears for the bar (what the alley still has to say waits for the next ball) */
    if (THROW.phase === 'draw' && MATCH.phase === 'aim') { MATCH.phase = 'draw'; UI.hint(''); UI.hint2(''); sayPause(); setPose('approach'); coach(false); bagHide(); }
  }
  if (MATCH.phase === 'roll') {
    physTick(dt); eyesTick(dt);
    const b = PHYS.ball.position;
    for (const ev of PHYS.events.splice(0)) {
      if (ev.k === 'firsthit' && !MATCH.hitDone) {
        MATCH.hitDone = true;
        const heat = Math.min(1, ev.v / 9);
        FX.hitstop(0.04 + heat * 0.04, 0); FX.shake(0.12 + heat * 0.15); FX.punch(2 + heat * 2); FX.flash('#FFF1D0', 0.12 + heat * 0.2, 180); FX.buzz(14 + heat * 16);
        AU.thump(heat); FX.puff(PHYS.ball.position.x, 0.05, LANE.len, 8, 0.5 + heat * 0.4, 0xC9B08A); MATCH.shakeAt = PHYS.t + 0.12;
        /* every impact gets a beat of slow motion; a hot one, or a focus throw, gets more and the bars */
        const slow = ((THROW.lastRelease && THROW.lastRelease.focus) ? 0.9 : 0.35 + heat * 0.35) * (FX.calm ? 0.4 : 1);
        TIME.slow = slow; TIME.slowMax = slow; TIME.slowFloor = heat > 0.75 || (THROW.lastRelease && THROW.lastRelease.focus) ? 0.22 : 0.4;
        if (heat > 0.6 || (THROW.lastRelease && THROW.lastRelease.focus)) FX.letterbox(true);
        MATCH.slowUsed = true;
        MATCH.wantShot = 'impact';
        if (MATCH.lane.portal) portalFlare(0.5);
      }
      if (ev.k === 'gutter') { FX.buzz(8); rigFace(P.rig, 'sad', 3); if (!MATCH.hitDone) MATCH.wantShot = 'impact'; }
      trickEvent(ev);
      if (ev.k === 'land') { FX.buzz(6 + ev.drop * 20); FX.shake(0.04 + ev.drop * 0.2); FX.puff(b.x, 0, b.z, 3 + Math.round(ev.drop * 8), 0.3 + ev.drop, 0xC9B08A); }
    }
    /* the shake that follows the impact: how many pins are flying */
    if (MATCH.shakeAt && PHYS.t >= MATCH.shakeAt) { MATCH.shakeAt = 0; let n = 0; for (const p of PHYS.pins) if (p.group.visible && p.body.velocity.length() > 1.2) n++; FX.shake(0.035 * n); FX.cue('hit', n, 6 + n * 3); }
    FX.lines(PHYS.firstHit ? 0 : MATCH.trick === 'express' ? 0.8 : Math.max(0, Math.min(0.5, (Math.hypot(PHYS.ball.velocity.x, PHYS.ball.velocity.z) - 7) * 0.2)));
    /* called when what stands has stopped changing and nothing near it moves, not when the last pin in the pit stops
       (the astral realm's pins take their time coming down) */
    const since = PHYS.firstHit ? PHYS.t - PHYS.firstHit : 0, ast = PHYS.astral || PHYS.float;
    let done = PHYS.t > (ast ? 8 : 6.5) || since > (ast ? 4.6 : 3.0);
    if (!done && PHYS.firstHit && since > (ast ? 1.6 : 0.9)) {
      const d = deckState(), key = d.mask.join('');
      if (key !== MATCH.maskKey) { MATCH.maskKey = key; MATCH.maskT = 0; } else MATCH.maskT += dt;
      done = MATCH.maskT > 0.45 && d.calm && (d.quiet || since > (ast ? 3.2 : 1.9));
    }
    if (!done && !PHYS.firstHit && b.z > LANE.deckEnd + 0.1) {
      MATCH.noHitT += dt;
      /* the ball touched nothing, but a pin the cat swatted (physics.js swatTick) is on its way down: the deck is read
         once it has landed, or it was counted standing while it fell and the camera cut to his face over it */
      done = PHYS.pins.some(p => p.swatted) ? MATCH.noHitT > 0.6 && (deckState().calm || MATCH.noHitT > 2.4) : MATCH.noHitT > 0.35;
    }
    if (done) settle();
  }
  if (MATCH.phase === 'react') { if (!replayTick(raw)) physTick(dt); theaterTick(dt, raw); skipHintTick(); }
  if (MATCH.phase === 'sweep') {
    const finished = MATCH.sweepShort ? MATCH.t > 0.3 : setterTick(dt);
    if (finished) MATCH.swept = true;
    /* the tag after a trip runs on the real clock; if the machine is still at work when it ends, the lens goes back to it */
    if (MATCH.home > 0) {
      MATCH.home = Math.max(0, MATCH.home - raw);
      if (!MATCH.homePop && MATCH.home <= HOME_T - HOME_POP) { MATCH.homePop = true; const s = returnSpot(MATCH.lane.i); returnPop(true); FX.puff(s.x, s.y - 0.08, s.zOut + 0.05, 4, 0.22, 0xC9B08A); FX.buzz(8); }
      if (MATCH.home === 0) { if (!MATCH.homePop) returnHold(false); if (!MATCH.swept) bcamSet('rack'); }
    } else if (!(CARTOON.on && isTrip(CARTOON.id))) returnHold(false);       /* the ball is kept under the lane only while a trip is on the set or its tag is up: a trip cut off any other way, and it comes on home */
    if (MATCH.swept && !CARTOON.on && !(MATCH.home > 0)) { MATCH.swept = false; afterSweep(); }      /* the machine works behind a cartoon; the next ball waits for it to end (and for the tag) */
  }
  /* a new rack drops onto the deck */
  if (MATCH.dropT > 0 && (MATCH.phase === 'aim' || MATCH.phase === 'draw')) {
    MATCH.dropT = Math.max(0, MATCH.dropT - raw); const u = MATCH.dropT / 0.22;
    for (const p of PHYS.pins) if (p.standing) p.vis.bob = 0.3 * u * u;
    if (MATCH.dropT === 0) AU.clunk();
    syncMeshes();
  }
  /* the astral realm: the rack hovers until the ball arrives, then comes down slow */
  else if (PHYS.astral && (MATCH.phase === 'aim' || MATCH.phase === 'draw' || MATCH.phase === 'roll')) {
    const rise = Math.min(1, MATCH.t * 1.5);
    for (const p of PHYS.pins) if (p.standing && p.group.visible) p.vis.bob = PHYS.firstHit ? p.vis.bob * Math.pow(0.002, raw) : (0.035 + 0.02 * Math.sin(t * 1.7 + p.i * 1.3)) * rise;
    if (MATCH.phase !== 'roll') syncMeshes();
  }
  if (MATCH.sign > 0) { MATCH.sign = Math.max(0, MATCH.sign - raw * 1.6); signGlow(MATCH.sign); }
  bowlerTick(dt, raw, t); playerShadow(P.rig.root.position.x, P.rig.root.position.z); P.shadow.scale.setScalar(1);
  bcamTick(dt);
  pinFaces(BCAM.pos.z > LANE.len - 9);                 /* the pins' faces draw only once the lens is near the deck */
  /* the bowler dithers away when the lens is nearly on him (the glide off the line-up passes over his shoulder) */
  if (P.fadeU) {
    const near = BCAM.pos.distanceTo(hand.set(P.x, 1.15, P.z)); let f = Math.max(0.15, Math.min(1, (near - 0.9) / 1.2));
    /* and on the roll, whatever the distance (v0.2.46): the lens rides out from behind him and comes down, so for the
       ball's first metres he stood between it and the ball, his afro the whole foot of the screen and the ball behind
       it. He dithers out over the chase's first quarter second, and is back for the reaction's shots */
    if (BCAM.mode === 'chase') f = Math.min(f, Math.max(0, 1 - BCAM.t / CHASE_FADE));
    /* upright (the line-up's own test, width over height under 0.8), he is not in the line-up shot until the pull: lining
       up he and the ball in his hands are not drawn, and from the pull he dithers in over JR_IN. Read every frame, so a
       phone turned on the line-up follows it; a wider screen never had him in the way and is as it was (v0.2.60) */
    const upright = window.innerWidth / window.innerHeight < 0.8, lining = MATCH.phase === 'aim' && (THROW.phase === 'aim' || THROW.phase === 'line');
    if (upright && lining) MATCH.jrIn = 0;
    else if (upright && (MATCH.phase === 'aim' || MATCH.phase === 'draw') && THROW.phase === 'draw') MATCH.jrIn = Math.min(1, MATCH.jrIn + raw / JR_IN);
    else MATCH.jrIn = 1;
    P.fadeU.value = f * MATCH.jrIn;
    P.rig.root.visible = MATCH.jrIn > 0;
    P.shadow.material.opacity *= MATCH.jrIn;
    if (MATCH.phase === 'aim' || MATCH.phase === 'draw') { PHYS.ballMesh.visible = MATCH.jrIn > 0; MATCH.jrBall = true; }
    else if (MATCH.jrBall) { MATCH.jrBall = false; if (MATCH.phase === 'roll') PHYS.ballMesh.visible = true; }
  }
  AU.crowd(MATCH.phase === 'react' && MATCH.outcome && (MATCH.outcome.type === 'strike') ? 1 : 0.1, dt);
}

/* read the deck, score it, start the reaction */
function settle() {
  MATCH.preFocus = null;                                            /* the ball is scored: its meter stands */
  MATCH.phase = 'settle'; FX.lines(0); FX.letterbox(false); TIME.slow = 0;
  const g = MATCH.game, after = readPins(), T = MATCH.trial;
  for (let i = 0; i < 10; i++) PHYS.pins[i].standing = !!after[i];
  wear(MATCH.lane.i, 1 / Math.max(1, MATCH.players.length));         /* the ball took a little oil with it (a share of a ball, on a shared lane) */
  pinDownLook();
  const o = classify(MATCH.before, after, g.ball, PHYS.gutter, PHYS.crossedHead ? PHYS.headX : 0, g, deckStory(), { trial: !!T });
  if (o.type === 'strike' && !T && !g.rolls().some((r) => r === 10)) o.tags.push('firststrike');
  if (THROW.lastRelease && THROW.lastRelease.focus) o.tags.push('focus');
  if (MATCH.trick) o.tags.push('trick', 'trick:' + MATCH.trick);         /* a ball's trick was spent on it (balls.js) */
  /* a strike in the pocket with a hook: whoever threw it has found where one starts, and Mo's tip from the bench (a full
     hook from 7, half from 12) goes unsaid; queued behind other lines, it used to come after four of them in a row. A
     Brooklyn still gets it */
  if (o.type === 'strike' && !o.tags.includes('brooklyn') && !T && !state.seen.moHook && Math.abs((THROW.lastRelease && THROW.lastRelease.flick) || 0) > 0.1) { state.seen.moHook = 1; if (MATCH.sayQ) MATCH.sayQ = MATCH.sayQ.filter(l => l[4] !== 'moHook'); }
  MATCH.outcome = o;
  const frameNo = g.frameIdx + 1, ballNo = g.ball + 1, fi = g.frameIdx;
  g.roll(o.down, after);
  MATCH.frameDone = g.over || g.frameIdx !== fi;
  /* the frame's cartoon is about the frame (cartoons/player.js dealCartoon): a ball that leaves pins for this bowler's
     next ball deals nothing, and is kept (in memory only) for the ball that ends the frame */
  const deal = { leave: !g.over && !g.freshRack(), first: MATCH.first || null };
  MATCH.first = deal.leave && MATCH.before.every(Boolean) ? o : null;
  /* the meter, and the totals (bowler 1's: the phone's owner) */
  const mine = owner();
  if (o.type === 'strike') { MATCH.focus = Math.min(1, MATCH.focus + 0.34); if (mine) { state.strikes++; if (o.tags.includes('brooklyn')) state.brooklyns++; } }
  else if (o.type === 'spare') { MATCH.focus = Math.min(1, MATCH.focus + (o.tags.includes('splitmade') ? 0.5 : 0.22)); if (mine) state.spares++; }
  else if (o.type === 'nine') MATCH.focus = Math.min(1, MATCH.focus + 0.08);
  else if (o.type === 'gutter' || o.type === 'miss') { MATCH.focus = 0; if (o.type === 'gutter' && mine) state.gutters++; }
  UI.focus(MATCH.focus, MATCH.focus >= 1);
  if (T) { trialSettle(o); if (T.won) o.tags.push('firststrike'); }          /* the ball that brings a realm back gets the replay */
  else chalCheck(o, ballNo === 1 && MATCH.before.every(x => x), g);
  MATCH.log.push({ f: frameNo, b: ballNo, p: solo() ? 0 : MATCH.cur + 1, type: o.type, word: o.word, sub: o.sub, cls: o.cls, line: o.line, shot: MATCH.shots.impact || MATCH.shots.release || null, score: g.liveScore(), t: Date.now() });
  if (MATCH.log.length > 12) MATCH.log.shift();
  hudUpdate();
  laneMonitor(MATCH.lane.i, ['LANE ' + MATCH.lane.num + ' · ' + o.word.replace(/[!.…?]/g, ''), T ? (T.won ? 'RESTORED' : T.hits + '/' + T.need) : String(g.liveScore())], o.type === 'strike');
  saveMatch();
  if (!T && !MATCH.players.some(p => !p.game.over)) recordGame();          /* the books close with the last ball, not after the sweep */
  /* the camera for the reaction. The reactions that end on the bowler (the hero push, his face) put the big word down
     on his chest instead of over his face (index.html, #stage.facecam .word): decided here, once a reaction, so a cut
     mid-word (a strike's deck shot to its hero shot) does not move the word */
  facecam(o.type === 'strike' || o.type === 'spare' || o.type === 'gutter' || o.type === 'miss');
  if (o.type === 'strike') { const fl = PHYS.astral || PHYS.float; bcamSet(fl ? 'float' : 'deck', { side: BCAM.side }); later(() => { if (MATCH.phase === 'react') bcamSet('hero'); }, fl ? 1100 : 650); }
  else if (o.type === 'spare') bcamSet('hero');
  else if (o.type === 'gutter' || o.type === 'miss') bcamSet('face');
  else bcamSet('pins');
  MATCH.phase = 'react'; MATCH.t = 0;
  returnStart(MATCH.lane.i);                                      /* the ball sets off home (ballreturn.js); nothing here waits for it */
  /* Dez, once a game, when the strike line you keep hooking has dried enough to move the ball (oil.js dryLine); not to
     a straight ball, whose line the oil does not move */
  const worn = trackWear(MATCH.lane.i, THROW.strikeBoard + 2), flick = THROW.lastRelease ? THROW.lastRelease.flick : 0;
  const dez = !MATCH.dezSaid && !T && ballNo === 1 && g.frameIdx >= 4 ? matchDezLine(worn, flick) : null;
  if (dez) { MATCH.dezSaid = true; later(() => UI.say(dez, 3.4), 2700); }
  later(() => UI.say(o.line, 2.6), 500);
  MATCH.skipHint = !state.seen.skipped && (state.seen.skipHint || 0) < 3 ? 'want' : false;
  MATCH.toon = T ? null : dealCartoon(o, g, deal);                     /* a lane cartoon after the reaction (none in a trial) */
  if (isTrip(MATCH.toon)) returnHold(true);                      /* the ball's trip home: the set is going to follow it under the lanes, so it stays down there */
  theaterPlay(o, { pose: setPose, portal: MATCH.lane.portal, replay: startReplay, signFlash: (k) => { MATCH.sign = k; }, variant: (MATCH.log.length + g.frameIdx) & 1 }, () => {
    replayStop(); facecam(false); MATCH.phase = 'sweep'; MATCH.t = 0; MATCH.swept = false; if (MATCH.skipHint === 'shown') UI.hint2(''); MATCH.skipHint = false; stopBall();
    const toon = MATCH.toon; MATCH.toon = null;
    startSweep();                                                /* the machine first: a cartoon that fails cannot strand the frame */
    let played = false;
    if (toon && MATCH.on && state.cartoons !== false) { try { played = cartoonPlay(toon, isTrip(toon) ? { onOff: tripHome } : undefined); } catch (e) { console.error(e); cartoonStop(); played = false; } }
    if (!played) returnHold(false);                              /* a trip that did not play: the ball comes on home */
  });
}
/* the tag: the set has begun to fade (ended or skipped) on the ball's trip home, so the fade opens on this and not on
   the pinsetter. A second on the return, as a bowler waiting for his ball sees it: a beat on the empty rack, then the
   real ball up out of the hood; then the next ball */
const HOME_T = 1.1, HOME_POP = 0.46;
function tripHome() {
  if (!MATCH.on || MATCH.phase !== 'sweep') { returnHold(false); return; }
  MATCH.home = HOME_T; MATCH.homePop = false; bcamSet('home', { at: returnSpot(MATCH.lane.i) });
}
function facecam(on) { $('stage').classList.toggle('facecam', !!on); }
/* the machine: everything goes when the frame is done (a fresh rack comes down unless every card is over), otherwise
   what stands is lifted and set back. A trial's next rack is a new one or a leave: the machine clears the deck and
   the rack drops in after */
function startSweep() {
  const g = MATCH.game, T = MATCH.trial;
  const fresh = !!T || g.over || g.standing.every(x => x === 1), over = !!T || MATCH.players.every(p => p.game.over);
  const fallen = PHYS.pins.some(p => p.group.visible && !p.standing);
  MATCH.sweepShort = !fresh && !fallen;                          /* nothing fell: nothing to clear */
  if (MATCH.sweepShort) return;
  bcamSet('rack');
  setterStart(MATCH.lane.x, fresh, over, g.standing);
}

/* what the deck saw, for the classifier: the last pin to go over, how long after the first hit, what knocked it */
export function deckStory() {
  let last = null;
  for (const p of PHYS.pins) if (p.fallT && (!last || p.fallT > last.fallT)) last = p;
  return { last: last && { pin: last.i, t: last.fallT - (PHYS.firstHit || 0), by: last.hitBy ? last.hitBy.pin : null, ballHit: last.ballHit } };
}
/* the replay: the tape from the side of the deck, a red dot in the corner, the messenger in its cape */
function startReplay(o) {
  if (MATCH.phase !== 'react') return;
  const side = PHYS.headX > 0 ? -1 : 1;
  if (o.messenger != null) { const p = PHYS.pins[o.messenger]; if (p) { p.mesh.add(CAPE); CAPE.position.set(0, 0.3, 0.04); CAPE.visible = true; }          /* on its back: the face is toward the bowler (-z) */ }
  const ok = replayStart(0.6, () => { $('replayTag').classList.remove('on'); CAPE.visible = false; if (CAPE.parent) CAPE.parent.remove(CAPE); if (MATCH.phase === 'react') bcamSet('hero'); });
  if (!ok) return;
  $('replayTag').classList.add('on'); AU.rewind(); FX.letterbox(true);
  bcamSet('replay', { side });
}
/* the lane's number sign and the big sign over the lanes light up for a strike */
function signGlow(k) {
  const m = LIVE.laneNums && LIVE.laneNums[MATCH.lane.i]; if (m) m.emissiveIntensity = 0.3 + k * 1.6;
  if (LIVE.signMat) LIVE.signMat.emissiveIntensity = Math.max(LIVE.signMat.emissiveIntensity, 0.5 + k * 0.9);
}

/* ---- after the sweep: the next ball, the next bowler, the card, or the end of a trial ---- */
function afterSweep() {
  const g = MATCH.game, T = MATCH.trial;
  if (T) { if (T.over) trialEnd(); else nextBall(); return; }
  if (!solo() && MATCH.frameDone) { passTurn(); return; }
  if (g.over) gameOver(); else nextBall();
}
/* pass the phone: a frame each, in order; a card in between says who is up and how it stands */
function passTurn() {
  storePlayer();
  const n = MATCH.players.length; let nx = -1;
  for (let k = 1; k <= n; k++) { const j = (MATCH.cur + k) % n; if (!MATCH.players[j].game.over) { nx = j; break; } }
  if (nx < 0) { gameOver(); return; }
  MATCH.frameDone = false; usePlayer(nx); saveMatch(); hudUpdate();
  MATCH.phase = 'pass';
  const g = MATCH.game;
  $('passKick').textContent = (g.frameIdx === 9 ? 'Tenth frame' : 'Frame ' + (g.frameIdx + 1)) + ' · ' + INPUT.passWord();
  $('passTitle').textContent = 'Bowler ' + (nx + 1) + ', you\'re up';
  $('passStand').innerHTML = standings(nx);
  sheet('pass', true); AU.bell();
}
function standings(me) {
  const sc = MATCH.players.map(p => p.game.liveScore()), top = Math.max(...sc);
  return sc.map((s, i) => '<div class="' + (i === me ? 'me' : '') + '"><span>Bowler ' + (i + 1) + (s === top && s > 0 ? ' ★' : '') + '</span><b>' + s + '</b></div>').join('');
}
/* the phone has changed hands: true if the card was up (for B, A and the button) */
export function passGo() {
  if (!MATCH.on || $('pass').hidden) return false;
  sheet('pass', false); FX.buzz(10);
  nextBall();
  return true;
}

/* ---- the end of a game: the card, for one bowler or several ---- */
function recordGame() {
  if (MATCH.recorded) return; MATCH.recorded = true;
  const multi = !solo(), mine = MATCH.players[0].game, sc = mine.score();
  chalCheck(null, false, mine, true);
  state.games++; MATCH.best = sc > state.best; if (MATCH.best) { state.best = sc; state.bestTotals = mine.totals(); }
  state.match = null;
  MATCH.rec = MATCH.mode === 'daily' && !multi ? dailyRecord(mine, MATCH.day) : null;
  if (MATCH.mode === 'daily') state.dailyPlayed = 1;              /* a game finished on today's lane, alone or with friends: the Bodega Cat's (balls.js) */
  saveNow();
}
/* a test hook: the game ends where it stands, with its end card (main.js __BK.endNow) */
export function matchEndNow() { if (!MATCH.on) return false; gameOver(); return true; }
export function matchPassNow() { if (!MATCH.on || MATCH.players.length < 2) return false; passTurn(); return true; }      /* a test hook: the pass card now */
function gameOver() {
  storePlayer(); recordGame();
  /* a finished game is worth keeping: ask once for storage the browser will not clear on its own */
  if (!state.seen.persist) { state.seen.persist = 1; save(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} }
  const multi = !solo(), mine = MATCH.players[0].game, sc = mine.score(), best = MATCH.best;
  if (MATCH.rec) laneMonitor(0, ['LANE 1 · TODAY\'S CARD', String(MATCH.rec.score)], true);
  const strikes = (g) => g.strikes();
  const titleFor = (s) => s >= 300 ? 'Three hundred. Somebody call the Daily News.' : s >= 250 ? 'Two fifty. Mo has stopped talking.' : s >= 200 ? 'Two hundred. In this building.' : s >= 150 ? 'That is a real game.' : s >= 100 ? 'Triple digits. Pearl nods.' : s >= 60 ? 'A game was bowled.' : 'The pins send their regards.';
  if (multi) {
    const all = MATCH.players.map(p => p.game.score()), top = Math.max(...all), won = all.map((s, i) => s === top ? i : -1).filter(i => i >= 0);
    endSheet({ kick: 'Lane ' + MATCH.lane.num + ' · ' + all.length + ' bowlers', title: won.length > 1 ? pick(RIVALS.tie) : fill(pick(RIVALS.win), '', won[0] + 1),
      stats: all.map((s, i) => [s, 'Bowler ' + (i + 1), s === top ? 'win' : '']), line: pick(RIVALS.line), again: 'Rematch', share: true });
  } else if (MATCH.mode === 'daily') {
    const d = dailyDone(), r = MATCH.rec;
    const on = dayDate(MATCH.day);
    endSheet({ kick: 'Daily #' + dailyNum(on) + ' · ' + dailyLabel(on), title: titleFor(sc), stats: [[sc, 'Score'], [strikes(mine), 'Strikes'], [d ? d.score : '–', 'Today\'s card']],
      line: r ? 'That is today\'s card. Same oil for everybody until midnight.' + (r.streak > 1 ? ' ' + r.streak + ' days in a row.' : '') : MATCH.day !== dailyKey() ? 'Midnight came and went: that one was on yesterday\'s oil.' : 'Your card was already in. That one was practice.',
      again: 'Bowl it again', share: false, strip: r ? dailyCard(r) : null });
  } else {
    endSheet({ kick: 'Lane ' + MATCH.lane.num + ' · game over', title: titleFor(sc), stats: [[sc, 'Score'], [strikes(mine), 'Strikes'], [state.best, 'Best']],
      line: best && state.games > 1 ? 'A new best. The jukebox noticed.' : pick(endLines(sc, state.realms)), again: 'Bowl another', share: true });
  }
  MATCH.phase = 'over';
  UI.hint(''); UI.hint2(''); coach(false); deckMap(false);          /* nothing of the lane's prompts behind the card */
  sheet('ending', true);
}
/* the end card's numbers count up as it opens (v0.2.46): the game's last payoff had been a sheet with the score
   already on it. Each number runs up from 0 over 0.9 s, eased out, the tiles a beat apart, a soft tick as it climbs
   and a pop as it lands. With Reduce motion, or if the card is closed early, the numbers are simply there */
const COUNT_T = 0.9, COUNT_GAP = 0.14, COUNT_WAIT = 0.25;
function countTiles(st) {
  const tiles = [...st.querySelectorAll('b')].map(b => ({ b, to: Number(b.textContent), done: false })).filter(t => Number.isInteger(t.to) && t.to > 0);
  if (FX.calm || !tiles.length) return;
  for (const t of tiles) t.b.textContent = '0';
  const t0 = performance.now() + COUNT_WAIT * 1000; let lastTick = 0;
  const finish = () => { for (const t of tiles) t.b.textContent = String(t.to); };
  const step = (now) => {
    if (!MATCH.on || MATCH.phase !== 'over') { finish(); return; }
    let live = false;
    tiles.forEach((t, i) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1000 - i * COUNT_GAP) / COUNT_T), v = Math.round(t.to * (1 - Math.pow(1 - k, 3)));
      if (String(v) !== t.b.textContent) { t.b.textContent = String(v); if (now - lastTick > 70) { AU.tick(16 + i * 5); lastTick = now; } }
      if (k < 1) live = true; else if (!t.done) { t.done = true; t.b.classList.remove('land'); void t.b.offsetWidth; t.b.classList.add('land'); AU.pop(); }
    });
    if (live) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function endSheet(o) {
  $('endKick').textContent = o.kick; $('endTitle').textContent = o.title;
  const st = $('endStats'); st.style.gridTemplateColumns = 'repeat(' + o.stats.length + ',1fr)';
  st.innerHTML = o.stats.map(s => '<div' + (s[2] ? ' class="' + s[2] + '"' : '') + '><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('');
  countTiles(st);
  $('endLine').textContent = o.line;
  $('endAgain').textContent = o.again;
  $('endShare').hidden = false;                     /* the site: Web Share where the phone has it, else a PNG download */
  const strip = $('endStrip'); strip.hidden = !o.strip; $('endCopy').hidden = !o.strip;
  if (o.strip) { strip.value = o.strip; strip.rows = o.strip.split('\n').length; $('endCopy').textContent = 'Copy the card'; }
}
export function matchAgain() { sheet('ending', false); if (MATCH.on) { MATCH.keepBalls = MATCH.players.map(p => p.ball); matchStart(MATCH.lane.i, false); } }     /* each bowler keeps their ball */
export function matchLeave() { sheet('ending', false); matchQuit(true); }

/* ---- lane five: a realm's trial ----
   A few balls, each on a fresh rack (the Lost realm sets split leaves instead); strikes, or pick-ups, counted against
   what the realm asks for. A trial that can no longer be made ends there. */
function newTrial() {
  const realm = Math.min(3, state.realms), R = REALMS[realm], L = TRIALS[R.id];
  return { id: R.id, realm, title: R.title, rule: L.rule, say: L.say, max: L.balls, need: L.need, leaves: L.leaves || null, ball: 0, hits: 0, streak: 0, won: false, over: false, fresh: true };
}
/* the rack for the next ball: a new card each time (a run of strikes in the last realm keeps its card, for the words) */
function trialPrep() {
  const T = MATCH.trial; if (!T.fresh) return; T.fresh = false;
  const g = new Game();
  if (T.leaves) { const lv = T.leaves[T.ball % T.leaves.length]; g.standing = g.standing.map((_, i) => lv.pins.includes(i + 1) ? 1 : 0); g.frames[0] = [10 - lv.pins.length]; g.ball = 1; }
  MATCH.game = g; MATCH.players[0].game = g;
}
function trialSettle(o) {
  const T = MATCH.trial; T.ball++;
  const hit = T.leaves ? o.type === 'spare' : o.type === 'strike';
  if (T.id === 'light') { T.streak = hit ? T.streak + 1 : 0; T.hits = Math.max(T.hits, T.streak); T.won = T.streak >= T.need; T.fresh = !hit; }
  else { if (hit) T.hits++; T.won = T.hits >= T.need; T.fresh = true; }
  const left = T.max - T.ball;
  if (T.won && state.realms < T.realm + 1) { state.realms = T.realm + 1; saveNow(); }
  T.over = T.won || left <= 0 || (T.id === 'light' ? T.streak + left < T.need : T.hits + left < T.need);
  chalShow(T.won);
}
function trialEnd() {
  const T = MATCH.trial, R = REALMS[T.realm];
  MATCH.phase = 'over';
  if (T.won) {
    state.realms = Math.max(state.realms, T.realm + 1); save();
    trialAtmos(null); redrawPortal(); portalFlare(1.6); AU.fanfare(); FX.flash('#57E6C9', 0.4, 500);
    FX.word('RESTORED', { cls: 'mint', sub: R.title, hold: 1.8 }); FX.confetti(MATCH.lane.x, 2.4, LANE.len - 1.5, 40);
    bcamSet('museum');
    laneMonitor(4, ['LANE 5 · THE MUSEUM', state.realms >= 4 ? 'WHOLE' : state.realms + ' OF 4'], true);
  } else { AU.shrug(); rigFace(P.rig, 'sad', 2); }
  later(() => { if (MATCH.on && MATCH.phase === 'over' && MATCH.trial === T) trialSheet(T); }, T.won ? 2100 : 350);
}
function trialSheet(T) {
  const R = REALMS[T.realm], L = TRIALS[T.id], whole = state.realms >= 4;
  const third = T.leaves ? [T.hits, 'Picked up'] : T.id === 'light' ? [T.hits, 'Best run'] : [T.hits + '/' + T.need, 'Strikes'];
  endSheet({
    kick: 'Lane 5 · the Museum · realm ' + (T.realm + 1) + ' of 4', title: R.title + (T.won ? ' · restored' : ' · not yet'),
    stats: [[state.realms + '/4', 'Realms'], [T.ball + '/' + T.max, 'Balls'], third],
    line: (T.won ? L.win : L.lose) + (T.won && whole ? ' The Curator left something on the ball rack.' : ''),
    again: T.won ? (whole ? 'Bowl a game here' : 'Next realm') : 'Try again', share: false,
  });
  sheet('ending', true);
}

/* ---- the game's challenge: one small goal, a ticket from Pearl for each, three tickets for the boardwalk ball ----
   (a game on your own only; on lane five the same line carries the realm's rule) */
function newChallenge() { const c = CHALLENGES[(state.games + (state.chalDone || 0)) % CHALLENGES.length]; return { id: c.id, text: c.text, done: false, n: 0, gut: 0 }; }
function chalShow(fresh) {
  const el = $('chal'), T = MATCH.trial;
  if (T) {
    const parts = [T.rule];
    if (T.id === 'light') { if (T.streak) parts.push(T.streak + ' in a row'); }
    else if (T.need > 1) parts.push(T.hits + '/' + T.need);
    parts.push(T.won ? 'done' : 'ball ' + Math.min(T.max, T.ball + 1) + '/' + T.max);
    el.innerHTML = '<b>◆</b> ' + parts.join(' · ');
    el.classList.add('on'); el.classList.toggle('done', T.won);
  } else {
    const c = MATCH.chal; if (!c) { el.classList.remove('on'); return; }
    el.innerHTML = '<b>★</b> ' + c.text + (c.done ? ' · <i>done</i>' : (c.need ? ' · ' + c.n + '/' + c.need : ''));
    el.classList.add('on'); el.classList.toggle('done', !!c.done);
  }
  if (fresh) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
}
function chalCheck(o, firstBall, g, end) {
  const c = MATCH.chal; if (!c || c.done) return;
  let hit = false;
  if (o) {
    if (c.id === 'double' && o.type === 'strike' && g.strikesInARow() >= 2) hit = true;
    if (c.id === 'spares3' && o.type === 'spare') { c.need = 3; c.n++; hit = c.n >= 3; }
    if (c.id === 'clean' && (o.type === 'gutter')) c.gut++;
    if (c.id === 'pocket5' && firstBall && PHYS.crossedHead && PHYS.headX > POCKET[0] && PHYS.headX < POCKET[1]) { c.need = 5; c.n++; hit = c.n >= 5; }   /* the same pocket the line's readout names */
    if (c.id === 'nineup' && firstBall && o.down >= 9) { c.need = 5; c.n++; hit = c.n >= 5; }
    if (c.id === 'brooklyn' && o.tags.includes('brooklyn')) hit = true;
    if (c.id === 'break120' && g.score() >= 120) hit = true;
  }
  if (end && c.id === 'clean' && !c.gut) hit = true;
  if (end && c.id === 'break120' && g.score() >= 120) hit = true;
  if (!hit) { chalShow(); return; }
  c.done = true; state.chalDone = (state.chalDone || 0) + 1; state.tickets = (state.tickets || 0) + 1; save();
  const t = state.tickets, line = t === 3 ? 'Challenge done. Three tickets: the boardwalk ball is on the rack by the counter.' : 'Challenge done: ' + c.text.toLowerCase() + '. Pearl puts a ticket on the counter (' + Math.min(3, t) + ' of 3).';
  later(() => { if (!MATCH.on || MATCH.chal !== c) { UI.say(line, 3.4); return; } FX.word('CHALLENGE!', { cls: 'mint', y: window.innerHeight > 500 ? 24 : null, hold: 1.4, sub: c.text }); AU.coin(); chalShow(true); UI.say(line, 3.4); }, end ? 200 : 1900);
}

/* ---- the bowler's body on the approach ----
   The swing runs on the approach's clock: push away, down and back (higher with more power), forward through the
   bottom at the middle of the green, up into the follow-through. A release in the green lets go at the bottom. */
/* angles are the arm's against his torso, which leans 0.53 forward in the slide: -0.6 hangs it straight down */
function swingArm(k, power) {
  const top = 0.35 + power * 1.2, bottom = -0.62;
  if (k < 0.16) return HOLD.x + (k / 0.16) * (-0.9 - HOLD.x);              /* the push away, from the hold at his chest */
  if (k < 0.44) return -0.9 + (top + 0.9) * ease((k - 0.16) / 0.28);
  if (k < 0.69) { const u = (k - 0.44) / 0.25; return top + (bottom - top) * u * u; }
  return bottom - 1.2 * Math.min(1, (k - 0.69) / 0.3);
}
function bowlerTick(dt, raw, t) {
  const r = P.rig, X = MATCH.lane.x, ph = MATCH.phase, pose = MATCH.pose, pt = MATCH.poseT;
  const bm = PHYS.ballMesh;
  if (ph === 'aim') {
    /* side-steps with the line as it moves (throw.js slides xs to it), the ball at his chest, facing down the line */
    const dx = THROW.x0 - THROW.xs, back = MATCH.startZ - P.z;
    P.x = X + THROW.xs + HAND; P.z = Math.abs(back) > 0.01 ? P.z + back * Math.min(1, raw * 7) : MATCH.startZ;      /* a throw let go too soon: he steps back up */
    rigIdle(r, t);
    if (Math.abs(dx) > 0.004) { MATCH.stepPh += raw * 16; const s = Math.sin(MATCH.stepPh), d = Math.sign(dx); r.legL.rotation.z = d * 0.2 * Math.max(0, s); r.legR.rotation.z = d * 0.2 * Math.max(0, -s); r.body.position.y += Math.abs(s) * 0.015; }
    else if (Math.abs(back) > 0.02) { MATCH.stepPh += raw * 16; const s = Math.sin(MATCH.stepPh); r.legL.rotation.x = 0.35 * Math.max(0, s); r.legR.rotation.x = 0.35 * Math.max(0, -s); r.body.position.y += Math.abs(s) * 0.015; }
    rigHold(r);
    if (MATCH.backArm != null) { const u = Math.min(1, MATCH.poseT / 0.3); r.armR.rotation.x = MATCH.backArm + (HOLD.x - MATCH.backArm) * u * (2 - u); r.elbowR = HOLD.elbow * u * (2 - u); if (u >= 1) MATCH.backArm = null; }
    r.neck.rotation.x = -0.05;
    P.yaw = THROW.angle; r.root.position.set(P.x, 0, P.z); r.root.rotation.y = P.yaw;
    ballInHands(r, bm, 0.5);
  } else if (ph === 'draw') {
    const k = THROW.k, run = Math.min(1, k / 0.64);
    P.z = MATCH.startZ + run * (SLIDE_Z - MATCH.startZ);                    /* from the top of the approach to a step behind the line */
    const sp = run < 1 ? 2.2 + THROW.power * 1.5 : 0;
    if (run < 1) { const s = rigWalk(r, raw * 1.6, sp, 4.6), side = s > 0 ? 1 : -1; if (side !== MATCH.stepSide && run > 0.04) { MATCH.stepSide = side; AU.step(3.2, 'wood'); FX.padCue('step'); } }
    else rigNeutral(r);
    /* the last steps sink into the slide: a lunge on the left leg, the right one trailing off the floor (a leg's x is
       forward when negative; these had the two the other way round, which the box hid and JR's knees do not) */
    const sl = ease((run - 0.8) / 0.2);
    if (sl > 0) { r.legL.rotation.x += (-1.2 - r.legL.rotation.x) * sl; r.legR.rotation.x += (0.9 - r.legR.rotation.x) * sl; r.body.position.y -= 0.24 * sl; r.torso.rotation.x += (0.35 - r.torso.rotation.x) * sl; }
    r.torso.rotation.x += 0.18;
    r.armR.rotation.x = swingArm(k, THROW.power); r.armR.rotation.z = -0.12;
    r.armL.rotation.x = -0.6 - THROW.power * 0.5; r.armL.rotation.z = 0.9;
    const pa = 1 - ease(k / 0.16);                                          /* the push away: from the hold, the arms straighten */
    if (pa > 0) { r.armL.rotation.x += (HOLD.x - r.armL.rotation.x) * pa; r.armL.rotation.z += (-HOLD.z - r.armL.rotation.z) * pa; r.armR.rotation.z += (HOLD.z - r.armR.rotation.z) * pa; r.elbowL = r.elbowR = HOLD.elbow * pa; }
    r.neck.rotation.x = -0.15;
    P.yaw = THROW.angle + THROW.nudge; r.root.position.set(P.x, 0, P.z); r.root.rotation.y = P.yaw;
    ballInHands(r, bm, 0);
    /* he walks so the hand, and the ball in it, stay on the line */
    P.x += (X + THROW.x0 - bm.position.x) * Math.min(1, raw * 12); r.root.position.x = P.x;
    ballInHands(r, bm, 0);
    const sq = THROW.power * 0.07; bm.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);          /* the ball squashes a touch as the arm loads */
  } else if (ph === 'roll' || ph === 'react' || ph === 'sweep' || ph === 'settle' || ph === 'over' || ph === 'pass') {
    rigNeutral(r);
    if (MATCH.slideT < 0.25) { MATCH.slideT = Math.min(0.25, MATCH.slideT + raw); const k = MATCH.slideT / 0.25; P.z = MATCH.slideFrom + (SLIDE_Z - MATCH.slideFrom) * (1 - (1 - k) * (1 - k)); }
    if (pose === 'release') {
      const k = Math.min(1, pt / 0.42), e = 1 - (1 - k) * (1 - k);
      r.armR.rotation.x = MATCH.relArm + (-2.35 - MATCH.relArm) * e; r.armR.rotation.z = -0.2; r.armL.rotation.x = -0.4; r.armL.rotation.z = 0.9; r.torso.rotation.x = 0.53 - k * 0.25;
      r.legL.rotation.x = -1.2 + k * 0.5; r.legR.rotation.x = 0.9 - k * 0.3; r.body.position.y -= 0.24 * (1 - k * 0.6); r.neck.rotation.x = -0.25;
      if (pt > 0.95) setPose('watch');
    } else if (pose === 'watch') {
      r.armR.rotation.x = -0.3 + Math.sin(pt * 2) * 0.05; r.armL.rotation.x = -0.2; r.torso.rotation.x = 0.1; r.neck.rotation.x = -0.1; r.legL.rotation.x = -0.3; r.legR.rotation.x = 0.2;
    } else if (pose === 'celebrate') {
      const hop = Math.abs(Math.sin(pt * 9)) * 0.14 * Math.max(0, 1 - pt / 2.2);
      r.armL.rotation.x = -2.9 + Math.sin(pt * 12) * 0.15; r.armR.rotation.x = -2.9 - Math.sin(pt * 12) * 0.15; r.armL.rotation.z = 0.4; r.armR.rotation.z = -0.4; r.body.position.y += hop; r.neck.rotation.x = -0.3;
      if (pt < 0.1) rigFace(r, 'happy', 3);
    } else if (pose === 'dance') {
      const s = Math.sin(pt * 7);
      r.armL.rotation.x = -1.6 + s * 0.9; r.armR.rotation.x = -1.6 - s * 0.9; r.body.rotation.y = s * 0.3; r.body.position.y += Math.abs(Math.cos(pt * 7)) * 0.08; r.legL.rotation.x = s * 0.3; r.legR.rotation.x = -s * 0.3;
      rigMark(r, 'clip'); r.locoClip = 'jig'; r.locoT = 0.8 + pt;            /* JR dances his own jig, the one from Place of Sands */
      if (pt < 0.1) rigFace(r, 'happy', 3);
    } else if (pose === 'fistpump') {
      const k = Math.min(1, pt / 0.3); r.armR.rotation.x = -2.6 * k; r.armR.rotation.z = -0.5; r.torso.rotation.x = -0.1 * k; r.neck.rotation.x = -0.2;
      if (pt < 0.1) rigFace(r, 'happy', 2.5);
    } else if (pose === 'slump') {
      const k = Math.min(1, pt / 0.5); r.torso.rotation.x = 0.55 * k; r.neck.rotation.x = 0.5 * k; r.armL.rotation.x = -0.25 * k; r.armR.rotation.x = -0.25 * k; r.body.position.y -= 0.06 * k;
      if (pt < 0.1) rigFace(r, 'sad', 3);
    } else if (pose === 'facepalm') {
      const k = Math.min(1, pt / 0.35); r.armR.rotation.x = -2.75 * k; r.armR.rotation.z = -0.55 * k; r.neck.rotation.x = 0.35 * k; r.torso.rotation.x = 0.15 * k;
      r.jrArmR = jrPalm.set(-1.9 * k, 0, -0.2 * k); r.elbowR = 1.8 * k;         /* JR's arms are short and his face is far out in front of them: his hand goes to his temple */
      if (pt < 0.1) rigFace(r, 'sad', 3);
    } else if (pose === 'shrug') {
      const k = Math.min(1, pt / 0.3), hold = pt < 1.2 ? 1 : Math.max(0, 1 - (pt - 1.2) / 0.4);
      r.armL.rotation.z = 1.1 * k * hold; r.armR.rotation.z = -1.1 * k * hold; r.armL.rotation.x = r.armR.rotation.x = -0.9 * k * hold; r.neck.rotation.z = 0.25 * k * hold; r.torso.rotation.y = 0.1 * k * hold; r.body.position.y += 0.03 * k * hold;
      r.elbowL = r.elbowR = 1.3 * k * hold;                                   /* JR's palms come up */
      if (pt < 0.1) rigFace(r, 'wide', 1.5);
    } else if (pose === 'nod') { r.neck.rotation.x = Math.sin(pt * 8) * 0.15 * Math.max(0, 1 - pt); r.armR.rotation.x = -0.2; r.armL.rotation.x = -0.2; }
    else { r.armR.rotation.x = -0.2; r.armL.rotation.x = -0.2; }
    r.root.position.set(P.x, 0, P.z); r.root.rotation.y = P.yaw;
  }
}
/* the ball held: at the right hand, or (mix) toward the left one, between both at the chest */
const hand2 = new THREE.Vector3(), jrPalm = new THREE.Euler();
function ballInHands(r, bm, mix) {
  r.root.updateMatrixWorld(true); jrSync(r);              /* JR's hands are where the pose has put them this frame */
  r.handR.getWorldPosition(hand);
  if (mix) { r.handL.getWorldPosition(hand2); hand.lerp(hand2, mix); }
  bm.visible = true; bm.position.copy(hand); bm.rotation.set(0, 0, 0);
  PHYS.ballShadow.visible = false;
}
