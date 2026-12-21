/* ---------- the controller test (Place of Sands 1.0's Controller check, PADUI.check) ----------
   One sheet that says what the browser gives the page: what it calls itself, the screen, the controller and everything
   on it as it is pressed, and the keys it sends; beside it, what the game made of it. It is there to be photographed on a
   machine nobody could try the game on beforehand: the two columns side by side on a TV or a desk, one under the other
   upright. In it a press is only shown: A picks nothing and a tap of B leaves nothing, because A and B are two of the
   things being checked. B held (or Escape held) 0.7 s is the way out. From the menu sheet's Controller test row, or
   #check on the address. */
import { state, BUILD } from './state.js';
import { INPUT, PADS } from './input.js';
import { TV } from './tv.js';
import { AU } from './audio.js';
import { renderer } from './render.js';

const $ = (id) => document.getElementById(id);
const E = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NAMES = { xbox: 'Xbox', ps: 'PlayStation', nintendo: 'Nintendo' };
const LAST = { pad: 'the controller', keys: 'a key', touch: 'the screen' };
/* why no controller can reach the game, in plain words (Place of Sands' PADUI.refusal); '' when one can */
export function refusal(short) {
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (PADS.off) return 'Controller play has switched itself off after an error in this browser' + (short ? '.' : ': ' + PADS.why);
  if (PADS.blocked) return 'This browser will not give the page a controller.' + (framed && !short ? ' The page is inside a frame that does not allow one.' : '');
  if (PADS.none) return 'This browser has no way to read a controller.' + (window.isSecureContext === false && !short ? ' The page is not on https, and some browsers only give a controller to an https page.' : '');
  return '';
}
export const PADCHECK = {
  HOLD: 0.7,
  hold: 0, armed: false, esc: false, eat: false, on: false, keys: [], built: false, c: {}, v: {}, f0: 0, fn: 0, fps: 0, gl: '',
  LEFT: ['build', 'browser', 'console', 'screen', 'graphics', 'fps', 'sound', 'prompt'],
  RIGHT: ['hand', 'pad', 'layout', 'family', 'sticks', 'held', 'keys', 'rumble'],
  LABEL: { build: 'Build', browser: 'Browser', console: 'Console', screen: 'Screen', graphics: 'Graphics', fps: 'Frame rate', sound: 'Sound', prompt: 'Prompt',
    hand: 'Last used', pad: 'Controller', layout: 'Layout', family: 'Read as', sticks: 'Sticks', held: 'Held', keys: 'Keys sent', rumble: 'Rumble' },
  BTN: {
    xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Xbox'],
    ps: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'PS', 'Touch pad'],
    nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home', 'Capture'],
  },
  init() {
    $('padcheckClose').addEventListener('click', () => this.close());
    window.addEventListener('keydown', (e) => this.keydown(e), true);
    window.addEventListener('keyup', (e) => this.keyup(e), true);
  },
  isOpen() { const el = $('padcheck'); return !!el && !el.hidden; },
  build() {
    if (this.built) return; this.built = true;
    const col = (a) => '<div class="pccol">' + a.map((k) => '<div class="pcr" data-k="' + k + '"><span class="pck">' + this.LABEL[k] + '</span><span class="pcv"></span></div>').join('') + '</div>';
    $('padcheckBody').innerHTML = col(this.LEFT) + col(this.RIGHT);
    this.cell('sticks').innerHTML = '<span class="pcsticks"><span class="pcwell" id="pcL"><i></i></span><span class="pcwell" id="pcR"><i></i></span><span class="pcnum" id="pcNum"></span></span>';
  },
  cell(k) { return this.c[k] || (this.c[k] = $('padcheckBody').querySelector('.pcr[data-k="' + k + '"] .pcv')); },
  put(k, html) { if (this.v[k] !== html) { this.v[k] = html; this.cell(k).innerHTML = html; } },       /* a line written only when it changes */
  open() {
    this.build();
    this.hold = 0; this.armed = false; this.esc = false; this.f0 = 0; this.fn = 0; this.fps = 0;
    $('padcheck').hidden = false; this.on = true;
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    this.tick(0);
  },
  close() { $('padcheck').hidden = true; this.on = false; this.hold = 0; this.esc = false; },
  chip() {
    if (this.gl) return this.gl;
    let s = '';
    try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); s = String((x && g.getParameter(x.UNMASKED_RENDERER_WEBGL)) || g.getParameter(g.RENDERER) || ''); } catch (e) {}
    return (this.gl = s || 'not told');
  },
  /* every key the browser sends is kept for the list; while the check is open a key does nothing else */
  note(e) {
    if (e.repeat) return;
    const key = String(e.key === undefined ? '?' : e.key), c = e.keyCode || 0, what = PADS.VKNAME[PADS.code(e)];
    this.keys.unshift((key === ' ' ? 'Space' : key) + ' ' + c + (what ? ' (' + what + ')' : '')); if (this.keys.length > 5) this.keys.length = 5;
  },
  keydown(e) {
    const key = String(e.key === undefined ? '?' : e.key), esc = key === 'Escape';
    if (this.eat && esc) { e.preventDefault(); e.stopImmediatePropagation(); return; }      /* still down from leaving: it must not open the menu behind */
    if (!this.isOpen()) return;
    this.note(e);
    e.stopImmediatePropagation();
    if (e.target && e.target.id === 'padcheckClose' && (key === 'Enter' || key === ' ')) return;
    if (esc || key === ' ' || key === 'Enter' || key.indexOf('Arrow') === 0) e.preventDefault();
    if (esc) this.esc = true;
  },
  keyup(e) { if (e.key === 'Escape') { this.esc = false; this.eat = false; } if (this.isOpen()) e.stopImmediatePropagation(); },
  sig(n) { n = +n || 0; return (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2); },
  tick(dt) {
    if (!this.on) return;
    if (!this.isOpen()) { this.on = false; this.hold = 0; this.esc = false; return; }
    let i; const list = PADS.read(); let n = 0, p = null, inHand = false;
    if (list) {
      for (i = 0; i < list.length; i++) { const q = list[i]; if (!q || q.connected === false) continue; n++; if (i === PADS.idx && INPUT.seenPad) { p = q; inHand = true; } }
      if (!p) for (i = 0; i < list.length; i++) { if (list[i] && list[i].connected !== false) { p = list[i]; break; } }
    }
    let pid = '', pmap = '', a = [], nb = 0;
    try { if (p) { pid = String(p.id || ''); pmap = String(p.mapping || ''); a = p.axes || []; nb = p.buttons ? p.buttons.length : 0; } } catch (e) { p = null; }   /* a pad that throws on read: shown as none */
    const chosen = (state.pad === 'xbox' || state.pad === 'ps' || state.pad === 'nintendo') ? state.pad : 'auto';
    const fam = chosen === 'auto' ? (PADS.bfam() || (p ? PADS.family(pid) : PADS.auto)) : chosen;
    /* the way out: B held, or Escape held; a button already down when the sheet opened must be let go first */
    const b = this.esc || (INPUT.mode === 'pad' && !PADS.off && PADS.e.B);
    if (!b) { this.armed = true; this.hold = 0; }
    else if (this.armed) { this.hold += dt; if (this.hold >= this.HOLD) { if (this.esc) this.eat = true; this.close(); return; } }
    const mode = INPUT.mode, way = mode === 'pad' ? INPUT.names().b : (mode === 'keys' ? 'Esc' : '');
    const hint = (mode === 'pad' ? 'Press each button once.' : 'Press each button on the controller once.') + (way ? ' <span class="pcleave">Hold ' + E(way) + ' to go back<i id="pcFill"></i></span>.' : '');
    if (this.v.hint !== hint) { this.v.hint = hint; $('pcHint').innerHTML = hint; }
    const fill = $('pcFill'); if (fill) fill.style.transform = 'scaleX(' + Math.min(1, this.hold / this.HOLD).toFixed(3) + ')';
    const warn = refusal(false);
    if (this.v.warn !== warn) { this.v.warn = warn; const w = $('pcWarn'); w.textContent = warn; w.hidden = !warn; }
    /* this machine */
    this.put('build', E(BUILD));
    let ua = ''; try { ua = String(navigator.userAgent || ''); } catch (e) {}
    this.put('browser', E(ua || 'not told'));
    this.put('console', TV.console ? TV.NAMES[TV.console] : 'none named: by its own account this is not a console');
    let full = false; try { full = !!(document.fullscreenElement || document.webkitFullscreenElement); } catch (e) {}
    this.put('screen', (window.innerWidth || 0) + ' x ' + (window.innerHeight || 0) + ' · pixel ratio ' + (Math.round((window.devicePixelRatio || 1) * 100) / 100) + ' · ' + (TV.on ? 'big screen ' + TV.z + ' times' : 'big screen off') + ' · ' + (full ? 'full screen' : 'not full screen'));
    let cv = null; try { cv = renderer.domElement; } catch (e) {}
    this.put('graphics', E(this.chip()) + (cv ? ' · drawn at ' + cv.width + ' x ' + cv.height : ''));
    const now = performance.now(); if (!this.f0) { this.f0 = now; this.fn = 0; } else this.fn++;
    if (now - this.f0 >= 500 && this.fn > 0) { this.fps = Math.round(this.fn * 1000 / (now - this.f0)); this.f0 = now; this.fn = 0; }
    this.put('fps', this.fps ? this.fps + ' a second' : 'counting');
    let cs = ''; try { cs = AU.ctx ? String(AU.ctx.state) : ''; } catch (e) {}
    const snd = !AU.ctx ? 'not started: it starts with the first press' : (cs === 'running' ? 'running' : 'held by the browser (' + E(cs) + '): a press should start it');
    this.put('sound', snd + (state.sound ? '' : ' · switched off in the menu'));
    let cpr = 'not running';
    try { if (window.CPX) { const cr = window.CPX.report(); cpr = E(cr.device) + ' · ' + E(cr.lane) + ' lane · ' + E(cr.map) + ' map: ' + E(cr.buttons.jump) + ' is A, ' + E(cr.buttons.act) + ' is B, ' + E(cr.buttons.menu) + ' menu' + (cr.reserved.length ? ' · the browser keeps ' + E(cr.reserved.join(', ')) : '') + ' · Back caught ' + (cr.back.guard ? cr.back.presses : '(off)') + (cr.pointerSeen ? ' · a pointer moved' : '') + ' · ' + E(cr.version); } } catch (e) { cpr = 'could not ask'; }
    this.put('prompt', cpr);
    /* in your hands */
    this.put('hand', INPUT.seenPad || mode !== 'pad' ? LAST[mode] || 'nothing yet' : 'nothing yet');
    let note = n > 1 ? n + ' controllers; this is the one ' + (inHand ? 'used last' : 'listed first') : (p && !inHand ? 'The browser lists it; nothing pressed on it yet.' : '');
    if (!p && PADS.vkSeen) note = 'The browser gives no controller data; its buttons are arriving as keys.';
    this.put('pad', (p ? E(pid || 'it gives no name') : (PADS.vkSeen ? 'None as a controller.' : 'None yet. Press a button on it.')) + (note ? '<span class="pcn">' + note + '</span>' : ''));
    this.put('layout', p ? ((pmap === 'standard' ? 'standard' : 'not the standard layout: read by position') + ' · ' + nb + ' buttons, ' + a.length + ' axes') : 'no controller to ask');
    this.put('family', chosen !== 'auto' ? NAMES[fam] + ' (your choice in the menu: Buttons)' : (p ? NAMES[fam] + (PADS.bfam() ? " (this console's browser keeps some buttons: see Prompt)" : ' (worked out from its name)') : 'no controller to ask'));
    const L = $('pcL'), R = $('pcR');
    if (L) L.firstChild.style.transform = 'translate(' + (Math.max(-1, Math.min(1, +a[0] || 0)) * 15).toFixed(1) + 'px,' + (Math.max(-1, Math.min(1, +a[1] || 0)) * 15).toFixed(1) + 'px)';
    if (R) R.firstChild.style.transform = 'translate(' + (Math.max(-1, Math.min(1, +a[2] || 0)) * 15).toFixed(1) + 'px,' + (Math.max(-1, Math.min(1, +a[3] || 0)) * 15).toFixed(1) + 'px)';
    let num = p ? ('L ' + this.sig(a[0]) + ' ' + this.sig(a[1]) + ' · R ' + this.sig(a[2]) + ' ' + this.sig(a[3])) : 'no controller to read';
    if (a.length > 4) { num += ' · and ' + (a.length - 4) + ' more:'; for (i = 4; i < a.length && i < 10; i++) num += ' ' + this.sig(a[i]); }
    if (this.v.num !== num) { this.v.num = num; $('pcNum').textContent = num; }
    let held = ''; const names = this.BTN[fam] || this.BTN.xbox;
    if (p) for (i = 0; i < nb; i++) if (PADS.held(p, i)) held += '<span class="pcb">' + (names[i] || ('Button ' + i)) + '<i>' + i + '</i></span>';
    this.put('held', held || (p ? 'Nothing' : 'no controller to read'));
    this.put('keys', this.keys.length ? E(this.keys.join(' · ')) : 'None yet');
    let rum = 'no controller to ask';
    if (p) { let va = null; try { va = p.vibrationActuator; } catch (e) {} if (va) rum = 'this controller can' + (va.type ? ' (' + E(va.type) + ')' : ''); else if (p.hapticActuators && p.hapticActuators.length) rum = 'this controller can (the older kind)'; else rum = 'this controller says it cannot'; }
    this.put('rumble', rum + (state.haptics === false ? ' · switched off in the menu' : ''));
  },
};
