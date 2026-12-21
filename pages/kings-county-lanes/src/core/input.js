/* ---------- input ----------
   Touch: the stick lives on whichever half of the glass the thumb lands on (left by default, right for a left hand), the
   other half turns the camera, A and B are buttons. Keys: WASD/arrows, Space, E. A controller is followed the moment it
   is picked up: the on-screen controls go, the prompts name its buttons. While a throw is being made the whole stage is
   the gesture surface, and the throw module takes the pointer. (Place of Sands' bindInput, in a module.) */
import { COMFORT, state } from './state.js';
import { TV } from './tv.js';

const $ = (id) => document.getElementById(id);
export const IN = { x: 0, z: 0, keys: {}, look: { dx: 0, dy: 0 }, aDown: false, aBuf: 0, bPress: 0 };
export const INPUT = {
  mode: 'touch', home: 'touch', seenPad: false, onPadPress: null, onLost: null, checkOpen: null, bowl: false, gesture: null, menu: null, onB: null, onBDown: null, onA: null, onMenu: null, onStart: null, onBall: null, locked: false,
  setMode(m) { if (this.mode === m) return; this.mode = m; const st = $('stage'); st.classList.toggle('pad', m === 'pad'); st.classList.toggle('keys', m === 'keys'); },
  /* A or B drawn as the pad prints it (the prompt module's glyphs: the PlayStation's cross and circle as shapes); '' off a pad */
  glyph(role) {
    if (this.mode !== 'pad') return '';
    try { const f = PADS.fam(), G = window.ControllerPrompt && window.ControllerPrompt.glyph; if (!G) return '';
      return f === 'ps' ? G('playstation', role === 'a' ? 'Cross' : 'Circle') : G(f === 'nintendo' ? 'nintendo' : 'xbox', role === 'a' ? 'A' : 'B'); } catch (e) { return ''; }
  },
  /* "pass the phone", in the words of what is in hand */
  passWord() { return this.mode === 'pad' ? 'pass the controller' : 'pass the phone'; },
  /* the first pad press in this browser: the pad rows show from now on (saved with the comfort key, so Start over keeps it) */
  seenPadNow() { if (this.seenPad) return; this.seenPad = true; COMFORT.pads = true; COMFORT.save(); },
  setBowl(on) { this.bowl = on; $('stage').classList.toggle('bowling', on); if (on) { IN.x = IN.z = 0; } },
  names() {
    /* y: the top face button (standard index 3), which hands over the next ball: printed Y, △ or X */
    /* by the letter printed on the pad: on a Nintendo pad the button marked A is the game's A, wherever it sits */
    if (this.mode === 'pad') { const p = PADS.fam(); return p === 'ps' ? { a: '✕', b: '○', y: '△', menu: 'Options' } : p === 'nintendo' ? { a: 'A', b: 'B', y: 'X', menu: '+' } : { a: 'A', b: 'B', y: 'Y', menu: 'Menu' }; }
    if (this.mode === 'keys') return { a: 'Space', b: 'E', y: 'Q', menu: 'Esc' };
    return { a: 'A', b: 'B', y: '', menu: '≡' };
  },
};

let padId = null, padOX = 0, padOY = 0, lookId = null, lookLX = 0, lookLY = 0;

export function bindInput() {
  const stage = $('stage'), padEl = $('pad'), nubEl = $('padNub');
  stage.addEventListener('pointerdown', (e) => {
    if (INPUT.locked) return;
    if (e.pointerType !== 'mouse') INPUT.setMode('touch');
    if (e.target.closest('.abtn') || e.target.closest('#btnMenu') || e.target.closest('.sheet') || e.target.closest('#panels') || e.target.closest('#dlg') || e.target.closest('#ballChip') || e.target.closest('#ballTray')) return;
    if (INPUT.menu) { INPUT.menu.down(e); return; }                  /* the front door's menu: a tap is a ray into the signs (menu/menu.js) */
    if (INPUT.bowl) { if (INPUT.gesture) INPUT.gesture.down(e); return; }
    const stickHalf = COMFORT.lefty ? (e.clientX >= window.innerWidth * 0.5) : (e.clientX < window.innerWidth * 0.5);
    if (stickHalf && padId === null && e.pointerType !== 'mouse') {
      padId = e.pointerId; padOX = e.clientX; padOY = e.clientY;
      padEl.classList.add('live'); padEl.style.left = (e.clientX - 66) + 'px'; padEl.style.bottom = 'auto'; padEl.style.top = (e.clientY - 66) + 'px';
    } else if (lookId === null) { lookId = e.pointerId; lookLX = e.clientX; lookLY = e.clientY; }
  }, { passive: true });
  stage.addEventListener('pointermove', (e) => {
    if (INPUT.menu) { INPUT.menu.move(e); return; }
    if (INPUT.bowl) { if (INPUT.gesture) INPUT.gesture.move(e); return; }
    if (e.pointerId === padId) {
      let dx = e.clientX - padOX, dy = e.clientY - padOY; const R = 52, d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      nubEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; IN.x = dx / R; IN.z = dy / R;
    } else if (e.pointerId === lookId) {
      IN.look.dx += (e.clientX - lookLX) * 0.006 * COMFORT.k; IN.look.dy += (e.clientY - lookLY) * 0.0042 * COMFORT.pitch();
      lookLX = e.clientX; lookLY = e.clientY;
    }
  }, { passive: true });
  /* a touch the browser takes back (the home swipe, a call, the lock button, a rotation) is not a lift: the throw's
     gesture hears cancel, so nothing is thrown */
  const up = (e) => {
    if (INPUT.menu) INPUT.menu.up(e, e.type === 'pointercancel');
    if (INPUT.bowl && INPUT.gesture) { if (e.type === 'pointercancel' && INPUT.gesture.cancel) INPUT.gesture.cancel(e); else INPUT.gesture.up(e); }
    if (e.pointerId === padId) { padId = null; IN.x = IN.z = 0; nubEl.style.transform = ''; padEl.classList.remove('live'); padEl.style.left = ''; padEl.style.top = ''; padEl.style.bottom = ''; }
    if (e.pointerId === lookId) lookId = null;
  };
  stage.addEventListener('pointerup', up, { passive: true });
  stage.addEventListener('pointercancel', up, { passive: true });

  const hold = (el, down, up2) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('push'); down(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, () => { el.classList.remove('push'); up2 && up2(); }));
  };
  hold($('btnA'), () => { IN.aDown = true; IN.aBuf = 0.12; INPUT.onA && INPUT.onA(true); }, () => { IN.aDown = false; INPUT.onA && INPUT.onA(false); });
  /* B. In the alley it acts as it goes down. On the lane (where it is the focus throw, and sits where a right thumb lands
     to pull) it is a still tap; a touch that starts on it and moves is the throw's, from where it landed. A touch on
     glass stays with the element it went down on, so its moves and its lift come here (and on to the stage) */
  const bEl = $('btnB'); let bT = null;
  bEl.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); bEl.classList.add('push');
    if (INPUT.bowl && e.pointerType === 'touch' && INPUT.gesture) {
      bT = null; if (INPUT.onBDown && INPUT.onBDown() !== 'tap') return;               /* a skip went with the touch */
      bT = { e, x: e.clientX, y: e.clientY, t: e.timeStamp, gone: false }; return;
    }
    bT = null; INPUT.onB && INPUT.onB();
  });
  bEl.addEventListener('pointermove', (e) => {
    if (!bT || bT.gone || e.pointerId !== bT.e.pointerId || Math.hypot(e.clientX - bT.x, e.clientY - bT.y) < 14) return;
    bT.gone = true; bEl.classList.remove('push'); INPUT.gesture.down(bT.e);          /* the move itself goes on to the stage */
  });
  bEl.addEventListener('pointerup', (e) => {
    bEl.classList.remove('push'); const t = bT; bT = null;
    if (t && !t.gone && e.pointerId === t.e.pointerId && e.timeStamp - t.t < 1000) INPUT.onB && INPUT.onB();
  });
  bEl.addEventListener('pointercancel', () => { bEl.classList.remove('push'); bT = null; });
  bEl.addEventListener('pointerleave', () => bEl.classList.remove('push'));      /* a mouse let go somewhere else */

  window.addEventListener('keydown', (e) => {
    if (PADS.key(e, true)) { e.preventDefault(); return; }                /* a console's key for a pad button, or a plain key doubling a pad press */
    const k = (e.key || '').toLowerCase(); if (!k) return;
    if (!e.repeat && !['shift', 'meta', 'control', 'alt'].includes(k)) INPUT.setMode('keys');
    if (!e.repeat && INPUT.onKey) INPUT.onKey(k, e.shiftKey);                 /* a tap, even one shorter than a frame */
    if (k === ' ') { e.preventDefault(); if (!IN.keys[' ']) { IN.aDown = true; IN.aBuf = 0.12; INPUT.onA && INPUT.onA(true); } }
    IN.keys[k] = true;
    if ((k === 'e' || k === 'j' || k === 'enter') && !e.repeat) INPUT.onB && INPUT.onB(k);
    if (k === 'escape' && !e.repeat) INPUT.onMenu && INPUT.onMenu();
    if (k === 'q' && !e.repeat) INPUT.onBall && INPUT.onBall(e.shiftKey ? -1 : 1);          /* the next ball in the bag (Shift: the one before) */
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) || (INPUT.menu && (k === 'tab' || k === 'backspace'))) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { if (PADS.key(e, false)) return; const k = (e.key || '').toLowerCase(); IN.keys[k] = false; if (k === ' ') { IN.aDown = false; INPUT.onA && INPUT.onA(false); } });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('blur', () => { dropInput(); PADS.drop(); });
  PADS.bind();
}
export function dropInput() { IN.x = IN.z = 0; IN.keys = {}; IN.aDown = false; padId = lookId = null; $('padNub').style.transform = ''; $('pad').classList.remove('live'); }
/* the walk axis: keys first, then the stick, then a pad */
export function moveAxis() {
  const k = IN.keys; let x = 0, z = 0;
  if (k['a'] || k['arrowleft']) x -= 1; if (k['d'] || k['arrowright']) x += 1; if (k['w'] || k['arrowup']) z -= 1; if (k['s'] || k['arrowdown']) z += 1;
  if (!x && !z) { x = IN.x; z = IN.z; }
  if (!x && !z) { x = PADS.mx; z = PADS.mz; }
  const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; }
  return [x, z];
}

/* ---------- gamepads (Place of Sands 1.0's PADS, in the alley's hooks) ----------
   In hand is the pad used last: a press, or a stick pushed past half from inside it. A pad merely held over (a second
   pad resting on its stick, a wheel's pedals) never takes over. A round dead zone of 0.24, full tilt at 0.95, rescaled
   from zero. The family from the pad's name (or the Buttons row); Nintendo by the printed letter. A pad without the
   standard layout is read by position, with no right stick. The old Xbox key codes (195 to 218) are the buttons they
   name, and a plain key that doubles a pad press within 150 ms is dropped. Guarded: three bad frames in a row and pad
   play is off for the visit; the game plays on. The game's A is Place of Sands' jump, its B the act. */
const FAM_CPX = { xbox: 'xbox', ps: 'playstation', nintendo: 'nintendo' };
const isConsole = () => !!TV.console;
export const PADS = {
  DEAD: 0.24, EDGE: 0.95, WAKE: 0.5, DUP: 150, YAW: 2.7, PITCH: 1.8,
  kind: 'xbox', auto: 'xbox', idx: -1, mx: 0, mz: 0, lx: 0, ly: 0, triggers: [0, 0], bump: [false, false],
  off: false, bad: 0, why: '', blocked: false, none: false, clock: 0, k0: '',
  was: [], e: { A: false, B: false, W: false, Y: false, M: false }, L: [0, 0], R: [0, 0],
  view: { id: '', mapping: '', axes: [0, 0, 0, 0], held: [] },
  XB: { a: 0, b: 1 }, NX: { a: 1, b: 0 },
  bind() {
    this.none = typeof navigator.getGamepads !== 'function';
    INPUT.seenPad = !!COMFORT.pads;
  },
  family(id) {
    id = String(id || '').toLowerCase();
    if (/057e|nintendo|switch|joy-?con|pro controller/.test(id)) return 'nintendo';
    if (/054c|dualsense|dualshock|playstation|ps[345] controller/.test(id)) return 'ps';
    return 'xbox';
  },
  /* the family in force: the Buttons row if the player chose, else the console browser's, else the pad's name */
  fam() { const k = state.pad; return (k === 'xbox' || k === 'ps' || k === 'nintendo') ? k : (this.bfam() || this.auto); },
  /* a console's own browser keeps some of the pad (the prompt names the browser): its map steers round them */
  BM: { nb: { a: 1, b: 2, west: 7, menu: [8] }, pb: { a: 0, b: 2, west: 7, menu: [3] } },
  bname() { let m = ''; try { m = window.CPX ? String(window.CPX.platform.map || '') : ''; } catch (e) {} return m === 'nintendo-browser' ? 'nb' : (m === 'ps-browser' ? 'pb' : ''); },
  bfam() { const b = this.bname(); return b === 'nb' ? 'nintendo' : (b === 'pb' ? 'ps' : ''); },
  bmap() { const k = state.pad; if (k === 'xbox' || k === 'ps' || k === 'nintendo') return null; const b = this.bname(); return b ? this.BM[b] : null; },
  map() { return this.bmap() || (this.fam() === 'nintendo' ? this.NX : this.XB); },
  westI() { const b = this.bmap(); return b ? b.west : 2; },
  menuOn(p) { const b = this.bmap(), l = b ? b.menu : [9, 8]; for (const i of l) if (this.held(p, i)) return true; return false; },
  read() {
    if (this.blocked || typeof navigator.getGamepads !== 'function') return null;
    try { return navigator.getGamepads(); } catch (e) { this.blocked = true; return null; }      /* refused once is refused for good */
  },
  held(p, i) { const b = p && p.buttons && p.buttons[i]; return !!b && (b.pressed === true || b.value > 0.5); },
  inHand() { const l = this.read(); const p = this.idx >= 0 && l && l[this.idx]; return p && p.connected !== false ? p : null; },
  /* a radial dead zone: inside it nothing, outside it rescaled so the walk starts from zero */
  stick(x, y, out) {
    x = +x || 0; y = +y || 0; const m = Math.sqrt(x * x + y * y);
    if (!(m > this.DEAD)) { out[0] = 0; out[1] = 0; return 0; }
    const k = Math.min(1, (m - this.DEAD) / (this.EDGE - this.DEAD)) / m; out[0] = x * k; out[1] = y * k; return m;
  },
  /* the right stick's look, per second (it was per frame: twice the turn at 120 frames a second) */
  lookStep(rx, ry, dt) { return [rx * this.YAW * dt * COMFORT.k, ry * this.PITCH * dt * COMFORT.pitch()]; },
  /* 2: something on it has just changed (a button down, a stick past half from inside it); 1: something held; 0: nothing.
     Held counts only for the pad already in hand; at first sight only a standard pad's stick is a push */
  woke(p, i) {
    let was = this.was[i]; const first = !was, n = p.buttons ? p.buttons.length : 0; let edge = false, level = false;
    if (first) was = this.was[i] = { b: [], l: false, r: false };
    for (let b = 0; b < n; b++) { const on = this.held(p, b); if (on) { level = true; if (!was.b[b]) edge = true; } was.b[b] = on; }
    was.b.length = n;
    const a = p.axes || []; let x = +a[0] || 0, y = +a[1] || 0; const l = Math.sqrt(x * x + y * y) > this.WAKE; let r = false;
    if (p.mapping === 'standard') { x = +a[2] || 0; y = +a[3] || 0; r = Math.sqrt(x * x + y * y) > this.WAKE; }
    if (l || r) level = true;
    if ((l && !was.l) || (r && !was.r)) { if (!first || p.mapping === 'standard') edge = true; }
    was.l = l; was.r = r;
    return edge ? 2 : (level ? 1 : 0);
  },
  /* once a frame (main.js): guarded, so a pad that throws never stops the picture */
  tick(dt) {
    if (this.off) return;
    if (dt === undefined) { const now = performance.now() / 1000; dt = this.clock ? Math.min(0.05, Math.max(0, now - this.clock)) : 0; this.clock = now; }
    try { this.run(dt); this.bad = 0; }
    catch (err) {
      if (++this.bad < 3) return;
      this.off = true; this.why = String((err && err.message) || err);
      try { console.error('Kings County Lanes: controller play switched itself off after an error', err); } catch (e1) {}
      try { this.vk = {}; this.vkN = 0; this.kd = {}; this.rest(); this.triggers = [0, 0]; this.bump = [false, false]; if (IN.aDown) { IN.aDown = false; IN.aBuf = 0; } } catch (e2) {}
      try { if (window.CPX) { this.r.hb = false; window.CPX.padActivity(false); window.CPX.padOut(); } } catch (e3) {}
      try { if (INPUT.mode === 'pad') INPUT.setMode(INPUT.home); } catch (e4) {}
    }
  },
  run(dt) {
    const list = this.read(), n = list ? list.length : 0, e = this.e, vk = this.vk;
    let p;
    for (let i = 0; i < n; i++) {
      p = list[i]; if (!p || p.connected === false) { this.was[i] = null; continue; }
      const w = this.woke(p, i);
      if (w === 2 || (w === 1 && i === this.idx && p.mapping === 'standard')) {
        const fresh = this.idx !== i || INPUT.mode !== 'pad';
        if (this.idx !== i) { this.idx = i; e.A = e.B = e.W = e.Y = e.M = false; }
        if (fresh) { this.auto = this.bfam() || this.family(p.id); this.k0 = this.fam(); }
        INPUT.setMode('pad'); INPUT.seenPadNow();                  /* a pad used in this browser: its rows show from now on */
        if (fresh && window.CPX) { try { window.CPX.padIn({ id: p.id, mapping: p.mapping, index: i, family: FAM_CPX[this.fam()] }); } catch (eC) {} }
      }
    }
    p = (this.idx >= 0 && list && list[this.idx] && list[this.idx].connected !== false) ? list[this.idx] : null;
    if (this.idx >= 0 && !p) this.lost();
    this.kind = this.fam();
    const m = this.map();
    if (INPUT.mode !== 'pad') {
      /* something else is in hand: the pad's buttons are still followed, so a button let go meanwhile is not still down */
      if (this.vkN) { this.vk = {}; this.vkN = 0; }
      if (this.r.hb) { this.r.hb = false; try { if (window.CPX) window.CPX.padActivity(false); } catch (eC) {} }
      if (p) { e.A = this.held(p, m.a); e.B = this.held(p, m.b); e.W = this.held(p, this.westI()); e.Y = this.held(p, 3); e.M = this.menuOn(p); }
      this.rest(); this.triggers = [0, 0]; this.bump = [false, false]; return;
    }
    if (!p && !this.vkN && !(e.A || e.B || e.W || e.Y || e.M)) { this.rest(); return; }
    const a = p ? (p.axes || []) : [], V = this.view, now = performance.now(), r = this.r;
    if (p) { V.id = p.id || ''; V.mapping = p.mapping || ''; for (let k = 0; k < 4; k++) V.axes[k] = +a[k] || 0; V.held = []; const nb = p.buttons ? p.buttons.length : 0; for (let k = 0; k < nb; k++) if (this.held(p, k)) V.held.push(k); }
    this.stick(a[0], a[1], this.L);
    if (p && p.mapping === 'standard') this.stick(a[2], a[3], this.R); else { this.R[0] = 0; this.R[1] = 0; }
    const pdx = p ? ((this.held(p, 15) ? 1 : 0) - (this.held(p, 14) ? 1 : 0)) : 0, pdz = p ? ((this.held(p, 13) ? 1 : 0) - (this.held(p, 12) ? 1 : 0)) : 0;
    const dx = pdx || (((vk[206] || vk[213]) ? 1 : 0) - ((vk[205] || vk[214]) ? 1 : 0)), dz = pdz || (((vk[204] || vk[212]) ? 1 : 0) - ((vk[203] || vk[211]) ? 1 : 0));
    if (!this.R[0] && !this.R[1] && this.vkN) { this.R[0] = ((vk[217] ? 1 : 0) - (vk[218] ? 1 : 0)) * 0.7; this.R[1] = ((vk[216] ? 1 : 0) - (vk[215] ? 1 : 0)) * 0.7; }
    const A = !!(p && this.held(p, m.a)) || !!vk[195], B = !!(p && this.held(p, m.b)) || !!vk[196], W = !!(p && this.held(p, this.westI())) || !!vk[197];
    const Y = (!!(p && this.held(p, 3)) && !(this.bmap() && this.bmap().menu.includes(3))) || !!vk[198];
    const M = !!(p && this.menuOn(p)) || !!vk[207] || !!vk[208];
    if (p) {
      const f0 = this.held(p, 0), f1 = this.held(p, 1);
      if (f0 !== r.f0 || f1 !== r.f1) { r.f0 = f0; r.f1 = f1; this.tPad.pick = this.tPad.back = now; }
      const dk = pdx + ',' + pdz + ',' + (Math.abs(this.L[0]) > 0.55 ? (this.L[0] > 0 ? 1 : -1) : 0) + ',' + (Math.abs(this.L[1]) > 0.55 ? (this.L[1] > 0 ? 1 : -1) : 0);
      if (dk !== r.dk) { r.dk = dk; this.tPad.dir = now; }
    }
    if (window.CPX) { const hb = A || B || W || Y || M; if (hb !== r.hb) { r.hb = hb; try { window.CPX.padActivity(hb); } catch (eC) {} } }
    if (this.kind !== this.k0) { this.k0 = this.kind; e.A = A; e.B = B; }       /* told mid-press these are someone else's buttons: not a fresh press */
    let aDown = A && !e.A; const aUp = !A && e.A; let bDown = (B && !e.B) || (W && !e.W); const yDown = Y && !e.Y, mDown = M && !e.M;
    e.A = A; e.B = B; e.W = W; e.Y = Y; e.M = M;
    if (aDown && now - this.tKey.pick < this.DUP) aDown = false;             /* the same press, a moment ago, as a plain key: not twice */
    if (bDown && now - this.tKey.back < this.DUP) bDown = false;
    if (aDown || bDown || yDown || mDown) { INPUT.seenPadNow(); INPUT.onPadPress && INPUT.onPadPress(); }
    if (INPUT.checkOpen && INPUT.checkOpen()) { this.rest(); this.triggers = [0, 0]; this.bump = [false, false]; return; }      /* the controller test only shows what is pressed */
    this.mx = this.L[0] || this.L[1] ? this.L[0] : dx; this.mz = this.L[0] || this.L[1] ? this.L[1] : dz;
    this.lx = this.R[0]; this.ly = this.R[1];
    if (this.R[0] || this.R[1]) { const [lx, ly] = this.lookStep(this.R[0], this.R[1], dt); IN.look.dx += lx; IN.look.dy += ly; }
    this.triggers = p ? [p.buttons[6] ? +p.buttons[6].value || 0 : 0, p.buttons[7] ? +p.buttons[7].value || 0 : 0] : [vk[201] ? 1 : 0, vk[202] ? 1 : 0];
    this.bump = p ? [this.held(p, 4), this.held(p, 5)] : [!!vk[200], !!vk[199]];
    if (aDown) { IN.aDown = true; IN.aBuf = 0.12; INPUT.onA && INPUT.onA(true); }
    if (aUp) { IN.aDown = false; INPUT.onA && INPUT.onA(false); }
    if (bDown) INPUT.onB && INPUT.onB('pad');
    if (mDown) INPUT.onMenu && INPUT.onMenu();
    if (yDown) INPUT.onBall && INPUT.onBall(1);                    /* the top face button: the next ball in the bag */
  },
  rest() { this.mx = 0; this.mz = 0; this.lx = 0; this.ly = 0; },
  /* the pad in hand is gone: he stops, a held A is let go (not as a release: that would throw), a throw being made is
     called off, and the alley says so. A phone gets its thumbs back; a console waits for the pad */
  lost() {
    const e = this.e, inHand = INPUT.mode === 'pad';
    this.idx = -1; e.A = e.B = e.W = e.Y = e.M = false; this.r.f0 = this.r.f1 = false; this.r.dk = '';
    if (window.CPX) { try { if (this.r.hb) { this.r.hb = false; window.CPX.padActivity(false); } window.CPX.padOut(); } catch (eC) {} }
    if (!inHand) return;
    this.rest(); this.triggers = [0, 0]; this.bump = [false, false];
    IN.aDown = false; IN.aBuf = 0;
    INPUT.onLost && INPUT.onLost();
    if (!this.vkN && !isConsole()) INPUT.setMode(INPUT.home);
  },
  /* a buzz on the motors: stretched and sized (Task 6) */
  rumble(ms) {
    ms = +ms || 0; if (!(ms > 0)) return;
    const p = this.inHand(); if (!p) return;
    const d = Math.round(Math.max(60, Math.min(200, 40 + ms * 2.3))), st = Math.max(0.25, Math.min(0.7, 0.2 + ms * 0.0075));
    this.motor({ strong: st, weak: st * 0.6, ms: d });
  },
  /* one effect on both motors (or the older one-motor call), held to 60-200 ms at 0.25-0.7 */
  motor(o) {
    const p = this.inHand(); if (!p) return;
    const d = Math.round(Math.max(60, Math.min(200, +o.ms || 60))), s = Math.max(0.25, Math.min(0.7, +o.strong || 0.25)), w = Math.max(0, Math.min(0.7, o.weak != null ? +o.weak : s * 0.6));
    try {
      const va = p.vibrationActuator, old = p.hapticActuators && p.hapticActuators[0]; let r;
      if (va && typeof va.playEffect === 'function') r = va.playEffect('dual-rumble', { startDelay: 0, duration: d, weakMagnitude: +w.toFixed(3), strongMagnitude: +s.toFixed(3) });
      else if (old && typeof old.pulse === 'function') r = old.pulse(+s.toFixed(3), d);
      if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch (e) {}
  },
  /* the hooking trigger hums while held, where the pad offers trigger rumble: every 100 ms, 0.3 on the trigger pulled */
  trigT: 0,
  trigger(side) {
    const now = performance.now(); if (now - this.trigT < 100) return;
    const p = this.inHand(); let va = null; try { va = p && p.vibrationActuator; } catch (e) {}
    if (!va || !Array.isArray(va.effects) || !va.effects.includes('trigger-rumble')) return;
    this.trigT = now;
    try { const r = va.playEffect('trigger-rumble', { startDelay: 0, duration: 100, strongMagnitude: 0, weakMagnitude: 0, leftTrigger: side < 0 ? 0.3 : 0, rightTrigger: side > 0 ? 0.3 : 0 }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  },
  /* ---- a console that sends keys (Place of Sands' key()) ---- */
  vk: {}, vkN: 0, vkSeen: false, kd: {},
  VKNAME: { 195: "the pad's A", 196: "the pad's B", 197: "the pad's X", 198: "the pad's Y", 199: "the pad's RB", 200: "the pad's LB", 201: "the pad's LT", 202: "the pad's RT",
    203: 'D-pad up', 204: 'D-pad down', 205: 'D-pad left', 206: 'D-pad right', 207: 'Menu', 208: 'View', 209: 'left stick pressed', 210: 'right stick pressed',
    211: 'left stick up', 212: 'left stick down', 213: 'left stick right', 214: 'left stick left', 215: 'right stick up', 216: 'right stick down', 217: 'right stick right', 218: 'right stick left' },
  ECHO: { 'Enter': 'pick', ' ': 'pick', 'Escape': 'back', 'Backspace': 'back', 'ArrowUp': 'dir', 'ArrowDown': 'dir', 'ArrowLeft': 'dir', 'ArrowRight': 'dir' },
  tPad: { pick: -1e9, back: -1e9, dir: -1e9 }, tKey: { pick: -1e9, back: -1e9, dir: -1e9 }, r: { f0: false, f1: false, dk: '', hb: false },
  VKKEY: { GamepadA: 195, GamepadB: 196, GamepadX: 197, GamepadY: 198, GamepadRightShoulder: 199, GamepadLeftShoulder: 200, GamepadLeftTrigger: 201, GamepadRightTrigger: 202,
    GamepadDPadUp: 203, GamepadDPadDown: 204, GamepadDPadLeft: 205, GamepadDPadRight: 206, GamepadMenu: 207, GamepadView: 208, GamepadLeftThumbstick: 209, GamepadRightThumbstick: 210,
    GamepadLeftThumbstickUp: 211, GamepadLeftThumbstickDown: 212, GamepadLeftThumbstickRight: 213, GamepadLeftThumbstickLeft: 214,
    GamepadRightThumbstickUp: 215, GamepadRightThumbstickDown: 216, GamepadRightThumbstickRight: 217, GamepadRightThumbstickLeft: 218 },
  code(e) { const c = e.keyCode || 0; if (c >= 195 && c <= 218) return c; return this.VKKEY[e.key] || 0; },
  drop() { this.vk = {}; this.vkN = 0; this.kd = {}; this.rest(); },
  pressed(cls) {
    if (performance.now() - this.tPad[cls] < this.DUP) return true;
    const p = this.inHand(); if (!p) return false;
    if (cls !== 'dir') return this.held(p, 0) || this.held(p, 1);
    if (this.held(p, 12) || this.held(p, 13) || this.held(p, 14) || this.held(p, 15)) return true;
    const a = p.axes || [], x = +a[0] || 0, y = +a[1] || 0; return Math.sqrt(x * x + y * y) > this.WAKE;
  },
  /* a key going down or coming up: true when it is the pad's (the caller then keeps it from the game) */
  key(e, down) {
    if (this.off) return false;
    const c = this.code(e), k = e.key;
    if (c) {
      if (down) {
        if (!this.vk[c]) { this.vk[c] = true; this.vkN++; }
        this.vkSeen = true; if (this.idx < 0) this.auto = 'xbox';
        if (INPUT.mode !== 'pad') this.k0 = this.fam();
        INPUT.setMode('pad');
      } else if (this.vk[c]) { this.vk[c] = false; this.vkN--; }
      return true;
    }
    const cls = this.ECHO[k]; if (!cls) return false;
    const was = this.kd[k];
    if (!down) { this.kd[k] = 0; return was === 2; }
    if (was) return was === 2;
    if (INPUT.mode === 'pad' && (this.pressed(cls) || (window.CPX && window.CPX.isEcho()))) { this.kd[k] = 2; return true; }
    this.kd[k] = 1; this.tKey[cls] = performance.now();
    return false;
  },
};
