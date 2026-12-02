/* ---------- the balls ----------
   The rack by Pearl's counter: three house balls to start, two more to earn. Each one is a weight, a cover and a
   finish: how heavy it is decides how much the deck pushes it around, the cover how hard it grabs the dry boards
   (how much the same curl hooks), and a lighter ball leaves the hand a little faster. The purple one hooks a touch
   on its own, which is what Mo means by opinions. */
import * as THREE from 'three';
import { canvasTex, hex, PAL } from '../core/render.js';
import { state, save } from '../core/state.js';

export const BALLS = [
  { id: 'house', name: 'House 15', kicker: 'House ball · 15 lb', mass: 7.0, hook: 1.0, speed: 1.0, drive: 0, kick: 1, bias: 0,
    colors: [PAL.plum, PAL.ox], body: 'The one off the top of the rack. Chipped, honest, does what you tell it.', stats: [3, 3, 3] },
  { id: 'purple', name: 'The Purple One', kicker: 'House ball · 15 lb · Mo recommends', mass: 7.0, hook: 1.4, speed: 0.98, drive: 0.02, kick: 1, bias: -0.9,
    colors: [0x5B2A86, 0xFF4FA3], body: 'Grabs the dry boards hard and hooks a little left on its own. It has opinions. Line up a board or two right of where you would.', stats: [3, 5, 2] },
  { id: 'teal', name: 'Teal 11', kicker: 'House ball · 11 lb', mass: 5.0, hook: 0.75, speed: 1.07, drive: -0.06, kick: 0.92, bias: 0,
    colors: [PAL.teal, PAL.tealLt], body: 'Light, quick off the hand, barely hooks. The pins push it around more, so the pocket is smaller.', stats: [1, 2, 5] },
  { id: 'boardwalk', name: 'Boardwalk 13', kicker: 'Earned · three tickets', mass: 6.0, hook: 1.1, speed: 1.03, drive: 0.03, kick: 1.05, bias: 0,
    colors: [0xE8C98E, 0x2E7DA6], body: 'Sand and sea glass, from the end of the A. It smells like the ocean and carries like it means it.', stats: [2, 4, 4], earn: 'tickets' },
  { id: 'multiverse', name: 'The Multiverse', kicker: 'Earned · the Museum is whole', mass: 7.2, hook: 1.2, speed: 1.0, drive: 0.06, kick: 1.25, bias: 0,
    colors: [0x2A1A4A, PAL.mint], body: 'The Curator left it on the rack with a note: for the one who put the realms back. Pins fly further off it. Nobody can explain it.', stats: [4, 4, 3], earn: 'realms' },
];
export const byId = (id) => BALLS.find(b => b.id === id) || BALLS[0];
export function unlocked(b) {
  if (!b.earn) return true;
  if (b.earn === 'tickets') return (state.tickets || 0) >= 3;
  if (b.earn === 'realms') return (state.realms || 0) >= 4;
  return false;
}
export function current() { const b = byId(state.ball); return unlocked(b) ? b : BALLS[0]; }

/* the ball's skin: a swirl in its two colours, the finger holes */
const texCache = {};
export function ballTex(b) {
  if (texCache[b.id]) return texCache[b.id];
  const [a, c] = b.colors;
  const t = canvasTex(64, 32, (x) => {
    x.fillStyle = hex(a); x.fillRect(0, 0, 64, 32);
    x.fillStyle = hex(c); for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 23) % 64, (i * 11) % 32, 7, 3, i, 0, 6.28); x.fill(); }
    if (b.id === 'multiverse') { x.fillStyle = '#FFFFFF'; for (let i = 0; i < 14; i++) x.fillRect((i * 37) % 64, (i * 13) % 32, 1, 1); }
    x.fillStyle = hex(PAL.ink); x.beginPath(); x.arc(30, 10, 2.2, 0, 6.28); x.arc(36, 10, 2.2, 0, 6.28); x.fill(); x.beginPath(); x.arc(33, 17, 2.6, 0, 6.28); x.fill();
  });
  texCache[b.id] = t; return t;
}
/* dress the ball mesh in the chosen ball */
export function dressBall(mesh, b) {
  b = b || current();
  mesh.material.map = ballTex(b); mesh.material.needsUpdate = true;
  if (mesh.material.emissive) { mesh.material.emissive.setHex(b.id === 'multiverse' ? 0x1A4A44 : 0x000000); mesh.material.emissiveIntensity = b.id === 'multiverse' ? 0.6 : 0; }
}
/* what the chosen ball does to a release: more or less hook for the curl, a little speed, its own lean */
export function applyBall(o, b) {
  b = b || current();
  o.spin = (o.spin || 0) * b.hook + b.bias; o.speed *= b.speed; o.boost = (o.boost || 1) * b.kick; o.mass = b.mass; o.drive = b.drive;
  return o;
}
/* the next ball on the rack you can pick up */
export function nextBall(id) {
  const list = BALLS.filter(unlocked); const i = list.findIndex(b => b.id === id);
  return list[(i + 1) % list.length];
}
export function choose(id) { state.ball = id; save(); }
export function statBars(b) {
  const bar = (n) => '<span class="bars">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= n ? 'on' : '') + '"></i>').join('') + '</span>';
  return '<div class="ballstats"><div>Weight ' + bar(b.stats[0]) + '</div><div>Hook ' + bar(b.stats[1]) + '</div><div>Speed ' + bar(b.stats[2]) + '</div></div>';
}
