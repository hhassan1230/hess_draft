/* ---------- the probe (friends by link, plan 1) ----------
   #probe on the address: 96 recorded throws through the sim with nothing drawn, every house ball, its trick spent on
   every fourth, full racks and leaves, fresh oil and a lane worn down; each throw's print (the deck and the lane's oil
   to the last bit) against the reference recorded in desktop Chrome (probe-ref.js). A phone that prints the same throws
   every ball the same as desktop Chrome does, so a friend's phone can throw it again. Loaded only on #probe. */
import { EXACT, fpStart, fpAdd, hex8 } from './exact.js';
import { PHYS, PHYSICS_VERSION, setLane, rack, settlePins, throwBall, physSteps, physPrint, readPins, stopBall, simTrack } from './physics.js';
import { oilLane, wear, oilPrint } from './oil.js';
import { MATCH } from './match.js';
import { AU } from '../core/audio.js';
import { LANES } from '../world/hub.js';
import { BUILD } from '../core/state.js';

export const PROBE_STEPS = 480;
const LANE_I = 2, WORN_AT = 48, WEAR_BALLS = 12;
const MUTE = ['pinHit', 'pinThud', 'crash', 'gutter', 'ballDown', 'pit', 'cushion'];
const ref0 = async () => (await import('./probe-ref.js')).PROBE_REF;

/* the run: ref is the reference (its throws and its wear ball); the tool passes its own before there is one */
export async function runProbe({ exact = true, onThrow, ref } = {}) {
  if (MATCH.on) throw new Error('on a lane');
  ref = ref || await ref0();
  const was = EXACT.on, sounds = {};
  for (const k of MUTE) if (typeof AU[k] === 'function') { sounds[k] = AU[k]; AU[k] = () => {}; }
  const t0 = performance.now(), prints = [], masks = [];
  EXACT.on = exact;
  try {
    setLane(LANES[LANE_I].x, LANE_I);
    for (let i = 0; i < ref.throws.length; i++) {
      if (i === 0) oilLane(LANE_I, 'house');
      if (i === WORN_AT) {
        /* a lane worn down: fresh oil, then the wear ball's roll alone, twelve times (no pins: friends by link rebuilds a
           game's oil this way, so the phones check it here) */
        oilLane(LANE_I, 'house');
        for (let k = 0; k < WEAR_BALLS; k++) { simTrack(ref.wear, LANE_I); wear(LANE_I, 1); }
      }
      const t = ref.throws[i];
      rack(t.mask); settlePins();
      throwBall(Object.assign({}, t));
      physSteps(PROBE_STEPS);
      prints.push(fpAdd(physPrint(), oilPrint(LANE_I)) >>> 0);
      masks.push(readPins().join(''));
      wear(LANE_I, 1);
      if (onThrow) onThrow(i);
      await new Promise((r) => setTimeout(r, 0));
      if (MATCH.on) throw new Error('on a lane');      /* a lane started while it threw: the run is spoiled, and says so (no print) */
    }
  } finally {
    EXACT.on = was;
    Object.assign(AU, sounds);
    /* the physics as a fresh page has it: the ball stopped, no trick (the bumpers down, the deck's friction back), no pins
       standing or drawn. Not if a lane took over while it threw: the ball, the pins and the events are the game's then */
    if (!MATCH.on) { stopBall(); rack([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); for (const p of PHYS.pins) p.group.visible = false; PHYS.events.length = 0; }
  }
  let h = fpStart(); for (const p of prints) h = fpAdd(h, p);
  return { version: PHYSICS_VERSION, print: hex8(h), prints: prints.map(hex8), masks, ms: Math.round(performance.now() - t0), exact };
}

/* which throws differ from the reference, numbered from 1 */
export function differs(prints, refPrints) { const d = []; for (let i = 0; i < refPrints.length; i++) if (prints[i] !== refPrints[i]) d.push(i + 1); return d; }
const listed = (d) => d.slice(0, 12).join(', ') + (d.length > 12 ? ' and ' + (d.length - 12) + ' more' : '');

/* the sheet, in the game's own look */
export function probeSheet() {
  const stage = document.getElementById('stage') || document.body;
  let el = document.getElementById('probe'); if (el) el.remove();
  el = document.createElement('div'); el.className = 'sheet'; el.id = 'probe';
  el.innerHTML = '<style>#probe .panelbox{max-height:92vh;overflow:auto}#probeStrip{display:block;box-sizing:border-box;width:100%;min-height:96px;margin:8px 0 0;resize:none;border:2px solid var(--ink);border-radius:4px;background:#fff;color:var(--ink);font:600 13px/1.35 ui-monospace,Menlo,monospace;padding:8px 10px;user-select:text;-webkit-user-select:text}#probe .pline{margin:8px 0;font-weight:700}#probe .pres{font:700 17px/1.35 ui-monospace,Menlo,monospace;margin:10px 0}</style>'
    + '<div class="panelbox"><div class="k">The probe</div><h2>Physics ' + PHYSICS_VERSION + ' · 96 throws</h2>'
    + '<div class="pline" id="probeProg">Starting…</div><div class="pres" id="probeRes"></div><div class="pline" id="probeNative"></div>'
    + '<textarea id="probeStrip" readonly hidden></textarea>'
    + '<div class="btnrow"><button class="btn" id="probeNat" hidden>The engine\'s own math</button><button class="btn" id="probeCopy" hidden>Copy the results</button><button class="btn ember" id="probeClose">Close</button></div></div>';
  stage.appendChild(el);
  const $ = (id) => document.getElementById(id), res = { exact: null, native: null };
  let ref = null, busy = false;
  const strip = () => {
    const lines = ['Kings County Lanes ' + BUILD + ' · probe · physics ' + PHYSICS_VERSION, navigator.userAgent];
    if (res.exact) lines.push('exact: ' + res.exact.print + ' (' + (res.exact.d.length ? 'differs on ' + res.exact.d.join(',') : 'the same as desktop Chrome') + ') ' + res.exact.ms + ' ms');
    if (res.native) lines.push('engine\'s own: ' + res.native.print + ' (differs from exact on ' + res.native.d.length + ' of 96)');
    if (res.exact && res.exact.d.length) lines.push('prints: ' + res.exact.prints.join(' '));
    $('probeStrip').value = lines.join('\n'); $('probeStrip').hidden = false; $('probeCopy').hidden = false;
  };
  const run = async (exact) => {
    if (busy) return; busy = true; $('probeNat').hidden = true;
    const prog = (i) => { $('probeProg').textContent = (exact ? 'Throwing' : 'The engine\'s own math') + ': ' + (i + 1) + ' of 96'; };
    try {
      ref = ref || await ref0();
      const r = await runProbe({ exact, onThrow: prog });
      if (exact) {
        const d = differs(r.prints, ref.prints); res.exact = Object.assign(r, { d });
        $('probeRes').textContent = 'This phone: ' + r.print + (d.length === 0 && r.print === ref.print ? ' ✓ the same as desktop Chrome\'s, throw for throw' : ' ✗ differs on throws ' + listed(d));
        $('probeProg').textContent = '96 throws in ' + (r.ms / 1000).toFixed(1) + ' s';
      } else {
        const d = differs(r.prints, res.exact ? res.exact.prints : ref.prints); res.native = Object.assign(r, { d });
        $('probeNative').textContent = 'The engine\'s own math: ' + r.print + ', differs from exact on ' + d.length + ' of 96 throws' + (r.print === ref.native ? ' (desktop Chrome\'s own)' : ' (not desktop Chrome\'s own, ' + ref.native + ')');
        $('probeProg').textContent = res.exact ? '96 throws in ' + (res.exact.ms / 1000).toFixed(1) + ' s' : '';
      }
      strip();
    } catch (e) {
      $('probeProg').textContent = e && e.message === 'on a lane' ? 'Leave the lane first: the probe uses lane 3.' : 'The probe stopped: ' + (e && e.message || e);
    }
    busy = false; $('probeNat').hidden = false;
  };
  $('probeNat').addEventListener('click', () => run(false));
  /* the strip is selected either way; the label says whether it went to the clipboard */
  $('probeCopy').addEventListener('click', () => {
    const s = $('probeStrip'), label = (t) => { $('probeCopy').textContent = t; };
    s.focus(); s.select();
    const fallback = () => { let ok = false; try { s.select(); ok = document.execCommand('copy'); } catch (e) { ok = false; } label(ok ? 'Copied' : 'Selected: copy it'); };
    try { navigator.clipboard.writeText(s.value).then(() => label('Copied'), fallback); } catch (e) { fallback(); }
  });
  $('probeClose').addEventListener('click', () => { if (busy) return; el.remove(); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} });
  setTimeout(() => run(true), 300);
}
