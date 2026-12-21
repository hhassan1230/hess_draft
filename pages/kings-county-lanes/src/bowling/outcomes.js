/* ---------- what just happened ----------
   From the deck before and after, which ball of the frame it was, where the ball crossed the headpin and whether it
   visited the gutter: a type, its tags, the word that pops and a line the alley says about it. */
import { SPLIT_NAMES, lineFor } from '../world/lore.js';

/* the lattice: lines of pins along the three directions of the triangle (1-based numbers) */
const LINES3 = [[7, 8, 9, 10], [4, 5, 6], [2, 3], [7, 4, 2, 1], [8, 5, 3], [9, 6], [10, 6, 3, 1], [9, 5, 2], [8, 4]];
const AHEAD = { '2,3': 1, '4,5': 2, '5,6': 3, '7,8': 4, '8,9': 5, '9,10': 6 };

export function isSplit(standing) {
  if (standing[0]) return false;                                   /* the headpin must be down */
  const up = []; for (let i = 0; i < 10; i++) if (standing[i]) up.push(i + 1);
  if (up.length < 2) return false;
  const S = new Set(up);
  for (const line of LINES3) {
    for (let a = 0; a < line.length; a++) for (let b = a + 2; b < line.length; b++) {
      if (S.has(line[a]) && S.has(line[b])) { for (let m = a + 1; m < b; m++) if (!S.has(line[m])) return true; }
    }
  }
  for (const k in AHEAD) { const [a, b] = k.split(',').map(Number); if (S.has(a) && S.has(b) && !S.has(AHEAD[k])) return true; }
  return false;
}
export function leaveName(standing) {
  const up = []; for (let i = 0; i < 10; i++) if (standing[i]) up.push(i + 1);
  const key = up.join('-'); return SPLIT_NAMES[key] || null;
}
/* the pins on each side of the deck, for a pin that crosses it: the 10's messenger comes from the left side, the 7's
   from the right (indices: pin number - 1) */
const LEFT_SIDE = [0, 1, 3, 4, 6, 7], RIGHT_SIDE = [0, 2, 4, 5, 8, 9];
/* ball: 0 first, 1 second (or the tenth frame's extra balls); game for the streak; headX where the ball crossed the
   headpin; story (optional) what the deck saw: the last pin to go over, when, and what hit it; more (optional)
   { trial: a ball of lane five's trials } */
function read(before, after, ballIdx, gutter, headX, game, story, more) {
  const bCount = before.filter(x => x).length, aCount = after.filter(x => x).length, down = bCount - aCount;
  const fresh = bCount === 10, o = { down, type: 'open', tags: [], word: '', sub: '', cls: '', line: '' };
  const left = aCount;
  /* what a line may be asked about this ball (lore.js LINES). The frame is over with another to come: a second ball in
     frames 1 to 9 of a game (a trial on lane five counts balls, and the probes have no game) */
  const c = { up: after.map((v, i) => (v ? i + 1 : 0)).filter(Boolean), down, corner: 0, by: 0,
    nextFrame: !!game && !(more && more.trial) && !fresh && ballIdx === 1 && game.frameIdx < 9 };
  const say = (kind) => lineFor(kind, c);
  if (fresh && down === 10) {
    o.type = 'strike'; o.word = 'STRIKE!'; o.cls = ''; o.line = say('strike');
    const streak = game ? game.strikesInARow() + 1 : 1;
    if (headX > 0.02) { o.tags.push('brooklyn'); o.word = 'BROOKLYN!'; o.cls = 'ember'; o.sub = 'strike · the wrong side of the headpin'; o.line = say('brooklyn'); }
    /* the messenger: the last pin down is a corner, late, knocked over by a pin that came across the deck */
    const L = story && story.last;
    if (L && !L.ballHit && L.by != null && L.t > 0.45 && ((L.pin === 9 && LEFT_SIDE.includes(L.by)) || (L.pin === 6 && RIGHT_SIDE.includes(L.by)))) {
      o.tags.push('messenger'); o.messenger = L.by; o.corner = L.pin + 1; c.by = L.by + 1; o.word = 'MESSENGER!'; o.cls = 'mint'; o.sub = 'the ' + (L.by + 1) + ' went across for the ' + (L.pin + 1); o.line = say('messenger');
    }
    if (streak === 3) { o.tags.push('turkey'); o.word = 'TURKEY!'; o.cls = 'ember'; o.sub = 'three in a row'; o.line = say('turkey'); }
    else if (streak === 4) { o.tags.push('fourbagger'); o.word = 'FOUR!'; o.cls = 'ember'; o.sub = 'four in a row · hambone'; }
    else if (streak >= 5) { o.tags.push('streak'); o.word = streak + ' IN A ROW!'; o.cls = 'mint'; o.sub = 'the room is standing'; }
    else if (streak === 2) o.tags.push('double');
    /* twelve in one game is a 300 */
    if (streak === 12) { o.tags.push('perfect'); o.word = '300!'; o.cls = 'mint'; o.sub = 'a perfect game · twelve in a row'; }
    o.streak = streak;
    return o;
  }
  if (!fresh && left === 0) {
    o.type = 'spare'; o.word = 'SPARE!'; o.line = say('spare'); o.left = before.map((v, i) => v ? i + 1 : 0).filter(Boolean);
    if (isSplit(before)) { o.tags.push('splitmade'); o.left = before.map((v, i) => v ? i + 1 : 0).filter(Boolean); o.word = 'SPLIT MADE!'; o.cls = 'mint'; o.sub = (leaveName(before) || 'the split') + ' · picked up'; o.line = say('splitmade'); }
    return o;
  }
  if (gutter && down === 0) { o.type = 'gutter'; o.word = 'GUTTER…'; o.cls = 'sad'; o.line = say('gutter'); return o; }
  if (down === 0) { o.type = 'miss'; o.word = 'NOTHING.'; o.cls = 'sad'; o.line = say('miss'); o.left = after.map((v, i) => v ? i + 1 : 0).filter(Boolean); return o; }
  if (fresh && isSplit(after)) { o.type = 'split'; o.left = after.map((v, i) => v ? i + 1 : 0).filter(Boolean); o.word = 'SPLIT!'; o.cls = 'sad'; const nm = leaveName(after); o.sub = nm ? nm : (after.map((v, i) => v ? i + 1 : 0).filter(Boolean).join('-')); o.line = say('split'); return o; }
  if (fresh && down === 9) {
    o.type = 'nine'; o.word = 'NINE.'; o.sub = 'one left, smiling'; o.line = say('nine'); o.left = after.map((v, i) => v ? i + 1 : 0).filter(Boolean);
    /* a pocket hit that leaves a corner: the ringing 10 (or 7), the pin that wobbled and stayed */
    const corner = after[9] ? 10 : after[6] ? 7 : 0;
    if (corner && Math.abs(headX) > 0.02 && Math.abs(headX) < 0.13) { o.tags.push('ringing'); o.corner = corner; c.corner = corner; o.word = 'RINGING ' + corner + '.'; o.cls = 'sad'; o.sub = 'it wobbled. it stayed.'; o.line = say('ringing'); }
    return o;
  }
  if (down <= 2 && fresh) {
    o.type = 'few'; o.word = down === 1 ? 'ONE?' : 'TWO.'; o.cls = 'sad'; o.line = say('few');
    o.left = after.map((v, i) => v ? i + 1 : 0).filter(Boolean); o.fell = after.map((v, i) => v ? 0 : i + 1).filter(Boolean);
    return o;
  }
  o.type = 'open'; o.word = down + ' DOWN'; o.sub = left + ' standing'; o.line = say('open');
  /* for Roll Call: who is up, and who is in the pit (both balls' worth) */
  o.left = after.map((v, i) => v ? i + 1 : 0).filter(Boolean); o.fell = after.map((v, i) => v ? 0 : i + 1).filter(Boolean);
  return o;
}
/* the word's small line, and the line the alley says under it half a second later: when the line already says what
   the small line says (RINGING 10. "it wobbled. it stayed." over "It wobbled. It thought about it. It stayed."; NINE.,
   a Brooklyn, a turkey), it was said twice at once, so the small line stands down. Three in four of its words in the
   line, the little ones aside */
const LITTLE = new Set(['the', 'a', 'an', 'of', 'it', 'is', 'in', 'for', 'and', 'to', 'on', 'at', 'by']);
const words = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !LITTLE.has(w));
export function echoes(sub, line) { const a = words(sub), b = new Set(words(line)); return a.length > 0 && a.filter((w) => b.has(w)).length >= 0.75 * a.length; }
export function classify(...args) { const o = read(...args); if (echoes(o.sub, o.line)) o.sub = ''; return o; }
