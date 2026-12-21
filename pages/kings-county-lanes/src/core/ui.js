/* ---------- UI: sheets, prompts, dialogue, bubbles, the panels ---------- */
import { state, COMFORT, fmtTime, save } from './state.js';
import { INPUT, PADS } from './input.js';
import { TV } from './tv.js';
import { AU, BEAT, MUSIC } from './audio.js';
import { frameMarks } from '../bowling/scoring.js';

export const $ = (id) => document.getElementById(id);

/* A sheet opened by a touch (B on its pointerdown, the prompt on its pointerup, a tap that skips into the pass or the end
   of a game) is under the finger when that touch's click comes, a moment later, and the click lands on it: on its
   backdrop it closed the sheet at once (the ball rack and the trophies never stayed open on a phone), on a button it
   pressed it. So a sheet that opens while a touch's click is still to come lets that one click go by. Mouse clicks, and
   sheets opened from a click, are not affected. */
let clickDue = 0; const guarded = new Set();
const touchSeen = (e) => {
  if (e.pointerType === 'mouse') return;
  const now = performance.now(); clickDue = now + 700;
  for (const el of guarded) { if (e.type === 'pointerdown') el._ghost = 0; else if (el._ghost) el._ghost = clickDue; }   /* a new touch: whatever click was coming has come (or never will); a lift: it is still to come */
};
window.addEventListener('pointerdown', touchSeen, true); window.addEventListener('pointerup', touchSeen, true);
window.addEventListener('click', () => { clickDue = 0; }, true);
export function sheet(id, on) {
  const el = $(id); if (!el) return;
  if (on && el.hidden && performance.now() < clickDue) el._ghost = clickDue;
  if (!el._guard) { el._guard = true; guarded.add(el); el.addEventListener('click', (e) => { if (el._ghost && performance.now() < el._ghost) { el._ghost = 0; e.stopPropagation(); e.preventDefault(); } }, true); }
  el.hidden = !on;
  if (on) AU.select();
}
export function anySheetOpen() { return ['title', 'lanes', 'menu', 'card', 'ending', 'pass', 'padcheck', 'probe'].some(id => { const e = $(id); return e && !e.hidden; }) || $('panels').classList.contains('on'); }      /* the probe's sheet is built by probe.js and gone after Close */
/* the probe's sheet (#probe, bowling/probe.js) is up: it is the frame's, and nothing behind it answers (main.js) */
export function probeUp() { const e = document.getElementById('probe'); return !!e && !e.hidden; }
export function closeAll() { ['menu', 'card', 'lanes'].forEach(id => sheet(id, false)); }

let toastT = 0, held = [], gen = 0;
export const UI = {
  say(text, sec) {
    if (document.body.classList.contains('toon-on')) { held.push([text, sec]); if (held.length > 2) held.shift(); return; }   /* not over a cartoon: after it */
    const el = $('toast'); el.textContent = text; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), (sec || 2.6) * 1000);
  },
  hush() { gen++; held = []; clearTimeout(toastT); $('toast').classList.remove('on'); },
  hint(text, key) {
    const el = $('prompt');
    if (!text) { el.classList.remove('on'); return; }
    const n = INPUT.names(), k = key || n.b, g = k === n.b ? INPUT.glyph('b') : k === n.a ? INPUT.glyph('a') : '';
    el.innerHTML = (key === false ? '' : g ? '<kbd class="gl">' + g + '</kbd>' : '<kbd>' + k + '</kbd>') + text; el.classList.add('on');
  },
  /* strong: a tail set in bold (what the line reaches: 'the pocket'); one that starts with 'misses' goes ember */
  hint2(text, strong) {
    const el = $('hint2'); if (!text) { el.classList.remove('on'); return; }
    /* it breaks only between its parts ('the / pocket' did on a 320 phone): a short part holds together, a long one wraps */
    el.textContent = '';
    const part = (t, tag) => { const s = document.createElement(tag); s.textContent = t; if (t.length <= 24) s.classList.add('nb'); return s; };
    String(text).split(' · ').forEach((t, i) => { if (i) el.appendChild(document.createTextNode(' · ')); el.appendChild(part(t, 'span')); });
    if (strong) { const b = part(strong, 'b'); if (/^misses/.test(strong)) b.classList.add('miss'); el.appendChild(document.createTextNode(' · ')); el.appendChild(b); }
    el.classList.add('on');
  },
  hud(on) { $('hud').classList.toggle('hidden', !on); },
  card(kicker, title, body, art) {
    $('cardKicker').textContent = kicker || ''; $('cardTitle').textContent = title || ''; $('cardBody').innerHTML = body || '';
    $('cardArt').textContent = art || '🎳'; sheet('card', true);
  },
  focus(v, ready) { const el = $('focus'); el.classList.toggle('ready', !!ready); $('focusFill').style.width = Math.round(v * 100) + '%'; $('stage').classList.toggle('focusready', !!ready); },
  focusOn(on) { $('focus').classList.toggle('on', !!on); },
  btnLabels() {
    const n = INPUT.names();
    for (const [el, role] of [[$('btnA'), 'a'], [$('btnB'), 'b']]) {
      if (!el) continue;
      const g = INPUT.glyph(role); let sp = el.querySelector('.gl');
      if (g) { if (!sp) { sp = document.createElement('span'); sp.className = 'gl'; el.insertBefore(sp, el.firstChild); } if (sp._g !== g) { sp._g = g; sp.innerHTML = g; } }
      else if (sp) sp.remove();
      const t = Array.from(el.childNodes).find((c) => c.nodeType === 3); if (t) t.textContent = g ? '' : n[role];
    }
  },
  bLabel(t) { const s = $('btnB').querySelector('small'); if (s) s.textContent = t; },
  aLabel(t) { const s = $('btnA').querySelector('small'); if (s) s.textContent = t; },
};
/* what was said while a lane cartoon was on is said when it goes off, in order (unless the lane has been left) */
window.addEventListener('toon-off', () => { const q = held, g = gen; held = []; let at = 0; for (const [tx, sc] of q) { setTimeout(() => { if (g === gen) UI.say(tx, sc); }, at); at += (sc || 2.6) * 1000 + 150; } });

/* ---------- dialogue: one line at a time, B or a tap to advance ---------- */
export const DLG = {
  open: false, q: [], who: null, done: null,
  show(who, role, lines, done) { this.q = [].concat(lines); this.who = who; this.role = role; this.done = done || null; this.open = true; this.next(); },
  next() {
    if (!this.q.length) { this.hide(); return; }
    const t = this.q.shift(); $('dlgName').textContent = this.who; $('dlgRole').textContent = this.role || ''; $('dlgText').textContent = t; $('dlg').classList.add('on');
    $('dlg').querySelector('.more').textContent = this.q.length ? 'tap ▸' : 'tap ■';
    AU.pop();
  },
  advance() { if (!this.open) return; this.next(); },
  hide() { const d = this.done; this.open = false; this.q = []; this.done = null; $('dlg').classList.remove('on'); if (d) d(); },
};

/* ---------- speech bubbles: a DOM line over a head, projected each frame ---------- */
export const BUB = {
  list: [],
  say(target, text, dur) {
    let b = this.list.find(x => x.target === target);
    if (!b) { const el = document.createElement('div'); el.className = 'bub'; $('stage').appendChild(el); b = { el, target, t: 0 }; this.list.push(b); }
    b.el.textContent = text; b.t = dur || 2.4; b.el.classList.add('on'); b.w = 0;
  },
  update(dt, project) {
    for (const b of this.list) {
      if (b.t <= 0) continue;
      b.t -= dt; if (b.t <= 0) { b.el.classList.remove('on'); continue; }
      const p = project(b.target); if (!p) { b.el.style.opacity = 0; continue; }
      /* over the head, kept on the screen (16 px in from either side), the tail still at the head; a head off the side of
         the screen says nothing */
      const W = window.innerWidth; if (p.x < -24 || p.x > W + 24) { b.el.style.opacity = 0; continue; }
      if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
      const w = b.w, h = b.h, cx = Math.max(w / 2 + 16, Math.min(W - w / 2 - 16, p.x)), x0 = cx - w / 2;
      b.el.style.opacity = ''; b.el.style.transform = 'translate(' + Math.round(x0) + 'px,' + Math.round(p.y - 10 - h) + 'px)';
      b.el.style.setProperty('--tail', Math.round(Math.max(14, Math.min(w - 14, p.x - x0))) + 'px');
    }
  },
  clear() { for (const b of this.list) { b.t = 0; b.el.classList.remove('on'); } },
  anyOn() { return this.list.some(b => b.t > 0); },
};

/* ---------- the panels: ink-framed, opened one by one, smashed away ----------
   items: [{img:dataURL|null, cap:'Frame 3', big:'STRIKE', cls:'ember'|'sad'|''}] */
export const PANELS = {
  on: false, timer: [], cb: null,
  show(items, opts) {
    opts = opts || {};
    const root = $('panels'); root.classList.remove('smash', 'ready'); root.classList.add('on'); this.on = true;
    if (!root.dataset.tap) { root.dataset.tap = '1'; root.addEventListener('click', () => { if (root.classList.contains('ready')) this.smash(); }); }
    $('panelKick').textContent = opts.kicker || 'Previously, at Kings County Lanes';
    const go = $('panelGo'); go.hidden = true; go.textContent = opts.go || 'Pick it up';
    const els = [root.querySelector('.p0'), root.querySelector('.p1'), root.querySelector('.p2')];
    this.timer.forEach(clearTimeout); this.timer = [];
    els.forEach((el, i) => {
      el.classList.remove('open'); el.innerHTML = '';
      const it = items[i]; if (!it) { el.style.display = 'none'; return; }
      el.style.display = '';
      if (it.img) { const im = document.createElement('img'); im.src = it.img; im.alt = ''; el.appendChild(im); }
      else { el.style.background = it.bg || ''; }
      if (it.cap) { const c = document.createElement('div'); c.className = 'cap'; c.textContent = it.cap; el.appendChild(c); }
      if (it.big) { const b = document.createElement('div'); b.className = 'big' + (it.cls ? ' ' + it.cls : ''); b.textContent = it.big; el.appendChild(b); }
      this.timer.push(setTimeout(() => { el.classList.add('open'); AU.hit(1800, 0.08, 0.1, 'bandpass', 1.2); }, 260 + i * (opts.gap || 620)));
    });
    const n = Math.min(3, items.length);
    this.cb = opts.done || null;
    this.timer.push(setTimeout(() => { if (opts.auto) this.smash(); else { go.hidden = false; go.onclick = (e) => { e.stopPropagation(); this.smash(); }; root.classList.add('ready'); } }, 260 + n * (opts.gap || 620) + (opts.hold || 900)));
  },
  smash() {
    if (!this.on) return;
    const root = $('panels'); root.classList.add('smash'); root.classList.remove('ready'); $('panelGo').hidden = true; AU.whoosh(1.3);
    this.timer.push(setTimeout(() => { root.classList.remove('on'); root.classList.remove('smash'); this.on = false; const cb = this.cb; this.cb = null; cb && cb(); }, 320));
  },
  key() { if (this.on && !$('panelGo').hidden) this.smash(); },
  /* a fresh evening: the panels gone at once, their timers and their done call with them */
  reset() { this.timer.forEach(clearTimeout); this.timer = []; this.cb = null; this.on = false; const root = $('panels'); root.classList.remove('on', 'smash', 'ready'); $('panelGo').hidden = true; },
};

/* ---------- the settings, once: the menu sheet draws them as rows, Pearl's clipboard at the front door as a form
   (menu/menu.js). tab: which of the clipboard's sheets a row is on (none: the sheet only) ---------- */
export function settingsRows(opts) {
  const R = [];
  const row = (tab, label, val, on, click) => R.push({ tab, label, val, on, click });
  const head = (t) => R.push({ head: t });
  head('Sound and picture');
  row('audio', 'Sound', state.sound ? 'On' : 'Off', state.sound, () => { AU.start(); AU.mute(!state.sound); save(); });
  row('audio', 'Music', state.music ? (MUSIC.live ? MUSIC.title() : 'House beat') : 'Off', state.music, () => { AU.setMusic(!state.music); MUSIC.sync(); save(); });
  if (MUSIC.live && MUSIC.list.length > 1) row('audio', 'Next record', '▸', null, () => MUSIC.next());
  row('picture', 'Ink lines', state.ink ? 'On' : 'Off', state.ink, () => { state.ink = !state.ink; opts.setOutlines(state.ink); save(); });
  row('picture', 'PSX wobble', state.wobble ? 'On' : 'Off', state.wobble, () => { state.wobble = !state.wobble; opts.setWobble(state.wobble); save(); });
  row('controls', 'Camera in the alley', state.cams === 'fixed' ? 'Fixed angles' : 'Follow', null, () => { state.cams = state.cams === 'fixed' ? 'follow' : 'fixed'; save(); });
  row('controls', 'Haptics', state.haptics ? 'On' : 'Off', state.haptics, () => { state.haptics = !state.haptics; opts.setHaptics(state.haptics); save(); });
  const calm = opts.calm ? opts.calm() : !!state.calm;
  row('picture', 'Reduce motion', calm ? 'On' : 'Off', calm, () => { state.calm = !calm; opts.setCalm && opts.setCalm(state.calm); save(); });
  row('picture', 'Lane cartoons', state.cartoons !== false ? 'On' : 'Off', state.cartoons !== false, () => { state.cartoons = state.cartoons === false; save(); opts.setCartoons && opts.setCartoons(state.cartoons); });
  if (opts.watchCartoon) row(null, 'Watch a lane cartoon', (opts.watchLabel ? opts.watchLabel() : '') + ' ▸', null, () => { sheet('menu', false); opts.watchCartoon(); });
  /* the ball's trip home stays one ball in thirty on the site: no row to put one on the next ball (#trip on the address still does) */
  if (opts.rideA) row(null, 'Ride the A from Rockaway', (state.rides ? state.rides + (state.rides === 1 ? ' ride' : ' rides') + (state.rideWins ? ' \u00b7 ' + state.rideWins + ' window seat' + (state.rideWins === 1 ? '' : 's') : '') : 'the way in') + ' \u25b8', null, () => { sheet('menu', false); opts.rideA(); });
  head('Playing');
  const nb = Math.max(1, Math.min(4, state.players || 1));
  const later = opts.bowling && opts.bowling() && !(opts.fresh && opts.fresh());          /* a game under way changes from the next one */
  row('controls', 'Bowlers (' + INPUT.passWord() + ')', nb === 1 ? 'Just me' : nb + (later ? ' · next game' : ''), null, () => { state.players = nb % 4 + 1; save(); opts.setPlayers && opts.setPlayers(state.players); });
  row('controls', 'Left-handed layout', COMFORT.lefty ? 'On' : 'Off', COMFORT.lefty, () => { COMFORT.lefty = !COMFORT.lefty; COMFORT.save(); COMFORT.apply(); });
  /* looking round is only the following camera's: the fixed angles turn by themselves (world/camera.js drops the look) */
  if (state.cams !== 'fixed') {
    row('controls', 'Look speed', COMFORT.speedName(), null, () => { COMFORT.nextSpeed(); COMFORT.save(); });
    row('controls', 'Invert look', COMFORT.inv ? 'On' : 'Off', COMFORT.inv, () => { COMFORT.inv = !COMFORT.inv; COMFORT.save(); });
  }
  row('picture', 'Performance readout', state.stats ? 'On' : 'Off', state.stats, () => { state.stats = !state.stats; $('stats').classList.toggle('on', state.stats); save(); });
  /* the pad's rows (spec 1.9): Buttons and Controller test once a pad has been seen in this browser or on a console; Big
     screen on a console or once a pad has been seen. A phone that has never seen a pad shows none of them */
  if (INPUT.seenPad || TV.console) {
    const PN = { xbox: 'Xbox', ps: 'PlayStation', nintendo: 'Nintendo' }, ORDER = ['auto', 'xbox', 'ps', 'nintendo'];
    const ch = (state.pad === 'xbox' || state.pad === 'ps' || state.pad === 'nintendo') ? state.pad : 'auto';
    row('controls', 'Buttons', ch === 'auto' ? 'Auto (' + PN[PADS.bfam() || PADS.auto] + ')' : PN[ch], null, () => { const nx = ORDER[(ORDER.indexOf(ch) + 1) % ORDER.length]; if (nx === 'auto') delete state.pad; else state.pad = nx; PADS.kind = PADS.fam(); save(); UI.btnLabels(); });
    if (opts.padCheck) row(null, 'Controller test', '\u25b8', null, () => { sheet('menu', false); opts.padCheck(); });
    row('controls', 'Big screen', TV.on ? 'On' : 'Off', TV.on, () => { state.big = !TV.on; state.bigV = 1; save(); TV.apply(); TV.fs(INPUT.mode !== 'pad'); });
  }
  head('Totals');
  row('you', 'Games bowled', String(state.games), null); row('you', 'Best game', String(state.best), null); row('you', 'Strikes · Brooklyns · Gutters', state.strikes + ' · ' + state.brooklyns + ' · ' + state.gutters, null);
  row('you', 'Realms restored on lane five', state.realms + ' of 4', null);
  if (state.daily) row('you', 'Daily lane · last card', '#' + state.daily.n + ' · ' + state.daily.score + (state.dailyBest ? ' · best ' + state.dailyBest : ''), null);
  row('you', 'Time in the alley', fmtTime(state.playT), null, null);
  return R;
}
/* ---------- the menu sheet: the settings, the totals, the way out ---------- */
export function buildMenu(opts) {
  const rows = $('menuRows'); rows.innerHTML = '';
  for (const r of settingsRows(opts)) {
    if (r.label === 'Time in the alley') continue;                          /* the sheet says it in its own line */
    const el = document.createElement('div');
    if (r.head) { el.className = 'row head'; el.textContent = r.head; rows.appendChild(el); continue; }
    el.className = 'row' + (r.on === true ? ' on' : r.on === false ? ' off' : '');
    /* a short value holds together (JUST / ME and 0 OF / 4 broke on a 320 phone); a longer one breaks only between its
       parts, each short part whole, a long one (a cartoon's title) free to wrap; the arrow stays with the word before it */
    const nb = (t) => t.length <= 16 ? '<span class="nb">' + t + '</span>' : t, val = String(r.val).replace(/ \u25b8$/, '\u00a0\u25b8');
    const v = val.length <= 16 ? nb(val) : val.split(' \u00b7 ').map(nb).join(' \u00b7 ');
    el.innerHTML = '<span>' + r.label + '</span><span class="v">' + v + '</span>';
    if (r.click) {
      el.addEventListener('click', () => { r.click(); AU.select(); buildMenu(opts); });
      /* a row is a button to a pad and the keyboard as well as a thumb: it takes the focus, and Enter presses it */
      el.tabIndex = 0; el.setAttribute('role', 'button');
      el.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.repeat) return; e.preventDefault(); const at = Array.prototype.indexOf.call(rows.children, el); el.click(); const n = rows.children[at]; if (n && n.tabIndex === 0) n.focus(); });      /* drawn again with its new value: the focus stays on it */
    } else el.classList.add('static');
    rows.appendChild(el);
  }
  $('menuLine').textContent = fmtTime(state.playT) + ' in the alley';
  $('menuHow').innerHTML = keysText();
  $('menuQuit').hidden = !(opts.bowling ? opts.bowling() : state.match);
  $('menuLanes').hidden = !!(opts.bowling && opts.bowling());
  $('menuFront').hidden = !!(opts.bowling && opts.bowling()) || !opts.frontDoor;      /* back out to the street and its signs */
  $('menuCoach').hidden = !(INPUT.mode === 'touch' && opts.bowling && opts.bowling());
  $('menuQuit').classList.toggle('ghost', !$('menuCoach').hidden);                   /* on a lane, the way out is not the first thing offered */
}
export function keysText() {
  const m = INPUT.mode;
  const look = state.cams !== 'fixed';          /* with the fixed cameras (the default) there is nothing to look with */
  if (m === 'pad') { const n = INPUT.names(); return '<b>Left stick</b> walks · ' + (look ? '<b>Right stick</b> looks · ' : '') + '<b>' + n.a + '</b> jumps · <b>' + n.b + '</b> acts · at the lane: <b>stick</b> moves your line a board at a time, <b>hold ' + n.a + '</b> while he runs up and let go when the bar says NOW, <b>triggers</b> hook, <b>' + n.b + '</b> is a focus throw when it lights up, <b>' + n.y + '</b> changes ball, <b>' + n.menu + '</b> is this menu.'; }
  if (m === 'keys') return '<b>WASD</b> walks · ' + (look ? '<b>drag</b> looks · ' : '') + '<b>Space</b> jumps · <b>E</b> acts · at the lane: <b>←→</b> move your line a board, <b>hold Space</b> while he runs up and let go when the bar says NOW, <b>A/D</b> while holding for hook, <b>E</b> before the throw spends a full focus meter.';
  /* on glass: the throw in three steps, then the rest in a line */
  return '<div class="steps"><div><i>1</i><b>Slide</b>sideways to aim at the pins</div><div><i>2</i><b>Pull down</b>and hold while he runs up</div><div><i>3</i><b>Flick up</b>when the bar says NOW</div></div>'
    + '<p>Flick up and off to one side to hook it that way. <b>B</b> lights up when a focus throw is ready. In the alley: left thumb walks' + (look ? ', right thumb looks' : '') + ', tap a prompt to use it.</p>';
}

/* ---------- the scoreboard strip ----------
   A mark that is new slams in (X and / harder than a number); a total that is new pops; the score chip counts up to
   its new value instead of jumping. The ghost row under it, when there is one, is your best game, frame by frame. */
const SB = { marks: [], tots: [], shown: 0, want: 0, raf: 0, game: null };
export function countScore(v, snap) {
  const el = $('nScore'); SB.want = v;
  if (snap || v < SB.shown || $('stage').classList.contains('calm')) { if (SB.raf) cancelAnimationFrame(SB.raf); SB.raf = 0; SB.shown = v; el.textContent = String(v); return; }      /* a new bowler's card snaps; a ball counts up */
  if (SB.raf) return;
  /* under the letterbox the HUD is cleared away (index.html: #stage.boxed), so a strike's count waits for it to come
     back: the score ticks up in view, after the STRIKE! and its replay, instead of finishing unseen */
  const step = () => { if ($('stage').classList.contains('boxed')) { SB.raf = requestAnimationFrame(step); return; } const d = SB.want - SB.shown; if (Math.abs(d) < 0.5) { SB.shown = SB.want; el.textContent = String(SB.want); SB.raf = 0; return; } SB.shown += Math.sign(d) * Math.max(1, Math.abs(d) * 0.18); el.textContent = String(Math.round(SB.shown)); SB.raf = requestAnimationFrame(step); };
  SB.raf = requestAnimationFrame(step);
}
export function drawScore(game, ghost) {
  const el = $('score'); if (!game) { el.classList.remove('on'); SB.game = null; return; }
  const quiet = SB.game !== game;                /* another card (the next bowler's, a resumed game): drawn as it is, nothing slams */
  if (quiet) { SB.game = game; SB.marks = []; SB.tots = []; }
  el.classList.add('on');
  const fr = game.frames, tot = game.totals();
  let html = '';
  for (let i = 0; i < 10; i++) {
    const marks = frameMarks(fr[i], i);
    const was = SB.marks[i] || [], tv = tot[i] != null ? tot[i] : '';
    /* strikes ember, spares mint (their own colour, always); a new one slams in, a new number pops */
    const cell = (m, j) => { const fresh = !quiet && m !== '' && was[j] !== m, cls = (m === 'X' ? 'x' : m === '/' ? 'sp' : '') + (fresh ? (m === 'X' || m === '/' ? ' slam' : ' pop') : ''); return '<span' + (cls ? ' class="' + cls.trim() + '"' : '') + '>' + m + '</span>'; };
    const g = ghost && ghost[i] != null ? '<div class="g">' + ghost[i] + '</div>' : '';
    html += '<div class="fr' + (i === 9 ? ' tenth' : '') + (i === game.frameIdx && !game.over ? ' cur' : '') + '"><div class="r">' + marks.map(cell).join('') + '</div><div class="t' + (!quiet && tv !== '' && SB.tots[i] !== tv ? ' pop' : '') + '">' + tv + '</div>' + g + '</div>';
    SB.marks[i] = marks.slice(); SB.tots[i] = tv;
  }
  el.innerHTML = html;
  el.classList.toggle('ghost', !!ghost);
}
