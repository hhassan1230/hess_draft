/* ---------- the daily lane ----------
   Lane 1 gets today's oil: a pattern made from the date, the same for everybody all day (one of the four house
   patterns, a couple of feet longer or shorter, the oil a board over). The first game you finish there on your own
   is the day's card: its score, and a strip of squares you can paste anywhere. Nothing here is random. */
import { PATTERNS } from './oil.js';
import { state, save } from '../core/state.js';

const EPOCH = Date.UTC(2026, 9, 1);              /* daily #1 was the first of October 2026 */
const pad = (n) => (n < 10 ? '0' : '') + n;
export function dailyKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
export function dailyNum(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000) + 1; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function dailyPattern(d) {
  const key = dailyKey(d), h = hash('kings county ' + key);
  const kinds = ['house', 'sport', 'short', 'long'], base = PATTERNS[kinds[h % 4]];
  const ft = base.ft + ((h >>> 3) % 5) - 2, shift = ((h >>> 7) % 3) - 1;
  const out = Math.max(0.3, Math.min(0.9, base.out + (((h >>> 11) % 5) - 2) * 0.04));
  return { name: base.name, ft, core: [base.core[0] + shift, base.core[1] + shift], mid: base.mid, out, day: key };
}
export function dailyLabel(d) { const p = dailyPattern(d); return p.name.toLowerCase() + ', ' + p.ft + ' feet'; }
/* a day's key back to a date (local midnight); today for anything that is not a key */
export function dayDate(key) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(); }

/* today's card, if it is in */
export function dailyDone() { return state.daily && state.daily.key === dailyKey() ? state.daily : null; }
/* a finished solo game on the daily lane: the day's card if there is none yet (and the game was bowled today) */
export function dailyRecord(game, day) {
  if (dailyDone() || day !== dailyKey()) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = state.daily && state.daily.key === dailyKey(y) ? (state.daily.streak || 1) + 1 : 1;
  state.daily = { key: dailyKey(), n: dailyNum(), score: game.score(), frames: game.frames.map(f => f.slice()), streak, pattern: dailyLabel() };
  if (game.score() > (state.dailyBest || 0)) state.dailyBest = game.score();
  save();
  return state.daily;
}
/* the strip: a square a frame (orange a strike, honey a spare, white open), the score, the oil */
export function dailyCard(rec) {
  const sq = rec.frames.map((f) => (f[0] === 10 ? '🟧' : (f[0] || 0) + (f[1] || 0) === 10 ? '🟨' : '⬜')).join('');
  const cap = rec.pattern.charAt(0).toUpperCase() + rec.pattern.slice(1);
  return 'Kings County Lanes · Daily #' + rec.n + '\n' + cap + ' · ' + rec.score + '\n' + sq + (rec.streak > 1 ? '\n' + rec.streak + ' days in a row' : '') + pageLink();
}
/* where the game lives, for a card that leads back: only when the page is its own (in a preview's frame the address is
   the frame's, not one anyone could open) */
function pageLink() {
  try { if (window.top !== window) return ''; const u = location.origin + location.pathname.replace(/index\.html$/, ''); return /^https?:/.test(u) ? '\n' + u : ''; } catch (e) { return ''; }
}
