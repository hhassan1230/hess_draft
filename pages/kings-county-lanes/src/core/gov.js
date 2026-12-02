/* ---------- the frame governor, the wake lock, the background ----------
   The picture is sized to the phone: three seconds under 36 fps and it steps down (a coarser PIX, then no ink, then no
   motes); two windows at 55 or better and it tries a step back up; a step up that does not hold counts against it. A
   phone held to thirty by its own power saving is found out and left alone. The stage it settles on is saved, so the
   next evening starts there. (Place of Sands' governor, v33.) */
import { state, save } from './state.js';
import { PIX, setPix, setOutlines, OUTLINES } from './render.js';

export const GOV = {
  stage: 0, max: 4, pix: [1.7, 1.9, 2.2, 2.6, 2.6], win: 3, down: 36, up: 55,
  t: 0, n: 0, hold: 2, first: true, live: false, good: 0, fails: 0, lastUp: -99, wins: 0, since: 0, seen: [], capped: false, fps: 0, saved: 0, pinned: false,
  liveFn: null, onStage: null,
};
export function govApply(s) {
  const G = GOV; s = Math.max(0, Math.min(G.max, s | 0)); G.stage = s;
  if (G.pix[s] !== PIX) setPix(G.pix[s]);
  const ink = s < G.max && state.ink !== false; if (ink !== OUTLINES) setOutlines(ink);
  G.onStage && G.onStage(s);
}
export function govSave() { const G = GOV, c = G.capped ? 1 : 0; if (G.saved !== G.stage || (state.cap || 0) !== c) { G.saved = G.stage; state.gov = G.stage; state.cap = c; save(); } }
export function govBoot() {
  const s = state.gov;
  if (typeof s === 'number' && s > 0 && s <= GOV.max) { govApply(s); GOV.saved = s; GOV.fails = 1; }
  else if (state.cap === 1) GOV.capped = true;
}
export function govLabel() { const G = GOV; return G.pinned ? 'pinned' : 'stage ' + G.stage + ' of ' + G.max + (G.capped ? ', held to ' + (G.fps ? Math.round(G.fps) : 'its own rate') : (G.since >= 4 ? ', settled' : '')); }
export function govTick(real) {
  const G = GOV; if (G.pinned) return;
  const live = G.liveFn ? G.liveFn() : true;
  if (!live) { G.live = false; G.t = 0; G.n = 0; return; }
  if (!G.live) { G.live = true; G.hold = Math.max(G.hold, G.first ? 2 : 0.8); G.first = false; }
  if (real > 0.25) { G.t = 0; G.n = 0; G.hold = Math.max(G.hold, 0.5); return; }
  if (G.hold > 0) { G.hold -= real; return; }
  G.t += real; G.n++;
  if (G.t < G.win) return;
  const fps = G.n / G.t, was = G.stage; G.t = 0; G.n = 0; G.fps = fps; G.wins++; G.since++; G.seen[G.stage] = fps;
  if (G.capped) { if (fps < 22) { G.capped = false; G.seen.length = 0; govSave(); } else return; }
  if (fps < G.down) {
    G.good = 0;
    if (G.stage < G.max) { if (G.wins - G.lastUp <= 3) G.fails++; govApply(G.stage + ((fps < 24 && G.stage + 2 <= G.max) ? 2 : 1)); }
    else {
      let lo = 1e9, hi = 0, k = 0;
      for (let i = 0; i <= G.max; i++) if (G.seen[i]) { lo = Math.min(lo, G.seen[i]); hi = Math.max(hi, G.seen[i]); k++; }
      if (k >= 3 && lo >= 26 && hi <= 34) { G.capped = true; govApply(0); govSave(); }
    }
  } else if (fps >= G.up && G.stage > 0 && G.fails < 2) {
    if (++G.good >= (G.fails ? 4 : 2)) { G.good = 0; G.lastUp = G.wins; govApply(G.stage - 1); }
  } else G.good = 0;
  if (G.stage !== was) { G.hold = 1; G.since = 0; }
  else if (G.since === 4) govSave();
}

/* the screen stays awake while he plays */
export const WAKE = {
  lock: null,
  on() {
    if (this.lock || !state.started) return;
    try {
      if (!navigator.wakeLock || !navigator.wakeLock.request) return;
      navigator.wakeLock.request('screen').then((l) => { this.lock = l; l.addEventListener('release', () => { if (this.lock === l) this.lock = null; }); }, () => {});
    } catch (e) {}
  },
};

/* the frame readout (#stats on the address, or the menu row) */
let fpsAcc = 0, fpsN = 0, fpsShown = 0;
export function statsTick(real, extra) {
  if (!state.stats) return;
  fpsAcc += real; fpsN++;
  if (fpsAcc >= 0.5) { fpsShown = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; document.getElementById('stats').textContent = fpsShown + ' fps · PIX ' + PIX + ' · ' + govLabel() + (extra ? '\n' + extra() : ''); }
}
