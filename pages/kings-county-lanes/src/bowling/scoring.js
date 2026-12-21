/* ---------- ten-pin scoring ----------
   frames: ten lists of rolls (pins down per ball). Strikes and spares borrow from the balls that follow; the tenth
   frame gets its bonus balls. totals() gives the running score per frame, null where it cannot be known yet. */
const FRESH = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const pinsOk = (a) => Array.isArray(a) && a.length === 10 && a.every(v => v === 0 || v === 1);
export class Game {
  constructor() { this.frames = [[]]; this.frameIdx = 0; this.ball = 0; this.standing = FRESH.slice(); this.over = false; }
  /* a game back from the save; a save that is not one (an older build's, a hand-edited one) comes back as a fresh game */
  static from(j) {
    const g = new Game(); if (!j || !Array.isArray(j.frames) || !j.frames.length) return g;
    const frames = j.frames.slice(0, 10).map(f => (Array.isArray(f) ? f.map(Number).filter(n => n >= 0 && n <= 10) : [])); if (!frames.length) return g;
    g.frames = frames; g.frameIdx = Math.max(0, Math.min(frames.length - 1, j.frameIdx | 0)); g.ball = Math.max(0, Math.min(2, j.ball | 0));
    if (!pinsOk(j.standing) && (j.ball | 0) > 0) return new Game();                 /* a second ball with no deck to throw it at: start again */
    g.standing = pinsOk(j.standing) ? j.standing.slice() : FRESH.slice(); g.over = !!j.over;
    /* the cartoons this bowler's game has had (cartoons/player.js: the kinds seen and the ordinary ones dealt, for the
       cap); a save from before v0.2.60 has none and counts from zero */
    const t = j.toons; if (t && Array.isArray(t.kinds)) g.toons = { n: Math.max(0, Math.min(99, t.n | 0)), kinds: t.kinds.filter(k => typeof k === 'string').slice(0, 20) };
    return g;
  }
  toJSON() { return { frames: this.frames, frameIdx: this.frameIdx, ball: this.ball, standing: this.standing, over: this.over, toons: this.toons || undefined }; }
  rolls() { return [].concat(...this.frames); }
  /* record a ball: pins down this ball, and the new standing mask */
  roll(down, standing) {
    if (this.over) return;
    const f = this.frames[this.frameIdx]; f.push(down); this.standing = standing.slice();
    const tenth = this.frameIdx === 9;
    if (!tenth) {
      if (down === 10 || f.length === 2) this.nextFrame();
      else this.ball = 1;
    } else {
      const fresh = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
      if (f.length === 3) this.over = true;
      else if (f.length === 2) {
        if (f[0] === 10) { if (f[1] === 10) this.standing = fresh; }         /* X X _ : a fresh deck for the third; X n _ : the rest stay */
        else if (f[0] + f[1] === 10) this.standing = fresh;                   /* a spare earns the third ball */
        else this.over = true;
      } else if (f[0] === 10) this.standing = fresh;
      this.ball = f.length;
    }
  }
  nextFrame() { this.frameIdx++; this.ball = 0; this.standing = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; if (this.frameIdx > 9) { this.frameIdx = 9; this.over = true; } else this.frames[this.frameIdx] = []; }
  /* does this ball need a fresh rack? (the tenth frame after a strike or spare) */
  freshRack() { return this.standing.every(x => x === 1); }
  totals() {
    const r = this.rolls(), out = [], fr = this.frames; let i = 0, total = 0;
    for (let f = 0; f < 10; f++) {
      const rolls = fr[f]; if (!rolls || !rolls.length) { out.push(null); continue; }
      if (f < 9) {
        if (rolls[0] === 10) { if (r[i + 1] != null && r[i + 2] != null) { total += 10 + r[i + 1] + r[i + 2]; out.push(total); } else out.push(null); i += 1; }
        else if (rolls.length === 2 && rolls[0] + rolls[1] === 10) { if (r[i + 2] != null) { total += 10 + r[i + 2]; out.push(total); } else out.push(null); i += 2; }
        else if (rolls.length === 2) { total += rolls[0] + rolls[1]; out.push(total); i += 2; }
        else { out.push(null); i += 1; }
      } else {
        const done = this.over || (rolls.length === 3) || (rolls.length === 2 && rolls[0] !== 10 && rolls[0] + rolls[1] < 10);
        if (done) { total += rolls.reduce((a, b) => a + b, 0); out.push(total); } else out.push(null);
      }
    }
    return out;
  }
  score() { const t = this.totals(); let s = 0; for (const v of t) if (v != null) s = v; return s; }
  /* a partial score for the HUD while a frame is open: everything knowable plus the open frame's pins */
  liveScore() {
    const r = this.rolls(), fr = this.frames; let i = 0, s = 0;
    for (let f = 0; f < 10; f++) {
      const rolls = fr[f]; if (!rolls || !rolls.length) break;
      if (f < 9 && rolls[0] === 10) { s += 10 + (r[i + 1] || 0) + (r[i + 2] || 0); i += 1; }
      else if (f < 9 && rolls.length === 2 && rolls[0] + rolls[1] === 10) { s += 10 + (r[i + 2] || 0); i += 2; }
      else { s += rolls.reduce((a, b) => a + b, 0); i += rolls.length; }
    }
    return s;
  }
  /* strikes in a row, up to the last ball bowled. The frame about to be bowled has no balls in it yet and is stepped
     over, not counted as the end of the run: before a frame's first ball (classify, for TURKEY! and the rest) and
     after a strike (the next frame is already open; the challenge) the run is the frames behind it */
  strikesInARow() {
    let n = 0;
    for (let f = this.frameIdx; f >= 0; f--) {
      const rolls = this.frames[f]; if (!rolls) break;
      if (f === 9) { for (let j = rolls.length - 1; j >= 0; j--) { if (rolls[j] === 10 && freshFor(rolls, 9, j)) n++; else return n; } continue; }      /* a ten at a full rack: 0 / is a spare */
      if (!rolls.length && f === this.frameIdx) continue;
      if (rolls[0] === 10) n++; else break;
    }
    return n;
  }
  /* strikes bowled: a ten on a fresh rack. (A ten as a second ball, after a first ball that took nothing, is a spare) */
  strikes() {
    let n = 0;
    for (let f = 0; f < 10; f++) { const r = this.frames[f] || []; for (let j = 0; j < r.length; j++) if (r[j] === 10 && freshFor(r, f, j)) n++; }
    return n;
  }
}
/* was ball j of frame f thrown at a full rack? */
function freshFor(r, f, j) {
  if (j === 0) return true;
  if (f < 9) return false;
  if (j === 1) return r[0] === 10;
  return (r[0] === 10 && r[1] === 10) || (r[0] !== 10 && r[0] + r[1] === 10);
}
/* the marks on a frame's card: X for a strike, / for a spare, – for nothing, else the count; '' where no ball has been
   thrown. The tenth frame keeps its own rules: a ball after a spare, or after two strikes, is on a fresh rack */
export function frameMarks(r, f) {
  r = r || []; const out = [];
  for (let j = 0; j < r.length; j++) {
    const v = r[j];
    if (v === 10 && freshFor(r, f, j)) out.push('X');
    else if (j > 0 && !freshFor(r, f, j) && r[j - 1] + v === 10) out.push('/');
    else out.push(v === 0 ? '–' : String(v));
  }
  while (out.length < (f === 9 ? 3 : 2)) out.push('');
  return out;
}
