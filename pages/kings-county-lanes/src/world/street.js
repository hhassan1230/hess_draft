/* ---------- the street outside ----------
   The photo: a blade marquee in chaser bulbs over a sidewalk at night, hot orange against a navy sky, a teal tower
   behind it. So the evening starts out here: the sidewalk under KINGS COUNTY LANES in bulbs, BOWL spelled in bulbs
   over the door, a sodium street lamp, the towers of a borough that is not asleep. Walk through the door and the
   room inside takes over. v0.2.9 built the block either side; v0.2.11 dressed the curb. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene, cam, box, cyl, mat, toonMat, canvasTex, hex, PAL, softTex, UNIT, ink, mergeStatic, decal, crispFace } from '../core/render.js';
import { AU } from '../core/audio.js';
import { P } from './player.js';
import { solid } from './collide.js';
import { INTER, ROOM, LIVE } from './hub.js';
import { buildEntrance, ENTRY } from '../menu/props.js';
import { SUBWAY, buildSubway, subwayRedraw } from '../street/subway.js';
import { buildNearSide } from '../street/houses.js';

export const STREET = { blade: null, bladeTex: null, bladePhase: 0, bladeT: 0, bowl: null, bowlTex: null, sky: null, lamps: [], windows: [], wash: [], steam: [], car: null, el: null, stair: null, low: [], near: [], signs: null, relit: null };
const Z0 = ROOM.z0;                          /* the front wall's inside face is at ROOM.z0; the street runs to -z */
/* The block is 60 m long and he stays on it (x ±30.2). The lenses do not: they look down it from past its ends, so the
   sidewalk, the curb and the road run on to ±RUN, plain buildings stand along them, and a dark ground lies under the
   rest out to ±FAR, with more buildings closing the view at ±SHUT: nowhere does the ground stop short of the fog */
const RUN = 84, FAR = 140, SHUT = 116;
/* Every long surface out here is laid in runs: the block's own 60 m exactly as it always lay, and two more either
   side of it. (In one piece 168 m long it swam, and its edges came away from what stood on it: the snap rounds each
   corner to where it lands on the screen, and for a corner far behind the lens that rounding is metres.) Corners of
   neighbouring runs are the same points, so they round the same way and no seam opens */
const RUNS = [[-RUN, -57], [-57, -30], [-30, 30], [30, 57], [57, RUN]];
function runBoxes(S, y, z, h, d, color, o, runs) { for (const [a, b] of runs || RUNS) box(S, (a + b) / 2, y, z, b - a, h, d, color, o); }
/* flat pieces for the same runs, d deep, in one geometry; the texture laid as it lay on the block's 60 m, carrying on
   past its ends */
function runGeo(d, runs) {
  return mergeGeometries((runs || RUNS).map(([a, b]) => { const g = new THREE.PlaneGeometry(b - a, d); g.translate((a + b) / 2, 0, 0); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + d / 2) / d); return g; }), false);
}

/* ---- textures ---- */
function slabTex() {
  return canvasTex(128, 128, (x) => {
    x.fillStyle = hex(PAL.concrete); x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 62, 128, 3); x.fillRect(62, 0, 3, 128);
    x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) x.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(20, 30, 1, 14); x.fillRect(90, 80, 10, 1);
  }, { repeat: [12, 4] });
}
function asphaltTex() {
  return canvasTex(128, 128, (x) => {
    x.fillStyle = hex(PAL.asphalt); x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 90; i++) x.fillRect((i * 29) % 128, (i * 71) % 128, 1, 1);
    x.fillStyle = hex(PAL.honey); x.fillRect(0, 60, 64, 6);                    /* a dashed centre line */
  }, { repeat: [10, 3] });
}
function brickTex(base) {
  return canvasTex(64, 64, (x) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(0,0,0,.28)';
    for (let r = 0; r < 8; r++) { x.fillRect(0, r * 8, 64, 1); for (let c = 0; c < 4; c++) x.fillRect(((c * 16) + (r % 2) * 8) % 64, r * 8, 1, 8); }
  }, { repeat: [6, 3] });
}
/* a tower's face: dark glass with a scatter of lit windows, amber and teal */
function towerTex(seed, cols, rows, warm) {
  return canvasTex(cols * 8, rows * 8, (x, W, H) => {
    x.fillStyle = hex(PAL.towerA); x.fillRect(0, 0, W, H);
    let s = seed;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      s = (s * 16807) % 2147483647; const on = (s % 100) < (warm ? 34 : 22);
      x.fillStyle = on ? ((s % 7) < 5 ? hex(PAL.honey) : hex(PAL.tealLt)) : 'rgba(0,0,0,.35)';
      x.fillRect(c * 8 + 2, r * 8 + 2, 4, 5);
    }
  });
}
/* BOWL over the door: channel letters, lit amber faces rimmed in ember, with a bulb down every stroke. (Until v0.2.26 the
   letters were bulbs alone, a third of them dark at a time: up close a word, from the sidewalk at the PlayStation's
   resolution a scatter of dots.) The faces stay solid so the word reads at any size; the chase runs in the bulbs on
   them, a third dimmer at a time, never dark. The panel, the letters and where the bulbs go are drawn once, again
   when the sign's face arrives (the first draw on a cold cache is in a fallback); a redraw only lays the bulbs on */
const BOWL_FACE = (s) => '800 ' + s + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
let BOWL_ART = null;
function bowlArt(W, H) {
  let have = true; try { have = !document.fonts || document.fonts.check(BOWL_FACE(60)); } catch (e) {}
  const A = BOWL_ART;
  if (A && A.W === W && A.H === H && (A.have || !have)) return A;
  const text = 'BOWL', n = text.length;
  const base = document.createElement('canvas'); base.width = W; base.height = H; const b = base.getContext('2d');
  const mask = document.createElement('canvas'); mask.width = W; mask.height = H; const m = mask.getContext('2d');
  /* the caps 60% of the panel's height; the word across 82% of its width, a condensed face widened to fill it (a
     wide fallback squeezed a little, then made smaller) */
  b.font = BOWL_FACE(100); const ref = b.measureText(text).actualBoundingBoxAscent || 72;
  let size = Math.round(100 * H * 0.6 / ref), ws, sum, gap, sx;
  const room = W * 0.82;
  for (let k = 0; ; k++) {
    b.font = BOWL_FACE(size); ws = [...text].map(ch => b.measureText(ch).width); sum = ws.reduce((a, v) => a + v, 0); gap = size * 0.07;
    sx = Math.max(0.86, Math.min(1.3, (room - gap * (n - 1)) / sum));
    const tw = sum * sx + gap * (n - 1); if (tw <= room + 0.5 || k === 4) break;
    size = Math.max(12, Math.floor(size * room / tw));
  }
  const asc = b.measureText(text).actualBoundingBoxAscent || size * 0.72, by = Math.round(H / 2 + asc / 2);
  b.fillStyle = hex(PAL.navy); b.fillRect(0, 0, W, H); b.fillStyle = hex(PAL.ember); b.fillRect(0, 0, W, 6); b.fillRect(0, H - 6, W, 6);
  m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  b.textAlign = m.textAlign = 'center'; b.textBaseline = m.textBaseline = 'alphabetic'; b.lineJoin = 'round';
  let px = (W - (sum * sx + gap * (n - 1))) / 2;
  const each = (fn) => { let p = px; [...text].forEach((ch, i) => { const cx = p + ws[i] * sx / 2; fn(ch, cx); p += ws[i] * sx + gap; }); };
  /* the glow off the letters, the ember rim, the amber face */
  b.save(); b.shadowColor = 'rgba(255,122,26,.75)'; b.shadowBlur = 9; b.fillStyle = hex(PAL.ember);
  each((ch, cx) => { b.save(); b.translate(cx, by); b.scale(sx, 1); b.font = BOWL_FACE(size); b.fillText(ch, 0, 0); b.restore(); }); b.restore();
  each((ch, cx) => { b.save(); b.translate(cx, by); b.scale(sx, 1); b.font = BOWL_FACE(size); b.lineWidth = Math.max(3, size * 0.075); b.strokeStyle = hex(PAL.ember); b.strokeText(ch, 0, 0); b.fillStyle = hex(PAL.honey); b.fillText(ch, 0, 0); b.restore(); });
  each((ch, cx) => { m.save(); m.translate(cx, by); m.scale(sx, 1); m.font = BOWL_FACE(size); m.fillStyle = '#fff'; m.fillText(ch, 0, 0); m.restore(); });
  /* the bulbs: on a grid, wherever the face is wide enough around the point to hold one */
  const d = m.getImageData(0, 0, W, H).data, on = (xx, yy) => { xx |= 0; yy |= 0; return xx >= 0 && yy >= 0 && xx < W && yy < H && d[(yy * W + xx) * 4] >= 128; };
  const cell = 7, r = 2.6, cells = [];
  for (let yy = cell / 2; yy < H; yy += cell) for (let xx = cell / 2; xx < W; xx += cell) {
    if (on(xx, yy) && on(xx - r, yy) && on(xx + r, yy) && on(xx, yy - r) && on(xx, yy + r)) cells.push(xx, yy, (((xx + yy) / cell) | 0) % 3);
  }
  BOWL_ART = { W, H, have, base, cells };
  return BOWL_ART;
}
function drawBlade(t, phase) {
  const c = t.userData.canvas, x = c.getContext('2d'), W = c.width, H = c.height;
  x.fillStyle = hex(PAL.navy); x.fillRect(0, 0, W, H);
  x.fillStyle = hex(PAL.ember); x.fillRect(10, 10, W - 20, H - 20);
  x.fillStyle = hex(PAL.navy); x.fillRect(18, 18, W - 36, H - 36);
  /* the border of bulbs, chasing */
  const step = 18; let n = 0;
  const bulb = (bx, by) => { const lit = (n++ + phase) % 3 !== 2; x.fillStyle = lit ? hex(PAL.bulb) : hex(PAL.ox); x.beginPath(); x.arc(bx, by, 5, 0, 6.28); x.fill(); if (lit) { x.fillStyle = 'rgba(255,196,106,.4)'; x.beginPath(); x.arc(bx, by, 8, 0, 6.28); x.fill(); } };
  for (let yy = 14; yy < H - 8; yy += step) bulb(14, yy); for (let xx = 14 + step; xx < W - 8; xx += step) bulb(xx, H - 14); for (let yy = H - 14 - step; yy > 8; yy -= step) bulb(W - 14, yy); for (let xx = W - 14 - step; xx > 14; xx -= step) bulb(xx, 14);
  /* the words, stacked */
  x.fillStyle = hex(PAL.honey); x.textAlign = 'center'; x.textBaseline = 'middle';
  const words = ['KINGS', 'COUNTY', 'LANES'], lines = [];
  for (const w of words) for (const ch of w) lines.push(ch); lines.splice(5, 0, '·'); lines.splice(12, 0, '·');
  const fh = Math.floor((H - 60) / lines.length);
  x.font = '800 ' + Math.floor(fh * 0.92) + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
  lines.forEach((ch, i) => { const yy = 32 + i * fh + fh / 2; x.fillStyle = ch === '·' ? hex(PAL.pink) : hex(PAL.honey); x.fillText(ch, W / 2, yy); });
  t.needsUpdate = true;
}
function drawBowl(t, phase) {
  const c = t.userData.canvas, x = c.getContext('2d'), A = bowlArt(c.width, c.height), cells = A.cells;
  x.drawImage(A.base, 0, 0);
  for (let j = 0; j < cells.length; j += 3) {
    const xx = cells[j], yy = cells[j + 1], lit = (cells[j + 2] + phase) % 3 !== 0;
    if (lit) { x.fillStyle = 'rgba(255,243,214,.4)'; x.beginPath(); x.arc(xx, yy, 3.6, 0, 6.28); x.fill(); }
    x.fillStyle = lit ? '#FFF3D6' : hex(PAL.ember); x.beginPath(); x.arc(xx, yy, 2.1, 0, 6.28); x.fill();
  }
  t.needsUpdate = true;
}
/* the sky: a navy that goes teal at the horizon, with an orange breath of city under it, dithered, with stars.
   Under the horizon it paints the horizon's colour, so wherever the ground stops short the picture goes on in orange:
   uVoid swaps that for a colour of the checks' choosing (test/street/cost.mjs counts its pixels; there should be none).
   And with the street put away (uVoid.a = 2, streetShown below) the whole sky is the dark of the ground out there */
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uT: { value: 0 }, uVoid: { value: new THREE.Vector4(1, 0, 1, 0) } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT; uniform vec4 uVoid;
      float bayer(vec2 p){ vec2 q=floor(mod(p,4.0)); float x=q.x,y=q.y; return (mod(x+y*4.0+mod(x,2.0)*8.0+mod(y,2.0)*4.0,16.0)+0.5)/16.0; }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0);
        if(uVoid.a>1.5 || (uVoid.a>0.5 && d.y<0.0)){ gl_FragColor=vec4(uVoid.rgb,1.0); return; }
        vec3 top=vec3(0.03,0.07,0.15), mid=vec3(0.08,0.24,0.30), hor=vec3(0.75,0.36,0.14);
        vec3 col=mix(mid,top,smoothstep(0.05,0.6,h));
        col=mix(hor*0.9,col,smoothstep(0.0,0.14,h));
        /* a pink breath where the city is (toward -z) */
        col+=vec3(0.35,0.12,0.25)*smoothstep(0.3,0.0,h)*smoothstep(0.2,1.0,-d.z);
        vec2 sp=d.xz/(d.y+0.25)*140.0; vec2 cell=floor(sp); float st=step(0.985,hash(cell))*smoothstep(0.08,0.4,h)*step(length(fract(sp)-0.5),0.22); col+=vec3(st)*(0.5+0.5*sin(uT*2.0+hash(cell+1.0)*6.0));
        float dth=bayer(gl_FragCoord.xy); col=floor(col*18.0+dth)/18.0;
        gl_FragColor=vec4(col,1.0);
      }`,
  });
}


/* ---- the block ----
   The six fronts either side of the alley, their roofs, their fire escapes and the wash are street/houses.js's, built
   from the kit (street/kit.js). Here: the box that tilts, and the list of what is lettered out on the street. */
const NOINK = { ink: false };
const IRON = 0x1C2430;
/* a box that can tilt: a windshield, a bike's tube, a girder's brace; its ink, if any, follows the tilt */
function tbox(parent, x, y, z, w, h, d, color, o) {
  o = Object.assign({}, o || {}); const want = o.ink !== false; o.ink = false;
  const m = box(parent, x, y, z, w, h, d, color, o);
  if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.q) m.quaternion.copy(o.q);
  if (want) { const k = ink(m, false, o.inkT, o.inkForce); if (k) k.userData.st = m.userData.st; }
  return m;
}
/* what is lettered out here, kept so it can be drawn again when the sign's face arrives (the first draw on a cold
   cache is in a fallback; the marquee's two redraw themselves with their bulbs) */
const LETTERED = [];
const FONTS = { have: null };
function fontsIn() { try { return !document.fonts || (document.fonts.check('800 40px "Barlow Condensed"') && document.fonts.check('700 40px "Barlow Condensed"')); } catch (e) { return true; } }
function relitSigns() { for (const t of LETTERED) { const c = t.userData.canvas; t.userData.draw(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; } subwayRedraw(); }
function lettered(t) { LETTERED.push(t); return t; }


/* ---- the curb ----
   Parked cars at the curb (one of them a cab, on the hydrant, with a ticket under the wiper), street trees in their
   pits with the leaves turning and a few down on the slabs, a mailbox, a bike chained to the lamp, a manhole with its
   steam, a cat on the newspaper box, pigeons on the wash line. And now and then a car goes by in the far lane with its
   headlights on, in time with the road noise. Everything that stands still merges into the static draw. */
function tcyl(parent, x, y, z, r, h, color, o) {
  o = Object.assign({}, o || {}); const want = o.ink !== false; o.ink = false;
  const m = cyl(parent, x, y, z, r, h, color, o);
  if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
  if (want) { const k = ink(m, false, o.inkT, o.inkForce); if (k) k.userData.st = m.userData.st; }
  return m;
}
function ico(parent, x, y, z, s, color, o) {
  o = o || {};
  const m = new THREE.Mesh(UNIT.ico, mat(color)); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.userData.st = o.st !== false; m.userData.color = color; parent.add(m);
  if (o.ink !== false) { const k = ink(m, false, o.inkT); if (k) k.userData.st = m.userData.st; }
  return m;
}
/* a car, nose toward +x times dir; kind: 'sedan', 'cab', 'van'. Built around (cx, 0, cz); everything static unless st:false */
function car(parent, cx, cz, dir, kind, color, o) {
  o = o || {}; const st = o.st !== false, X = (dx) => cx + dx * dir, C = PAL, glass = C.glass;
  const van = kind === 'van', cab = kind === 'cab', W = van ? 1.95 : 1.8, R = van ? 0.36 : 0.33;
  const B = (dx, y, dz, w, h, d, col, oo) => box(parent, X(dx), y, cz + dz, w, h, d, col, Object.assign({ st }, oo || {}));
  if (van) {
    B(-0.5, 0.32, 0, 3.4, 1.62, W, color); B(1.85, 0.32, 0, 1.3, 0.62, W - 0.05, color, NOINK);
    B(1.25, 0.94, 0, 0.06, 0.6, W - 0.3, glass, { ink: false, rz: 0 });                                            /* the windshield */
    B(-0.5, 0.94, 0, 3.3, 0.02, W + 0.02, color, NOINK);
    for (const dz of [-1, 1]) B(1.0, 1.0, dz * (W / 2 + 0.005), 0.9, 0.5, 0.01, glass, NOINK);                   /* the cab windows */
    B(-2.2, 1.0, 0, 0.02, 0.5, W - 0.5, glass, NOINK);                                                             /* the back glass */
  } else {
    B(0, 0.3, 0, 4.3, 0.56, W, color); B(-0.375, 0.86, 0, 1.85, 0.56, W - 0.12, color);
    B(-0.375, 0.92, 0, 1.7, 0.42, W - 0.08, glass, NOINK);                                                         /* the side glass, proud */
    tbox(parent, X(0.95), 0.86, cz, 0.05, 0.69, W - 0.42, glass, { st, ink: false, rz: 0.62 * dir });              /* the windshield, raked back to the roof */
    tbox(parent, X(-1.75), 0.86, cz, 0.05, 0.72, W - 0.42, glass, { st, ink: false, rz: -0.68 * dir });            /* the back glass */
    if (cab) { B(-0.1, 1.42, 0, 0.5, 0.14, 0.24, C.paper2, { ink: false, emissive: C.honey, ei: 0.5 }); for (const dz of [-1, 1]) B(0, 0.5, dz * (W / 2 + 0.006), 3.6, 0.12, 0.01, C.ink, NOINK); }
  }
  for (const dx of [1.45, -1.45]) for (const dz of [-1, 1]) {
    tcyl(parent, X(dx) + 0.13, R, cz + dz * (W / 2 - 0.04), R, 0.26, C.ink, { st, rz: Math.PI / 2 });
    tcyl(parent, X(dx) + 0.14, R, cz + dz * (W / 2 - 0.04), R * 0.42, 0.28, C.steel, { st, rz: Math.PI / 2, ink: false });
  }
  const L = van ? 2.5 : 2.17;
  B(L, 0.42, 0, 0.1, 0.14, W + 0.04, C.steel, NOINK); B(-L, 0.42, 0, 0.1, 0.14, W + 0.04, C.steel, NOINK);        /* the bumpers */
  for (const dz of [-0.62, 0.62]) {
    B(L + 0.05, 0.72, dz, 0.03, 0.16, 0.34, o.lit ? C.lamp : C.paper2, { ink: false, emissive: o.lit ? C.lamp : C.paper2, ei: o.lit ? 1.4 : 0.1 });
    B(-L - 0.05, 0.72, dz, 0.03, 0.14, 0.34, C.red, { ink: false, emissive: C.red, ei: o.lit ? 1.2 : 0.25 });
  }
  B(-L - 0.07, 0.5, 0, 0.01, 0.14, 0.32, C.paper2, NOINK);                                                         /* the plate */
  for (const dz of [-1, 1]) B(0.9, 1.05, dz * (W / 2 + 0.08), 0.12, 0.1, 0.16, color, NOINK);                      /* the mirrors */
  if (o.ticket) B(1.3, 1.0, 0.45, 0.12, 0.004, 0.2, C.ember, NOINK);                                                /* the ticket under the wiper */
  if (st && o.solid !== false) solid(cx, 0, cz, van ? 4.8 : 4.5, van ? 1.9 : 1.4, W + 0.1, 'metal');
}
/* a street tree in its pit: iron guard, a trunk that forks, October leaves, a few on the ground */
function tree(S, x, z, seed) {
  const C = PAL; let sd = seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  box(S, x, 0, z, 1.5, 0.012, 1.5, 0x1A1410, NOINK);
  for (const [ox, oz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) cyl(S, x + ox, 0, z + oz, 0.03, 0.55, IRON, NOINK);
  for (const [ox, oz, w, d] of [[0, -0.75, 1.5, 0.04], [0, 0.75, 1.5, 0.04], [-0.75, 0, 0.04, 1.5], [0.75, 0, 0.04, 1.5]]) { box(S, x + ox, 0.52, z + oz, w, 0.04, d, IRON, NOINK); box(S, x + ox, 0.26, z + oz, w, 0.03, d, IRON, NOINK); }
  /* the crown starts over the street lenses (3.3 m up): until v0.2.41 it hung at their height, and a lens passing a
     tree had a faceful of leaves */
  const UP = 1.7;
  cyl(S, x, 0, z, 0.16, 2.7 + UP, C.deck, { six: true });
  const lean = 0.35 + rnd() * 0.2;
  tcyl(S, x, 2.6 + UP, z, 0.1, 1.3, C.deck, { six: true, rz: lean, ink: false }); tcyl(S, x, 2.5 + UP, z, 0.09, 1.2, C.deck, { six: true, rz: -lean * 0.8, rx: 0.3, ink: false });
  const cols = [C.ember, C.honey, C.crayon, C.olive, C.honey, C.ember];
  for (let i = 0; i < 7; i++) {
    const a = rnd() * 6.28, r = i === 0 ? 0 : 0.6 + rnd() * 0.9, sc = i === 0 ? 2.3 : 1.2 + rnd() * 0.9;
    ico(S, x + Math.cos(a) * r, 3.9 + UP + (rnd() - 0.3) * 1.1, z + Math.sin(a) * r * 0.8, sc, cols[(seed + i) % cols.length], { rx: rnd() * 3, ry: rnd() * 3 });
  }
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 0.9 + rnd() * 2.2; box(S, x + Math.cos(a) * r, 0.002, z + Math.sin(a) * r * 0.6, 0.16, 0.012, 0.1, cols[(seed * 3 + i) % cols.length], { ink: false, ry: rnd() * 3 }); }
  solid(x, 0, z, 1.6, 0.55, 1.6, 'metal', { noCam: true }); solid(x, 0, z, 0.4, 4.6, 0.4, 'wood', { noCam: true });
}
function mailbox(S, x, z) {
  const C = PAL, blue = 0x2A4C8A;
  box(S, x, 0, z, 0.5, 0.3, 0.4, C.ink2, NOINK); box(S, x, 0.3, z, 0.64, 0.72, 0.52, blue);
  tcyl(S, x + 0.32, 1.02, z, 0.26, 0.64, blue, { rz: Math.PI / 2 });
  box(S, x, 0.62, z - 0.265, 0.5, 0.3, 0.012, 0x1E3A6E, NOINK); box(S, x, 0.9, z - 0.27, 0.46, 0.04, 0.02, C.steel, NOINK);
  solid(x, 0, z, 0.7, 1.3, 0.6, 'metal');
}
/* a bike chained to a post at (px, pz); it runs along z, leaning on the post */
function bike(S, px, pz) {
  const C = PAL, x = px + 0.42, y0 = 0.33, zr = pz + 0.55, zf = pz - 0.55, lean = -0.18;
  const T = (z0, y0_, z1, y1, r, col) => { const dz = z1 - z0, dy = y1 - y0_, L = Math.hypot(dz, dy); tbox(S, x, y0_, z0, r, L, r, col, { ink: false, rx: Math.atan2(dz, dy), rz: lean }); };
  for (const zz of [zr, zf]) { tcyl(S, x + 0.02, y0, zz, 0.33, 0.04, C.ink, { rz: Math.PI / 2 + lean, ink: false }); tcyl(S, x + 0.025, y0, zz, 0.27, 0.05, C.steel, { rz: Math.PI / 2 + lean, ink: false }); }
  const red = C.red;
  T(zr, y0, zr - 0.35, 0.95, 0.035, red); T(zr - 0.35, 0.95, zf + 0.1, 1.0, 0.035, red); T(zr - 0.35, 0.95, zr - 0.8, 0.36, 0.035, red);
  T(zr - 0.8, 0.36, zf + 0.1, 1.0, 0.035, red); T(zr, y0, zr - 0.8, 0.36, 0.03, red); T(zf + 0.1, 1.0, zf, y0, 0.03, C.steel);
  box(S, x, 1.0, zr - 0.35, 0.08, 0.05, 0.26, C.ink, NOINK); box(S, x, 1.02, zf + 0.12, 0.44, 0.03, 0.03, C.steel, NOINK);
  tcyl(S, x + 0.02, 0.36, zr - 0.8, 0.09, 0.05, C.ink, { rz: Math.PI / 2 + lean, ink: false });
  tbox(S, px + 0.2, 0.8, pz, 0.04, 0.5, 0.04, C.steel, { ink: false, rz: -1.2 });                                 /* the chain to the post */
  solid(x, 0, pz, 0.5, 1.0, 1.9, 'metal');
}
function cat(S, x, y, z, dir) {
  const C = PAL, X = (d) => x + d * dir;
  box(S, x, y, z, 0.46, 0.2, 0.2, C.ink); box(S, X(0.26), y + 0.08, z, 0.2, 0.18, 0.18, C.ink, NOINK);
  for (const dz of [-0.06, 0.06]) box(S, X(0.28), y + 0.26, z + dz, 0.07, 0.07, 0.05, C.ink, NOINK);
  for (const dz of [-0.045, 0.045]) box(S, X(0.36), y + 0.17, z + dz, 0.005, 0.03, 0.03, C.honey, { ink: false, emissive: C.honey, ei: 0.9 });
  tbox(S, X(-0.24), y + 0.06, z + 0.06, 0.04, 0.32, 0.04, C.ink, { ink: false, rx: 0.9 * dir, rz: 0.4 });
}
function pigeon(S, p, dir) {
  const C = PAL, g = 0x6E7580;
  box(S, p.x, p.y + 0.01, p.z, 0.22, 0.13, 0.13, g, { ink: false, ry: dir > 0 ? 0 : Math.PI });
  box(S, p.x + 0.11 * dir, p.y + 0.1, p.z, 0.08, 0.08, 0.08, 0x3A4A5A, NOINK); box(S, p.x + 0.16 * dir, p.y + 0.11, p.z, 0.04, 0.02, 0.02, C.honey, NOINK);
}
/* the manhole in the road, with three breaths of steam that rise and thin out */
function manhole(G, S, x, z) {
  cyl(S, x, -0.115, z, 0.46, 0.02, 0x3A4048, { ink: false }); cyl(S, x, -0.113, z, 0.36, 0.014, 0x262B36, { ink: false });
  const tex = softTex(0.95, 0.86, 0.72, 1);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xE8D8C8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(x, 0.2, z); sp.scale.setScalar(0.8); sp.userData = { x, z, ph: i / 3, dur: 3.4 + i * 0.5, drift: (i - 1) * 0.35 }; G.add(sp); STREET.steam.push(sp);
  }
}
/* the car that goes by: one merged mesh, headlights, a lamp that sweeps the facade; it waits in the wings at x=-60,
   not drawn. Its lamp hangs from the scene, not from the car or the street: a lit material's program is built for how
   many lamps there are, so one that left the scene with the street (which is put away on a lane) had every material
   in view built again the first time */
function passingCar(G) {
  const g = new THREE.Group();
  car(g, 0, 0, 1, 'sedan', PAL.denim, { lit: true, solid: false });
  mergeStatic(g);                                   /* merged at the origin, then parked in the wings */
  g.position.set(-60, -0.12, 0);
  const beam = (dz, col, sc) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.86, 0.6, 1), color: col, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(sc); sp.position.set(2.25, 0.72, dz); g.add(sp); return sp; };
  beam(-0.62, PAL.lamp, 1.4); beam(0.62, PAL.lamp, 1.4);
  for (const dz of [-0.62, 0.62]) { const sp = beam(dz, 0xFF4040, 0.7); sp.position.x = -2.25; }
  const light = new THREE.PointLight(0xFFD9A8, 0, 34, 2); light.position.set(-60, 0.88, 0); scene.add(light);
  g.visible = false; G.add(g);
  STREET.car = { g, light, t: 0, on: false, dir: 1, d: 4, lane: Z0 - 19.2 };
}
/* called with the road noise (main.js's ambientTick): returns the pass the sound should follow, or null for no car
   (someone is standing in the far lane, or one is already going by). dir is the way the car moves on the screen. */
export function streetCarBy() {
  const c = STREET.car; if (!c || c.on || P.z < Z0 - 16.6) return null;
  c.on = true; c.t = 0; c.dir = Math.random() < 0.5 ? -1 : 1; c.d = 3.6 + Math.random() * 0.8;
  c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; c.g.position.set(-36 * c.dir, -0.12, c.lane); c.g.visible = true;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  return { dir: Math.sign(c.dir * right.x) || 1, d: c.d };
}
function carPark() { const c = STREET.car; c.on = false; c.light.intensity = 0; c.g.visible = false; c.g.position.set(-60, -0.12, 0); }
function carTick(dt) {
  const c = STREET.car; if (!c || !c.on) return;
  c.t += dt; const u = c.t / c.d;
  if (u >= 1) { carPark(); return; }
  const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);        /* in and out: a car that slows a touch for the block */
  c.g.position.x = (-36 + 72 * (0.15 + 0.7 * u + 0.15 * e)) * c.dir;
  c.light.position.set(c.g.position.x + 3.4 * c.dir, 0.88, c.lane); c.light.intensity = 160 * Math.sin(Math.PI * u);
}

/* a piece of the facade around the entrance, its brick lined up with the rest (the uv the one plane had there) */
function facadePiece(material, x0, x1, y0, y1, FH) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) { const X = cx - pos.getX(i), Y = cy + pos.getY(i); uv.setXY(i, (13 - X) / 26, Y / FH); }
  const m = new THREE.Mesh(g, material); m.position.set(cx, cy, Z0 - 0.31); m.rotation.y = Math.PI; return m;
}

/* ---- the el ----
   The J runs over the road the way it runs over Broadway at the Junction: two rows of steel columns down the street,
   cross-girders between each pair, a deck eleven metres wide and seven up with the lattice under it, two tracks and
   their railings on top. The street cameras see its underside: dark steel, sodium lamps hung from it, the braces'
   shadows on the asphalt. Everything that stands still merges into the static draw; the shadow, the lamp glows and
   the train are their own. */
const EL = { y: 6.6, z0: Z0 - 12, z1: Z0 - 23, cols: [Z0 - 13.2, Z0 - 21.6], tracks: [Z0 - 15.2, Z0 - 19.8] };
EL.ride = EL.tracks[0];                      /* the train runs the near track: from the curb its roof and windows show over the deck's edge; the far track is behind it */
const GIRDER = 0x1C2430, DECK = 0x14191F, RUST = 0x3A2A26;
/* the braces' shadows on the road: stripes across the width, with a lighter gap between (the night asphalt is dark
   already, so the stripes stay a texture, not a hole) */
function latticeShadowTex() {
  return canvasTex(256, 64, (x, W, H) => {
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(4,6,10,.62)'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(44,50,60,.55)';
    for (let i = 0; i < 8; i++) { const sx = i * 32; x.beginPath(); x.moveTo(sx + 6, 0); x.lineTo(sx + 26, 0); x.lineTo(sx + 26 + 14, H); x.lineTo(sx + 6 + 14, H); x.closePath(); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 4, W, 3); x.fillRect(0, H - 7, W, 3);
  }, { repeat: [12, 1] });
}
/* a column: an I-beam from a web and two flanges, a foot on the road */
function column(S, x, z) {
  box(S, x, -0.12, z, 0.9, 0.16, 0.9, PAL.concrete, NOINK);
  box(S, x, 0, z, 0.2, EL.y, 0.44, GIRDER);
  box(S, x - 0.19, 0, z, 0.1, EL.y, 0.5, GIRDER, NOINK); box(S, x + 0.19, 0, z, 0.1, EL.y, 0.5, GIRDER, NOINK);
  box(S, x, 0.04, z, 0.52, 0.5, 0.56, RUST, NOINK);
  if (Math.abs(x) < 30) solid(x, 0, z, 0.56, EL.y, 0.56, 'metal');                   /* the ones past the block's ends stand in the fog, out of reach */
}
function buildEl(G, S) {
  const C = PAL, y = EL.y, zc = (EL.z0 + EL.z1) / 2, wz = EL.z0 - EL.z1, X = RUN + 4, LINE = [[-X, -60], [-60, 60], [60, X]];      /* the line runs on past the block's ends, into the fog: the 120 m it always had, and a run more at each end */
  /* the columns, every eight metres, and the cross-girder over each pair. The near row skips the bay by the alley's
     door: the manhole is there, and the street camera stands there looking back at the sidewalk */
  for (let x = -RUN; x <= RUN; x += 8) {
    for (const z of EL.cols) if (!(x === -4 && z === EL.cols[0])) column(S, x, z);
    box(S, x, y - 0.4, zc, 0.5, 0.4, wz - 0.6, GIRDER, NOINK);
    box(S, x, y - 0.6, zc, 0.3, 0.2, wz - 1.0, GIRDER, NOINK);
  }
  /* the deck, and the girders along its edges */
  runBoxes(S, y, zc, 0.5, wz, DECK, NOINK, LINE);
  for (const z of [EL.z0 - 0.3, EL.z1 + 0.3]) runBoxes(S, y - 0.5, z, 0.5, 0.3, GIRDER, NOINK, LINE);
  for (const z of [EL.cols[0] + 0.1, EL.cols[1] - 0.1]) runBoxes(S, y - 0.3, z, 0.3, 0.36, GIRDER, NOINK, LINE);
  /* the lattice under the deck: braces leaning one way then the other across each bay */
  const run = 4.0, len = Math.hypot(run, 2.6);
  for (let x = -28; x < 28; x += run) for (const [z, k] of [[EL.cols[0] - 1.6, 0], [zc, 1], [EL.cols[1] + 1.6, 2]]) {
    const dir = ((x / run + k) & 1) ? 1 : -1;
    tbox(S, x + run / 2, y - 1.3, z, len, 0.14, 0.14, GIRDER, { ink: false, rz: dir * Math.atan2(2.6, run) });
  }
  for (let x = -28; x <= 28; x += 4) box(S, x, y - 0.5, zc, 0.12, 0.5, wz - 0.4, GIRDER, NOINK);
  /* the tracks: ties every 1.2 metres over the block (half as many beyond it), two rails each; the ballast between */
  for (const tz of EL.tracks) {
    runBoxes(S, y + 0.5, tz, 0.22, 3.2, RUST, NOINK, LINE);
    for (let x = -X + 0.6; x <= X; x += Math.abs(x) < 29.5 ? 1.2 : 2.4) box(S, x, y + 0.5, tz, 0.26, 0.26, 2.6, 0x4A3C30, NOINK);
    for (const dz of [-0.72, 0.72]) runBoxes(S, y + 0.5, tz + dz, 0.2, 0.12, C.steel, NOINK, LINE);
  }
  /* the railings along both edges */
  for (const z of [EL.z0 + 0.15, EL.z1 - 0.15]) {
    for (let x = -X; x <= X; x += Math.abs(x) < 30 ? 2 : 4) box(S, x, y + 0.5, z, 0.08, 1.0, 0.08, GIRDER, NOINK);
    runBoxes(S, y + 1.45, z, 0.07, 0.07, GIRDER, NOINK, LINE); runBoxes(S, y + 0.95, z, 0.05, 0.05, GIRDER, NOINK, LINE);
  }
  /* the shadow on the road: a plane just above the asphalt, the stripes of the braces across it */
  const sh = new THREE.Mesh(runGeo(10), decal(toonMat({ map: latticeShadowTex(), transparent: true, opacity: 0.4, depthWrite: false })));   /* a toon material, so it snaps with the road under it; pulled forward in depth, since it does not snap the same */
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, -0.105, (EL.z0 - 0.5 + EL.z1 + 0.5) / 2); G.add(sh);
  /* the sodium lamps under the deck: a fixture, a glow that flickers with the street's */
  const lamps = [];
  for (const lx of [-21, -7, 7, 21]) {
    box(S, lx, y - 0.6, zc - 1.4, 0.2, 0.6, 0.2, GIRDER, NOINK); box(S, lx, y - 0.9, zc - 1.4, 0.7, 0.3, 0.5, C.ink2);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.78, 0.45, 1), color: C.sodium, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.scale.setScalar(2.7); g.position.set(lx, y - 0.5, zc - 1.4); G.add(g); STREET.lamps.push(g); lamps.push(g);
  }
  /* the train: six cars in one merged mesh, built at the origin, set on its track and parked in the wings */
  const t = new THREE.Group();
  const L = 18, Wc = 3.0, gap = 0.5, ty = 0.0;                    /* the group sits on the track: its floor is at y 0 */
  for (let i = 0; i < 6; i++) {
    const cx = (i - 2.5) * (L + gap);
    box(t, cx, ty, 0, L, 3.6, Wc, C.steel, { st: true });
    box(t, cx, ty + 1.0, 0, L + 0.02, 0.5, Wc + 0.04, C.ink, { st: true, ink: false });                                /* the dark band under the windows */
    box(t, cx, ty + 3.6, 0, L - 0.4, 0.2, Wc - 0.6, C.ink2, { st: true, ink: false });                                 /* the roof's rib */
    for (const dz of [-1, 1]) {
      for (let k = 0; k < 14; k++) box(t, cx - L / 2 + 0.9 + k * 1.22, ty + 1.3, dz * (Wc / 2 + 0.01), 0.8, 0.9, 0.02, C.honey, { st: true, ink: false, emissive: C.honey, ei: 0.9 });
      box(t, cx - L / 2 + 0.3, ty + 0.2, dz * (Wc / 2 + 0.01), 0.9, 2.6, 0.02, C.ink2, { st: true, ink: false }); box(t, cx + L / 2 - 0.3, ty + 0.2, dz * (Wc / 2 + 0.01), 0.9, 2.6, 0.02, C.ink2, { st: true, ink: false });   /* the doors at each end */
    }
    for (const dx of [-5.5, 5.5]) box(t, cx + dx, ty - 0.55, 0, 2.6, 0.55, Wc - 0.6, C.ink, { st: true, ink: false });   /* the bogies */
  }
  mergeStatic(t);
  const end = (x, col, sc) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.86, 0.6, 1), color: col, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(sc); sp.position.set(x, ty + 2.6, 0); t.add(sp); return sp; };
  const head = end(3 * (L + gap), C.honey, 2.0), tail = end(-3 * (L + gap), 0xFF4040, 1.2);
  t.position.set(-200, y + 0.7, EL.ride); t.visible = false; G.add(t);                 /* in the wings, and not drawn there: a navy box in the far fog otherwise */
  STREET.el = { train: t, head, tail, lamps, shadow: sh, t: 0, on: false, dir: 1, d: 10, next: 25 + Math.random() * 20, len: 6 * (L + gap) };
}
function elPark() { const e = STREET.el; e.on = false; e.train.visible = false; e.train.position.x = -200; }
/* a train crosses: dir is the way it moves (+1 toward +x, or at random), d the seconds it takes. Returns the pass the
   sound should follow (dir as it crosses the screen, like streetCarBy), or null if one is already going. The run is
   long enough for the whole train to be out in the fog at either end: the block is 60 wide, the train 111 long. */
const EL_RUN = 60 + 54 + 20;
export function streetTrainBy(dir, d) {
  const e = STREET.el; if (!e || e.on) return null;
  e.on = true; e.t = 0; e.dir = dir || (Math.random() < 0.5 ? -1 : 1); e.d = d || 9 + Math.random() * 3;
  e.head.position.x = (e.len / 2) * e.dir; e.tail.position.x = -(e.len / 2) * e.dir;
  e.train.position.x = -EL_RUN * e.dir; e.train.visible = true;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  return { dir: Math.sign(e.dir * right.x) || 1, d: e.d };
}
function elTick(dt, outside) {
  const e = STREET.el; if (!e) return;
  if (!e.on) {
    /* the timetable: one now and then, while the street can be seen */
    e.next -= dt;
    if (e.next <= 0 && outside) { const r = streetTrainBy(); if (r && AU.elTrain) AU.elTrain(r.dir, r.d); e.next = 70 + Math.random() * 50; }
    return;
  }
  e.t += dt; const u = e.t / e.d;
  if (u >= 1) { elPark(); e.next = 70 + Math.random() * 50; return; }
  e.train.position.x = EL_RUN * (2 * u - 1) * e.dir;                 /* a steady run: a train through a station it does not stop at */
}


/* the sidewalk's slab: the block's own 60 m with the subway stair's opening cut out of it (street/subway.js builds
   the stair; its first nosing is the opening's edge), as it always lay, and the runs past the block's ends. The
   planes are laid flat with their +y toward the curb */
function sidewalkGeo() {
  const sh = new THREE.Shape(); sh.moveTo(-30, -4.2); sh.lineTo(30, -4.2); sh.lineTo(30, 4.2); sh.lineTo(-30, 4.2); sh.closePath();
  const cz = Z0 - 4.5, h = new THREE.Path(), hx0 = SUBWAY.x0, hx1 = SUBWAY.x1 + 0.05, hz0 = SUBWAY.zc - SUBWAY.w / 2, hz1 = SUBWAY.zc + SUBWAY.w / 2;
  h.moveTo(hx0, cz - hz1); h.lineTo(hx1, cz - hz1); h.lineTo(hx1, cz - hz0); h.lineTo(hx0, cz - hz0); h.closePath(); sh.holes.push(h);
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + 4.2) / 8.4);
  uv.needsUpdate = true;
  return mergeGeometries([g, runGeo(8.4, RUNS.filter(([a]) => a !== -30))], false);
}

/* ---- the plain buildings past the block ----
   What a lens sees beyond the block's two ends and across the street: brick masses nine to sixteen metres tall with a
   few windows lit, along the sidewalk past both ends (a side street's gap at each corner, closed at its back), in a
   row across the street beyond the strip, and a taller row shutting the view 116 m out either way, where the fog has
   everything. One mesh, one draw: a sheet of windows that repeats (each building starts somewhere else on it), tinted
   a building at a time; the lit windows are the sheet's own light. Nobody walks here. */
function massTex() {
  const N = 8, CELL = 16, W = N * CELL, lit = []; let sd = 4242;
  for (let i = 0; i < N * N; i++) { sd = (sd * 16807) % 2147483647; lit.push(sd % 100 < 24 ? (sd % 9 < 6 ? 1 : 2) : 0); }
  const paint = (glow) => canvasTex(W, W, (x) => {
    x.fillStyle = glow ? '#000000' : '#D9D2C8'; x.fillRect(0, 0, W, W);
    if (!glow) { x.fillStyle = 'rgba(0,0,0,.07)'; for (let r = 0; r * 4 < W; r++) x.fillRect(0, r * 4, W, 1); }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = lit[r * N + c], px = c * CELL + 5, py = r * CELL + 4;
      if (glow && !k) continue;
      x.fillStyle = k === 1 ? hex(PAL.honey) : k === 2 ? hex(PAL.tealLt) : '#262A36'; x.fillRect(px, py, 6, 8);
      if (!glow) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(px - 1, py + 8, 8, 1); x.fillRect(px + 3, py, 1, 8); }       /* the sill, the mullion */
    }
  }, { repeat: [1, 1] });
  return { map: paint(false), glow: paint(true) };
}
/* one building: a box on the dark ground, its four walls laid on the window sheet at 1.6 m a bay and 3 m a floor
   (so every building's windows are the same size), its roof a texel of bare wall */
function massGeo(x0, x1, z0, z1, h, tint, seed) {
  const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = uv.count, ACROSS = 1.6 * 8, UPTO = 3.0 * 8;
  const ou = (seed % 8) / 8, ov = ((seed >> 3) % 8) / 8, c = new THREE.Color(tint), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / 4);                                           /* the box's faces, four corners each: +x -x +y -y +z -z */
    if (f === 2 || f === 3) uv.setXY(i, 0.5 / 128, 1 - 0.5 / 128); else uv.setXY(i, ou + uv.getX(i) * (f < 2 ? d : w) / ACROSS, ov + uv.getY(i) * h / UPTO);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate((x0 + x1) / 2, h / 2 - 0.8, (z0 + z1) / 2);                 /* its foot through the dark ground, not on it: no crack at the kerb */
  return g;
}
function buildMasses(G) {
  const geos = [], TINTS = [0x6A4444, 0x4A323C, 0x8A4A44, 0x4A5666, 0x7A5640, 0x54424E]; let sd = 977;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, tint = () => TINTS[Math.floor(rnd() * TINTS.length)], seed = () => Math.floor(rnd() * 64);
  /* a row of them from a to b along one axis ('x' or 'z'), each 7 to 12 m of it (the last takes what is left) */
  const row = (a, b, lo, hi, place) => { let p = a; while (p < b - 0.01) { let run = 7 + rnd() * 5; if (b - p - run < 5) run = b - p; place(p, p + run, lo + rnd() * (hi - lo)); p += run; } };
  const line = Z0 - 0.31;
  for (const [xa, xb] of [[-RUN, -31], [31, RUN]]) row(xa, xb, 9, 16, (x0, x1, h) => geos.push(massGeo(x0, x1, line, Z0 + 10, h, tint(), seed())));       /* along the sidewalk, past both ends */
  for (const sx of [-1, 1]) geos.push(massGeo(sx > 0 ? 27 : -31, sx > 0 ? 31 : -27, Z0 + 3.5, Z0 + 11, 12.5, tint(), seed()));                               /* the back of the side street at each corner */
  row(-RUN, RUN, 9, 16, (x0, x1, h) => geos.push(massGeo(x0, x1, Z0 - 34, Z0 - 27.4, h, tint(), seed())));                                                  /* across the street */
  for (const sx of [-1, 1]) row(Z0 - 64, Z0 + 22, 14, 26, (z0, z1, h) => geos.push(massGeo(sx > 0 ? SHUT : -SHUT - 10, sx > 0 ? SHUT + 10 : -SHUT, z0, z1, h, tint(), seed())));   /* shutting the view, out in the fog */
  const T = massTex();
  const m = new THREE.Mesh(mergeGeometries(geos, false), toonMat({ map: T.map, emissive: 0xffffff, emissiveMap: T.glow, emissiveIntensity: 0.8, vertexColors: true })); m.frustumCulled = false; G.add(m);
}

/* RG, RS: the room's live group and statics (the entrance goes there: its doors are seen from inside). G, S: the
   street's own, which are put away where the street cannot be seen */
export function buildStreet(RG, RS, G, S) {
  const C = PAL;
  /* the sky over everything */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 14), skyMaterial()); sky.frustumCulled = false; scene.add(sky); STREET.sky = sky;
  /* it stays round whatever lens draws it: the lenses go past the block's ends now, and 30 m off its middle the
     sphere's far side was beyond what the lens draws (160 m). And it is drawn first and in front of nothing: at 130 m
     it stood in front of whatever was further off (the ground and the buildings out in the fog) */
  sky.renderOrder = -1000; sky.onBeforeRender = (r, sc, camera) => { sky.matrixWorld.setPosition(camera.position); };
  scene.background = null;

  /* the ground: a sidewalk (with the subway stair's opening cut out of it), a curb, the street */
  const walk = new THREE.Mesh(sidewalkGeo(), toonMat({ map: slabTex(), color: 0xffffff })); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.001, Z0 - 4.5); G.add(walk);
  runBoxes(S, -0.12, Z0 - 8.9, 0.12, 0.4, C.curb, NOINK);         /* the curb, from the sidewalk's edge out (it ran 10 cm in under the slabs, a millimetre below them) */
  const road = new THREE.Mesh(runGeo(14), toonMat({ map: asphaltTex(), color: 0xffffff })); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.119, Z0 - 16); G.add(road);
  /* the slab under the sidewalk, in pieces round the stair's well, and a strip beyond the road (it runs in under the
     feet of the buildings across the street). None of it under the road itself: the road lay a millimetre over it and
     the two traded places under the snap, as the carpet did inside (floorplan.js has the rule). Nor past the room's
     front wall: it ran 3 m in under the carpet */
  const wz0 = SUBWAY.zc - SUBWAY.w / 2 - 0.3, wz1 = SUBWAY.zc + SUBWAY.w / 2 + 0.3, wx0 = SUBWAY.x0 - 0.3, wx1 = SUBWAY.x1 + 0.3;      /* the well, and the tub round it */
  runBoxes(S, -0.3, Z0 - 25.3, 0.18, 4.6, C.asphalt, NOINK);
  runBoxes(S, -0.3, (Z0 - 9 + wz0) / 2, 0.18, wz0 - (Z0 - 9), C.asphalt, NOINK); runBoxes(S, -0.3, (wz1 + Z0) / 2, 0.18, Z0 - wz1, C.asphalt, NOINK);
  runBoxes(S, -0.3, (wz0 + wz1) / 2, 0.18, wz1 - wz0, C.asphalt, NOINK, [[-RUN, -57], [-57, -30], [-30, wx0], [wx1, 30], [30, 57], [57, RUN]]);
  for (const sx of [-1, 1]) box(S, sx * 29, -0.3, Z0 + 1.8, 4, 0.18, 3.6, C.asphalt, NOINK);                    /* the side street's first metres, at each corner */
  /* the dark ground under everything else outside: well below the street's own surfaces, reaching in under their
     ends, and nowhere near a lens (it is in big pieces, which swim). Level with the street and edge to edge, the snap
     opened a pixel's crack along every seam and the orange under the horizon showed through. Its pieces overlap each
     other: the same colour at the same height */
  const DARK = 0x0B0E13, gy = -0.7, gh = 0.1, zN = Z0 + 6, zF = Z0 - FAR;
  for (const sx of [-1, 1]) {
    for (const [a, b] of [[RUN - 2, 100], [100, FAR]]) box(S, sx * (a + b) / 2, gy, (zN + 20 + zF) / 2, b - a, gh, zN + 20 - zF, DARK, NOINK);      /* past the ends, on behind the house line as far as the buildings that shut the view */
    for (const [a, b] of [[13, 48], [48, RUN - 1]]) box(S, sx * (a + b) / 2, gy, (Z0 + 0.2 + zN) / 2, b - a, gh, zN - (Z0 + 0.2), DARK, NOINK);       /* under the houses */
  }
  box(S, 0, gy, (Z0 - 30 + zF) / 2, (RUN - 1) * 2, gh, Z0 - 30 - zF, DARK, NOINK);                                                                   /* behind the row across the street */
  buildMasses(G);
  solid(0, -1, Z0 - 23.2, 60, 4, 0.4, 'wall', { noCam: true });                          /* the far side of the street is as far as the evening goes */
  solid(-30.2, -1, Z0 - 10, 0.4, 4, 30, 'wall', { noCam: true }); solid(30.2, -1, Z0 - 10, 0.4, 4, 30, 'wall', { noCam: true });

  /* the facade: brick above a teal-tiled base, two windows glowing either side, and the entrance cut into it: the
     glass doors, the sidelights with their posters and the readerboard are the front door's menu (menu/props.js) */
  const brick = toonMat({ map: brickTex(C.brick), color: 0xffffff }), FH = ROOM.h + 2.2, E = ENTRY;
  for (const [x0, x1, y0, y1] of [[-13, E.x0, 0, FH], [E.x1, 13, 0, FH], [E.x0, E.x1, E.top, FH]]) G.add(facadePiece(brick, x0, x1, y0, y1, FH));
  for (const [x0, x1] of [[-13, E.x0], [E.x1, 13]]) box(S, (x0 + x1) / 2, 0, Z0 - 0.42, x1 - x0, 1.1, 0.12, C.tealDk, { ink: false });
  box(S, 0, ROOM.h + 2.2, Z0 - 0.3, 26.4, 0.4, 0.5, C.ink2);                                       /* the cornice */
  buildEntrance(RG, RS, Z0);
  for (const wx of [-4.2, 4.2, -8.4, 8.4]) { box(S, wx, 1.3, Z0 - 0.5, 2.4, 1.6, 0.06, C.honey, { ink: false, emissive: C.ember, ei: 0.7 }); box(S, wx, 1.2, Z0 - 0.56, 2.7, 0.12, 0.1, C.ink); box(S, wx, 2.9, Z0 - 0.56, 2.7, 0.12, 0.1, C.ink); }
  /* BOWL in bulbs over the door (the readerboard under it is the entrance's) */
  const bowlTex = canvasTex(256, 96, (x) => { x.fillStyle = hex(C.navy); x.fillRect(0, 0, 256, 96); }); STREET.bowlTex = bowlTex;
  /* mipmapped: seen from the sidewalk the sign is smaller than its texture, and every-other-texel sampling broke its letters up */
  bowlTex.generateMipmaps = true; bowlTex.minFilter = THREE.LinearMipmapLinearFilter; drawBowl(bowlTex, 0);
  box(S, 0, 3.15, Z0 - 0.75, 5.6, 2.1, 0.5, C.ink2);
  /* (the sign's face, and the blade's two, hang a centimetre off their boxes: pulled forward in depth, render.js decal) */
  const bowl = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.95), decal(toonMat({ map: bowlTex, emissive: 0xffffff, emissiveMap: bowlTex, emissiveIntensity: 1.0 }))); bowl.position.set(0, 4.2, Z0 - 1.01); bowl.rotation.y = Math.PI; G.add(bowl); STREET.bowl = bowl;
  crispFace(bowl);                   /* the title over the door: drawn at the screen's pixels while the front door is the menu, as the menu's faces are (render.js CRISP) */
  /* the blade: out from the wall, two faces, chaser bulbs */
  const bt = canvasTex(128, 768, (x) => { x.fillStyle = hex(C.navy); x.fillRect(0, 0, 128, 768); }); STREET.bladeTex = bt; drawBlade(bt, 0);
  const bladeMat = decal(toonMat({ map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 1.0 }));
  const blade = new THREE.Group(); blade.position.set(4.2, 0, Z0 - 1.1); G.add(blade); STREET.blade = blade;
  box(S, 4.2, 3.4, Z0 - 1.1, 0.26, 6.3, 1.26, C.ink2);
  for (const sgn of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 6.1), bladeMat); f.position.set(4.2 + sgn * 0.14, 6.55, Z0 - 1.1); f.rotation.y = sgn > 0 ? Math.PI / 2 : -Math.PI / 2; G.add(f); crispFace(f); }
  box(S, 4.2, 5.0, Z0 - 0.5, 0.12, 0.12, 0.9, C.steel, { ink: false }); box(S, 4.2, 8.6, Z0 - 0.5, 0.12, 0.12, 0.9, C.steel, { ink: false });
  box(S, 4.2, 9.7, Z0 - 1.1, 0.5, 0.4, 0.5, C.ember, { emissive: C.ember, ei: 0.8 });                   /* the finial */

  /* the neighbours: three fronts either side of the alley, their fire escapes, the wash out on the lines (street/houses.js).
     Their low parts are a group a side; those, the windows' mesh and the brick's are put away from inside the room
     (streetLow) */
  STREET.signs = LETTERED; STREET.relit = relitSigns;
  { const N = buildNearSide(G, S, { pigeon, cat, lettered, swing: (g) => STREET.wash.push(g) }); STREET.low = N.low; STREET.near = N.near; }
  /* the towers behind, across the street and over the roofs: the borough */
  const towers = [[-18, Z0 - 34, 9, 26, 0], [-4, Z0 - 40, 12, 34, 1], [11, Z0 - 36, 8, 22, 0], [24, Z0 - 44, 14, 40, 1], [-32, Z0 - 46, 12, 30, 1], [38, Z0 - 38, 10, 28, 0], [6, Z0 - 56, 18, 48, 1], [-14, Z0 - 60, 16, 44, 0],
    /* and behind the alley, over its roof, the ones the photo has behind the sign */
    [-9, 47, 10, 36, 1], [7, 52, 14, 46, 1], [23, 45, 9, 30, 0], [-26, 50, 12, 40, 0], [40, 54, 16, 38, 1]];
  towers.forEach((tw, i) => {
    const [tx, tz, tw_, th, warm] = tw, tex = towerTex(11 + i * 7, Math.round(tw_ * 1.2), Math.round(th * 1.2), warm);
    const m = new THREE.Mesh(UNIT.box, toonMat({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9 })); m.position.set(tx, 0, tz); m.scale.set(tw_, th, tw_); G.add(m);
    box(S, tx, th, tz, tw_ * 0.5, 1.4, tw_ * 0.5, C.ink2, { ink: false });
    if (i % 3 === 0) { cyl(S, tx + tw_ * 0.25, th + 1.4, tz, 0.9, 1.6, C.ox, { ink: false }); box(S, tx + tw_ * 0.25, th + 3, tz, 2.2, 0.3, 2.2, C.ink2, { ink: false }); }    /* a water tower */
    if (i === 3) { const blink = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.2, 0.2, 1), color: 0xFF4040, transparent: true, depthWrite: false })); blink.scale.setScalar(1.6); blink.position.set(tx, th + 2.4, tz); G.add(blink); STREET.blink = blink; }
  });
  /* the street lamp, the hydrant, the trash can, the newspaper box, the payphone */
  for (const lx of [-7, 9]) {
    cyl(S, lx, 0, Z0 - 7.8, 0.09, 6.2, C.steel); box(S, lx, 6.2, Z0 - 7.4, 0.14, 0.14, 1.2, C.steel, { ink: false }); box(S, lx, 6.0, Z0 - 6.9, 0.7, 0.25, 0.5, C.ink2);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(1, 0.78, 0.45, 1), color: C.sodium, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(4.5); g.position.set(lx, 5.8, Z0 - 6.9); G.add(g); STREET.lamps.push(g);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: C.sodium, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cone.position.set(lx, 3.1, Z0 - 6.9); G.add(cone);
    solid(lx, 0, Z0 - 7.8, 0.3, 6, 0.3, 'metal');
  }
  cyl(S, 6, 0, Z0 - 7.6, 0.14, 0.55, C.red); box(S, 6, 0.55, Z0 - 7.6, 0.4, 0.16, 0.24, C.red); cyl(S, 6, 0.71, Z0 - 7.6, 0.1, 0.14, C.red, { ink: false }); solid(6, 0, Z0 - 7.6, 0.4, 0.9, 0.4, 'metal');
  cyl(S, -5.5, 0, Z0 - 1.3, 0.3, 0.9, C.steel, { six: true }); box(S, -5.5, 0.9, Z0 - 1.3, 0.56, 0.08, 0.56, C.ink2, { ink: false }); solid(-5.5, 0, Z0 - 1.3, 0.6, 1.0, 0.6, 'metal');
  box(S, -4.2, 0, Z0 - 8.0, 0.5, 1.1, 0.45, C.ox); box(S, -4.2, 0.55, Z0 - 8.25, 0.4, 0.4, 0.04, C.glass, { ink: false, emissive: C.tealLt, ei: 0.2 }); solid(-4.2, 0, Z0 - 8.0, 0.5, 1.1, 0.45, 'metal');
  box(S, 8.4, 0, Z0 - 1.2, 0.8, 2.3, 0.6, C.tealDk); box(S, 8.4, 1.2, Z0 - 1.51, 0.5, 0.5, 0.04, C.ink, { ink: false }); box(S, 8.4, 2.3, Z0 - 1.2, 0.9, 0.3, 0.7, C.honey, { emissive: C.honey, ei: 0.3 }); solid(8.4, 0, Z0 - 1.2, 0.8, 2.6, 0.6, 'metal');
  /* string bulbs from the facade to the lamps */
  for (const lx of [-7, 9]) for (let k = 0; k <= 8; k++) { const u = k / 8; LIVE.stringPts.push(lx * u + 4.2 * (1 - u) * (lx < 0 ? -0.2 : 1), 5.6 - Math.sin(u * Math.PI) * 0.9 + 0.4, Z0 - 1.1 + (Z0 - 6.9 - (Z0 - 1.1)) * u); }

  /* the curb: cars at it, trees along it, the small life of the block */
  const curbZ = Z0 - 10.35;
  car(S, -16.0, curbZ, -1, 'van', C.forest); car(S, -24.5, curbZ, -1, 'sedan', C.ox);
  car(S, 5.6, curbZ, 1, 'cab', C.honey, { ticket: true }); car(S, 20.5, curbZ, 1, 'sedan', C.denim);
  for (const [tx, sd] of [[-12.2, 5], [15.2, 9], [-28.7, 13], [24.0, 17]]) tree(S, tx, Z0 - 7.3, sd);                /* (the third stood where the subway's mouth is now: it is behind the stair, off the way in and out of the lens's line to him there) */
  mailbox(S, -1.6, Z0 - 8.05); bike(S, -7, Z0 - 7.8);
  manhole(G, S, -3.4, Z0 - 13.6);
  passingCar(G);
  /* the el over the road, and the stair down to the A at the left end of the block */
  buildEl(G, S); STREET.stair = buildSubway(G, S);

  /* through the door, either way */
  INTER.push({ id: 'door', kind: 'door', x: 0, y: 1.2, z: Z0 - 1.4, r: 1.5, label: 'Walk in', data: 'in' });
  INTER.push({ id: 'exit', kind: 'door', x: 0, y: 1.2, z: Z0 + 1.1, r: 1.3, label: 'Step outside', data: 'out' });
  /* (the cameras out here are the street's own now: street/cams.js) */
}
/* the street put away (main.js, streetSeen) or put out again. Away, the sky goes dark with it: the room's own seams
   had the sidewalk's slab behind them, and with that gone the sky's orange glow showed along the foot of the front
   wall, and in the doors from the pins' end of a lane. Dark, as the ground out there is, a seam shows nothing */
const AWAY = new THREE.Color(0x0B0E13);
export function streetShown(on) {
  const u = STREET.sky && STREET.sky.material.uniforms.uVoid.value; if (!u) return;
  if (on) u.w = 0; else u.set(AWAY.r, AWAY.g, AWAY.b, 2);
}
/* the six fronts' low parts (STREET.low: a chunk a side, street/houses.js), their windows and their brick
   (STREET.near: a mesh each) are put away while the lens is in the room, under its ceiling. From there nothing out
   here shows but through the entrance: its glass is painted, and what shows through the doors as they swing is the
   street straight ahead, not the houses 13 m to either side (cost.mjs draws every view of the room's walk with them
   and without, and no pixel differs). keep: leave them out whatever the lens (the front door's menu and the ride put
   theirs where they like) */
export function streetLow(keep) {
  const p = cam.position, inside = !keep && p.x > ROOM.x0 && p.x < ROOM.x1 && p.z > ROOM.z0 + 0.1 && p.z < ROOM.z1 && p.y < ROOM.h;
  for (const g of STREET.low) if (g.visible === inside) g.visible = !inside;
  for (const m of STREET.near) if (m.visible === inside) m.visible = !inside;
}
/* outside: whether the street can be seen at all. Indoors (and on a lane) the signs over the door are behind a wall,
   so their bulbs do not chase: two canvas textures redrawn and re-uploaded four times a second, for nobody */
export function streetTick(dt, t, pulse, outside) {
  STREET.bladeT += dt;
  if (STREET.bladeT > 0.22 && outside !== false) {
    STREET.bladeT = 0; STREET.bladePhase = (STREET.bladePhase + 1) % 3; if (STREET.bladeTex) drawBlade(STREET.bladeTex, STREET.bladePhase); if (STREET.bowlTex) drawBowl(STREET.bowlTex, STREET.bladePhase);
    const have = fontsIn(); if (have !== FONTS.have) { FONTS.have = have; if (have) relitSigns(); }       /* the signs' face has arrived: the deli's, the laundromat's and the subway's are drawn again in it */
  }
  if (STREET.sky) { STREET.sky.material.uniforms.uT.value = t; }
  for (const g of STREET.lamps) g.material.opacity = 0.75 + Math.sin(t * 17 + g.position.x) * 0.04 + (Math.random() < 0.01 ? -0.3 : 0);
  if (STREET.blink) STREET.blink.material.opacity = (Math.floor(t) % 2) ? 1 : 0.15;
  if (outside === false) { if (STREET.car && STREET.car.on) carPark(); if (STREET.el && STREET.el.on) elPark(); return; }
  /* the wind in the sheets: a slow swing with a flutter on it */
  for (const g of STREET.wash) g.rotation.x = g.userData.rx + Math.sin(t * 0.8 + g.userData.ph) * 0.14 + Math.sin(t * 2.7 + g.userData.ph * 2) * 0.035;
  /* the steam: each breath rises, drifts, widens and thins, then starts again */
  for (const sp of STREET.steam) {
    const d = sp.userData, k = ((t / d.dur) + d.ph) % 1;
    sp.position.set(d.x + d.drift * k + Math.sin(t * 1.3 + d.ph * 9) * 0.1 * k, 0.1 + 2.6 * k, d.z + 0.2 * k);
    sp.scale.setScalar(0.7 + 2.6 * k); sp.material.opacity = 0.42 * Math.sin(Math.PI * k) * (1 - k * 0.45);
  }
  carTick(dt); elTick(dt, outside);
}
