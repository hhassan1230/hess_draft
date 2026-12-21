/* A game controller on the page's sheets (the menu sheet, the lane picker, an information card, the end card). Before
   this a pad could open them and do nothing else: the d-pad moved nothing, A pressed nothing, and the end card, which
   has no way on but its buttons, kept a pad's player there. Now, while the pad is what was last used, the sheet on
   top has a control with the focus (its first, not its ×), the d-pad or the stick moves the focus to the nearest
   control that way (held, it repeats), A presses it and B backs out where Esc does (main.js pressB). The front door
   does the same on its own faces (menu.js moveFocus); the pass sheet's A is the pass (match.js). */
import { INPUT, PADS } from './input.js';
import { bagIsOpen, bagClose } from '../bowling/bag.js';

/* the first open is the one on top. v0.2.59: Pass the pad (its Go gets the frame) and the title card (Bowl now), last.
   The ball rack, when it is open, is on top of them all (navSheet) */
const SHEETS = ['probe', 'card', 'lanes', 'ending', 'menu', 'pass', 'title'];      /* the probe's sheet (#probe) over everything */
const NAV = { dir: '', t: 0, keep: -1, top: '', since: 0, wait: false };
/* what B does on each sheet: main.js hands these over (the menu sheet and the lane sheet back out as Esc does, an
   information card closes, the end card is Back to the alley, Pass the pad passes, the title does nothing) */
export const NAVB = { menu: null, lanes: null, card: null, ending: null, pass: null, probe: null };
/* when the sheet now on top came up (performance.now(), in any mode); 0 with none */
export function sheetTopSince() { return NAV.top ? NAV.since : 0; }
function topTrack(sheet) {
  const id = sheet ? sheet.id : '';
  if (id !== NAV.top) { NAV.top = id; NAV.since = id ? performance.now() : 0; return true; }
  return false;
}

export function navSheet() {
  if (bagIsOpen()) return document.getElementById('ballTray');     /* the ball rack (v0.2.60): its rows are the frame's, over the line-up */
  for (const id of SHEETS) { const el = document.getElementById(id); if (el && !el.hidden) return el; }
  return null;
}
function controls(sheet) {
  return Array.from(sheet.querySelectorAll('button, a[href], [tabindex="0"]')).filter((e) =>
    !e.disabled && !e.closest('[hidden]') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
}
function focusOn(e) { if (!e) return; e.focus({ preventScroll: true }); try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) {} }
/* where the focus starts: the sheet's first control but its ×, and on the menu sheet its first setting, so that A
   straight after Start changes nothing that cannot be changed back (its first buttons are Leave the lane and Out front) */
const FIRST = { menu: '#menuRows [tabindex="0"]' };
function first(sheet) {
  const c = controls(sheet), pick = FIRST[sheet.id] && sheet.querySelector(FIRST[sheet.id]);
  return (pick && c.includes(pick) ? pick : null) || c.find((e) => !e.classList.contains('close')) || c[0] || null;
}
function inside(sheet) { const f = document.activeElement; return !!(f && f !== sheet && sheet.contains(f)); }

/* the nearest control from the focused one in a direction: one within 45 degrees of it first (on its side the end
   card's Back to the alley sits under Bowl another and a little right, and is not what right means), else any ahead;
   off the line counted double */
function move(sheet, dx, dy) {
  const cur = inside(sheet) ? document.activeElement : null;
  if (!cur) { focusOn(first(sheet)); return; }
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity, cone = false;
  for (const e of controls(sheet)) {
    if (e === cur) continue;
    const b = e.getBoundingClientRect(), vx = b.left + b.width / 2 - cx, vy = b.top + b.height / 2 - cy;
    const along = vx * dx + vy * dy; if (along < 4) continue;
    const off = Math.abs(vx * dy + vy * dx), inCone = off <= along, score = along + 2 * off;
    if ((inCone && !cone) || (inCone === cone && score < bs)) { bs = score; best = e; cone = inCone; }
  }
  if (best) focusOn(best);
}

/* every frame (main.js): on a pad, keep the focus in the sheet on top and walk it with the d-pad or the stick */
export function sheetNavTick(dt) {
  const top = navSheet(), changed = topTrack(top);
  const x0 = PADS.mx, z0 = PADS.mz, held = Math.abs(x0) > 0.5 || Math.abs(z0) > 0.5;
  if (changed && held) NAV.wait = true;                        /* a direction held as a sheet opens: let go first */
  if (NAV.wait && !held) NAV.wait = false;
  const check = document.getElementById('padcheck');
  const sheet = INPUT.mode === 'pad' && !(check && !check.hidden) ? top : null;      /* the controller test is left alone: its presses only show */
  if (!sheet) { NAV.dir = ''; NAV.keep = -1; return; }
  if (!inside(sheet)) {
    /* a press can build the sheet again (a setting's row is redrawn with its new value): the focus stays where it was */
    const c = controls(sheet);
    focusOn(NAV.keep >= 0 && c.length ? c[Math.min(NAV.keep, c.length - 1)] : first(sheet)); NAV.keep = -1;
  }
  const x = PADS.mx, z = PADS.mz, dir = Math.abs(x) > 0.5 ? (x > 0 ? 'r' : 'l') : Math.abs(z) > 0.5 ? (z > 0 ? 'd' : 'u') : '';
  NAV.t -= dt;
  if (!dir || NAV.wait) { NAV.dir = ''; return; }
  if (dir !== NAV.dir || NAV.t <= 0) {
    NAV.t = dir === NAV.dir ? 0.16 : 0.38; NAV.dir = dir;
    move(sheet, dir === 'r' ? 1 : dir === 'l' ? -1 : 0, dir === 'd' ? 1 : dir === 'u' ? -1 : 0);
  }
}

/* the keyboard's arrows on a sheet: the same walk (Tab and Enter were there already; the arrows did nothing) */
export function sheetNavKey(k) {
  const d = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
  const sheet = d ? navSheet() : null; if (!sheet) return false;
  move(sheet, d[0], d[1]); return true;
}

/* A on a pad: the focused control, pressed. True if a sheet took it */
export function sheetNavPress() {
  const sheet = navSheet(); if (!sheet) return false;
  if (!inside(sheet)) { focusOn(first(sheet)); return true; }
  const f = document.activeElement; NAV.keep = controls(sheet).indexOf(f);
  f.click();
  return true;
}

/* B on a pad (or Back caught by the guard) with a sheet up. The ball rack goes first: a rack opened by a tap and then
   met with a pad is put away, and nothing behind it is pressed. True if something took it */
export function sheetNavBack() {
  if (bagIsOpen()) { bagClose(); return true; }
  const sheet = navSheet(); if (!sheet) return false;
  const id = sheet.id;
  if (id === 'title') return true;
  /* the end card: Back to the alley, but not with a B that went down before the card had been up half a second (one
     mashed through the last cartoon, or held from the last ball) */
  topTrack(sheet);                          /* a sheet up since this frame is 0 s old, not as old as the page (the loop reads the pad before sheetNavTick) */
  if (id === 'ending') { if (performance.now() - NAV.since >= 500 && NAVB.ending) NAVB.ending(); return true; }
  const f = NAVB[id]; if (f) f();
  return true;
}
