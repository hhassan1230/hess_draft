/* ---------- input ----------
   Touch: the stick lives on whichever half of the glass the thumb lands on (left by default, right for a left hand), the
   other half turns the camera, A and B are buttons. Keys: WASD/arrows, Space, E. A controller is followed the moment it
   is picked up: the on-screen controls go, the prompts name its buttons. While a throw is being made the whole stage is
   the gesture surface, and the throw module takes the pointer. (Place of Sands' bindInput, in a module.) */
import { COMFORT } from './state.js';

const $ = (id) => document.getElementById(id);
export const IN = { x: 0, z: 0, keys: {}, look: { dx: 0, dy: 0 }, aDown: false, aBuf: 0, bPress: 0 };
export const INPUT = {
  mode: 'touch', bowl: false, gesture: null, menu: null, onB: null, onBDown: null, onA: null, onMenu: null, onStart: null, locked: false,
  setMode(m) { if (this.mode === m) return; this.mode = m; const st = $('stage'); st.classList.toggle('pad', m === 'pad'); st.classList.toggle('keys', m === 'keys'); },
  setBowl(on) { this.bowl = on; $('stage').classList.toggle('bowling', on); if (on) { IN.x = IN.z = 0; } },
  names() {
    if (this.mode === 'pad') { const p = PADS.kind; return p === 'ps' ? { a: '✕', b: '○', menu: 'Options' } : p === 'nintendo' ? { a: 'B', b: 'A', menu: '+' } : { a: 'A', b: 'B', menu: 'Menu' }; }
    if (this.mode === 'keys') return { a: 'Space', b: 'E', menu: 'Esc' };
    return { a: 'A', b: 'B', menu: '≡' };
  },
};

let padId = null, padOX = 0, padOY = 0, lookId = null, lookLX = 0, lookLY = 0;

export function bindInput() {
  const stage = $('stage'), padEl = $('pad'), nubEl = $('padNub');
  stage.addEventListener('pointerdown', (e) => {
    if (INPUT.locked) return;
    if (e.pointerType !== 'mouse') INPUT.setMode('touch');
    if (e.target.closest('.abtn') || e.target.closest('#btnMenu') || e.target.closest('.sheet') || e.target.closest('#panels') || e.target.closest('#dlg')) return;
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
    const k = (e.key || '').toLowerCase(); if (!k) return;
    if (!e.repeat && !['shift', 'meta', 'control', 'alt'].includes(k)) INPUT.setMode('keys');
    if (!e.repeat && INPUT.onKey) INPUT.onKey(k, e.shiftKey);                 /* a tap, even one shorter than a frame */
    if (k === ' ') { e.preventDefault(); if (!IN.keys[' ']) { IN.aDown = true; IN.aBuf = 0.12; INPUT.onA && INPUT.onA(true); } }
    IN.keys[k] = true;
    if ((k === 'e' || k === 'j' || k === 'enter') && !e.repeat) INPUT.onB && INPUT.onB(k);
    if (k === 'escape' && !e.repeat) INPUT.onMenu && INPUT.onMenu();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) || (INPUT.menu && (k === 'tab' || k === 'backspace'))) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { const k = (e.key || '').toLowerCase(); IN.keys[k] = false; if (k === ' ') { IN.aDown = false; INPUT.onA && INPUT.onA(false); } });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('blur', dropInput);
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

/* ---------- gamepads ---------- */
export const PADS = {
  kind: 'xbox', mx: 0, mz: 0, lx: 0, ly: 0, prev: [], has: false, pad: null, dead: 0.18, bump: [false, false], triggers: [0, 0],
  bind() {
    window.addEventListener('gamepadconnected', (e) => { this.has = true; this.kind = this.guess(e.gamepad.id); });
    window.addEventListener('gamepaddisconnected', () => { this.has = false; this.pad = null; this.mx = this.mz = 0; if (INPUT.mode === 'pad') INPUT.setMode('touch'); });
  },
  /* an Xbox pad calls itself "Xbox Wireless Controller", so it is ruled in before Sony's "Wireless Controller" */
  guess(id) { id = (id || '').toLowerCase(); if (/xbox|xinput|045e|microsoft/.test(id)) return 'xbox'; if (/dualshock|dualsense|playstation|054c|wireless controller/.test(id)) return 'ps'; if (/nintendo|057e|pro controller|joy-con/.test(id)) return 'nintendo'; return 'xbox'; },
  tick() {
    let G = []; try { G = (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) { G = []; }   /* a frame may refuse the Gamepad API */
    let g = null;
    for (let i = 0; i < G.length; i++) if (G[i] && G[i].connected) { g = G[i]; break; }
    this.pad = g; if (!g) { this.mx = this.mz = this.lx = this.ly = 0; this.bump = [false, false]; this.triggers = [0, 0]; return; }
    const dz = (v) => Math.abs(v) < this.dead ? 0 : (v - Math.sign(v) * this.dead) / (1 - this.dead);
    const ax = dz(g.axes[0] || 0), ay = dz(g.axes[1] || 0), rx = dz(g.axes[2] || 0), ry = dz(g.axes[3] || 0);
    let dx = 0, dy = 0; if (g.buttons[14] && g.buttons[14].pressed) dx -= 1; if (g.buttons[15] && g.buttons[15].pressed) dx += 1; if (g.buttons[12] && g.buttons[12].pressed) dy -= 1; if (g.buttons[13] && g.buttons[13].pressed) dy += 1;
    this.mx = ax || dx; this.mz = ay || dy; this.lx = rx; this.ly = ry;
    IN.look.dx += rx * 0.045 * COMFORT.k; IN.look.dy += ry * 0.03 * COMFORT.pitch();
    const any = ax || ay || rx || ry || g.buttons.some(b => b.pressed);
    if (any && INPUT.mode !== 'pad') { this.kind = this.guess(g.id); INPUT.setMode('pad'); }
    const b = g.buttons, p = this.prev;
    const press = (i) => b[i] && b[i].pressed && !p[i];
    if (press(0)) { IN.aDown = true; IN.aBuf = 0.12; INPUT.onA && INPUT.onA(true); } if (p[0] && !(b[0] && b[0].pressed)) { IN.aDown = false; INPUT.onA && INPUT.onA(false); }
    if (press(1) || press(2)) INPUT.onB && INPUT.onB('pad');
    if (press(9)) INPUT.onMenu && INPUT.onMenu();
    this.prev = b.map(x => x.pressed);
    this.triggers = [b[6] ? b[6].value : 0, b[7] ? b[7].value : 0];
    this.bump = [!!(b[4] && b[4].pressed), !!(b[5] && b[5].pressed)];
  },
  rumble(ms) { const g = this.pad; if (!g || !g.vibrationActuator) return; try { g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: 0.7, weakMagnitude: 0.4 }); } catch (e) {} },
};
