/* ---------- the pin theater ----------
   Every outcome gets a reaction. The pins that stand have faces and opinions; the bowler has a body that slumps,
   shrugs, or throws its arms up; the room has words, flashes, confetti and a horn. A reaction is a little timeline of
   cues; the per-frame tick animates the leans and bobs it asks for. Nothing here touches the physics bodies: it is
   all drawn on top, and cleared before the sweep. */
import { PHYS, setEyes } from './physics.js';
import { FX } from '../core/fx.js';
import { AU } from '../core/audio.js';
import { LANE, portalFlare } from '../world/hub.js';

export const THEATER = { on: false, t: 0, cues: [], anims: [], done: null, pose: null, poseFn: null };

function cue(t, fn) { THEATER.cues.push({ t, fn, did: false }); }
function anim(pin, prop, from, to, dur, delay, ease) { THEATER.anims.push({ pin, prop, from, to, dur, delay: delay || 0, ease: ease || 'inout', t: 0 }); }
const standing = () => PHYS.pins.filter(p => p.standing && p.group.visible);
const fallen = () => PHYS.pins.filter(p => !p.standing && p.group.visible);
const rnd = (a, b) => a + Math.random() * (b - a);

export function theaterPlay(o, ctx, done) {
  THEATER.on = true; THEATER.t = 0; THEATER.cues.length = 0; THEATER.anims.length = 0; THEATER.done = done; THEATER.poseFn = ctx.pose;
  const X = PHYS.laneX, up = standing(), down = fallen(), B = !!ctx.variant;      /* two choreographies an outcome, turn and turn about */
  const word = (t, txt, opts) => cue(t, () => FX.word(txt, opts));
  const pose = (t, name) => cue(t, () => ctx.pose(name));
  let len = 2.4;

  if (o.type === 'strike') {
    const big = o.tags.includes('turkey') || o.tags.includes('fourbagger') || o.tags.includes('streak'), bk = o.tags.includes('brooklyn'), msg = o.tags.includes('messenger');
    cue(0, () => { FX.flash(bk ? '#FF6A3D' : '#FFF1D0', 0.5, 420); FX.shake(0.5); FX.punch(5); FX.buzz(40); FX.letterbox(true); AU.strike(); AU.crowd(1, 1); ctx.signFlash && ctx.signFlash(1); });
    word(0.15, o.word, { sub: o.sub || (bk ? '' : 'all ten'), cls: o.cls, hold: big ? 2.4 : 1.7 });
    if (B && !big) { pose(0.1, 'fistpump'); pose(1.1, 'nod'); cue(0.4, () => { FX.confetti(X - 0.9, 1.6, -1.5, 18); FX.confetti(X + 0.9, 1.6, -1.5, 18); }); cue(0.9, () => ctx.signFlash && ctx.signFlash(0.8)); }     /* the pump, and the room throws its own confetti */
    else pose(0.1, 'celebrate');
    cue(0.5, () => { FX.confetti(X, 1.2, LANE.len - 0.5, B && !big ? 20 : 36); if (ctx.portal) portalFlare(1.2); });
    if (big) { cue(0.9, () => { FX.confetti(X - 1, 2.2, -2, 40); FX.confetti(X + 1, 2.2, -2, 40); AU.fanfare(); }); pose(1.2, 'dance'); len = 3.6; }
    else len = 2.6;
    /* the instant replay, from the side of the deck, for the strikes worth seeing twice */
    if (ctx.replay && (bk || msg || big || o.tags.includes('focus') || o.tags.includes('firststrike'))) {
      const at = big ? 2.0 : 1.35;
      cue(at, () => ctx.replay(o));
      len = Math.max(len, at + 3.0);
    }
    cue(len - 0.3, () => { FX.letterbox(false); AU.crowd(0.15, 1); });
  }
  else if (o.type === 'spare') {
    const made = o.tags.includes('splitmade');
    cue(0, () => { FX.flash('#FFF1D0', 0.3, 300); FX.shake(0.3); FX.punch(3); FX.buzz(24); AU.spare(); AU.crowd(made ? 1 : 0.6, 1); });
    word(0.12, o.word, { sub: o.sub, cls: o.cls, hold: made ? 2.2 : 1.4 });
    if (made) pose(0.1, 'celebrate'); else if (B) { pose(0.1, 'nod'); pose(0.7, 'fistpump'); } else pose(0.1, 'fistpump');       /* B: a nod first, then the pump, a beat late */
    if (made) { cue(0.5, () => { FX.confetti(X, 1.2, LANE.len - 0.5, 30); AU.fanfare(); }); len = 3.2; } else len = 2.2;
    cue(len - 0.3, () => AU.crowd(0.15, 1));
  }
  else if (o.type === 'gutter' && B && up.length) {
    /* the other way round: the pins flinch away from the gutter as the ball goes by, one shuts its eyes, then peeks; the bowler hides his face */
    const side = PHYS.ball.position.x - X > 0 ? 1 : -1;
    cue(0, () => { AU.sad(); FX.buzz(10); });
    for (const p of up) { p.vis.leanAx = Math.PI / 2; anim(p, 'lean', 0, side * 0.2, 0.18, rnd(0.05, 0.25)); anim(p, 'lean', side * 0.2, side * 0.08, 0.5, 0.5); anim(p, 'lean', side * 0.08, 0, 0.4, 2.1); }
    const peeker = up[Math.floor(Math.random() * up.length)];
    if (peeker) { cue(0.1, () => setEyes(peeker, 'shut')); cue(1.3, () => setEyes(peeker, 'wide')); anim(peeker, 'bob', 0, 0.04, 0.2, 1.3, 'bounce'); anim(peeker, 'spin', 0, -side * 0.5, 0.3, 1.4); anim(peeker, 'spin', -side * 0.5, 0, 0.4, 2.0); }
    word(0.3, o.word, { cls: 'sad', hold: 2.0, sub: o.sub });
    pose(0.2, 'facepalm');
    len = 3.0;
  }
  else if (o.type === 'gutter') {
    /* the pins look over at the gutter, lean, one of them has a little laugh; the bowler slumps */
    const side = PHYS.ball.position.x - X > 0 ? 1 : -1;
    cue(0, () => { AU.sad(); FX.buzz(10); });
    for (const p of up) { anim(p, 'spin', 0, -side * 0.9, 0.5, rnd(0.05, 0.3)); p.vis.leanAx = Math.PI / 2; anim(p, 'lean', 0, -side * 0.22, 0.6, rnd(0.3, 0.5)); anim(p, 'lean', -side * 0.22, 0, 0.5, 1.9); anim(p, 'spin', -side * 0.9, 0, 0.5, 2.0); }
    const laugher = up[Math.floor(Math.random() * up.length)];
    if (laugher) { for (let i = 0; i < 5; i++) anim(laugher, 'bob', 0, 0.05, 0.14, 0.9 + i * 0.28, 'bounce'); cue(0.9, () => setEyes(laugher, 'happy')); }
    word(0.3, o.word, { cls: 'sad', hold: 2.0, sub: o.sub });
    pose(0.2, 'slump');
    cue(1.5, () => { if (up.length > 2) { const w = up[(up.indexOf(laugher) + 1) % up.length]; setEyes(w, 'wide'); } });
    len = 3.0;
  }
  else if (o.type === 'split') {
    /* the survivors look at each other, go wide-eyed and shiver; a word names the leave */
    cue(0, () => { AU.shrug(); FX.buzz(12); });
    for (const p of up) { const other = up.find(q => q !== p) || p; const dir = Math.sign(other.body.position.x - p.body.position.x) || 1; anim(p, 'spin', 0, dir * 0.8, 0.35, rnd(0.2, 0.4)); cue(0.6, () => setEyes(p, 'wide')); anim(p, 'shiver', 0, 0.035, 0.1, 0.7); anim(p, 'shiver', 0.035, 0, 0.3, 1.9); anim(p, 'spin', dir * 0.8, 0, 0.4, 2.0); }
    word(0.35, o.word, { cls: 'sad', sub: o.sub, hold: 2.0 });
    pose(0.3, 'facepalm');
    len = 3.0;
  }
  else if (o.type === 'miss' || o.type === 'few') {
    cue(0, () => { AU.shrug(); });
    for (const p of up) { anim(p, 'bob', 0, 0.03, 0.18, rnd(0.2, 0.9), 'bounce'); }
    const waver = up[0]; if (waver) cue(0.6, () => setEyes(waver, 'happy'));
    word(0.3, o.word, { cls: 'sad', sub: o.sub, hold: 1.5 });
    pose(0.3, 'shrug');
    len = 2.3;
  }
  else if (o.type === 'nine' && o.tags.includes('ringing')) {
    /* the corner pin wobbles a beat too long, the room groans, then it steadies and looks pleased with itself */
    const one = up[0];
    cue(0, () => { FX.buzz(8); });
    if (one) {
      one.vis.leanAx = Math.PI / 2;
      for (let i = 0; i < 6; i++) { const a = 0.2 * (1 - i / 6); anim(one, 'lean', i % 2 ? -a : a, i % 2 ? a : -a, 0.16, 0.1 + i * 0.16); }
      anim(one, 'lean', 0.03, 0, 0.2, 1.06);
      cue(0.45, () => AU.groan()); cue(1.2, () => setEyes(one, 'happy')); anim(one, 'bob', 0, 0.04, 0.18, 1.3, 'bounce');
    }
    word(0.3, o.word, { cls: 'sad', sub: o.sub, hold: 1.8 });
    pose(0.3, 'facepalm');
    len = 2.6;
  }
  else if (o.type === 'nine') {
    const one = up[0];
    cue(0, () => { AU.pop(); FX.buzz(8); });
    if (one) { cue(0.3, () => setEyes(one, 'happy')); for (let i = 0; i < 4; i++) anim(one, 'bob', 0, 0.06, 0.16, 0.5 + i * 0.3, 'bounce'); anim(one, 'spin', 0, 0.6, 0.5, 0.6); anim(one, 'spin', 0.6, -0.6, 0.6, 1.1); anim(one, 'spin', -0.6, 0, 0.4, 1.7); }
    word(0.25, o.word, { sub: o.sub, hold: 1.6 });
    pose(0.2, 'shrug');
    len = 2.4;
  }
  else {
    /* open: the survivors wobble with relief */
    cue(0, () => AU.pop());
    for (const p of up) { anim(p, 'lean', 0, 0.08, 0.2, rnd(0.1, 0.5), 'bounce'); p.vis.leanAx = rnd(0, 6.28); }
    word(0.25, o.word, { sub: o.sub, hold: 1.3 });
    pose(0.2, up.length >= 5 ? 'shrug' : 'nod');
    len = 2.0;
  }
  cue(0.02, () => { for (const p of down) setEyes(p, 'shut'); });
  THEATER.len = len;
  return len;
}
export function theaterTick(dt, raw) {
  if (!THEATER.on) return;
  THEATER.t += raw;
  for (const c of THEATER.cues) if (!c.did && THEATER.t >= c.t) { c.did = true; try { c.fn(); } catch (e) { console.error(e); } }
  for (const a of THEATER.anims) {
    if (THEATER.t < a.delay) continue;
    const k = Math.min(1, (THEATER.t - a.delay) / a.dur);
    let e = k;
    if (a.ease === 'bounce') e = Math.sin(k * Math.PI); else if (a.ease === 'inout') e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    a.pin.vis[a.prop] = a.from + (a.to - a.from) * e;
  }
  if (THEATER.t >= THEATER.len) { theaterStop(); }
}
export function theaterStop() {
  if (!THEATER.on) return;
  THEATER.on = false;
  for (const p of PHYS.pins) { p.vis.lean = p.vis.bob = p.vis.shiver = p.vis.spin = 0; if (p.standing) setEyes(p, 'calm'); }
  FX.letterbox(false);
  const d = THEATER.done; THEATER.done = null; d && d();
}
