/* ---------- a rendered clip on the set ----------
   The SCORE-O-TRON's own animations were 1991 computer graphics, and the 2D card in factory.js fakes them. A cartoon
   can play the real thing instead: a muted video drawn into the card at the cartoon's time, its sound (a separate
   file) through the cartoon's sfx, so a skip hushes it with everything else and a sheet over the set pauses picture
   and sound together. A clip is fetched once, a few seconds after boot (or when its cartoon is dealt). Not in yet,
   failed, or Reduce motion on: the cartoon draws its 2D card and keeps its old length, as before.
   The video loads from a blob of the fetched file (all of it local, so no server's range requests and quick seeks),
   or from its plain address if the page refuses a blob. */
import { AU } from '../core/audio.js';

export const CLIPS = {
  strike: { video: 'media/strike.mp4', audio: 'media/strike.mp3' },   /* No Thumbs: STRIKE!, the ball, the wink, the thumb */
};
const S = {};                     /* name: { p, v, data, buf, ready, failed, end, src, blocked } */

const wait = (v, ok, ms) => new Promise((res) => {
  let done = false;
  const fin = (r) => { if (done) return; done = true; clearTimeout(to); for (const e of ok) v.removeEventListener(e, yes); v.removeEventListener('error', no); res(r); };
  const yes = () => fin(true), no = () => fin(false), to = setTimeout(() => fin(false), ms);
  for (const e of ok) v.addEventListener(e, yes);
  v.addEventListener('error', no);
});

/* fetch and get the picture ready to draw; never rejects; true when the clip can play */
export function clipLoad(name) {
  const C = CLIPS[name]; if (!C) return Promise.resolve(false);
  if (S[name]) return S[name].p;
  const s = S[name] = { ready: false, failed: false, v: null, data: null, buf: null, end: 0, src: null, blocked: false };
  s.p = (async () => {
    try {
      const got = (u, as) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r[as](); });
      const [blob, data] = await Promise.all([got(C.video, 'blob'), got(C.audio, 'arrayBuffer')]);
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = false; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      let ok = false;
      for (const src of [URL.createObjectURL(blob), C.video]) {
        const w = wait(v, ['loadeddata', 'canplay', 'canplaythrough'], 12000);
        /* iOS loads a video's frames only once it has played: a muted play, paused at once, is allowed */
        const warm = () => { const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = 0; }).catch(() => {}); };
        v.addEventListener('loadedmetadata', warm, { once: true });
        v.src = src; v.load();
        ok = await w;
        v.removeEventListener('loadedmetadata', warm);
        if (ok) break;
      }
      if (!ok) throw new Error('the picture did not load');
      try { v.pause(); v.currentTime = 0; } catch (e) {}
      s.v = v; s.data = data; s.ready = true; decode(s);
      return true;
    } catch (e) {
      s.failed = true; console.warn('clip: ' + name + ' did not load (' + (e && e.message) + '); the drawn card plays');
      return false;
    }
  })();
  return s.p;
}
export const clipReady = (name) => !!(S[name] && S[name].ready);

/* the sound is decoded once there is an audio context (the first tap makes it) */
function decode(s) {
  if (s.buf || s.decoding || !s.data || !AU.ctx) return;
  s.decoding = true;
  try {
    const p = new Promise((ok, no) => { const r = AU.ctx.decodeAudioData(s.data.slice(0), ok, no); if (r && r.then) r.then(ok, no); });
    p.then((b) => { s.buf = b; }, () => {}).then(() => { s.decoding = false; });
  } catch (e) { s.decoding = false; }
}
const hush = (s) => { if (s.src) { try { s.src.stop(); } catch (e) {} s.src = null; } };

/* a play begins: the picture to its first frame, nothing sounding; end is where the cartoon leaves the clip */
export function clipStart(name, end) {
  const s = S[name]; if (!s || !s.ready) return false;
  hush(s); s.end = end; s.blocked = false; s.started = false;
  try { s.v.pause(); s.v.currentTime = 0; } catch (e) {}
  decode(s);
  return true;
}
/* every frame of the play, with the cartoon's time: live is false under a sheet and once the cartoon is ending. The
   picture follows t (put back if it drifts 0.15 s); the sound starts with it, stops on a pause and comes back at t. */
export function clipTick(name, t, live, sfx) {
  const s = S[name]; if (!s || !s.ready) return;
  const v = s.v;
  if (!live || t < 0) { if (!v.paused) v.pause(); hush(s); return; }
  if (t >= s.end) { if (!v.paused) v.pause(); return; }                  /* the slip: the last frame holds, the sound fades out */
  if (v.paused) {
    if (Math.abs(v.currentTime - t) > 0.05) { try { v.currentTime = t; } catch (e) {} }
    const p = v.play(); if (p && p.catch) p.catch(() => { s.blocked = true; });
  } else if (Math.abs(v.currentTime - t) > 0.15) { try { v.currentTime = t; } catch (e) {} }
  decode(s);
  if (!s.src && s.buf && sfx && sfx.play && t < s.buf.duration - 0.05) s.src = sfx.play(s.buf, t);
  s.started = true;
}
/* true while the clip can be drawn for this play (a refused play falls back to the card) */
export const clipShows = (name) => { const s = S[name]; return !!(s && s.ready && !s.blocked); };
/* the clip's current frame over the whole card */
export function clipDraw(c, name, w, h) {
  const s = S[name], v = s && s.v;
  if (v && v.readyState >= 2) { try { c.drawImage(v, 0, 0, w, h); return; } catch (e) {} }
  c.fillStyle = '#04050F'; c.fillRect(0, 0, w, h);                      /* its sky, until the first frame is up */
}
export function clipStop(name) {
  const s = S[name]; if (!s) return;
  hush(s); if (s.v && !s.v.paused) { try { s.v.pause(); } catch (e) {} }
}
/* for the tests: where a clip stands */
export function clipState(name) {
  const s = S[name]; if (!s) return null;
  return { ready: s.ready, failed: s.failed, blocked: s.blocked, decoded: !!s.buf, playing: !!(s.v && !s.v.paused), time: s.v ? s.v.currentTime : 0, sounding: !!s.src, blob: !!(s.v && /^blob:/.test(s.v.currentSrc || s.v.src)) };
}
