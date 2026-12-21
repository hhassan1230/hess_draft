/* ---------- the balls ----------
   The rack by Pearl's counter: seven balls, three to start, four to earn. Each one plays its own way, and the line-up's
   dashes show it: how heavy it is (how much the deck pushes it around), its cover (how hard it grips the oil and the dry
   boards: more on the oil reads early and arcs, more on the dry skids and snaps), how much your curl hooks it, any lean
   of its own, and its control (how wide its green is, the way shoes and sneakers change it).
   And each has one trick: the focus throw made its own. Focus still slows the approach and widens the green for every
   ball; the House 15 spends the rest on pins that fly, as every focus throw did before v0.2.57, and every other ball
   spends it on its trick. A trick is decided before the ball goes (applyBall writes it on the throw), so a replay of
   the throw does the same thing. physics.js does what each trick does; match.js shows it. */
import * as THREE from 'three';
import { canvasTex, hex, PAL } from '../core/render.js';
import { state, save } from '../core/state.js';

/* cover: { oil, dry } as multiples of the house's grip (null is the house's own formula, bit for bit); rides (the
   Boardwalk's): the share of a board's oil that is still all the oil to it (oil.js coverMu). control: the
   green's width against the house ball's. stats: Power (carry), Hook, Control, one to five, for the tags */
export const BALLS = [
  { id: 'house', name: 'House 15', short: 'HOUSE 15', lb: 15, kicker: 'House ball · 15 lb', mass: 7.0, hook: 1.0, speed: 1.0, drive: 0, kick: 1, bias: 0, cover: null, control: 1,
    colors: [PAL.plum, PAL.ox], stats: [3, 3, 3], feel: 'Honest. Does what you tell it.',
    body: 'The one off the top of the rack. Chipped, honest, does what you tell it.',
    trick: { id: 'house', name: 'House Special', b: 'special', does: 'the pins fly', say: 'House special. Pearl\'s recipe: hit them harder.' } },
  { id: 'purple', name: 'The Purple One', short: 'PURPLE ONE', lb: 15, kicker: 'House ball · 15 lb · Mo recommends', mass: 7.0, hook: 1.4, speed: 0.98, drive: 0.02, kick: 1, bias: -0.9, cover: null, control: 1,
    colors: [0x5B2A86, 0xFF4FA3], stats: [3, 5, 3], feel: 'Big hook, and it leans left on its own.',
    body: 'Hooks hard, and leans a little left on its own. It has opinions. Line up a board or two right of where you would.',
    trick: { id: 'opinions', name: 'Opinions', b: 'opinions', does: 'it steers itself into the pocket, or onto the pin you need', say: 'The Purple One has opinions. Let it have them.' } },
  { id: 'teal', name: 'Teal 11', short: 'TEAL 11', lb: 11, kicker: 'House ball · 11 lb · the spare ball', mass: 5.0, hook: 0.15, speed: 1.07, drive: -0.06, kick: 0.92, bias: 0, cover: { oil: 1, dry: 0.45 }, control: 1.25,
    colors: [PAL.teal, PAL.tealLt], stats: [1, 1, 5], feel: 'The spare ball. Dead straight; the oil can\'t move it.',
    body: 'Plastic, light, quick off the hand. It goes where you point it whatever your thumb does, and the oil can\'t bend it: the ball for a corner pin. The pins push it around, so it is no strike ball.',
    trick: { id: 'sidepocket', name: 'Side Pocket', b: 'side pocket', does: 'on a leave, cut a pin thin and it banks into the next one, like a pool shot: a split can be made', say: 'Side pocket. Cut it thin.' } },
  { id: 'cat', name: 'Bodega Cat', short: 'BODEGA CAT', lb: 12, kicker: 'Earned · today\'s lane · 12 lb', mass: 5.45, hook: 0.85, speed: 1.05, drive: -0.07, kick: 1.0, bias: 0, cover: { oil: 3.6, dry: 0.6 }, control: 1.25,
    colors: [0xD9822B, 0x5A3218], stats: [2, 3, 4], feel: 'Light and early: it curves from the start. Forgiving.', earn: 'daily',
    body: 'The deli\'s cat sleeps on lane one\'s ball return. Light, smooth, it starts to curve as soon as it leaves your hand, and the green is wide. Light hits glance off.',
    trick: { id: 'swat', name: 'Swat', b: 'swat', does: 'a pin it goes by within a paw\'s reach gets swatted over', say: 'The cat is up. Anything it walks past goes on the floor.' } },
  { id: 'boardwalk', name: 'Boardwalk 13', short: 'BOARDWALK 13', lb: 13, kicker: 'Earned · three tickets · 13 lb', mass: 6.0, hook: 1.1, speed: 1.03, drive: 0.03, kick: 1.05, bias: 0, cover: { oil: 0.3, dry: 1.9, rides: 0.5 }, control: 0.9,
    colors: [0xE8C98E, 0x2E7DA6], stats: [3, 4, 3], feel: 'Skids long, snaps late. Worn boards don\'t move it.', earn: 'tickets',
    body: 'Sand and sea glass, from the end of the A. It rides whatever oil is left and snaps where the oil ends, so the line you found in the first frame is still there in the tenth. A lane worn down is its weather. On long oil it comes in soft.',
    trick: { id: 'bumpers', name: 'Bumpers', b: 'bumpers', does: 'the gutters close and it banks back into play', say: 'Bumpers up. Pearl pretends not to see.' } },
  { id: 'subway', name: 'Subway Series', short: 'SUBWAY SERIES', lb: 16, kicker: 'Earned · ride the A · 16 lb', mass: 7.25, hook: 0.45, speed: 0.97, drive: 0.16, kick: 1.08, bias: 0, cover: { oil: 1, dry: 0.7 }, control: 0.8,
    colors: [0x0039A6, 0xC9CED6], stats: [5, 1, 2], feel: 'Heavy and straight. It drives through the pins.', earn: 'ride',
    body: 'Lost and found at Broadway Junction, unclaimed since the strike of \'80. Sixteen pounds that barely hook and barely notice the pins: a straight ball that carries. A narrow green.',
    trick: { id: 'express', name: 'Express', b: 'express', does: 'nothing knocks it off its line: it takes every pin in its way', say: 'Stand clear of the closing doors. Express to the pins.' } },
  { id: 'multiverse', name: 'The Multiverse', short: 'MULTIVERSE', lb: 16, kicker: 'Earned · the Museum is whole · 16 lb', mass: 7.2, hook: 1.2, speed: 1.0, drive: 0.1, kick: 1.25, bias: 0, cover: { oil: 1, dry: 1.0 }, control: 0.85,
    colors: [0x2A1A4A, PAL.mint], stats: [4, 4, 2], feel: 'Big hook, big carry, a narrow green.', earn: 'realms',
    body: 'The Curator left it on the rack with a note: for the one who put the realms back. Pins fly further off it. Nobody can explain it.',
    trick: { id: 'astral', name: 'Astral', b: 'astral', does: 'the rack goes weightless and the pins keep knocking each other', say: 'The Curator: "Gravity, in this wing, is a suggestion."' } },
];
export const byId = (id) => BALLS.find(b => b.id === id) || BALLS[0];
export function unlocked(b) {
  if (!b.earn) return true;
  if (b.earn === 'tickets') return (state.tickets || 0) >= 3;
  if (b.earn === 'realms') return (state.realms || 0) >= 4;
  if (b.earn === 'daily') return !!state.daily || (state.dailyBest || 0) > 0 || !!state.dailyPlayed;
  if (b.earn === 'ride') return (state.rides || 0) >= 1;
  return false;
}
/* how a locked ball is earned, in a line; and the shorter one a shelf tag's stamp has room for */
export function earnLine(b) {
  if (b.earn === 'tickets') return 'Three challenge tickets (you have ' + Math.min(3, state.tickets || 0) + '). Each game has a challenge; Pearl pays in tickets.';
  if (b.earn === 'realms') return 'Put the four realms on lane five back in their frames and the Curator leaves it on the rack.';
  if (b.earn === 'daily') return 'Finish a game on today\'s lane, lane one. The cat sleeps on its ball return.';
  if (b.earn === 'ride') return 'Ride the A. It is in the lost and found at Broadway Junction.';
  return '';
}
export function earnShort(b) {
  if (b.earn === 'tickets') return 'three challenge tickets · ' + Math.min(3, state.tickets || 0) + ' of 3';
  if (b.earn === 'realms') return 'put the four realms back · ' + Math.min(4, state.realms || 0) + ' of 4';
  if (b.earn === 'daily') return 'finish a game on today\'s lane';
  if (b.earn === 'ride') return 'ride the A';
  return '';
}
export function earnStamp(b) {
  if (b.earn === 'tickets') return '3 TICKETS · YOU HAVE ' + Math.min(3, state.tickets || 0);
  if (b.earn === 'realms') return '4 REALMS BACK · ' + Math.min(4, state.realms || 0) + ' OF 4';
  if (b.earn === 'daily') return 'BOWL TODAY\'S LANE';
  if (b.earn === 'ride') return 'RIDE THE A';
  return '';
}
export function current() { const b = byId(state.ball); return unlocked(b) ? b : BALLS[0]; }
/* a ball you can throw, by id: the house ball if it is not yours yet */
export function ownBall(id) { const b = byId(id); return unlocked(b) ? b : BALLS[0]; }
/* the green for a ball: its control widens or narrows it about the middle, as shoes (or sneakers, at half) have it */
export function sweetFor(b, shoes) { const half = (shoes ? 0.07 : 0.035) * (b ? b.control : 1); return [0.69 - half, 0.69 + half]; }

/* the ball's skin: a swirl in its two colours, the finger holes (and a mark of its own on two of them) */
const texCache = {};
export function ballTex(b) {
  if (texCache[b.id]) return texCache[b.id];
  const [a, c] = b.colors;
  const t = canvasTex(64, 32, (x) => {
    x.fillStyle = hex(a); x.fillRect(0, 0, 64, 32);
    x.fillStyle = hex(c);
    if (b.id === 'cat') { for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(4 + i * 8, 16, 1.6, 15, 0.25, 0, 6.28); x.fill(); } }     /* tabby stripes */
    else for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 23) % 64, (i * 11) % 32, 7, 3, i, 0, 6.28); x.fill(); }
    if (b.id === 'multiverse') { x.fillStyle = '#FFFFFF'; for (let i = 0; i < 14; i++) x.fillRect((i * 37) % 64, (i * 13) % 32, 1, 1); }
    if (b.id === 'subway') { x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(12, 20, 5, 0, 6.28); x.fill(); x.fillStyle = hex(a); x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.fillText('A', 12, 23); }      /* the A's bullet */
    x.fillStyle = hex(PAL.ink); x.beginPath(); x.arc(30, 10, 2.2, 0, 6.28); x.arc(36, 10, 2.2, 0, 6.28); x.fill(); x.beginPath(); x.arc(33, 17, 2.6, 0, 6.28); x.fill();
  });
  texCache[b.id] = t; return t;
}
/* dress the ball mesh in a ball (the shop's choice when none is named) */
export function dressBall(mesh, b) {
  b = b || current();
  mesh.material.map = ballTex(b); mesh.material.needsUpdate = true;
  if (mesh.material.emissive) { mesh.material.emissive.setHex(b.id === 'multiverse' ? 0x1A4A44 : 0x000000); mesh.material.emissiveIntensity = b.id === 'multiverse' ? 0.6 : 0; }
}
/* what the ball does to a release: more or less hook for the curl, its own lean, a little speed, its weight and how it
   drives, its cover; and on a focus throw (o.focus) its trick. The House 15's trick is focus's own pins-fly boost, which
   the release already carries; every other ball gives that back for its trick. o.ball and o.trick ride with the throw */
export function applyBall(o, b, trickId) {
  b = b || current();
  o.spin = (o.spin || 0) * b.hook + b.bias; o.speed *= b.speed; o.boost = (o.boost || 1) * b.kick; o.mass = b.mass; o.drive = b.drive;
  o.ball = b.id; o.cover = b.cover || null; o.trick = o.focus ? (trickId || b.trick.id) : null;     /* trickId: the Museum's trials put the House Special on every ball (match.js heldTrick) */
  if (o.trick && o.trick !== 'house' && o.power != null) o.boost = (1 + o.power * 0.5) * b.kick;
  return o;
}
/* the next ball on the rack you can pick up (dir -1: the one before) */
export function nextBall(id, dir) {
  const list = BALLS.filter(unlocked); const i = list.findIndex(b => b.id === id);
  return list[(i + (dir < 0 ? list.length - 1 : 1)) % list.length];
}
export function choose(id) { state.ball = id; save(); }
/* the three numbers: Power (how it carries), Hook (how much it bends), Control (how wide its green is) */
export const STAT_NAMES = ['Power', 'Hook', 'Control'];
export function statBars(b) {
  const bar = (n) => '<span class="bars">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= n ? 'on' : '') + '"></i>').join('') + '</span>';
  return '<div class="ballstats">' + STAT_NAMES.map((s, i) => '<div>' + s + ' ' + bar(b.stats[i]) + '</div>').join('') + '</div>';
}
/* a CSS swatch of the ball, for the line-up's chip and the tray */
export function swatch(b) {
  const a = '#' + ('000000' + b.colors[0].toString(16)).slice(-6), c = '#' + ('000000' + b.colors[1].toString(16)).slice(-6);
  return 'radial-gradient(circle at 34% 30%, rgba(255,255,255,.35) 0 9%, transparent 10%), radial-gradient(circle at 62% 64%, ' + c + ' 0 18%, transparent 19%), radial-gradient(circle at 30% 70%, ' + c + ' 0 12%, transparent 13%), ' + a;
}
