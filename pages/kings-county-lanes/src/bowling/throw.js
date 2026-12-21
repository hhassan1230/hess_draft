/* ---------- the throw ----------
   Line up, pull, let go. Touch: put a thumb down anywhere and slide it sideways to move your line a board at a time
   (the ghost line runs from the ball out to the arrows, and the bowler walks across the approach with it); pull the
   thumb back and the approach starts and the line locks; flick forward through the green on the swing bar. Inside
   the green the ball goes where you lined it up; dead centre is a Perfect. Early pushes it right, late pulls it left,
   more the further out. Which way the flick goes is the hook: straight up rolls it straight, up and over bends it that
   way (how fast the thumb moves does not matter; within 20° of straight up it is straight). Keys and a pad: left and right move the line, hold A for
   the swing and let go in the green, A/D or the triggers hook. A focus throw (B first, with the meter full) slows time
   and widens the green, Table Tennis style. Nothing here is random: the same throw does the same thing. */
import * as THREE from 'three';
import { scene, PAL } from '../core/render.js';
import { IN, INPUT, PADS } from '../core/input.js';
import { TIME, FX } from '../core/fx.js';
import { AU } from '../core/audio.js';
import { $ } from '../core/ui.js';
import { LANE } from '../world/hub.js';
import { bagIsOpen } from './bag.js';

/* the lane in boards: 39 of them, counted from the right edge (a right hand's way); the arrows are fifteen feet out */
export const BOARDS = 39, BW = LANE.w / BOARDS, ARROW_Z = 4.57;
export const LINE_ANGLE = 0.004;          /* every line runs a hair to the left, toward the 1-3 pocket */
/* the hook: a full flick (or A or D, or a trigger, held through the swing) spins the ball 6.5 rad/s at the speed of a
   0.8 pull, half of v0.2.30's 13, so a full hook has a line to play from (board 7; board 12 for half a flick) instead
   of crossing the lane. A harder ball spins more and a softer one less, so the same flick from the same board breaks
   onto the same line at any pull: the break on the dry boards falls off as the speed to the 2.35 (through __BK.sim, a
   full hook from board 7 at 13 rad/s crossed the headpin's line 37 cm apart between a 0.4 pull and a full one) */
export const SPIN_FULL = 6.5, SPIN_VREF = 5.4 + 4.6 * 0.8, SPIN_EXP = 2.35;
export function hookSpin(flick, speed) { return (flick || 0) * SPIN_FULL * Math.pow(Math.max(1, speed) / SPIN_VREF, SPIN_EXP); }
export const DEFAULT_BOARD = 15;          /* the third arrow: a straight, clean ball from here finds the pocket */
export const BOARD_MIN = 3, BOARD_MAX = 37;
export const boardX = (b) => -LANE.w / 2 + (b - 0.5) * BW;            /* + is the bowler's left; board 1 is the right edge */
export const stanceX = (b) => boardX(b) - Math.tan(LINE_ANGLE) * ARROW_Z;
const ARROWS = [5, 10, 15, 20, 25, 30, 35];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
/* the board whose line goes through x at z (the middle of a pin, say), as near as the boards allow */
export function boardThrough(x, z) {
  const b = (x - Math.tan(THROW.angle + THROW.nudge) * z + Math.tan(LINE_ANGLE) * ARROW_Z + LANE.w / 2) / BW + 0.5;
  return Math.max(BOARD_MIN, Math.min(BOARD_MAX, Math.round(b)));
}
export function boardName(b) { const i = ARROWS.indexOf(b); return i >= 0 ? 'board ' + b + ' · ' + ORD[i] + ' arrow' : 'board ' + b; }

export const THROW = {
  phase: 'idle', bend: null, laneX: 0, board: DEFAULT_BOARD, strikeBoard: DEFAULT_BOARD, x0: stanceX(DEFAULT_BOARD), xs: stanceX(DEFAULT_BOARD), gx: stanceX(DEFAULT_BOARD), angle: LINE_ANGLE,
  nudge: 0, power: 0, spin: 0, k: 0, t0: 0, T_RUN: 1.9, sweet: [0.62, 0.76], SWEET: [0.62, 0.76],
  ptr: null, focus: false, perfect: false, late: false, onRelease: null, onBoard: null, guide: null, keyHold: false, keyT: 0, lastRelease: null, hand: 'R',
  rep: { dir: 0, t: 0 }, guideT: 0, call: 'hold', onEarly: null, onAbort: null, onSwipeUp: null,
};
/* the line snaps to a board; the picture of it (gx) glides there in a few frames, so a slide reads as a line moving,
   not a line teleporting. A thumb sitting on the edge between two boards does not flicker between them: it takes a
   quarter of a board past the halfway point to change (SLIDE_HYST, about 3 px), and the same back */
const SLIDE_HYST = 0.25;
/* a release this early in the approach is not a throw yet: the bowler stops and the line stays (a quick pull-and-flick
   is what a thumb does first; it should teach the hold, not roll a gutter ball) */
export const EARLY = 0.35;
/* The gesture is measured in U, the short side of the screen (capped at a big phone's 480 px), so a phone on its side,
   a small one and a tablet throw alike. The pull is also kept under 40% of the screen's height. */
const U = () => Math.min(480, window.innerWidth, window.innerHeight);
const PULL = 0.46, FLICK = 0.056, LIFT = 0.026;     /* full power (about 3 cm on a phone) · the flick's back-up · the least pull that counts */
const SLIDE = 0.034, START = 0.035;                 /* one board of line per this much sideways slide · this much pull starts the approach */
/* the hook, from the flick's direction (degrees off straight up): inside 20° either way it is straight (a thumb's flick
   arcs, and the aim line and the marker are for a straight ball), then more hook the further over, a full one at 50° */
const HOOK_DEAD = 20, HOOK_FULL = 50;
/* full power is a pull of 0.46 U, never more than 40% of the screen, and never more than the room under where the thumb
   landed (less the last 40 px, the home bar's, where a thumb seldom gets): a thumb that starts low can still pull all the way */
const pullPx = () => { const H = window.innerHeight, room = H - (THROW.ptr ? THROW.ptr.y0 : H * 0.5) - 40; return Math.max(U() * 0.12, Math.min(U() * PULL, H * 0.4, room)); };

/* ---- the ghost line: dashes from the ball to the arrows, a chevron on the target board; past the arrows it carries on,
   fainter, to the pins, and a marker hangs just over them where the ball in the green gets there (a spare is a matter
   of putting the marker on the pins that are left). A straight ball's line is straight; a hook's, or a ball's that
   bends on its own, bends with the line-up's ghost of it (match.js hands it over: guideBend) and stops at the gutter.
   The marker stands up rather than lying on the deck: at the far end of the lane anything flat is a line a pixel tall ---- */
const DASH = 0.16, GAP = 0.15, N_NEAR = 15, N_FAR = 7;
const PIN_Z0 = 0.32 + (N_NEAR + N_FAR) * (DASH + GAP), PIN_STEP = 0.56, MARK_Z = LANE.len - 0.12;
const N_PIN = Math.floor((MARK_Z - 0.6 - PIN_Z0) / PIN_STEP), N_DASH = N_NEAR + N_FAR + N_PIN;
/* every dash in one mesh (one draw call where there were forty): four corners a dash, rewritten when the line moves,
   and an alpha a vertex for the fade past the arrows */
function buildGuide() {
  const g = new THREE.Group(); g.renderOrder = 3;
  const geo = new THREE.BufferGeometry(), idx = [];
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_DASH * 12), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(N_DASH * 4), 1).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i < N_DASH; i++) idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  geo.setIndex(idx);
  const dm = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(PAL.honey) } },
    vertexShader: 'attribute float aAlpha; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor, vA);\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide,
  });
  /* drawn a few centimetres over the boards and pulled toward the lens, so the snapped, low-res lane never covers it */
  const dashes = new THREE.Mesh(geo, dm); dashes.frustumCulled = false; dashes.renderOrder = 3; g.add(dashes); g.userData.dashes = dashes;
  const mk = (op) => new THREE.MeshBasicMaterial({ color: PAL.honey, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  /* the marker stands up over the deck rather than lying on it: at the far end of the lane anything flat is a line a pixel tall */
  const ms = new THREE.Shape(); ms.moveTo(0, 0); ms.lineTo(0.12, 0.2); ms.lineTo(-0.12, 0.2); ms.closePath();       /* a triangle, point down, facing the bowler */
  const mm = new THREE.MeshBasicMaterial({ color: PAL.honey, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
  const mark = new THREE.Mesh(new THREE.ShapeGeometry(ms), mm); mark.renderOrder = 5; g.add(mark); g.userData.mark = mark;
  /* the chevron: a triangle pointing down the lane, a little bigger than the lane's own arrows */
  const cs = new THREE.Shape(); cs.moveTo(0, -0.2); cs.lineTo(0.055, 0); cs.lineTo(0.018, 0); cs.lineTo(0, -0.07); cs.lineTo(-0.018, 0); cs.lineTo(-0.055, 0); cs.closePath();
  const cg = new THREE.ShapeGeometry(cs); cg.rotateX(-Math.PI / 2);                 /* tip down the lane (+z), face up */
  const ch = new THREE.Mesh(cg, mk(1)); ch.renderOrder = 4; g.add(ch); g.userData.chev = ch;
  /* a dot where the ball will leave the hand */
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10).rotateX(-Math.PI / 2), mk(0.9)); dot.renderOrder = 4; g.add(dot); g.userData.dot = dot;
  g.visible = false; scene.add(g);
  return g;
}
/* a dash of half-width hw and half-length hl centred at (cx, cz), turned by a about the up axis, into the buffer at i */
function dashAt(pos, al, i, cx, y, cz, a, hw, hl, alpha) {
  const c = Math.cos(a), sn = Math.sin(a); let k = i * 12;
  for (const [lx, lz] of [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]) { pos[k++] = cx + lx * c + lz * sn; pos[k++] = y; pos[k++] = cz - lx * sn + lz * c; }
  al[i * 4] = al[i * 4 + 1] = al[i * 4 + 2] = al[i * 4 + 3] = alpha;
}
function placeGuide(dim) {
  const g = THROW.guide; if (!g) return;
  const t = Math.tan(THROW.angle + THROW.nudge), x0 = THROW.gx, y = 0.03, a0 = -(THROW.angle + THROW.nudge), bend = THROW.bend;
  /* how far the ball is off the straight line at z (0 for a straight ball, null once it is in the gutter), and which
     way a dash there points */
  const off = (z) => (bend ? bend(z) : 0);
  const turn = (z) => { if (!bend) return a0; const u = bend(z + 0.05), d = bend(Math.max(0, z - 0.05)); return u == null || d == null ? a0 : -Math.atan(t + (u - d) / 0.1); };
  g.position.set(THROW.laneX, 0, 0);
  const geo = g.userData.dashes.geometry, pos = geo.attributes.position.array, al = geo.attributes.aAlpha.array;
  let i = 0;
  for (let k = 0; k < N_NEAR + N_FAR; k++, i++) {
    const z = 0.32 + k * (DASH + GAP) + DASH / 2, o = off(z);
    dashAt(pos, al, i, x0 + t * z + (o || 0), y, z, turn(z), 0.017, DASH / 2, o == null ? 0 : (k >= N_NEAR ? 0.5 - 0.15 * (k - N_NEAR) / N_FAR : 0.9) * (dim ? 0.45 : 1));       /* past the arrows it fades to the faint line that runs on to the pins */
  }
  /* on to the pins: wider dashes (they are far away, and the picture is low-res) */
  for (let k = 0; k < N_PIN; k++, i++) { const z = PIN_Z0 + 0.2 + k * PIN_STEP, o = off(z); dashAt(pos, al, i, x0 + t * z + (o || 0), y, z, turn(z), 0.03, 0.11, o == null ? 0 : 0.42 * (dim ? 0.5 : 1)); }
  geo.attributes.position.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true;
  const mark = g.userData.mark, om = off(MARK_Z); mark.visible = om != null; mark.position.set(x0 + t * MARK_Z + (om || 0), 0.44, MARK_Z); mark.material.opacity = dim ? 0.4 : 0.95;
  const ch = g.userData.chev; ch.position.set(x0 + t * ARROW_Z + (off(ARROW_Z) || 0), y + 0.001, ARROW_Z - 0.06); ch.material.opacity = dim ? 0.5 : 1;
  g.userData.dot.position.set(x0, y, 0.12);
}
/* the line-up's ghost, as how far it runs off the straight line at z (null: straight), and the line drawn again */
export function guideBend(fn) { THROW.bend = fn || null; if (THROW.guide && THROW.guide.visible) placeGuide(THROW.phase === 'draw'); }
function showGuide(on, dim) { const g = THROW.guide; if (!g) return; g.visible = on; if (on) placeGuide(dim); }
/* the marker over the pins goes grey on a line that misses everything standing (match.js knows what is standing) */
const MARK_ON = new THREE.Color(PAL.honey), MARK_MISS = new THREE.Color(0x8d8379);
export function markMiss(miss) { const g = THROW.guide; if (g) g.userData.mark.material.color.copy(miss ? MARK_MISS : MARK_ON); }

export function throwInit() {
  THROW.guide = buildGuide();
  INPUT.gesture = { down: gDown, move: gMove, up: gUp, cancel: gCancel };
  /* an arrow key moves the line on the press itself (a tap can be shorter than a frame); held, throwTick runs it. Only
     the arrows: A and D are the hook, and one held ready before Space used to walk the line away (as the game teaches) */
  INPUT.onKey = (k) => {
    if (THROW.phase !== 'aim' || bagIsOpen()) return;
    const d = k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0; if (!d) return;
    THROW.rep.dir = d; THROW.rep.t = 0; setBoard(THROW.board - d);
  };
}
/* a ball begins: the line where it was (or where a new frame's first ball was thrown from) */
export function throwBegin(laneX, focus, board) {
  THROW.laneX = laneX; THROW.phase = 'aim'; THROW.power = 0; THROW.spin = 0; THROW.k = 0; THROW.nudge = 0; THROW.focus = !!focus; THROW.perfect = false; THROW.late = false; THROW.ptr = null; THROW.keyHold = false;
  if (board != null) setBoard(board, true);
  THROW.xs = THROW.gx = THROW.x0;
  $('swing').classList.remove('on'); swingCall('hold');
  setSweet(THROW.SWEET);
  showGuide(true);
}
export function setSweet(w) { THROW.sweet = w.slice(); const sw = $('swingSweet'); sw.style.left = (w[0] * 100) + '%'; sw.style.width = ((w[1] - w[0]) * 100) + '%'; }
export function throwCancel() { THROW.phase = 'idle'; THROW.ptr = null; showGuide(false); $('swing').classList.remove('on'); TIME.hold = 1; AU.windStop(); }
/* the page went to the background mid-throw: no throw, back to lining up, the thumb forgotten (its lift will not come).
   True if an approach was on */
export function throwAbort() {
  if (THROW.phase !== 'draw' && THROW.phase !== 'line') return false;
  const was = THROW.phase;
  THROW.phase = 'aim'; THROW.ptr = null; THROW.k = 0; THROW.power = 0; THROW.spin = 0; THROW.keyHold = false; TIME.hold = 1; AU.windStop();
  $('swing').classList.remove('on'); placeGuide(false);
  return was === 'draw';
}
/* move the line: snapped to a board, with a tick */
export function setBoard(b, quiet) {
  b = Math.max(BOARD_MIN, Math.min(BOARD_MAX, Math.round(b)));
  const changed = b !== THROW.board;
  THROW.board = b; THROW.x0 = stanceX(b);
  if (changed && !quiet) { AU.tick(b); FX.buzz(3); }
  if (THROW.onBoard) THROW.onBoard(b, changed && !quiet);        /* the picture follows from throwTick, gliding */
  return changed;
}

/* ---- touch ---- */
function gDown(e) {
  /* lining up, a new touch takes over: the old one's lift may never have come (the page went to the background) */
  if ((THROW.phase !== 'aim' && THROW.phase !== 'line') || (THROW.ptr && THROW.ptr.id === e.pointerId)) return;
  THROW.ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, maxY: e.clientY, minY: e.clientY, ax: e.clientX, ay: e.clientY, b0: THROW.board, moved: false, td: e.timeStamp, maxDx: 0, riseT: 0 };
  THROW.phase = 'line';
}
function gMove(e) {
  const p = THROW.ptr; if (!p || e.pointerId !== p.id) return;
  const rise = (p.y - e.clientY) / Math.max(4, Math.min(50, e.timeStamp - p.t)) * 1000;       /* how fast it is going up (px/s): a move after a long wait is taken as the last frame's, not the wait's */
  p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
  if (THROW.phase === 'line') {
    if (p.calm && performance.now() < p.calm) { p.x0 = p.x; p.y0 = p.y; p.maxY = p.minY = p.y; return; }      /* the tail of a flick let go too soon */
    if (p.y < p.minY) p.minY = p.y;
    p.maxDx = Math.max(p.maxDx, Math.abs(p.x - p.x0));                          /* for the swipe up: its widest reach across, */
    if (!p.riseT && p.y0 - p.y > U() * 0.02) p.riseT = e.timeStamp;             /* and when it started to rise */
    const dx = p.x - p.x0, dy = p.y - p.y0;
    /* the pull: down past a thumb's nudge, more down than across. The line locks where it is */
    if (dy > U() * START && dy > Math.abs(dx) * 0.7) { startDraw(); p.maxY = Math.max(p.maxY, p.y); p.ax = p.x; p.ay = p.y; return; }
    if (Math.abs(dx) > U() * 0.012) p.moved = true;
    /* only a sideways slide moves the line: a thumb drifting a little while it starts to pull down leaves it alone */
    if (Math.abs(dx) >= Math.abs(dy) * 0.8 || Math.abs(dy) < U() * 0.02) {
      const fb = Math.max(BOARD_MIN, Math.min(BOARD_MAX, p.b0 - dx / (U() * SLIDE)));     /* slide right, the line goes right: lower boards (clamped first, so a thumb past the edge is quiet) */
      if (Math.abs(fb - THROW.board) > 0.5 + SLIDE_HYST) setBoard(Math.round(fb));
    }
    return;
  }
  if (THROW.phase !== 'draw') return;
  if (p.y > p.maxY) p.maxY = p.y;
  /* where a flick starts: the thumb's last slow move. It follows a thumb that waits at the bottom, eases up a little or
     drifts across while it waits; a flick is fast, and only the flick says which way the ball hooks */
  if (p.y >= p.maxY - U() * 0.012 || rise < U() * 0.5) { p.ax = p.x; p.ay = p.y; }
  THROW.power = Math.max(THROW.power, Math.min(1, (p.maxY - p.y0) / pullPx()));
  /* the flick: back up from the lowest point by a thumb's width, moving up */
  if (flicked(p)) release(false);
}
const flicked = (p) => p.maxY - p.y > U() * FLICK && p.maxY - p.y0 > U() * LIFT;
function gUp(e) {
  const p = THROW.ptr; if (!p || e.pointerId !== p.id) return;
  /* a quick flick's last stretch can come with the lift itself (a browser sends moves once a frame): still a flick */
  if (THROW.phase === 'draw') {
    p.x = e.clientX; p.y = e.clientY; release(!flicked(p));
    if (THROW.phase === 'line') THROW.phase = 'aim';             /* too soon, and the thumb is already off the glass */
  }
  else if (THROW.phase === 'line') {
    THROW.phase = 'aim';
    /* a swipe up is what a thumb does first (other bowling games throw that way): more up than it ever went across, and
       let go above where it landed. The game says to pull down first; if the swipe's first wobble moved the line, the
       line goes back (a line slid on purpose before the rise stays). Not after a too-soon flick: that thumb did pull,
       and has been told why */
    if (!p.calm) { p.x = e.clientX; p.y = e.clientY; p.minY = Math.min(p.minY, p.y); p.maxDx = Math.max(p.maxDx, Math.abs(p.x - p.x0)); }
    const up = p.y0 - p.minY;
    if (!p.calm && up > U() * 0.06 && up > p.maxDx && p.y0 - p.y > U() * 0.04) {
      const back = THROW.board !== p.b0 && (p.riseT || e.timeStamp) - p.td < 120;
      if (back) setBoard(p.b0, true);
      if (THROW.onSwipeUp) THROW.onSwipeUp(back);
    }
    else if (!p.moved && THROW.onTap) THROW.onTap();                    /* lined up and let go: the line stays */
  }
  THROW.ptr = null;
}
/* the browser took the touch back mid-gesture: no throw. An approach that was on is called off (match.js restores him) */
function gCancel(e) {
  const p = THROW.ptr; if (!p || e.pointerId !== p.id) return;
  const was = THROW.phase;
  throwAbort();
  if (was === 'draw' && THROW.onAbort) THROW.onAbort();
}
/* which way the flick went, from where it started to where it let go: -1 (a full hook left) to 1 (right). A lift without
   a flick is a lob, and a lob is straight; so is a flick too short to say which way it went */
function flickHook(p, fromUp) {
  const dx = p.x - p.ax, up = p.ay - p.y;
  if (fromUp || up < U() * 0.04) return 0;
  const a = Math.atan2(Math.abs(dx), up) * 180 / Math.PI;
  return Math.sign(dx) * Math.max(0, Math.min(1, (a - HOOK_DEAD) / (HOOK_FULL - HOOK_DEAD)));
}

/* ---- keys and pads: hold A ---- */
export function throwKeyA(down) {
  if (down) { if (THROW.phase === 'aim') { THROW.keyHold = true; THROW.keyT = 0; startDraw(); } }
  else if (THROW.phase === 'draw' && THROW.keyHold) release(false);
}
/* what the bar says: HOLD while he runs up, NOW! in the green, LATE after it; then how the release went */
const CALLS = { hold: 'HOLD', now: 'NOW!', late: 'LATE' };
/* NOW! comes a reaction early (0.13 s on the approach's clock), so a thumb that waits for it lands in the green, not past
   it; the green itself does not move */
const LEAD = 0.13;
function swingCall(call, res, sub) {
  const sw = $('swing'); THROW.call = call;
  sw.dataset.call = res ? '' : call; sw.dataset.res = res || '';
  $('swingCall').textContent = res ? { perfect: 'PERFECT', good: 'GOOD', early: 'EARLY', late: 'LATE' }[res] : CALLS[call];
  $('swingTag').textContent = sub != null ? sub : (call === 'hold' && THROW.focus ? 'focus throw' : '');
}
function startDraw() {
  THROW.phase = 'draw'; THROW.t0 = THROW.tTick = performance.now(); THROW.k = 0; THROW.power = 0; THROW.spin = 0; THROW.perfect = false; THROW.late = false;
  /* on glass the bar comes up just above the thumb (it pulls down, away from it); keys and pads keep it at the bottom */
  const sw = $('swing');
  if (THROW.ptr && !THROW.keyHold) { const H = window.innerHeight; sw.style.top = Math.max(150, Math.min(H - 190, THROW.ptr.y0 - 140)) + 'px'; sw.style.bottom = 'auto'; }
  else { sw.style.top = ''; sw.style.bottom = ''; }
  $('swingPow').style.width = '0%'; $('swingTick').style.left = '0%';
  sw.classList.add('on'); swingCall('hold');
  if (THROW.focus) TIME.hold = 0.42;
  AU.hit(600, 0.1, 0.05, 'bandpass', 1.2); AU.windStart();
  placeGuide(true);
}
export function throwTick(dt, raw) {
  THROW.xs += (THROW.x0 - THROW.xs) * Math.min(1, raw * 14);       /* the bowler slides to the line, the line itself snaps */
  /* and its picture glides after it (a few frames: quick enough to feel like the thumb, smooth enough not to jump) */
  const gd = THROW.x0 - THROW.gx;
  if (gd !== 0) { THROW.gx = Math.abs(gd) < 0.0015 ? THROW.x0 : THROW.gx + gd * Math.min(1, raw * 24); if (THROW.guide && THROW.guide.visible) placeGuide(THROW.phase === 'draw'); }
  if (THROW.phase === 'aim') {
    /* keys and pads move the line a board a press, faster when held */
    let ax = 0; if (IN.keys['arrowleft']) ax -= 1; if (IN.keys['arrowright']) ax += 1;
    if (!ax && Math.abs(PADS.mx) > 0.45) ax = Math.sign(PADS.mx);
    if (bagIsOpen()) ax = 0;                                  /* the rack is open over the lane: the line stays where it is */
    const r = THROW.rep;
    if (ax !== r.dir) { r.dir = ax; r.t = 0; if (ax) setBoard(THROW.board - ax); }
    else if (ax) { r.t += raw; if (r.t > 0.32) { r.t -= 0.085; setBoard(THROW.board - ax); } }
    return;
  }
  if (THROW.phase !== 'draw') return;
  THROW.k = Math.min(1.08, (performance.now() - THROW.t0) / 1000 / THROW.T_RUN * (THROW.focus ? 0.55 : 1));
  if (THROW.keyHold) {
    /* the hold is timed on the approach's own clock, as the bar is: a frame's time is capped at 0.05 s, so counting
       frames gave a slow phone (or a busy one) 0.4 to 0.6 power for a hold that the bar called full */
    const now = performance.now(), real = Math.max(0, Math.min(0.25, (now - (THROW.tTick || now)) / 1000)); THROW.tTick = now;
    THROW.keyT = (now - THROW.t0) / 1000; THROW.power = Math.min(1, THROW.keyT / 1.05);
    let sp = 0; if (IN.keys['d']) sp += 1; if (IN.keys['a']) sp -= 1; if (!sp && PADS.triggers) { sp = (PADS.triggers[1] || 0) - (PADS.triggers[0] || 0); if (Math.abs(sp) > 0.2 && FX.haptics && INPUT.mode === 'pad') PADS.trigger(sp); } THROW.spin += (sp - THROW.spin) * (1 - Math.exp(-6 * real));
  }
  AU.windSet(THROW.power, THROW.k);
  /* the call: HOLD until the green, NOW! in it (a click and a buzz as it opens), LATE after */
  const [g0, g1] = THROW.sweet, lead = LEAD / THROW.T_RUN * (THROW.focus ? 0.55 : 1), call = THROW.k < g0 - lead ? 'hold' : THROW.k <= g1 ? 'now' : 'late';
  if (call !== THROW.call) { swingCall(call); if (call === 'now') { AU.blip(1250, 0.07, 'triangle', 0.07, 1.1); FX.cue('green', 0, 14); } }
  if (THROW.k >= 1.06) release(true);                 /* the slide ran out: a late, soft one */
  $('swingPow').style.width = Math.round(THROW.power * 100) + '%';
  $('swingTick').style.left = Math.min(100, THROW.k * 100) + '%';
  $('spinNub').style.left = (50 + THROW.spin * 45) + '%';
}
/* the timing error for a release at k: 0 inside the green, growing outside it (a focus throw forgives most of it) */
export function timingError(k, focus, sweet) {
  const [s0, s1] = sweet || THROW.sweet; let err = k < s0 ? s0 - k : k > s1 ? k - s1 : 0;
  if (focus) err *= 0.35;
  return err;
}
/* how far a release strays from the line, in radians: nothing on a Perfect, under a board at the pins anywhere else in
   the green, a lot outside it. Early pushes right (-), late pulls left (+) */
export const PERFECT_W = 0.035;
/* the Perfect band, a half-width in k: 0.035 of the house green's 0.07 (0.06 on a focus throw), scaled with the green, so a
   narrower one (sneakers) has a narrower Perfect, and a focus Perfect never reaches outside the green */
export function perfectW(focus, sweet) { const [s0, s1] = sweet || THROW.sweet, k = (s1 - s0) / 0.14; return (focus ? 0.06 : PERFECT_W) * k; }
export function lineMiss(k, focus, sweet) {
  const [s0, s1] = sweet || THROW.sweet, mid = (s0 + s1) / 2, half = (s1 - s0) / 2, pw = perfectW(focus, sweet);
  const sgn = k < mid ? -1 : 1, err = timingError(k, focus, sweet);
  const inGreen = Math.max(0, Math.min(half, Math.abs(k - mid)) - pw) / Math.max(1e-3, half - pw);
  return sgn * (err * 0.11 + inGreen * (focus ? 0.0005 : 0.0013));
}
function release(fromUp) {
  if (THROW.phase !== 'draw') return;
  /* where the slide is at this moment (the bar's tick can be a frame behind) */
  const k = Math.min(1.08, Math.max(THROW.k, (performance.now() - THROW.t0) / 1000 / THROW.T_RUN * (THROW.focus ? 0.55 : 1))), [s0, s1] = THROW.sweet, mid = (s0 + s1) / 2;
  if (k < EARLY) {
    /* too soon to be a throw: he stops, the line stays, the bar says why */
    const p = THROW.ptr, touch = !!p && !THROW.keyHold;
    THROW.phase = 'aim'; THROW.k = 0; THROW.power = 0; THROW.spin = 0; TIME.hold = 1; AU.windStop(); THROW.keyHold = false;
    /* a thumb still on the glass lines up again from where it is, so it can pull again without lifting (after the tail of
       the flick: the line does not move for a moment) */
    if (touch && !fromUp) { THROW.phase = 'line'; p.x0 = p.x; p.y0 = p.y; p.maxY = p.y; p.b0 = THROW.board; p.moved = true; p.calm = performance.now() + 220; }
    swingCall('hold', 'early', 'too soon · hold until NOW'); placeGuide(false);
    clearTimeout(THROW.hideT); THROW.hideT = setTimeout(() => { if (THROW.phase !== 'draw') $('swing').classList.remove('on'); }, 1400);
    if (THROW.onEarly) THROW.onEarly(k);
    return;
  }
  THROW.phase = 'go'; TIME.hold = 1; AU.windStop(); THROW.k = k;
  const err = timingError(k, THROW.focus);
  THROW.perfect = Math.abs(k - mid) < perfectW(THROW.focus);
  THROW.late = k >= 1.05;
  /* on glass, the hook is the flick's direction */
  if (!THROW.keyHold) {
    if (THROW.ptr) THROW.spin = flickHook(THROW.ptr, fromUp);
    if (fromUp) THROW.power *= 0.85;                 /* lifted off without the flick: a lob */
  }
  if (THROW.late) THROW.power *= 0.7;
  const power = Math.max(0.12, THROW.power);
  const miss = lineMiss(k, THROW.focus), speed = (5.4 + 4.6 * power) * (THROW.focus ? 1.08 : 1);
  const out = {
    x: THROW.x0, z: 0.05, speed, angle: THROW.angle + THROW.nudge + miss + (THROW.late ? 0.03 : 0),
    spin: hookSpin(THROW.spin, speed), flick: THROW.spin, roll: 0.45, boost: THROW.focus ? 1.7 : 1 + power * 0.5,
    power, perfect: THROW.perfect, late: THROW.late, err, focus: THROW.focus, k, board: THROW.board,
  };
  THROW.lastRelease = out;
  const hk = THROW.spin > 0.1 ? 'hook →' : THROW.spin < -0.1 ? 'hook ←' : '';            /* a tenth of a flick, as before */
  const res = THROW.perfect ? 'perfect' : err > 0 ? (k < s0 ? 'early' : 'late') : 'good';
  swingCall('', res, [res === 'early' ? 'pushed right' : res === 'late' ? 'pulled left' : '', hk].filter(Boolean).join(' · '));
  clearTimeout(THROW.hideT); THROW.hideT = setTimeout(() => { if (THROW.phase !== 'draw') $('swing').classList.remove('on'); }, THROW.perfect ? (window.innerHeight > 500 ? 420 : 0) : 1100);       /* a Perfect has its own big word */   /* on its side the big word comes up where the bar is (match.js), so for a Perfect the bar gives way at once */
  showGuide(false);
  if (THROW.onRelease) THROW.onRelease(out);
}
