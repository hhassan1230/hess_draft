/* ---------- Big screen (Place of Sands 1.0's TV, in a module) ----------
   On by itself when the browser names a console or the prompt module names a TV; off elsewhere; the Big screen row
   (state.big: null Auto, true or false the player's) switches it. The HUD, the sheets, the big words, the prompts, the
   swing bar, the pin map, the toasts and the A train's cards are drawn z times the size (CSS zoom, index.html's
   #stage.tv), z the screen's height over 600 (1.8 at 1080p, 1.2 at 720p), held to 1 to 3, with a clear rim of 2.5% at
   the sides and 3% top and bottom for a TV that crops its picture, added to the page's own safe-area margins. A
   zoomed box reports its zoomed size to getBoundingClientRect, so the frame's maths (sheetnav.js) needs no change. The
   3D picture is left to the governor. Full screen is asked for on a press. */
import { state } from './state.js';

const $ = (id) => document.getElementById(id);
export const TV = {
  console: null, on: false, z: 1,
  DESIGN: 600, WIDE: 360, SIDE: 0.025, EDGE: 0.03,
  NAMES: { xbox: 'Xbox', ps: 'PlayStation', nintendo: 'Nintendo console' },
  sniffed: false, granted: false, padNo: false, no: 0, asking: false,
  sniff() {
    if (this.sniffed) return; this.sniffed = true;
    let ua = ''; try { ua = String(navigator.userAgent || ''); } catch (e) {}
    this.console = /Xbox/i.test(ua) ? 'xbox' : (/PlayStation/i.test(ua) ? 'ps' : (/Nintendo/i.test(ua) ? 'nintendo' : null));
  },
  init() {
    this.sniff();
    if (this.console) $('stage').classList.add('console');
    this.apply();
    window.addEventListener('resize', () => this.apply());
  },
  want() { let b = false; try { b = !!(window.CPX && window.CPX.platform.bigScreen); } catch (e) {} return state.big === true || (state.big !== false && (!!this.console || b)); },
  apply() {
    const st = $('stage'), W = window.innerWidth || 1280, H = window.innerHeight || 720, was = this.on;
    this.on = this.want();
    /* held by the width too (WIDE px a step), so a phone upright keeps the score strip on the screen */
    this.z = this.on ? Math.max(1, Math.min(3, Math.round(Math.min(H / this.DESIGN, W / this.WIDE) * 100) / 100)) : 1;
    st.classList.toggle('tv', this.on);
    if (this.on) {
      st.style.setProperty('--tvz', String(this.z));
      st.style.setProperty('--tvx', (W * this.SIDE / this.z).toFixed(2) + 'px');      /* handed over already divided by z: the zoom multiplies it back */
      st.style.setProperty('--tvy', (H * this.EDGE / this.z).toFixed(2) + 'px');
    } else {
      st.style.removeProperty('--tvz'); st.style.removeProperty('--tvx'); st.style.removeProperty('--tvy');
      if (was) {
        this.granted = false; this.padNo = false; this.no = 0; this.asking = false;
        try { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x && (document.fullscreenElement || document.webkitFullscreenElement)) { const q = x.call(document); if (q && q.catch) q.catch(() => {}); } } catch (e) {}
      }
    }
  },
  /* asked on a press (a browser grants it only then); after one refusal on a pad press only on a real one, after three
     refusals in all never again; given once, never asked again while big screen stays on */
  fs(real) {
    if (!this.on || this.granted || this.asking || this.no >= 3 || (!real && this.padNo)) return;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) { this.granted = true; return; }
      const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!f) return;
      const p = f.call(el);
      if (p && p.then) { this.asking = true; p.then(() => { this.asking = false; this.granted = true; }, () => { this.asking = false; this.no++; if (!real) this.padNo = true; }); }
    } catch (e) { this.asking = false; this.no++; if (!real) this.padNo = true; }
  },
};
TV.sniff();
