/* ---------- FX: the juice layer ----------
   Time control (hitstop, slow motion), screenshake as trauma squared, a camera punch, a flash, speed lines,
   letterbox bars, haptics (phone or pad), sprite particles from small pools, and the big hand-lettered words
   that pop off the action. Ported from Place of Sands' FX, with the words added for the lane. */
import * as THREE from 'three';
import { scene, cam, softTex } from './render.js';
import { AU } from './audio.js';
import { INPUT, PADS } from './input.js';

export const TIME = { scale: 1, stop: 0, slow: 0, slowMax: 1, slowFloor: 0.3, hold: 1 };
TIME.update = function (raw) {
  if (this.stop > 0) { this.stop -= raw; this.scale = 0; return; }
  if (this.hold < 0.999) { this.scale = this.hold; return; }      /* a system holding the clock (the focus throw) */
  if (this.slow > 0) {
    this.slow -= raw;
    const k = 1 - Math.max(0, this.slow) / this.slowMax;
    this.scale = this.slowFloor + (1 - this.slowFloor) * k * k; return;
  }
  this.scale += (1 - this.scale) * Math.min(1, raw * 7);
  if (this.scale > 0.995) this.scale = 1;
};

const $ = (id) => document.getElementById(id);
const rr = (a, b) => a + Math.random() * (b - a);

/* a small sprite pool: spawn(x,y,z,vx,vy,vz,life,size) */
export class SpritePool {
  constructor(n, material, size) {
    this.mat = material; this.n = n; this.items = [];
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(material); s.visible = false; s.scale.setScalar(size || 1); scene.add(s);
      this.items.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: size || 1 });
    }
    this.cur = 0;
  }
  spawn(x, y, z, vx, vy, vz, life, size) {
    const it = this.items[this.cur]; this.cur = (this.cur + 1) % this.n;
    it.s.visible = true; it.s.position.set(x, y, z); it.vx = vx; it.vy = vy; it.vz = vz; it.life = it.max = life || 0.6; it.size = size || 1;
    it.s.scale.setScalar(it.size);
  }
  update(dt, grav, drag) {
    for (const it of this.items) {
      if (!it.s.visible) continue;
      it.life -= dt; if (it.life <= 0) { it.s.visible = false; continue; }
      it.vy -= (grav || 0) * dt; const d = Math.pow(drag || 1, dt * 60); it.vx *= d; it.vz *= d;
      it.s.position.x += it.vx * dt; it.s.position.y += it.vy * dt; it.s.position.z += it.vz * dt;
      const k = it.life / it.max; it.s.scale.setScalar(it.size * (0.4 + 0.6 * k)); it.s.material.opacity = Math.min(1, k * 1.6);
    }
  }
}

export const FX = {
  trauma: 0, roll: 0, fovP: 0, shakeX: 0, shakeY: 0, haptics: true, dust: null, spark: null, inited: false, words: [],
  calm: false,                         /* reduce motion: no shake, no punch, soft flashes, no bars, a little confetti */
  setCalm(on) { this.calm = !!on; const st = $('stage'); if (st) st.classList.toggle('calm', this.calm); if (on) { this.trauma = 0; this.fovP = 0; this.letterbox(false); } },
  shake(a) { if (this.calm) return; this.trauma = Math.min(1, this.trauma + a); },
  hitstop(stop, slow) {
    TIME.stop = Math.max(TIME.stop, stop || 0);
    if (slow) { TIME.slow = Math.max(TIME.slow, slow); TIME.slowMax = Math.max(TIME.slowMax, slow); }
    if (stop) AU.duck(stop + (slow || 0) * 0.5);
  },
  punch(d) { if (this.calm) return; this.fovP += d; },
  flash(color, strength, ms) {
    const el = $('flash'); el.style.transition = 'none'; el.style.background = color || '#fff'; el.style.opacity = String((strength || 0.3) * (this.calm ? 0.3 : 1));
    void el.offsetWidth; el.style.transition = 'opacity ' + (ms || 320) + 'ms ease-out'; el.style.opacity = '0';
  },
  lines(v) { $('speed').style.opacity = String(Math.max(0, Math.min(1, v))); },
  buzz(ms) {
    if (!this.haptics) return;
    if (INPUT.mode === 'pad') { PADS.rumble(ms); return; }      /* stretched for a motor and sized (input.js PADS.rumble) */
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  },
  /* what a phone's buzz can't carry, on a pad only and only with Haptics on: a tap on each of his steps, a tick as the
     green opens, a thump at the release by its power, a hum on the heavy motor while the ball rolls (every 100 ms, from
     0.25 at rest to 0.5 at its top speed), the hit by the pins in flight. Felt only: no ball changes. The numbers are
     the builder's, inside 60 to 200 ms at 0.25 to 0.7 */
  cueLog: [], cueT: 0,
  padCue(kind, amount) {
    if (!this.haptics || INPUT.mode !== 'pad') return;
    const now = performance.now(), a = +amount || 0; let o = null;
    if (kind === 'step') o = { strong: 0.25, weak: 0.12, ms: 60 };
    else if (kind === 'green') o = { strong: 0.3, weak: 0.18, ms: 60 };
    else if (kind === 'release') { const st = 0.4 + 0.3 * Math.max(0, Math.min(1, a)); o = { strong: st, weak: st * 0.6, ms: 120 }; }
    else if (kind === 'roll') { if (!(a > 0.3) || now - this.cueT < 100) return; this.cueT = now; o = { strong: 0.25 + 0.25 * Math.min(1, a / 9), weak: 0, ms: 110 }; }
    else if (kind === 'hit') { const st = Math.min(0.7, 0.35 + 0.035 * Math.max(0, a)); o = { strong: st, weak: st * 0.7, ms: 200 }; }
    if (!o) return;
    this.cueLog.push({ kind, strong: o.strong, ms: o.ms, t: now }); if (this.cueLog.length > 80) this.cueLog.shift();
    PADS.motor(o);
  },
  /* a phone's buzz, or on a pad the cue in its place */
  cue(kind, amount, phoneMs) { if (INPUT.mode === 'pad') this.padCue(kind, amount); else if (phoneMs) this.buzz(phoneMs); },
  letterbox(on) { $('stage').classList.toggle('boxed', !!on && !this.calm); },
  init() {
    if (this.inited) return; this.inited = true;
    const soft = softTex(1, 1, 1, 0.9), grit = softTex(1, 0.95, 0.82, 1);
    this.dust = new SpritePool(36, new THREE.SpriteMaterial({ map: grit, color: 0xC9B08A, transparent: true, opacity: 0.6, depthWrite: false }), 1);
    this.spark = new SpritePool(48, new THREE.SpriteMaterial({ map: soft, color: 0xFFE29A, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }), 1);
    this.conf = new SpritePool(60, new THREE.SpriteMaterial({ map: soft, color: 0xFF6A3D, transparent: true, opacity: 0.95, depthWrite: false }), 1);
  },
  puff(x, y, z, n, power, hexc) {
    if (hexc) this.dust.mat.color.setHex(hexc);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = rr(0.6, 2.2) * power; this.dust.spawn(x + Math.cos(a) * 0.2, y + 0.05, z + Math.sin(a) * 0.2, Math.cos(a) * sp, rr(0.5, 1.8) * power, Math.sin(a) * sp, rr(0.4, 0.8), rr(0.3, 0.6) * (0.7 + power * 0.4)); }
  },
  sparkle(x, y, z, n, hexc, power) {
    if (hexc) this.spark.mat.color.setHex(hexc);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = rr(0.2, 1); this.spark.spawn(x, y, z, Math.cos(a) * rr(1, 4) * power, rr(1.5, 5) * power * e, Math.sin(a) * rr(1, 4) * power, rr(0.35, 0.8), rr(0.2, 0.5)); }
  },
  confetti(x, y, z, n) {
    if (this.calm) n = Math.ceil(n * 0.25);
    const cols = [0xFF6A3D, 0xE3A93C, 0x57E6C9, 0xFF85C2, 0xF2E6CF];
    for (let i = 0; i < n; i++) { this.conf.mat.color.setHex(cols[i % cols.length]); const a = Math.random() * 6.28; this.conf.spawn(x, y, z, Math.cos(a) * rr(1, 3), rr(3, 7), Math.sin(a) * rr(1, 3), rr(0.9, 1.6), rr(0.12, 0.26)); }
  },
  /* a hand-lettered word over the picture: STRIKE!, GUTTER…, with a small line under it */
  word(text, opts) {
    opts = opts || {};
    const el = document.createElement('div'); el.className = 'word' + (opts.cls ? ' ' + opts.cls : '');
    el.innerHTML = text + (opts.sub ? '<small>' + opts.sub + '</small>' : '');
    if (opts.x != null) el.style.left = opts.x + '%'; if (opts.y != null) el.style.top = opts.y + '%';
    $('words').appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    const hold = opts.hold || 1.2;
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 420); }, hold * 1000);
    return el;
  },
  clearWords() { $('words').innerHTML = ''; },
  fadeWords() { for (const el of Array.from($('words').children)) { el.classList.add('out'); setTimeout(() => el.remove(), 420); } },
  update(dt, raw, t) {
    this.trauma = Math.max(0, this.trauma - raw * 1.9);
    const s = this.trauma * this.trauma;
    this.shakeX = (Math.sin(t * 71.3) + Math.sin(t * 113.7) * 0.6) * s * 0.4;
    this.shakeY = (Math.sin(t * 63.1 + 2) + Math.sin(t * 97.3 + 1) * 0.6) * s * 0.36;
    this.roll = Math.sin(t * 57.7 + 0.7) * s * 0.03;
    this.fovP += (0 - this.fovP) * Math.min(1, raw * 8);
    if (this.dust) { this.dust.update(dt, 6, 0.93); this.spark.update(dt, 4.5, 0.9); this.conf.update(dt, 5, 0.96); }
  },
  applyCamera(baseFov) {
    cam.position.x += this.shakeX; cam.position.y += this.shakeY; cam.rotation.z += this.roll;
    const f = (baseFov || 56) + this.fovP; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); }
  },
};
