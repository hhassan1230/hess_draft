/* ---------- state + save ----------
   One JSON blob in localStorage, debounced on every change and flushed on pagehide. Comfort settings live in a second
   key so "Start over" leaves them alone (Place of Sands, v31). The match (frames, standing pins, the recap log) is
   saved after every ball, so a closed tab comes back to the same lane with the same pins racked. */
export const BUILD = 'v0.2.50';
export const SAVE_KEY = 'bkbowl.v1';

export const state = {
  v: 1, started: false,
  sound: true, music: true, haptics: true, ink: true, wobble: true, cams: 'fixed', stats: false, big: false,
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
  lefty: false, k: 1, inv: false, KEY: 'bkbowl.comfort', SPEEDS: [['Slow', 0.65], ['Normal', 1], ['Quick', 1.5]],
  load() { try { const s = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (s && typeof s === 'object') { this.lefty = !!s.lefty; this.inv = !!s.inv; if (typeof s.k === 'number' && s.k > 0.3 && s.k < 3) this.k = s.k; } } catch (e) {} },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify({ lefty: this.lefty, k: this.k, inv: this.inv })); } catch (e) {} },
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
    for (const k of ['sound', 'music', 'haptics', 'ink', 'wobble', 'stats', 'big', 'shoes', 'calm', 'cartoons']) if (typeof s[k] === 'boolean') state[k] = s[k];
    for (const k of ['playT', 'games', 'best', 'strikes', 'spares', 'gutters', 'brooklyns', 'realms', 'gov', 'cap', 'board', 'tickets', 'chalDone', 'players', 'dailyBest', 'rides', 'rideWins']) if (typeof s[k] === 'number') state[k] = s[k];
    state.players = Math.max(1, Math.min(4, Math.round(state.players) || 1));
    if (s.daily && typeof s.daily === 'object' && typeof s.daily.key === 'string' && Array.isArray(s.daily.frames)) state.daily = s.daily;
    if (typeof s.ball === 'string') state.ball = s.ball;
    if (s.style && typeof s.style === 'object') state.style = { full: +s.style.full || 0, leave: +s.style.leave || 0 };
    if (Array.isArray(s.bestTotals) && s.bestTotals.length === 10) state.bestTotals = s.bestTotals;
    if (s.cams === 'fixed' || s.cams === 'follow') state.cams = s.cams;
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
export function startOver() {
  RESETTING = true; clearTimeout(saveTimer);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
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
