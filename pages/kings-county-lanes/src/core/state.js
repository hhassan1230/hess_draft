/* ---------- state + save ----------
   One JSON blob in localStorage, debounced on every change and flushed on pagehide. Comfort settings live in a second
   key so "Start over" leaves them alone (Place of Sands, v31). The match (frames, standing pins, the recap log) is
   saved after every ball, so a closed tab comes back to the same lane with the same pins racked. */
export const BUILD = 'v0.2.61';
export const SAVE_KEY = 'bkbowl.v1';
/* the evening's generation: a fresh evening (Start over in the same page) bumps it, and a timer from an older one does nothing */
export const EVENING = { gen: 0 };

export const state = {
  v: 1, started: false,
  sound: true, music: true, haptics: true, ink: true, wobble: true, cams: 'fixed', stats: false, big: null,      /* Big screen: null Auto (on for a console or a TV), true or false the player's (core/tv.js) */
  playT: 0, pos: null,
  games: 0, best: 0, strikes: 0, spares: 0, gutters: 0, brooklyns: 0, realms: 0,
  shoes: false, seen: {}, board: 0, calm: null, cartoons: true,
  ball: 'house', tickets: 0, bestTotals: null, chalDone: 0,
  players: 1, daily: null, dailyBest: 0,            /* bowlers for the next game (pass the phone); today's card on lane 1 */
  rides: 0, rideWins: 0,                            /* the A: doors beats played, window seats (a Perfect at the doors) */
  style: null,          /* { full, leave }: the flick bowler 1 last threw at a full rack and at a leave, so the line-up reads that ball */
  match: null,          /* { lane, mode, day, cur, players:[{game, focus, board, chal, style}], game (whoever is up), oil, log:[{f,b,p,type,word,sub,shot}] } */
  gov: 0, cap: 0,
};

export const COMFORT = {
  lefty: false, k: 1, inv: false, pads: false, KEY: 'bkbowl.comfort', SPEEDS: [['Slow', 0.65], ['Normal', 1], ['Quick', 1.5]],
  load() { try { const s = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (s && typeof s === 'object') { this.lefty = !!s.lefty; this.inv = !!s.inv; this.pads = !!s.pads; if (typeof s.k === 'number' && s.k > 0.3 && s.k < 3) this.k = s.k; } } catch (e) {} },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify({ lefty: this.lefty, k: this.k, inv: this.inv, pads: this.pads })); } catch (e) {} },
  speedName() { let best = this.SPEEDS[1]; for (const s of this.SPEEDS) if (Math.abs(s[1] - this.k) < Math.abs(best[1] - this.k)) best = s; return best[0]; },
  nextSpeed() { const name = this.speedName(); let i = this.SPEEDS.findIndex(s => s[0] === name); this.k = this.SPEEDS[(i + 1) % this.SPEEDS.length][1]; },
  pitch() { return this.k * (this.inv ? -1 : 1); },
  apply() { document.getElementById('stage').classList.toggle('lefty', this.lefty); },
};

let saveTimer = 0, RESETTING = false;

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return;
    const s = JSON.parse(raw); if (!s || typeof s !== 'object') return;
    for (const k of ['sound', 'music', 'haptics', 'ink', 'wobble', 'stats', 'shoes', 'calm', 'cartoons']) if (typeof s[k] === 'boolean') state[k] = s[k];
    for (const k of ['playT', 'games', 'best', 'strikes', 'spares', 'gutters', 'brooklyns', 'realms', 'gov', 'cap', 'board', 'tickets', 'chalDone', 'players', 'dailyBest', 'rides', 'rideWins']) if (typeof s[k] === 'number') state[k] = s[k];
    state.players = Math.max(1, Math.min(4, Math.round(state.players) || 1));
    if (s.daily && typeof s.daily === 'object' && typeof s.daily.key === 'string' && Array.isArray(s.daily.frames)) state.daily = s.daily;
    if (typeof s.ball === 'string') state.ball = s.ball;
    if (s.style && typeof s.style === 'object') state.style = { full: +s.style.full || 0, leave: +s.style.leave || 0 };
    if (Array.isArray(s.bestTotals) && s.bestTotals.length === 10) state.bestTotals = s.bestTotals;
    if (s.cams === 'fixed' || s.cams === 'follow') state.cams = s.cams;
    /* every save before v0.2.59 says big: false without anyone having chosen it: only the row's own choice (bigV) counts */
    if (s.bigV === 1 && typeof s.big === 'boolean') { state.big = s.big; state.bigV = 1; }
    if (s.pad === 'xbox' || s.pad === 'ps' || s.pad === 'nintendo') state.pad = s.pad;       /* the Buttons row; absent is Auto */
    if (s.seen && typeof s.seen === 'object') state.seen = s.seen;
    if (state.seen.opening && state.seen.hubHow == null) state.seen.hubHow = 1;        /* saves from before v0.2.10 have walked the room: no how-to */
    if (s.pos && typeof s.pos.x === 'number') state.pos = s.pos;
    if (s.match && typeof s.match === 'object' && s.match.game && Array.isArray(s.match.game.frames)) state.match = s.match;
  } catch (e) {}
}
export function save() {
  if (RESETTING) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 350);
}
export function saveNow() {
  clearTimeout(saveTimer);
  if (RESETTING) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}
/* The player's switches (spec 1.7): Start over keeps them; the hand layout is COMFORT's, kept already. The governor's
   measured tier (gov, cap) is the machine's, not the evening's, and is kept with them */
export const SWITCHES = ['sound', 'music', 'ink', 'wobble', 'cams', 'haptics', 'calm', 'cartoons', 'stats', 'pad', 'big'];
const KEEP = SWITCHES.concat(['bigV', 'gov', 'cap']);
const DEFAULTS = JSON.parse(JSON.stringify(state));                   /* a fresh visit's state, as this module starts it */
/* every other field of state to a fresh visit's, in place; a timer from the old evening does nothing after this */
export function freshEvening() {
  for (const k of Object.keys(state)) if (!KEEP.includes(k) && !(k in DEFAULTS)) delete state[k];
  for (const k of Object.keys(DEFAULTS)) if (!KEEP.includes(k)) state[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
  EVENING.gen++;
}
/* a timeout that belongs to this evening: it does nothing once a fresh one has begun */
export function later(fn, ms) { const g = EVENING.gen; return setTimeout(() => { if (g === EVENING.gen) fn(); }, ms); }
/* Start over: the save cleared as before, the switches kept, and (again, main.js eveningAgain) the evening back at the
   front door in the same page, so an Xbox pad stays with the game. Fallback, only if that throws: the switches saved
   and the page loaded again (the old way, which on an Xbox hands the pad back to Edge) */
export function startOver(again) {
  clearTimeout(saveTimer);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  if (typeof again === 'function') {
    try { again(); saveNow(); return; } catch (e) { try { console.error('Kings County Lanes: Start over in the same page failed; loading the page again', e); } catch (e1) {} }
  }
  const keep = {}; for (const k of KEEP) if (state[k] !== undefined) keep[k] = state[k];
  RESETTING = true;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(keep)); } catch (e) {}
  try { location.reload(); } catch (e) {}
  setTimeout(() => { try { location.replace(location.href); } catch (e2) {} }, 700);
}
export function fmtTime(s) {
  s = Math.max(0, Math.floor(s || 0));
  const m = Math.floor(s / 60), r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}
export function once(key) {           /* true the first time only, ever (hints, the opening) */
  if (state.seen[key]) return false;
  state.seen[key] = 1; save(); return true;
}
