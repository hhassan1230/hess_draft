/* ---------- Kings County Lanes: the room ----------
   Five lanes, a counter, a cabinet, a jukebox, a trophy case, and a masking unit on lane five that opens onto the
   Museum. Built from unit boxes in flat colours (merged into one draw call), a few canvas textures drawn here
   (the carpet, the lane boards, the murals, the neon), and a list of solids for the walk. */
import * as THREE from 'three';
import { scene, cam, box, cyl, mat, toonMat, psxify, decal, floorize, mergeStatic, canvasTex, hex, PAL, softTex, ink, INKS, OUTLINES } from '../core/render.js';
import { solid } from './collide.js';
import { REALMS, CAST } from './lore.js';
import { state } from '../core/state.js';
import { ENTRY, buildConsole, buildShop, buildClipboard } from '../menu/props.js';
import { LANE, ROOM, PIT, laneX, floorPlan, carpetOutline } from './floorplan.js';

export { LANE, ROOM };             /* the lane's and the room's measures live with the floor's plan (floorplan.js) */
export const LANES = [];           /* {i, x, portal} */
export const INTER = [];           /* {id, kind, x, y, z, r, label, data} */
export const ZONES = [];           /* fixed cameras: {box:[x0,x1,z0,z1], pos:[x,y,z], look:[x,y,z]|null, name} */
export const LIVE = { inside: null, carpet: null, cushion: null, bulbPts: [], stringPts: [], bulbMat: null, bulbMat2: null, portal: null, portalMat: null, monitors: [], murals: [], juke: null, cabinet: null, signMat: null, pendants: [], laneNums: [], laneMats: [], dim: 0, pendOk: true };

/* looking down +z, +x is the bowler's LEFT: pin 2 and the 7 sit at +x, pin 3 and the 10 at -x */
export const PIN_SPOTS = [[0, 0], [0.1524, 0.264], [-0.1524, 0.264], [0.3048, 0.528], [0, 0.528], [-0.3048, 0.528], [0.4572, 0.792], [0.1524, 0.792], [-0.1524, 0.792], [-0.4572, 0.792]];

/* the pit's curtain: its colour where the deck's lamp falls on it, how many 8 cm rows it takes to reach the
   dark, and how much darker every other pleat is. (Tried beside it: an oxblood, which ran into the masking unit over
   it, and the teal of the walls' shadow, 0x1F5F6E, which is livelier.) */
export const CURTAIN = { lit: 0x2A4468, fall: 7, fold: 0.8 };

/* ---- textures ---- */
function carpetTex() {
  return canvasTex(256, 256, (x) => {
    x.fillStyle = hex(PAL.carpet); x.fillRect(0, 0, 256, 256);
    const cols = [hex(PAL.ember), hex(PAL.honey), hex(PAL.tealLt), hex(PAL.pink), hex(PAL.teal), hex(PAL.mint)];
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) {
      x.fillStyle = cols[i % cols.length]; x.globalAlpha = 0.55 + rnd() * 0.35;
      const cx = rnd() * 256, cy = rnd() * 256, r = 4 + rnd() * 12;
      x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, rr = r * (0.6 + rnd() * 0.6); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill();
      if (i % 5 === 0) { x.globalAlpha = 0.9; x.fillStyle = hex(PAL.paper); x.fillRect(cx + 10, cy - 6, 3, 3); }
    }
    x.globalAlpha = 1;
  }, { repeat: [8, 10] });
}
/* the carpet: one mesh cut from the plan's outline (across the front, round the doorway's sill, down the middle to the
   step), every corner shared between its triangles, so the snap cannot open a seam inside it. The pattern is laid by
   position in the room, where it always was. */
function carpetGeo(outline, y) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const [x, z] of outline) { pos.push(x, y, z); nor.push(0, 1, 0); uv.push((x - ROOM.x0) / (ROOM.x1 - ROOM.x0), (-4.4 - z) / 7.2); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
    const up = (outline[b][1] - outline[a][1]) * (outline[c][0] - outline[a][0]) - (outline[b][0] - outline[a][0]) * (outline[c][1] - outline[a][1]);
    if (up > 0) idx.push(a, b, c); else idx.push(a, c, b);                 /* wound to face up */
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/* the lane: 39 boards of maple, the guide dots at seven feet, the seven arrows between thirteen and sixteen feet (the
   middle one furthest out), the pin deck, the foul line. Four pixels a board, so the arrows sit on their real boards:
   board 1 is the right edge, the arrows are on 5, 10, 15 ... 35 */
export const LANE_ARROWS = [5, 10, 15, 20, 25, 30, 35];
export const arrowZ = (b) => (16 - Math.abs(b - 20) / 5) * 0.3048;
/* glow: the same marks on black, for the lights-out trial (the lane's emissive map: the arrows and dots light up) */
function laneTex(glow) {
  const W = 156, H = 1024, PB = W / 39;
  return canvasTex(W, H, (x) => {
    if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(87,230,201,.10)'; for (let i = 0; i <= 39; i += 3) x.fillRect(Math.round(i * PB), 0, 1, H); }
    else {
      for (let i = 0; i < 39; i++) { x.fillStyle = (i % 3 === 0) ? hex(PAL.pine) : (i % 3 === 1 ? hex(PAL.maple) : '#C2925A'); x.fillRect(Math.round(i * PB), 0, Math.ceil(PB) + 1, H); }
      x.fillStyle = 'rgba(43,27,51,.16)'; for (let i = 0; i <= 39; i++) x.fillRect(Math.round(i * PB), 0, 1, H);
    }
    /* row 0 is the foul line: the texture's top edge lands on the plane's top edge, which faces the bowler once laid flat */
    const zToPx = (z) => (z / LANE.deckEnd) * H, bx = (b) => (b - 0.5) * PB;            /* the boards run on under the pins to the end of the deck */
    /* guide dots at seven feet */
    x.fillStyle = glow ? hex(PAL.pink) : hex(PAL.ink); for (const b of [3, 5, 8, 11, 14, 26, 29, 32, 35, 37]) x.fillRect(Math.round(bx(b)) - 1, Math.round(zToPx(2.134)) - 1, 3, 3);
    /* the arrows: two boards wide, pointing down the lane */
    if (glow) x.fillStyle = hex(PAL.mint);
    for (const b of LANE_ARROWS) { const px = bx(b), py = zToPx(arrowZ(b)); x.beginPath(); x.moveTo(px, py + 11); x.lineTo(px + 4.2, py - 1); x.lineTo(px - 4.2, py - 1); x.closePath(); x.fill(); }
    /* the pin deck, darker; the foul line, red */
    const dk = Math.round(zToPx(17.6));
    if (glow) { x.fillStyle = 'rgba(255,79,163,.35)'; x.fillRect(0, dk - 2, W, 2); }
    else { x.fillStyle = hex(PAL.deck); x.fillRect(0, dk, W, H - dk); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, dk - 2, W, 2); }
    x.fillStyle = hex(PAL.red); x.fillRect(0, 0, W, 4);
  });
}
function muralTex(kind, realmsLit) {
  const W = 256, H = 128;
  return canvasTex(W, H, (x) => {
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, hex(PAL.navy)); sky.addColorStop(0.45, hex(PAL.teal)); sky.addColorStop(0.72, hex(PAL.pink)); sky.addColorStop(1, hex(PAL.ember));
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    x.fillStyle = hex(PAL.honey); x.beginPath(); x.arc(W * 0.72, H * 0.62, 16, 0, 6.28); x.fill();
    const sil = (col, f) => { x.fillStyle = col; f(); };
    if (kind === 'bridge') {
      sil(hex(PAL.ink), () => { x.fillRect(0, H * 0.74, W, H); x.fillRect(40, 30, 10, 70); x.fillRect(190, 30, 10, 70); x.beginPath(); x.moveTo(0, 60); x.quadraticCurveTo(120, 110, 240, 60); x.lineTo(240, 64); x.quadraticCurveTo(120, 114, 0, 64); x.fill();
        for (let i = 0; i < 12; i++) x.fillRect(10 + i * 19, 62 + Math.sin(i / 11 * 3.14) * 30, 2, 40); });
    } else if (kind === 'wheel') {
      sil(hex(PAL.ink), () => { x.fillRect(0, H * 0.78, W, H); x.lineWidth = 3; x.strokeStyle = hex(PAL.ink); x.beginPath(); x.arc(110, 62, 40, 0, 6.28); x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; x.beginPath(); x.moveTo(110, 62); x.lineTo(110 + Math.cos(a) * 40, 62 + Math.sin(a) * 40); x.stroke(); } x.fillRect(70, 95, 6, 30); x.fillRect(144, 95, 6, 30); });
      x.fillStyle = hex(PAL.ember); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; x.fillRect(107 + Math.cos(a) * 40, 59 + Math.sin(a) * 40, 6, 6); }
    } else if (kind === 'skyline') {
      sil(hex(PAL.ink), () => { x.fillRect(0, H * 0.8, W, H); let px = 0; let s = 3; while (px < W) { s = (s * 16807) % 2147483647; const w = 14 + (s % 20), h = 20 + (s % 60); x.fillRect(px, H * 0.8 - h, w, h); if (s % 3 === 0) { x.fillRect(px + w / 2 - 3, H * 0.8 - h - 10, 6, 10); x.fillRect(px + w / 2 - 5, H * 0.8 - h - 12, 10, 3); } px += w + 2; } });
      x.fillStyle = hex(PAL.honey); for (let i = 0; i < 60; i++) { const px = (i * 37) % W, py = 50 + (i * 53) % 50; x.fillRect(px, py, 2, 2); }
    } else if (kind === 'stoop') {
      sil(hex(PAL.ox), () => { x.fillRect(0, 0, W, H); }); x.fillStyle = hex(PAL.ink); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { x.fillRect(16 + c * 40, 10 + r * 28, 20, 20); x.fillStyle = hex(PAL.honey); x.fillRect(19 + c * 40, 13 + r * 28, 14, 14); x.fillStyle = hex(PAL.ink); }
      x.fillStyle = hex(PAL.ink); x.fillRect(0, 104, W, 24); x.fillStyle = hex(PAL.paper); x.fillRect(100, 92, 56, 6); x.fillRect(104, 98, 48, 6); x.fillRect(108, 104, 40, 6);
    } else if (kind === 'trestle') {
      /* the A over Jamaica Bay at sundown, a plane dropping into JFK over it: the ride you took, on the wall */
      x.fillStyle = hex(PAL.teal); x.fillRect(0, 84, W, H - 84); x.fillStyle = 'rgba(255,200,120,.5)'; for (let i = 0; i < 70; i++) x.fillRect((i * 37) % W, 88 + (i * 53) % 36, 2, 1);
      x.fillStyle = hex(PAL.honey); x.fillRect(W * 0.72 - 3, 84, 6, 40);
      sil(hex(PAL.ink), () => { x.fillRect(0, 72, W, 8); for (let i = 0; i < 14; i++) x.fillRect(8 + i * 19, 80, 4, 30); });
      x.fillStyle = hex(PAL.steel); x.fillRect(40, 56, 150, 16); x.fillStyle = hex(PAL.honey); for (let i = 0; i < 12; i++) x.fillRect(46 + i * 12, 60, 6, 6); x.fillStyle = '#2A4C8A'; x.fillRect(40, 66, 150, 3);
      x.fillStyle = hex(PAL.paper); x.fillRect(188, 24, 22, 3); x.fillRect(195, 20, 3, 10); x.fillRect(206, 21, 2, 2); x.fillStyle = hex(PAL.red); x.fillRect(209, 22, 2, 2);
      x.fillStyle = hex(PAL.paper); for (const [gx, gy] of [[60, 30], [92, 22], [120, 36]]) { x.fillRect(gx, gy, 4, 1); x.fillRect(gx + 5, gy + 1, 4, 1); }
    } else if (kind === 'junction') {
      /* Broadway Junction at night: the el on its columns, a train going over with its windows lit, the green globes */
      sil(hex(PAL.ink), () => { x.fillRect(0, 100, W, 28); x.fillRect(0, 58, W, 10); for (let i = 0; i < 6; i++) { x.fillRect(14 + i * 46, 68, 6, 36); } for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * 22, 68); x.lineTo(i * 22 + 22, 100); x.lineTo(i * 22 + 25, 100); x.lineTo(i * 22 + 3, 68); x.fill(); } });
      x.fillStyle = hex(PAL.steel); x.fillRect(20, 40, 216, 18); x.fillStyle = hex(PAL.honey); for (let i = 0; i < 16; i++) x.fillRect(26 + i * 13, 45, 7, 7); x.fillStyle = hex(PAL.ink); x.fillRect(20, 52, 216, 2);
      x.fillStyle = hex(PAL.sodium); for (let i = 0; i < 6; i++) x.fillRect(22 + i * 46, 96, 3, 3);
      x.fillStyle = '#3FA35A'; x.beginPath(); x.arc(206, 92, 5, 0, 6.28); x.arc(222, 92, 5, 0, 6.28); x.fill(); x.fillStyle = hex(PAL.steel); x.fillRect(205, 96, 2, 8); x.fillRect(221, 96, 2, 8);
    } else if (kind === 'portal') {
      /* four frames; a lit one holds its realm's colour, a dark one is a hole into the Museum */
      x.fillStyle = hex(PAL.ink); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        const fx = 8 + i * 62, fy = 14, fw = 54, fh = 100, R = REALMS[i], lit = i < (realmsLit || 0);
        x.fillStyle = hex(PAL.honey); x.fillRect(fx - 3, fy - 3, fw + 6, fh + 6);
        if (lit) { const g = x.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, hex(R.hue)); g.addColorStop(1, hex(PAL.ink)); x.fillStyle = g; x.fillRect(fx, fy, fw, fh); x.fillStyle = hex(PAL.paper); x.beginPath(); x.arc(fx + fw / 2, fy + 34, 10, 0, 6.28); x.fill(); x.fillRect(fx + 10, fy + 60, fw - 20, 4); x.fillRect(fx + 16, fy + 70, fw - 32, 4); }
        else { x.fillStyle = '#000'; x.fillRect(fx, fy, fw, fh); x.fillStyle = hex(R.hue); x.globalAlpha = 0.35; for (let k = 0; k < 14; k++) x.fillRect(fx + (k * 17) % fw, fy + (k * 29) % fh, 3, 3); x.globalAlpha = 1; }
      }
    }
    x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 2) x.fillRect(0, y, W, 1);   /* scan the mural */
  });      /* on the wall they are drawn half their size or less: sampled every other texel, their fine lines (a railing, a row of windows) came and went as the camera moved */
}
/* the room's lettering is in the page's face, Barlow Condensed, which on a first visit arrives after the room is built:
   drawn then in a fallback (wider, and so cut at a sign's ends), it stayed that way all evening. Each sign and lane
   monitor is kept, and drawn again when a face arrives (the street's are street.js's LETTERED; the front door's,
   menu.js's refresh) */
const LETTERED = [];
function signTex(text, fg, bg, w, h, size) {
  const t = canvasTex(w || 512, h || 96, (x) => {
    x.fillStyle = bg || hex(PAL.ink); x.fillRect(0, 0, w || 512, h || 96);
    /* the size asked for, or smaller if the words would run off the sign (a wider face than the one it was sized in) */
    const face = (px) => '800 ' + px + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
    let px = size || 58; x.font = face(px); const tw = x.measureText(text).width, room = (w || 512) * 0.94; if (tw > room) { px = Math.floor(px * room / tw); x.font = face(px); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillText(text, (w || 512) / 2 + 3, (h || 96) / 2 + 4);
    x.fillStyle = fg || hex(PAL.ember); x.fillText(text, (w || 512) / 2, (h || 96) / 2);
  });
  LETTERED.push(t); return t;
}
function reletter() {
  for (const t of LETTERED) { const c = t.userData.canvas; t.userData.draw(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; }
  for (const t of LIVE.monitors) if (t && t.userData.lines) drawMonitor(t, t.userData.lines, t.userData.hot);
}
function screenTex() {
  return canvasTex(64, 64, (x) => {
    x.fillStyle = '#0b1420'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = hex(PAL.mint); x.fillRect(6, 50, 52, 4); x.fillStyle = hex(PAL.honey); x.fillRect(28, 42, 8, 8);
    x.fillStyle = hex(PAL.pink); for (let i = 0; i < 6; i++) x.fillRect(8 + i * 9, 10 + (i % 2) * 6, 6, 6);
    x.fillStyle = hex(PAL.paper); x.font = '700 9px monospace'; x.fillText('PIXEL POSTER', 6, 30);
  });
}
export function monitorTex() {
  const t = canvasTex(128, 64, (x) => { x.fillStyle = '#0a0e14'; x.fillRect(0, 0, 128, 64); });
  return t;
}
export function drawMonitor(t, lines, hot) {
  const c = t.userData.canvas, x = c.getContext('2d'); t.userData.lines = lines; t.userData.hot = hot;          /* what it says, to say again in the right face */
  x.fillStyle = '#0a0e14'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = hot ? hex(PAL.ember) : hex(PAL.teal); x.fillRect(0, 0, 128, 3);
  x.textAlign = 'center'; x.fillStyle = hex(PAL.paper); x.font = '700 11px "Barlow Condensed",Arial,sans-serif'; x.fillText(lines[0] || '', 64, 20);
  x.fillStyle = hex(PAL.honey); x.font = '800 26px "Barlow Condensed",Arial,sans-serif'; x.fillText(lines[1] || '', 64, 48);
  x.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < 64; y += 2) x.fillRect(0, y, 128, 1);
  t.needsUpdate = true;
}

/* ---- the portal: a swirl of the four realms' colours, dithered, drawn by a small shader ---- */
function portalMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uLit: { value: 0 }, uFlare: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uLit, uFlare;
      float bayer(vec2 p){ vec2 q=floor(mod(p,4.0)); float x=q.x,y=q.y; return (mod(x+y*4.0+mod(x,2.0)*8.0+mod(y,2.0)*4.0,16.0)+0.5)/16.0; }
      void main(){
        vec2 p=vUv-0.5; p.x*=2.0; float r=length(p), a=atan(p.y,p.x);
        float sw=sin(a*3.0 - r*9.0 + uT*1.6)*0.5+0.5;
        float ring=smoothstep(0.02,0.0,abs(fract(r*4.0-uT*0.35)-0.5)-0.42);
        vec3 c1=vec3(0.29,0.17,0.31), c2=vec3(0.25,0.56,0.53), c3=vec3(0.82,0.40,0.17), c4=vec3(0.89,0.66,0.24);
        vec3 col=mix(mix(c1,c2,sw),mix(c3,c4,sw),smoothstep(0.1,0.9,uLit*0.25+r*0.4));
        col+=ring*0.25; col*= (1.0-r*0.9); col+=uFlare*vec3(1.0,0.9,0.7);
        float d=bayer(gl_FragCoord.xy); col=floor(col*5.0+d)/5.0;
        gl_FragColor=vec4(col,1.0);
      }`,
  });
}

/* ---- build ---- */
export function buildHub(extra) {
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', reletter); } catch (e) {}
  const G = new THREE.Group(); G.name = 'hub'; scene.add(G);
  const S = new THREE.Group(); G.add(S);            /* statics to merge */
  /* everything only seen from inside (the lanes, the murals, the signs, the lamps) is under I, hidden while you are out
     on the street: behind the front wall it was still drawn, thirty draw calls a frame */
  const I = new THREE.Group(); G.add(I); LIVE.inside = I;
  const C = PAL;

  /* the floor, from the plan (floorplan.js): carpet on the concourse, wood either side and under the approaches, the
     lanes' edges, gutters and cappings, a pit behind every deck. No two of them overlap: v0.2.26 had the carpet 1 mm
     over a slab and the boards 12 mm over it, and the snap had them trading places every frame. What was the slab
     is a dark catch-all 60 cm down. */
  const plan = floorPlan();
  for (const r of plan) if (r.kind === 'box' || r.kind === 'catch') box(S, (r.x0 + r.x1) / 2, r.base, (r.z0 + r.z1) / 2, r.x1 - r.x0, r.top - r.base, r.z1 - r.z0, C[r.color], { ink: false });
  const carpet = new THREE.Mesh(carpetGeo(carpetOutline(), 0), toonMat({ map: carpetTex(), color: 0xffffff })); carpet.name = 'carpet';
  I.add(carpet); LIVE.carpet = carpet; floorize(carpet);            /* its confetti is read from the floor, not hung from its corners (render.js) */

  /* walls: paneling below, plum above, a cove of bulbs along the top */
  const wallH = ROOM.h;
  const wall = (x, z, w, d, open) => { box(S, x, 0, z, w, 1.2, d, C.wall, { ink: false, open }); box(S, x, 1.2, z, w, wallH - 1.2, d, C.wallHi, { ink: false, open }); };
  /* the front wall has the entrance in it (the doors and sidelights are the front door's menu, menu/props.js); the
     lens goes through it when they swing in. Nobody walks through it: the door still takes you with a cut (B).
     Its street side is left out: the facade's brick hangs a centimetre in front of all of it (street.js), and the
     two traded places as you walked the sidewalk */
  const E = ENTRY, fz = ROOM.z0 - 0.15;
  for (const [x0, x1] of [[ROOM.x0 - 0.3, E.x0], [E.x1, ROOM.x1 + 0.3]]) wall((x0 + x1) / 2, fz, x1 - x0, 0.3, 'z-');
  box(S, 0, E.top, fz, E.x1 - E.x0, wallH - E.top, 0.3, C.wallHi, { ink: false, open: 'z-' });
  wall(0, ROOM.z1 + 0.15, ROOM.x1 - ROOM.x0 + 0.6, 0.3);
  wall(ROOM.x0 - 0.15, 4.5, 0.3, 33); wall(ROOM.x1 + 0.15, 4.5, 0.3, 33);
  solid(0, 0, ROOM.z0 - 0.15, 26, 6, 0.3, 'wall', { noCam: true }); solid(0, 0, ROOM.z1 + 0.15, 26, 6, 0.3, 'wall', { noCam: true });
  solid(ROOM.x0 - 0.15, 0, 4.5, 0.3, 6, 33, 'wall', { noCam: true }); solid(ROOM.x1 + 0.15, 0, 4.5, 0.3, 6, 33, 'wall', { noCam: true });
  box(S, 0, wallH, 4.5, ROOM.x1 - ROOM.x0 + 0.6, 0.3, 33, C.ceil, { ink: false });
  for (let z = -9; z < 20; z += 4.2) box(S, 0, wallH - 0.35, z, ROOM.x1 - ROOM.x0, 0.35, 0.35, C.ink2, { ink: false });

  /* the front: the entrance (street.js builds it, it is seen from both sides), a window either side, dusk in the glass */
  for (const wx of [-4.2, 4.2, -8.4, 8.4]) { box(S, wx, 1.3, ROOM.z0 + 0.19, 2.4, 1.6, 0.04, C.honey, { ink: false, emissive: C.ember, ei: 0.5 }); box(S, wx, 1.2, ROOM.z0 + 0.22, 2.6, 0.1, 0.06, C.ink); box(S, wx, 2.9, ROOM.z0 + 0.22, 2.6, 0.1, 0.06, C.ink); }
  /* the name over the door, inside, and big across the back wall */
  const signMat = toonMat({ map: signTex('KINGS COUNTY LANES', hex(C.ember), hex(C.ink), 512, 96, 64), emissive: C.ember, emissiveIntensity: 0.55, emissiveMap: null });
  LIVE.signMat = signMat;
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.0), signMat); s1.position.set(0, 3.6, ROOM.z0 + 0.22); I.add(s1);
  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), signMat); s2.position.set(0, 4.1, ROOM.z1 - 0.1); s2.rotation.y = Math.PI; I.add(s2);
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.5), decal(toonMat({ map: signTex('BROOKLYN · SHOES REQUIRED · BE NICE TO THE PINS', hex(C.paper), hex(C.ox), 768, 64, 40) }))); sub.position.set(0, 2.95, ROOM.z0 + 0.22); sub.name = 'sign:shoes'; I.add(sub);      /* it laps the name's lower edge, in the same plane: it goes in front */

  /* ---- the lanes ---- */
  const laneT = laneTex();
  for (let i = 0; i < 5; i++) {
    const x = (2 - i) * LANE.pitch, portal = i === 4;                  /* lane 1 on the left (+x), lane 5 on the right */
    LANES.push({ i, x, portal, num: i + 1 });
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE.w, LANE.deckEnd), toonMat({ map: laneT, color: 0xffffff }));
    lane.rotation.x = -Math.PI / 2; lane.position.set(x, 0.012, LANE.deckEnd / 2); lane.name = 'lane' + (i + 1); I.add(lane); floorize(lane); LIVE.laneMats[i] = lane.material;       /* to the end of the deck, so the pins stand on boards, not on the bed below */
    /* (the walls down the boards' edges, the approach, the gutters, the cappings, the dividers and the pit are the plan's) */
    /* the approach dots: where you stand, at the foul line, twelve and fifteen feet back (board 1 is at -x) */
    const bdx = (b) => x - LANE.w / 2 + (b - 0.5) * (LANE.w / 39);
    for (const b of [3, 5, 8, 11, 14, 26, 29, 32, 35, 37]) box(S, bdx(b), 0.014, -0.14, 0.022, 0.002, 0.022, C.ink2, { ink: false });
    for (const z of [-3.66, -4.5]) for (const b of [5, 10, 15, 20, 25, 30, 35]) box(S, bdx(b), 0.014, z, b === 20 ? 0.04 : 0.026, 0.002, b === 20 ? 0.04 : 0.026, C.ink2, { ink: false });
    /* the masking unit over the pit, its mural (or the portal), the lane number on it */
    box(S, x, 1.05, LANE.pitEnd - 0.3, LANE.pitch - 0.08, 2.1, 0.5, C.ink2);
    box(S, x, 0.42, LANE.pitEnd - 0.55, LANE.pitch - 0.08, 0.63, 0.12, C.ox);
    if (portal) {
      const pm = decal(portalMaterial()); LIVE.portalMat = pm;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(LANE.pitch - 0.3, 1.8), pm); pl.position.set(x, 2.05, LANE.pitEnd - 0.56); pl.rotation.y = Math.PI; I.add(pl); LIVE.portal = pl;
      /* the four frames hang over the portal's top 30 cm, in its plane: they are the picture in front (k 2) */
      const mt = muralTex('portal', state.realms); const fr = new THREE.Mesh(new THREE.PlaneGeometry(LANE.pitch - 0.3, 1.3), decal(toonMat({ map: mt, color: 0xffffff, emissive: 0x332244, emissiveIntensity: 0.3 }), 2));
      fr.position.set(x, 3.3, LANE.pitEnd - 0.56); fr.rotation.y = Math.PI; I.add(fr); LIVE.murals[i] = { mesh: fr, tex: mt };
    } else {
      const kinds = ['bridge', 'wheel', 'junction', 'trestle']; const mt = muralTex(kinds[i]);      /* v0.2.22: the ride you took is on the walls (the skyline and the stoop stay drawable) */
      const mu = new THREE.Mesh(new THREE.PlaneGeometry(LANE.pitch - 0.3, 1.5), decal(toonMat({ map: mt, color: 0xffffff, emissive: 0x221122, emissiveIntensity: 0.25 })));
      mu.position.set(x, 2.1, LANE.pitEnd - 0.56); mu.rotation.y = Math.PI; I.add(mu); LIVE.murals[i] = { mesh: mu, tex: mt };
    }
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), decal(toonMat({ map: signTex(String(i + 1), hex(C.paper), hex(C.ox), 128, 96, 80), emissive: 0x331111, emissiveIntensity: 0.3 })));
    num.position.set(x, 0.735, LANE.pitEnd - 0.62); num.rotation.y = Math.PI; I.add(num); LIVE.laneNums[i] = num.material;      /* on the valance: it hung half over the pit's mouth, a red plate behind the pins where there is dark now */
    /* the monitor over the lane */
    const mtex = monitorTex(); drawMonitor(mtex, ['LANE ' + (i + 1), 'OPEN']);
    box(S, x, 3.0, 13.2, 1.3, 0.8, 0.5, C.ink);
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.6), decal(toonMat({ map: mtex, emissive: 0xffffff, emissiveMap: mtex, emissiveIntensity: 0.9 })));
    mon.position.set(x, 3.4, 13.2 - 0.26); mon.rotation.y = Math.PI; I.add(mon); LIVE.monitors[i] = mtex;
    /* nobody walks down the lane: the foul line is a wall you cannot see */
    solid(x, 0, 0.3, LANE.w + 2 * LANE.gw + 0.4, 1, 0.3, 'oil', { noCam: true, noStand: true });
    /* the ball return between each pair, the seats behind */
    if (i % 2 === 0 && i < 4) {
      const rx = x - LANE.pitch / 2;
      box(S, rx, 0, -3.2, 0.7, 0.6, 2.2, C.steel); box(S, rx, 0.6, -2.4, 0.5, 0.25, 0.7, C.ink); solid(rx, 0, -3.2, 0.7, 0.85, 2.2, 'metal');
      for (let b = 0; b < 3; b++) cyl(S, rx - 0.12 + (b % 2) * 0.24, 0.6, -3.9 + b * 0.32, 0.11, 0.22, [C.plum, C.ox, C.teal][b], { ink: false });
      box(S, rx, 0, -6.4, 1.0, 0.72, 1.0, C.counter); solid(rx, 0, -6.4, 1.0, 0.72, 1.0, 'wood');     /* the scoring table */
      for (const sx of [-0.9, 0.9]) { box(S, rx + sx, 0, -5.6, 0.55, 0.45, 0.55, C.ox); box(S, rx + sx, 0.45, -5.85, 0.55, 0.5, 0.1, C.ox); solid(rx + sx, 0, -5.7, 0.55, 0.9, 0.6, 'wood'); }
    }
    INTER.push({ id: 'lane' + i, kind: 'lane', x, y: 0.8, z: -3.3, r: 1.15, label: portal ? 'Bowl lane 5 · the Museum lane' : 'Bowl lane ' + (i + 1), data: i });
  }
  box(S, LANES[4].x - LANE.pitch / 2 + 0.2, 0, -3.3, 0.8, 0.6, 2.0, C.steel); solid(LANES[4].x - LANE.pitch / 2 + 0.2, 0, -3.3, 0.8, 0.85, 2.0, 'metal');
  box(S, LANES[4].x - LANE.pitch / 2 + 0.2, 0.6, -2.4, 0.5, 0.25, 0.7, C.ink);            /* lane five's return has a hood like the others: its ball comes up out of it too (ballreturn.js) */

  /* ---- the pits (their floors, walls and the housings between them are the plan's) ----
     Behind each deck a curtain hangs from the masking unit's lower edge to just over the pit's floor: lit along its top
     by the deck's lamp, falling off into the dark, pleated. One instanced mesh; physics.js kicks a lane's (cushionKick)
     when the ball or a pin reaches it and hubTick swings it.
     (v0.2.27's was near black with three ribs, under a bar of light: from the pins camera flat black bands under a hard
     orange line, and the bar, 3 cm of light 20 m off, was thinner than a pixel from the approach: there one frame and
     gone the next. The curtain's lit top is the light now; it goes down with the room's in the dark.) */
  {
    /* its face only (nothing looks at its back): ten pleats across; down it, a row every 8 cm while the light lasts
       and one more for the dark below. Each patch a flat colour. Its top edge is the hinge */
    const H = PIT.cushionTop - PIT.floor - 0.04, PLEATS = 10, W = PIT.half * 2, ROW = 0.08, pos = [], nor = [], col = [];
    const lit = new THREE.Color(CURTAIN.lit), dk = new THREE.Color(C.dark), c = new THREE.Color();
    for (let r = 0; r <= CURTAIN.fall; r++) {
      const y0 = -r * ROW, y1 = r < CURTAIN.fall ? -(r + 1) * ROW : -H;
      for (let q = 0; q < PLEATS; q++) {
        const x0 = -W / 2 + q * W / PLEATS, x1 = x0 + W / PLEATS;
        c.copy(lit).lerp(dk, Math.pow(r / CURTAIN.fall, 0.8)); if (q % 2) c.multiplyScalar(CURTAIN.fold);
        for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y0], [x1, y1], [x0, y1]]) { pos.push(x, y, -0.02); nor.push(0, 0, -1); col.push(c.r, c.g, c.b); }      /* wound to face the bowler */
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const cu = new THREE.InstancedMesh(cg, mat(0xffffff, { vcol: true }), 5); cu.frustumCulled = false; cu.name = 'curtains'; I.add(cu);
    LIVE.cushion = { mesh: cu, th: new Float32Array(5), om: new Float32Array(5), live: true, H };
    cushionTick(0);
    /* nobody walks into a pit, or through the housings between them */
    solid(0, 0, (LANE.deckEnd + ROOM.z1) / 2, 14.6, 3, ROOM.z1 - LANE.deckEnd, 'wall', { noCam: true, noStand: true });
  }

  /* (the step up from the carpet onto the approaches is the plan's too) */

  /* ---- the counter (shoes), left ---- */
  box(S, -8.6, 0, -8.6, 4.4, 1.05, 0.9, C.counter); box(S, -8.6, 1.05, -8.6, 4.6, 0.08, 1.1, C.ink); solid(-8.6, 0, -8.6, 4.4, 1.15, 0.9, 'wood');
  box(S, -8.6, 0, -10.6, 4.6, 2.6, 0.5, C.wall, { ink: false });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const col = [C.ox, C.honey, C.teal, C.paper, C.ember, C.plum][(r + c) % 6]; box(S, -10.6 + c * 0.78, 0.45 + r * 0.7, -10.3, 0.34, 0.16, 0.5, col, { ink: false }); box(S, -10.4 + c * 0.78, 0.45 + r * 0.7, -10.3, 0.3, 0.16, 0.5, col, { ink: false }); }
  for (let r = 0; r < 3; r++) box(S, -8.6, 0.42 + r * 0.7, -10.3, 4.5, 0.04, 0.55, C.ink2, { ink: false });
  box(S, -7.75, 1.13, -8.65, 0.5, 0.35, 0.4, C.ink); box(S, -7.75, 1.48, -8.65, 0.42, 0.04, 0.3, C.honey, { ink: false });    /* the register (the clipboard has the end of the counter) */
  const shoeSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), toonMat({ map: signTex('SHOE RENTAL · HOUSE BALLS', hex(C.honey), hex(C.ox), 512, 64, 44) })); shoeSign.position.set(-8.6, 2.95, -10.33); I.add(shoeSign);
  INTER.push({ id: 'shoes', kind: 'shoes', x: -8.6, y: 1.2, z: -7.6, r: 1.4, label: 'Rent shoes' });
  /* a rack of house balls */
  for (let k = 0; k < 6; k++) { const bx = -11.4 + (k % 3) * 0.5, by = 0.35 + Math.floor(k / 3) * 0.5; box(S, -11.4 + 0.5, by - 0.05, -6.2, 1.6, 0.05, 0.4, C.steel, { ink: false }); cyl(S, bx, by, -6.2, 0.17, 0.34, [C.plum, C.ox, C.teal, C.honey, C.ink2, C.ember][k], { ink: false }); }
  solid(-10.9, 0, -6.2, 1.8, 1.0, 0.5, 'metal');
  INTER.push({ id: 'balls', kind: 'balls', x: -10.9, y: 0.8, z: -5.5, r: 1.15, label: 'Pick a house ball' });

  /* ---- the trophy case, left wall ---- */
  box(S, -12.0, 0, 3, 0.7, 2.6, 4.2, C.wall); box(S, -11.62, 0.1, 3, 0.06, 2.4, 3.9, C.glass, { ink: false, emissive: C.teal, ei: 0.08 });
  for (let r = 0; r < 3; r++) box(S, -11.95, 0.4 + r * 0.8, 3, 0.6, 0.04, 3.9, C.ink2, { ink: false });
  for (let k = 0; k < 5; k++) { const tz = 1.4 + k * 0.8, ty = 0.44 + (k % 3) * 0.8; cyl(S, -11.95, ty, tz, 0.09, 0.08, C.ink, { ink: false }); cyl(S, -11.95, ty + 0.08, tz, 0.06, 0.26, C.honey, { ink: false }); const t = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 6), mat(C.honey)); t.position.set(-11.95, ty + 0.42, tz); t.rotation.x = Math.PI; t.userData.st = 1; t.userData.color = C.honey; S.add(t); }
  solid(-12.0, 0, 3, 0.8, 2.6, 4.2, 'glass');
  INTER.push({ id: 'trophy', kind: 'trophy', x: -11.2, y: 1.3, z: 3, r: 1.6, label: 'Look at the trophies' });
  const tSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), toonMat({ map: signTex('MADE IN BROOKLYN GAMES', hex(C.paper), hex(C.plum), 512, 64, 44) })); tSign.position.set(-11.58, 2.9, 3); tSign.rotation.y = Math.PI / 2; I.add(tSign);

  /* ---- the right side: the cabinet, the jukebox, a vending machine ---- */
  box(S, 10.2, 0, -8.9, 0.9, 1.9, 0.8, C.ink2); box(S, 10.2, 1.9, -8.9, 0.9, 0.5, 0.5, C.ember); box(S, 10.2, 1.05, -8.5, 0.86, 0.12, 0.25, C.ink);   /* the cabinet (Pixel Poster's) */
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), toonMat({ map: screenTex(), emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 0.8 })); scr.position.set(10.2, 1.5, -8.49); scr.rotation.x = -0.25; I.add(scr); LIVE.cabinet = scr;
  const cabSign = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.42), toonMat({ map: signTex('PIXEL POSTER', hex(C.paper), hex(C.ember), 256, 64, 46), emissive: 0x331100, emissiveIntensity: 0.4 })); cabSign.position.set(10.2, 2.15, -8.64); I.add(cabSign);
  solid(10.2, 0, -8.9, 0.9, 2.4, 0.8, 'metal');
  INTER.push({ id: 'arcade', kind: 'arcade', x: 10.2, y: 1.2, z: -8.0, r: 1.2, label: 'Drop a quarter' });
  const jb = box(S, 11.6, 0, -5.4, 1.0, 1.5, 0.7, C.ox); box(S, 11.6, 1.5, -5.4, 1.0, 0.35, 0.7, C.honey, { ink: false, emissive: C.honey, ei: 0.45 }); box(S, 11.6, 0.5, -5.76, 0.7, 0.8, 0.04, C.glass, { ink: false, emissive: C.mint, ei: 0.35 }); LIVE.juke = jb;
  solid(11.6, 0, -5.4, 1.0, 1.9, 0.7, 'wood');
  INTER.push({ id: 'juke', kind: 'juke', x: 11.6, y: 1.2, z: -4.5, r: 1.2, label: 'Jukebox' });
  box(S, 11.6, 0, -1.6, 1.0, 1.9, 0.7, C.teal); box(S, 11.6, 0.7, -1.96, 0.72, 1.0, 0.04, C.ink, { ink: false, emissive: C.honey, ei: 0.25 }); solid(11.6, 0, -1.6, 1.0, 1.9, 0.7, 'metal');
  INTER.push({ id: 'vend', kind: 'vend', x: 11.6, y: 1.2, z: -0.7, r: 1.2, label: 'Vending machine' });

  /* ---- the front door's menu, in the room: the console over the ball return, the pro shop between the jukebox and
     the vending machine, Pearl's clipboard on the end of her counter (menu/props.js) ---- */
  buildConsole(I, S); buildShop(I, S); buildClipboard(I, S);
  INTER.push({ id: 'proshop', kind: 'balls', x: 11.3, y: 1.2, z: -3.5, r: 1.0, label: 'The pro shop' });

  /* pendant lamps over the lanes, string lights along both long walls (they keep the beat) */
  const glow = softTex(1, 0.86, 0.55, 1), pend = [];
  for (let i = 0; i < 5; i++) for (const z of [3, 9, 15]) { const x = LANES[i].x; cyl(S, x, 4.1, z, 0.02, 1.1, C.ink, { ink: false }); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 6), mat(C.ox)); sh.position.set(x, 4.2, z); sh.rotation.x = Math.PI; sh.userData.st = 1; sh.userData.color = C.ox; S.add(sh); pend.push(x, 3.9, z); }
  /* the fifteen glows are one mesh of quads turned to the lens each frame (a sprite each was fifteen draw calls) */
  LIVE.pendants.push(billboards(I, pend, 1.1, new THREE.MeshBasicMaterial({ map: glow, color: 0xFFD28A, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })));
  /* the string lights are one cloud of points (two: the room's and the street's are different sizes), not a sprite a
     bulb: seventy sprites were seventy draw calls a frame, in the room and out on the street alike */
  LIVE.glowTex = glow;
  for (let z = -10.5; z < 20; z += 1.6) for (const x of [ROOM.x0 + 0.3, ROOM.x1 - 0.3]) LIVE.bulbPts.push(x, 4.3 + Math.sin(z) * 0.1, z);
  for (let x = -11; x <= 11; x += 1.6) LIVE.bulbPts.push(x, 4.3, ROOM.z0 + 0.4);

  /* ---- the fixed cameras: high corners that pan to follow, like a camera bolted to the wall ---- */
  ZONES.push({ name: 'counter', box: [-12.5, -6.2, -11.5, -4.4], pos: [-4.6, 3.0, -4.9] });          /* down to the trophy zone: the ball rack used to fall in a gap and cut to the street */
  ZONES.push({ name: 'arcade', box: [7.6, 12.5, -11.5, -4.4], pos: [5.2, 3.0, -4.6] });
  ZONES.push({ name: 'trophy', box: [-12.5, -7.3, -4.4, 8], pos: [-6.6, 2.8, 9.4] });
  ZONES.push({ name: 'rightwall', box: [7.3, 12.5, -4.4, 8], pos: [6.4, 2.8, 9.0] });
  ZONES.push({ name: 'door', box: [-7.3, 7.3, -11.5, -8.6], pos: [-5.8, 3.3, -3.6] });
  ZONES.push({ name: 'concourse', box: [-7.3, 7.3, -8.6, -4.5], pos: [-6.5, 3.4, -11.0] });
  ZONES.push({ name: 'approach', box: [-7.3, 7.3, -4.5, 1], pos: [0, 4.3, -11.0] });

  /* the street is its own group with its own static draw, so it can be put away where it cannot be seen (main.js,
     streetSeen): merged with the room it was 25k triangles behind a wall on every ball. The entrance stays the
     room's: its doors are seen from inside */
  const ST = new THREE.Group(); ST.name = 'street'; G.add(ST); LIVE.street = ST;
  const SS = new THREE.Group(); ST.add(SS);
  if (extra) extra(G, S, ST, SS);
  mergeStatic(S); mergeStatic(SS);
  bulbsBuild(G);
  return G;
}
/* quads of half-size hs at the given centres (x, y, z, x, y, z…), all in one mesh, turned to the lens every frame by
   billboardsTick: what a sprite each would draw, in one draw call instead of one a glow */
const BB = [];
function billboards(G, pts, hs, material) {
  const n = pts.length / 3, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
  for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  material.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; G.add(m);
  BB.push({ mesh: m, pts, hs, pos }); return m;
}
const bbR = new THREE.Vector3(), bbU = new THREE.Vector3();
function billboardsTick() {
  if (!BB.length) return;
  cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; bbR.set(e[0], e[1], e[2]); bbU.set(e[4], e[5], e[6]);      /* the lens's right and up, in the world */
  for (const b of BB) {
    if (!b.mesh.visible) continue;
    const p = b.pts, o = b.pos, s = b.hs; let k = 0;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      o[k++] = x - s * (bbR.x + bbU.x); o[k++] = y - s * (bbR.y + bbU.y); o[k++] = z - s * (bbR.z + bbU.z);
      o[k++] = x + s * (bbR.x - bbU.x); o[k++] = y + s * (bbR.y - bbU.y); o[k++] = z + s * (bbR.z - bbU.z);
      o[k++] = x + s * (bbR.x + bbU.x); o[k++] = y + s * (bbR.y + bbU.y); o[k++] = z + s * (bbR.z + bbU.z);
      o[k++] = x - s * (bbR.x - bbU.x); o[k++] = y - s * (bbR.y - bbU.y); o[k++] = z - s * (bbR.z - bbU.z);
    }
    b.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
/* a sprite of world size s is a point of size s / tan(fov / 2) (the lenses here run 46° to 60°; 56° is the middle) */
const PT = 1 / Math.tan(56 / 2 * Math.PI / 180);
function bulbsBuild(G) {
  const cloud = (pts, size, parent) => {
    if (!pts.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.PointsMaterial({ map: LIVE.glowTex, color: 0xFFC46A, size: size * PT, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); (parent || G).add(p); return m;
  };
  LIVE.bulbMat = cloud(LIVE.bulbPts, 0.5, LIVE.inside); LIVE.bulbMat2 = cloud(LIVE.stringPts, 0.42, LIVE.street);     /* the room's under its inside group, the street's with the street */
}

/* the lights keep the beat; the portal turns; the cabinet flickers */
/* a lane's cushion is hit: strength is the swing it is given, in rad/s (a ball at full speed 4, a pin a third of one,
   the pinsetter's bar a little over a half) */
export function cushionKick(laneI, strength) { const c = LIVE.cushion; if (!c || !(laneI >= 0 && laneI < 5)) return; c.om[laneI] += strength; c.live = true; }
/* each cushion is a damped spring about its top edge (it rings about a second); the instances' matrices are rewritten
   only while one is moving. It swings back as far as the pit's back wall lets it, forward hardly at all. */
const CU_MAX = 0.32, CU_MIN = -0.08, CU_M = new THREE.Matrix4(), CU_R = new THREE.Matrix4();
function cushionTick(dt) {
  const c = LIVE.cushion; if (!c || !c.live) return;
  const h = Math.min(dt, 1 / 30); let live = false;
  for (let i = 0; i < 5; i++) {
    let th = c.th[i], om = c.om[i];
    om += (-60 * th - 5 * om) * h; th += om * h;
    if (th > CU_MAX) { th = CU_MAX; if (om > 0) om = 0; } else if (th < CU_MIN) { th = CU_MIN; if (om < 0) om = 0; }
    if (Math.abs(th) + Math.abs(om) > 1e-3) live = true; else { th = 0; om = 0; }
    c.th[i] = th; c.om[i] = om;
    c.mesh.setMatrixAt(i, CU_M.makeTranslation(laneX(i), PIT.cushionTop, PIT.cushionZ).multiply(CU_R.makeRotationX(-th)));
  }
  c.mesh.instanceMatrix.needsUpdate = true; c.live = live;
}
export function hubTick(dt, t, beatPh, pulse, inside) {
  if (LIVE.inside && inside != null && LIVE.inside.visible !== inside) LIVE.inside.visible = inside;
  cushionTick(dt);
  billboardsTick();
  const op = (0.55 + pulse * 0.45) * (1 - LIVE.dim * 0.8), pt = 1 / Math.tan(cam.fov * Math.PI / 360);      /* a point's size follows the lens in use (a sprite's did by itself) */
  if (LIVE.bulbMat) { LIVE.bulbMat.opacity = op; LIVE.bulbMat.size = 0.5 * pt; } if (LIVE.bulbMat2) { LIVE.bulbMat2.opacity = op; LIVE.bulbMat2.size = 0.42 * pt; }
  if (LIVE.portalMat) { LIVE.portalMat.uniforms.uT.value = t; LIVE.portalMat.uniforms.uLit.value = state.realms; LIVE.portalMat.uniforms.uFlare.value *= Math.pow(0.02, dt); }
  if (LIVE.cabinet) LIVE.cabinet.material.emissiveIntensity = 0.7 + Math.sin(t * 9) * 0.1 + (Math.random() < 0.02 ? -0.5 : 0);
  if (LIVE.signMat) LIVE.signMat.emissiveIntensity = 0.5 + pulse * 0.25 + (Math.random() < 0.01 ? -0.4 : 0);
}
/* the lanes' arrows and dots glow (lights out on lane five), or not */
let GLOW = null;
export function laneGlow(on) {
  if (on && !GLOW) GLOW = laneTex(true);
  for (const m of LIVE.laneMats) { m.emissiveMap = on ? GLOW : null; m.emissive.setHex(on ? 0xffffff : 0x000000); m.emissiveIntensity = 1; m.needsUpdate = true; }
}
export function portalFlare(k) { if (LIVE.portalMat) LIVE.portalMat.uniforms.uFlare.value = k; }
export function redrawPortal() { const m = LIVE.murals[4]; if (!m) return; const tex = muralTex('portal', state.realms); m.mesh.material.map = tex; m.mesh.material.needsUpdate = true; m.tex = tex; }
export function laneMonitor(i, lines, hot) { const t = LIVE.monitors[i]; if (t) drawMonitor(t, lines, hot); }
export function pinSpots(laneX) { return PIN_SPOTS.map(p => [laneX + p[0], LANE.len + p[1]]); }
