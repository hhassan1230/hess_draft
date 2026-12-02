/* ---------- the rowhouse kit ----------
   A Brooklyn front from a spec. The types are the Landmarks manual's (claude/research/2026-11-25-brooklyn-and-subway-
   reference.md): an Italianate brownstone (a high stoop with iron newels, double doors deep under a hood on consoles,
   long parlour windows, hoods and sills on brackets, a heavy cornice on scroll brackets); a Neo-Grec (stone cheek
   walls, an eared hood, eared lintels, tall angular brackets); a Renaissance Revival in lighter stone (a low box
   stoop, a framed door, a three-sided bay the height of the front, a dentil band); a brick walk-up with stone trim;
   and flats over a shop.
   How a front is made: the wall is bands and piers 30 cm deep, so a window is a picture set 14 cm back in a real
   opening and its reveals take the light. Stone is flat colour in the street's merged draws. Brick is one tiling
   canvas for the whole street, laid as quads on strips whose own front face is left out, tinted house by house.
   Every window on the street is one mesh reading one canvas of eight rooms. Nothing solid is thinner than 5 cm and no
   two parallel faces are nearer than 4 cm (the snap). Parts whose top is at or under LOW_Y go to ctx.low, which the
   street draws as a chunk of its own, culled off screen, and puts away while the lens is in the room: nothing out
   here is seen from in there (street.js, streetLow). */
import * as THREE from 'three';
import { box, cyl, toonMat, canvasTex, PAL } from '../core/render.js';
import { solid as worldSolid } from '../world/collide.js';

export const KIT = { fronts: [], tex: { rooms: null, brick: null } };
export const NOINK = { ink: false };
export const LOW_Y = 7.2;
/* higher than he gets out here: his highest stand is a stoop's top (1.9 m), a jump is 1.18 m and he steps up 0.42 m
   more. A yard's block and a shop's are this tall, so that no jump comes down in a yard or up on a shop's roof */
export const REACH = 4.0;
export const WALL = 0.3, INSET = 0.14;

export const TYPES = {
  italianate: { garden: 1.9, floors: [3.6, 3.1, 2.8], win: [2.4, 2.0, 1.7], winW: 1.0, attic: 0.75, stoop: { n: 10, run: 0.25, w: 1.7, land: 0.5, rail: 'iron' }, door: 'console', lintel: 'hood', cornice: { kind: 'scroll', h: 0.85, out: 0.55 } },
  neogrec: { garden: 1.9, floors: [3.5, 3.0, 2.7], win: [2.3, 1.95, 1.65], winW: 1.0, attic: 0.8, stoop: { n: 10, run: 0.25, w: 1.6, land: 0.5, rail: 'stone' }, door: 'eared', lintel: 'eared', cornice: { kind: 'angular', h: 0.9, out: 0.5 } },
  renrev: { garden: 1.2, floors: [3.4, 3.0, 2.8], win: [2.2, 1.9, 1.7], winW: 1.0, attic: 0.6, stoop: { n: 6, run: 0.28, w: 1.5, land: 0.9, rail: 'box' }, door: 'frame', lintel: 'frame', cornice: { kind: 'dentil', h: 0.7, out: 0.4 }, bay: true },
  brick: { garden: 1.71, floors: [3.4, 3.0, 2.8], win: [2.15, 1.9, 1.7], winW: 0.95, attic: 0.65, stoop: { n: 9, run: 0.25, w: 1.5, land: 0.5, rail: 'iron' }, door: 'plain', lintel: 'flat', cornice: { kind: 'metal', h: 0.75, out: 0.45 } },
  flats: { garden: 3.3, floors: [3.0, 2.8], win: [1.85, 1.7], winW: 0.95, attic: 0.5, stoop: null, door: null, lintel: 'flat', cornice: { kind: 'corbel', h: 0.6, out: 0.3 }, shopOut: 1.2 },
};

/* a box that can tilt (a handrail up a stoop, a fire escape's stair, the sag of a line) */
export function tbox(parent, x, y, z, w, h, d, color, o) {
  o = Object.assign({}, o || {}); o.ink = false;
  const m = box(parent, x, y, z, w, h, d, color, o);
  if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.q) m.quaternion.copy(o.q);
  return m;
}
const rnd = (seed, a, b) => { let h = Math.imul(seed | 0, 73856093) ^ Math.imul(a | 0, 19349663) ^ Math.imul(b | 0, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const shade = (c, k) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
const tris = (m) => { const g = m.geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };

/* ---- the two canvases ---- */
const CW = 64, CH = 128, PAD = 4;
/* eight rooms, four across and two down, each behind its own sash: a lamp and a curtain; a shade half down; a plant
   and lace; a kitchen's cool light; a TV's blue; dark glass; blinds; a hall's bare bulb. Three have a child's guard on
   the lower sash. The paint of the frame runs to each cell's edge, so what bleeds between cells far off is frame */
function drawRooms(x) {
  const FRAME = '#131A25';
  for (let i = 0; i < 8; i++) {
    const ox = (i % 4) * CW, oy = Math.floor(i / 4) * CH, gx = ox + 6, gy = oy + 6, gw = CW - 12, gh = CH - 12;
    x.fillStyle = FRAME; x.fillRect(ox, oy, CW, CH);
    const grad = (a, b) => { const g = x.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(gx, gy, gw, gh); };
    if (i === 0) { grad('#FFD08A', '#EFA24A'); x.fillStyle = '#F4E8CE'; x.fillRect(gx, gy, 17, gh * 0.82); x.fillStyle = 'rgba(160,120,70,.35)'; for (let k = 4; k < 17; k += 5) x.fillRect(gx + k, gy, 1, gh * 0.82); x.fillStyle = '#FFF2CC'; x.beginPath(); x.moveTo(gx + 30, gy + 62); x.lineTo(gx + 46, gy + 62); x.lineTo(gx + 42, gy + 48); x.lineTo(gx + 34, gy + 48); x.closePath(); x.fill(); x.fillStyle = '#7A4A22'; x.fillRect(gx + 37, gy + 62, 2, 16); }
    else if (i === 1) { grad('#F9BE6C', '#E99A44'); x.fillStyle = '#E7D6A6'; x.fillRect(gx, gy, gw, gh * 0.5); x.fillStyle = 'rgba(120,96,50,.4)'; x.fillRect(gx, gy + gh * 0.5 - 2, gw, 2); x.fillRect(gx + gw / 2 - 1, gy + gh * 0.5, 2, 7); }
    else if (i === 2) { grad('#F7C174', '#E8A250'); x.fillStyle = 'rgba(255,248,230,.5)'; for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) if ((r + c) % 2) x.fillRect(gx + c * 6, gy + r * 6, 3, 3); x.fillStyle = '#1D3A2A'; x.beginPath(); x.arc(gx + 34, gy + 92, 9, 0, 6.3); x.arc(gx + 42, gy + 84, 7, 0, 6.3); x.arc(gx + 27, gy + 86, 6, 0, 6.3); x.fill(); x.fillStyle = '#7A3E2A'; x.fillRect(gx + 28, gy + 100, 14, 10); }
    else if (i === 3) { grad('#CDEFE8', '#86CCC4'); x.fillStyle = '#3F6E68'; x.fillRect(gx, gy + 40, gw, 2); for (let k = 0; k < 4; k++) { x.fillStyle = ['#D23B2E', '#F2E6CF', '#E8A33C', '#2E7DA6'][k]; x.fillRect(gx + 5 + k * 11, gy + 30, 7, 10); } x.fillStyle = '#F4F8F2'; x.beginPath(); x.moveTo(gx + 20, gy + 14); x.lineTo(gx + 32, gy + 14); x.lineTo(gx + 29, gy + 6); x.lineTo(gx + 23, gy + 6); x.closePath(); x.fill(); }
    else if (i === 4) { x.fillStyle = '#0E1A2C'; x.fillRect(gx, gy, gw, gh); const g = x.createRadialGradient(gx + 16, gy + 96, 2, gx + 16, gy + 96, 46); g.addColorStop(0, 'rgba(160,210,255,.95)'); g.addColorStop(0.35, 'rgba(90,150,230,.5)'); g.addColorStop(1, 'rgba(40,80,160,0)'); x.fillStyle = g; x.fillRect(gx, gy, gw, gh); x.fillStyle = '#CFE6FF'; x.fillRect(gx + 8, gy + 90, 16, 12); }
    else if (i === 5) { x.fillStyle = '#0B1524'; x.fillRect(gx, gy, gw, gh); x.fillStyle = 'rgba(110,150,190,.16)'; x.beginPath(); x.moveTo(gx + 8, gy + gh); x.lineTo(gx + 26, gy + gh); x.lineTo(gx + gw, gy + 20); x.lineTo(gx + gw, gy); x.lineTo(gx + gw - 10, gy); x.closePath(); x.fill(); }
    else if (i === 6) { x.fillStyle = '#0F1B2B'; x.fillRect(gx, gy, gw, gh); x.fillStyle = '#26364C'; for (let k = 3; k < gh; k += 6) x.fillRect(gx, gy + k, gw, 2); x.fillStyle = '#E9A552'; x.fillRect(gx + 14, gy + 40, 20, 3); x.fillRect(gx + 22, gy + 46, 12, 2); }
    else { grad('#B9772F', '#6E421E'); x.fillStyle = '#FFE9B8'; x.beginPath(); x.arc(gx + gw / 2, gy + 16, 4, 0, 6.3); x.fill(); x.strokeStyle = '#3A2414'; x.lineWidth = 3; x.beginPath(); x.moveTo(gx, gy + gh - 8); x.lineTo(gx + gw, gy + gh - 44); x.stroke(); }
    x.fillStyle = FRAME; x.fillRect(gx, oy + CH / 2 - 2, gw, 4);                                 /* the meeting rail */
    if (i === 0 || i === 3 || i === 6) for (let k = 10; k < gh / 2 - 6; k += 12) x.fillRect(gx, oy + CH / 2 + k, gw, 3);      /* a guard: four bars across, as the city's are (upright bars a finger wide strobed on a lit window as he walked past it) */
  }
}
/* brick in light greys, to be tinted: 25 by 9.4 cm with its joint, running bond, a brick in seven a shade off */
function drawBrick(x, W, H) {
  x.fillStyle = '#CDC6BF'; x.fillRect(0, 0, W, H);
  let sd = 5;
  for (let r = 0; r < H / 3; r++) for (let c = 0; c < W / 8; c++) { sd = (sd * 16807) % 2147483647; if (sd % 7 === 0) { x.fillStyle = sd % 2 ? '#DAD3CC' : '#BDB6AE'; x.fillRect((c * 8 + (r % 2) * 4) % W, r * 3, 8, 3); } }
  x.fillStyle = '#958E86';
  for (let r = 0; r < H / 3; r++) { x.fillRect(0, r * 3, W, 1); for (let c = 0; c < W / 8; c++) x.fillRect((c * 8 + (r % 2) * 4) % W, r * 3, 1, 3); }
}
function textures() {
  if (!KIT.tex.rooms) KIT.tex.rooms = canvasTex(256, 256, drawRooms);
  if (!KIT.tex.brick) { const t = canvasTex(64, 48, drawBrick); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; KIT.tex.brick = t; }
}

/* ---- a build: the groups, the two piles of quads ---- */
export function kitBegin(G, S, o) {
  o = o || {}; textures();
  const pile = (col) => ({ pos: [], uv: [], nrm: [], col: col ? [] : null, n: 0 });
  return { G, S, low: o.low || S, solid: o.solid || worldSolid, rooms: pile(false), bricks: pile(true) };
}
const N = new THREE.Vector3(), E1 = new THREE.Vector3(), E2 = new THREE.Vector3();
/* a quad: a, b, c, d counter-clockwise as seen from its front, a at the bottom left; uv [u0, v0, u1, v1] */
function quad(pile, a, b, c, d, uv, col) {
  E1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); E2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); N.crossVectors(E1, E2).normalize();
  const P = [a, b, c, a, c, d], U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
  for (let i = 0; i < 6; i++) { pile.pos.push(P[i][0], P[i][1], P[i][2]); pile.uv.push(U[i][0], U[i][1]); pile.nrm.push(N.x, N.y, N.z); if (pile.col) pile.col.push(col[0], col[1], col[2]); }
  pile.n++;
}
function pileMesh(pile, material, name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pile.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pile.nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pile.uv, 2));
  if (pile.col) g.setAttribute('color', new THREE.Float32BufferAttribute(pile.col, 3));
  const m = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; return m;
}
/* the two piles become their two meshes, in ctx.G; they are returned (whoever built the fronts may put them away) */
export function kitEnd(ctx) {
  const out = [];
  if (ctx.rooms.n) out.push(pileMesh(ctx.rooms, toonMat({ map: KIT.tex.rooms, emissive: 0xffffff, emissiveMap: KIT.tex.rooms, emissiveIntensity: 0.85 }), 'rooms'));
  if (ctx.bricks.n) out.push(pileMesh(ctx.bricks, toonMat({ map: KIT.tex.brick, vertexColors: true }), 'brick'));
  for (const m of out) ctx.G.add(m);
  return out;
}

/* ---- a front ----
   spec: id, type, x0 (the edge nearest the alley), w, sx (-1 the west side, +1 the east), z (the wall's face; the
   street is at lower z), tone, trim, corn (the cornice's paint), doorC, seed; floors / win to stand a storey taller */
export function rowhouse(ctx, spec) {
  const T = TYPES[spec.type], w = spec.w, sx = spec.sx, zf = spec.z, tone = spec.tone, floors = spec.floors || T.floors, wins = spec.win || T.win;
  const stone = !(spec.type === 'brick' || spec.type === 'flats');
  const trim = spec.trim != null ? spec.trim : stone ? shade(tone, 1.14) : 0x6E4A3A, corn = spec.corn != null ? spec.corn : stone ? shade(tone, 0.72) : 0x2B4236;
  const H = T.garden + floors.reduce((a, b) => a + b, 0) + T.attic;
  const rec = { id: spec.id, type: spec.type, x0: spec.x0, x1: spec.x0 + sx * w, w, sx, z: zf, H, floors: [], windows: [], lights: [], stoop: null, yards: [], cornice: { y: H - T.cornice.h, h: T.cornice.h, out: T.cornice.out }, inset: INSET, wall: WALL, thin: 9, tris: 0, brick: 0, escY: [], shop: null, tone };
  const X = (u) => spec.x0 + sx * u, grp = (y, h) => (y + h <= LOW_Y + 1e-6 ? ctx.low : ctx.S);
  const put = (m, a, b, c) => { rec.tris += tris(m); rec.thin = Math.min(rec.thin, a, b, c); return m; };
  /* a box: u along the front, y its base, d how far its middle stands out from the wall's face */
  const B = (u, y, d, bw, bh, bd, color, o) => put(box(grp(y, bh), X(u), y, zf - d, bw, bh, bd, color, Object.assign({ ink: false }, o || {})), bw, bh, bd);
  const col3 = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
  /* a room behind glass: the quad's middle at u, its foot at y, d out from the face (negative: back in the wall) */
  const cellUV = (cell, crop) => { const u0 = ((cell % 4) * CW + PAD) / 256, u1 = ((cell % 4 + 1) * CW - PAD) / 256, v1 = 1 - (Math.floor(cell / 4) * CH + PAD) / 256, v0 = 1 - ((Math.floor(cell / 4) + 1) * CH - PAD) / 256; return crop ? [u0 + (u1 - u0) * crop[0], v0 + (v1 - v0) * crop[1], u0 + (u1 - u0) * crop[2], v0 + (v1 - v0) * crop[3]] : [u0, v0, u1, v1]; };
  const glass = (u, y, gw, gh, d, cell, crop) => { const xa = Math.max(X(u - gw / 2), X(u + gw / 2)), xb = Math.min(X(u - gw / 2), X(u + gw / 2)), z = zf - d; quad(ctx.rooms, [xa, y, z], [xb, y, z], [xb, y + gh, z], [xa, y + gh, z], cellUV(cell, crop)); rec.tris += 2; };
  const pick = (f, c) => { const r = rnd(spec.seed, f + 3, c + 5); return r < 0.24 ? 5 : r < 0.46 ? 6 : [0, 1, 2, 3, 4, 7][Math.floor((r - 0.46) / 0.54 * 6) % 6]; };
  const win = (u, y, ww, wh, floor, c) => { const cell = pick(floor, c); glass(u, y, ww, wh, -INSET, cell); rec.windows.push({ x: X(u), y, w: ww, h: wh, cell, lit: cell !== 5 && cell !== 6, floor }); return cell; };
  /* a piece of the wall, its face on the wall's line: stone a box; brick a box with no front and the brick laid there */
  const TC = col3(shade(tone, 1.22));
  const strip = (u0, u1, y0, y1) => {
    if (u1 - u0 < 0.05 || y1 - y0 < 0.05) return;
    if (stone) { B((u0 + u1) / 2, y0, -WALL / 2, u1 - u0, y1 - y0, WALL, tone); return; }
    B((u0 + u1) / 2, y0, -WALL / 2, u1 - u0, y1 - y0, WALL, shade(tone, 0.82), { open: 'z-' });
    const xa = Math.max(X(u0), X(u1)), xb = Math.min(X(u0), X(u1));
    quad(ctx.bricks, [xa, y0, zf], [xb, y0, zf], [xb, y1, zf], [xa, y1, zf], [0, 0, 1, 1], TC);
    const p = ctx.bricks.uv, k = p.length - 12; for (let i = 0; i < 6; i++) { p[k + i * 2] = ctx.bricks.pos[(ctx.bricks.pos.length - 18) + i * 3] / 2.0; p[k + i * 2 + 1] = ctx.bricks.pos[(ctx.bricks.pos.length - 18) + i * 3 + 1] / 1.5; }
    rec.tris += 2; rec.brick++;
  };

  /* what dresses a window */
  const dress = (u, y, ww, wh, kind, parlour) => {
    if (kind === 'hood') {
      B(u, y - 0.1, 0.09, ww + 0.26, 0.1, 0.18, trim); for (const s of [-1, 1]) B(u + s * (ww / 2 - 0.02), y - 0.22, 0.05, 0.1, 0.12, 0.1, trim);
      B(u, y + wh + 0.06, 0.13, ww + 0.3, 0.14, 0.26, trim); for (const s of [-1, 1]) B(u + s * (ww / 2 + 0.06), y + wh - 0.14, 0.09, 0.1, 0.2, 0.18, trim);
    } else if (kind === 'eared') {
      B(u, y - 0.1, 0.08, ww + 0.26, 0.1, 0.16, trim); B(u, y + wh, 0.05, ww + 0.3, 0.24, 0.1, trim); for (const s of [-1, 1]) B(u + s * (ww / 2 + 0.09), y + wh - 0.26, 0.05, 0.12, 0.26, 0.1, trim);
    } else if (kind === 'frame') {
      B(u, y - 0.1, 0.08, ww + 0.3, 0.1, 0.16, trim); for (const s of [-1, 1]) B(u + s * (ww / 2 + 0.05), y, 0.035, 0.1, wh, 0.07, trim); B(u, y + wh, 0.045, ww + 0.2, 0.18, 0.09, trim);
      if (parlour) B(u, y + wh - 0.04, 0.07, 0.16, 0.28, 0.14, trim);
    } else { B(u, y - 0.09, 0.07, ww + 0.26, 0.09, 0.14, trim); B(u, y + wh, 0.03, ww + 0.3, 0.2, 0.06, trim); }
  };

  /* ---- the columns: three bays; the door in the bay by the alley; a Renaissance Revival's outer two are its bay ---- */
  const bayW = w / 3, u0 = bayW / 2, cols = [u0, bayW * 1.5, bayW * 2.5], ww = T.winW;
  const dw = T.stoop ? Math.min(1.3, bayW - 0.2) : 0;
  const bay = T.bay ? { u: Math.min(bayW * 2, w - 1.45), fw: 1.5, pb: 0.6 } : null;
  if (bay) strip(bay.u - bay.fw / 2 - bay.pb - 0.1, w, T.garden - 0.03, H);                   /* the wall behind the bay is solid */
  const wallEnd = bay ? bay.u - bay.fw / 2 - bay.pb - 0.1 : w, wallCols = bay ? [u0] : cols;

  /* ---- the floors, bottom to top ---- */
  let y = T.garden, prevTop = T.garden;
  floors.forEach((fh, f) => {
    const parlour = f === 0 && !!T.stoop, sillOff = parlour ? 0.3 : 0.75, winY = y + sillOff, wh = wins[f], top = winY + wh;
    rec.floors.push({ y, h: fh, winY, winH: wh });
    const open = wallCols.map((u, c) => ({ u, w: parlour && c === 0 ? dw : ww, door: parlour && c === 0 }));
    if (parlour) { strip(0, u0 - dw / 2, prevTop - 0.03, winY); strip(u0 + dw / 2, wallEnd, prevTop - 0.03, winY); }
    else strip(0, wallEnd, prevTop - 0.03, winY);
    let e = 0; for (const c of open) { strip(e, c.u - c.w / 2, winY - 0.03, top + 0.03); e = c.u + c.w / 2; } strip(e, wallEnd, winY - 0.03, top + 0.03);
    open.forEach((c, ci) => { if (c.door) return; const cell = win(c.u, winY, c.w, wh, f, ci); dress(c.u, winY, c.w, wh, T.lintel, parlour); if (f > 0 && cell === 5 && rnd(spec.seed, f, ci + 40) < 0.5) { B(c.u + 0.08, winY + 0.02, 0.2, 0.6, 0.4, 0.46, PAL.steel); B(c.u + 0.08, winY + 0.1, 0.455, 0.48, 0.24, 0.05, PAL.ink2); } });      /* an air conditioner in a dark window */
    if (f > 0) rec.escY.push(winY - 0.33);
    prevTop = top; y += fh;
  });
  strip(0, wallEnd, prevTop - 0.03, H);

  /* ---- the cornice ---- */
  { const c = T.cornice, cy = H - c.h, piers = [0.14, bayW, bayW * 2, w - 0.14];
    if (c.kind === 'corbel') { for (let k = 0; k < 3; k++) B(w / 2, cy + 0.06 + k * 0.14, 0.04 + k * 0.05, w, 0.14, 0.08 + k * 0.1, shade(tone, 0.7 + k * 0.06)); B(w / 2, H - 0.12, c.out / 2, w + 0.06, 0.12, c.out, shade(tone, 0.55)); }
    else {
      B(w / 2, cy, 0.05, w, c.h - 0.24, 0.1, corn);                                              /* the frieze */
      B(w / 2, H - 0.24, c.out * 0.3, w, 0.1, c.out * 0.6, shade(corn, 1.12)); B(w / 2, H - 0.14, c.out / 2, w + 0.08, 0.14, c.out, shade(corn, 1.25));      /* the bed mould and the crown */
      if (c.kind === 'scroll') { for (const u of piers) { B(u, H - 0.5, c.out * 0.42, 0.2, 0.26, c.out * 0.84, shade(corn, 1.18)); B(u, cy + 0.02, c.out * 0.22, 0.2, 0.32, c.out * 0.44, shade(corn, 1.18)); } for (let u = 0.52; u < w - 0.4; u += 0.38) if (piers.every((p) => Math.abs(p - u) > 0.2)) B(u, H - 0.38, c.out * 0.25, 0.12, 0.14, c.out * 0.5, shade(corn, 1.1)); }
      else if (c.kind === 'angular') { for (const u of piers) { B(u, cy + 0.04, c.out * 0.4, 0.16, c.h - 0.3, c.out * 0.8, shade(corn, 1.2)); B(u, cy - 0.1, 0.09, 0.1, 0.18, 0.18, shade(corn, 1.2)); } for (const u of [bayW / 2, bayW * 1.5, bayW * 2.5]) B(u, cy + 0.14, 0.125, bayW - 0.5, 0.3, 0.05, shade(corn, 0.85)); }
      else if (c.kind === 'dentil') { for (let u = 0.2; u < w - 0.1; u += 0.3) B(u, H - 0.38, 0.12, 0.14, 0.14, 0.14, shade(corn, 1.15)); for (const u of [0.14, w - 0.14]) B(u, cy + 0.02, c.out * 0.35, 0.2, c.h - 0.28, c.out * 0.7, shade(corn, 1.1)); }
      else { for (const u of piers) B(u, cy + 0.04, c.out * 0.4, 0.18, c.h - 0.3, c.out * 0.8, shade(corn, 1.3)); B(w / 2, H, 0.12, 1.3, 0.3, 0.24, shade(corn, 1.15)); B(w / 2, H + 0.3, 0.12, 0.8, 0.14, 0.24, shade(corn, 1.3)); }
    }
  }
  B(w - 0.12, 0.2, 0.06, 0.09, LOW_Y - 0.2, 0.09, PAL.ink2); B(w - 0.12, LOW_Y, 0.06, 0.09, H - T.cornice.h - LOW_Y, 0.09, PAL.ink2);      /* the leader, in two lengths (one low, one high) */

  if (!T.stoop) {
    /* flats: the shop's shell, built out; its front is dressed by whoever keeps the shop */
    const so = T.shopOut, top = T.garden;
    for (const u of [0.13, w - 0.13]) B(u, 0, so / 2, 0.26, top - 0.25, so, shade(tone, 0.9));
    B(w / 2, top - 0.25, so / 2, w, 0.25, so, shade(tone, 0.75)); B(w / 2, top, so - 0.09, w, 0.22, 0.18, shade(tone, 0.6));
    ctx.solid(X(w / 2), 0, zf - so / 2 + WALL / 2, w, REACH, so + WALL, 'wall', { noCam: true });
    rec.shop = { x0: Math.min(rec.x0, rec.x1), x1: Math.max(rec.x0, rec.x1), z: zf - so, top, out: so };
    KIT.fronts.push(rec); return rec;
  }

  /* ---- the garden level: courses that step, so it reads as rusticated; its windows on its face ---- */
  const base = shade(tone, stone ? 0.9 : 0.62), nc = 5, ch = T.garden / nc;
  for (let k = 0; k < nc; k++) B(w / 2, k * ch, k % 2 ? -WALL / 2 : -WALL / 2 + 0.03, w, ch + (k < nc - 1 ? 0.02 : 0), WALL + (k % 2 ? 0 : 0.06), k % 2 ? base : shade(base, 1.08));
  B(w / 2, T.garden - 0.06, 0.06, w, 0.12, 0.12, trim);                                          /* the water table */

  /* ---- the stoop: steps as boxes from the ground, a landing at the door ---- */
  const S = T.stoop, sw = Math.min(S.w, 2 * u0 - 0.06), up = T.garden, rise = up / S.n, reach = S.n * S.run + S.land, zFoot = zf - reach, stoneC = stone ? shade(tone, 0.95) : 0x5E4034;
  for (let k = 0; k < S.n; k++) { const d = S.land + S.run * (S.n - k) - S.run / 2; B(u0, 0, d, sw, (k + 1) * rise, S.run, k % 2 ? stoneC : shade(stoneC, 1.07)); ctx.solid(X(u0), 0, zf - d, sw, (k + 1) * rise, S.run, 'stone', { noCam: true }); }
  B(u0, 0, S.land / 2, sw, up, S.land, stoneC); ctx.solid(X(u0), 0, zf - S.land / 2, sw, up, S.land, 'stone', { noCam: true });
  rec.stoop = { x: X(u0), up, n: S.n, rise, run: S.run, w: sw, reach, zFoot, zTop: zf - S.land / 2 };
  const IRONC = 0x1A222C, slope = Math.atan2(up, S.n * S.run), slen = Math.hypot(up, S.n * S.run);
  for (const s of [-1, 1]) {
    const ue = u0 + s * (sw / 2 - 0.07), dFoot = reach - 0.09, dTop = S.land - 0.06;
    if (S.rail === 'iron') {
      B(ue, 0, dFoot, 0.14, 1.06, 0.14, IRONC); B(ue, 1.06, dFoot, 0.2, 0.07, 0.2, IRONC); B(ue, 1.13, dFoot, 0.1, 0.12, 0.1, IRONC);                /* the newel */
      B(ue, up, dTop, 0.08, 1.0, 0.08, IRONC); B(ue, up, 0.06, 0.08, 1.0, 0.08, IRONC); B(ue, up + 0.94, (dTop + 0.06) / 2, 0.06, 0.06, dTop - 0.06, IRONC);
      for (const hy of [0.98, 0.32]) put(tbox(grp(0, up + 1), X(ue), hy + up / 2, zf - (dFoot + dTop) / 2, hy > 0.5 ? 0.07 : 0.05, hy > 0.5 ? 0.07 : 0.05, slen, IRONC, { rx: -slope }), 0.05, 0.05, slen);
      for (let k = 0; k < S.n; k++) B(ue, (k + 1) * rise, S.land + S.run * (S.n - k) - S.run / 2, 0.05, 0.78, 0.05, IRONC);
    } else {
      /* a wall each side that rises with the steps under a sloped coping, from the block at the foot to a level piece
         at the landing. (In stepped blocks it read as cartons stacked by the door.) The slab's foot is down in the
         steps; its lower end is inside the block at the foot, its upper one inside the level piece */
      const th = 0.2, over = S.rail === 'stone' ? 0.5 : 0.36, sn = up / slen, cs = S.n * S.run / slen;      /* over: how far the coping stands above the steps' nosings */
      const hs = (rise + over) * cs + 0.1, b = rise + over - hs / cs, s0 = (hs * sn + 0.05) / cs, s1 = slen + hs * sn / cs, sc = (s0 + s1) / 2, G2 = grp(0, up + over + 1);
      put(tbox(G2, X(ue - s * 0.03), b + sc * sn, zf - (reach - sc * cs), th, hs, s1 - s0, stoneC, { rx: -slope }), th, hs, s1 - s0);
      put(tbox(G2, X(ue - s * 0.03), b + (sc + 0.03) * sn + hs * cs, zf - (reach - (sc + 0.03) * cs + hs * sn), th + 0.08, 0.08, s1 - s0 - 0.06, trim, { rx: -slope }), th, 0.08, s1 - s0);
      B(ue - s * 0.03, 0, S.land / 2, th, up + rise + over, S.land, stoneC); B(ue - s * 0.03, up + rise + over, S.land / 2 - 0.02, th + 0.08, 0.08, S.land + 0.04, trim);
      const nb = S.rail === 'stone' ? 0.4 : 0.36, nh = S.rail === 'stone' ? 1.2 : 0.95;
      B(ue - s * 0.03, 0, reach - nb / 2, nb, nh, nb, stoneC); B(ue - s * 0.03, nh, reach - nb / 2, nb + 0.1, 0.1, nb + 0.1, trim); if (S.rail === 'stone') B(ue - s * 0.03, nh + 0.1, reach - nb / 2, nb * 0.6, 0.14, nb * 0.6, trim);
    }
  }

  /* ---- the door, set back in its bay ---- */
  { const top = up + 0.3 + wins[0], dh = 2.12, doorC = spec.doorC != null ? spec.doorC : 0x4A2B1E, lw = dw / 2 - 0.08;
    for (const s of [-1, 1]) { B(u0 + s * (lw / 2 + 0.01), up + 0.02, -0.19, lw, dh, 0.06, doorC); B(u0 + s * (lw / 2 + 0.01), up + 1.15, -0.145, lw - 0.2, 0.7, 0.05, shade(doorC, 1.35)); B(u0 + s * (lw / 2 + 0.01), up + 0.22, -0.145, lw - 0.2, 0.62, 0.05, shade(doorC, 0.72)); }
    B(u0, up + dh + 0.02, -0.17, dw - 0.1, 0.08, 0.1, shade(doorC, 0.7));
    glass(u0, up + dh + 0.12, dw - 0.16, top - up - dh - 0.16, -0.2, 7, [0.1, 0.62, 0.9, 0.98]);     /* the transom: a hall light */
    B(u0, up, -0.1, dw + 0.04, 0.05, 0.3, trim);                                                 /* the sill of the door */
    for (const s of [-1, 1]) B(u0 + s * (dw / 2 + 0.09), up, 0.05, 0.16, top - up, 0.1, trim);     /* pilasters */
    const hy = top;
    if (T.door === 'console') { B(u0, hy + 0.12, 0.275, dw + 0.66, 0.16, 0.55, trim); B(u0, hy + 0.28, 0.2, dw + 0.3, 0.13, 0.4, trim); B(u0, hy + 0.41, 0.14, dw - 0.2, 0.1, 0.28, trim); for (const s of [-1, 1]) { B(u0 + s * (dw / 2 + 0.09), hy - 0.1, 0.24, 0.18, 0.22, 0.46, trim); B(u0 + s * (dw / 2 + 0.09), hy - 0.36, 0.13, 0.18, 0.26, 0.24, trim); } }
    else if (T.door === 'eared') { B(u0, hy, 0.1, dw + 0.5, 0.34, 0.2, trim); for (const s of [-1, 1]) B(u0 + s * (dw / 2 + 0.17), hy - 0.36, 0.1, 0.18, 0.36, 0.2, trim); B(u0, hy + 0.34, 0.15, dw + 0.7, 0.1, 0.3, trim); B(u0, hy + 0.44, 0.12, 0.5, 0.2, 0.24, trim); }
    else if (T.door === 'frame') { B(u0, hy, 0.08, dw + 0.46, 0.3, 0.16, trim); B(u0, hy + 0.3, 0.15, dw + 0.66, 0.09, 0.3, trim); B(u0, hy - 0.06, 0.11, 0.2, 0.36, 0.2, trim); }
    else B(u0, hy, 0.04, dw + 0.36, 0.24, 0.08, trim);
    B(u0 + dw / 2 + 0.3, up + 1.75, 0.08, 0.12, 0.2, 0.14, PAL.honey);                           /* the stoop's light */
  }

  /* ---- the bay: three sides, the height of the front, its own cap under the cornice ---- */
  if (bay) {
    const bt = prevTop + 0.3, zb = zf - bay.pb, ub0 = bay.u - bay.fw / 2, ub1 = bay.u + bay.fw / 2;
    const BB = (u, yy, bw, bh) => { if (bw > 0.05 && bh > 0.05) B(u, yy, bay.pb - WALL / 2, bw, bh, WALL, tone); };
    /* its two flanks: one box each, turned */
    for (const s of [-1, 1]) {
      const ua = s < 0 ? ub0 : ub1, uw = ua + s * bay.pb, A = [X(ua), zb], Wp = [X(uw), zf], dx = Wp[0] - A[0], dz = Wp[1] - A[1], len = Math.hypot(dx, dz), mid = [(A[0] + Wp[0]) / 2, (A[1] + Wp[1]) / 2];
      let n = [-dz / len, dx / len]; if ((mid[0] - X(bay.u)) * n[0] + (mid[1] - (zf - bay.pb / 2)) * n[1] < 0) n = [-n[0], -n[1]];      /* outward */
      const cx = mid[0] - n[0] * 0.13, cz = mid[1] - n[1] * 0.13, ang = Math.atan2(-dz, dx), r = [n[1], -n[0]];
      put(box(ctx.low, cx, 0, cz, len + 0.12, Math.min(bt, LOW_Y), 0.26, tone, { ink: false, ry: ang }), len, 1, 0.26); if (bt > LOW_Y) put(box(ctx.S, cx, LOW_Y, cz, len + 0.12, bt - LOW_Y, 0.26, tone, { ink: false, ry: ang }), len, 1, 0.26);
      /* a narrow light on each flank at every floor: a picture 5 cm off the stone */
      rec.floors.forEach((fl, f) => { const hw = 0.26, mx = mid[0] + n[0] * 0.05, mz = mid[1] + n[1] * 0.05, p0 = [mx - r[0] * hw, mz - r[1] * hw], p1 = [mx + r[0] * hw, mz + r[1] * hw]; const cell = pick(f, 7 + s); quad(ctx.rooms, [p0[0], fl.winY, p0[1]], [p1[0], fl.winY, p1[1]], [p1[0], fl.winY + fl.winH, p1[1]], [p0[0], fl.winY + fl.winH, p0[1]], cellUV(cell, [0.22, 0, 0.78, 1])); rec.tris += 2; rec.lights.push({ floor: f, cell }); });
    }
    /* its face: bands and two piers a floor, a window between them */
    let pt = 0; const fp = (bay.fw - ww) / 2;
    rec.floors.forEach((fl, f) => { BB(bay.u, pt - (pt ? 0.03 : 0), bay.fw, fl.winY - pt + (pt ? 0.03 : 0)); BB(ub0 + fp / 2, fl.winY - 0.03, fp, fl.winH + 0.06); BB(ub1 - fp / 2, fl.winY - 0.03, fp, fl.winH + 0.06);
      const cell = pick(f, 9); glass(bay.u, fl.winY, ww, fl.winH, bay.pb - INSET, cell); rec.windows.push({ x: X(bay.u), y: fl.winY, w: ww, h: fl.winH, cell, lit: cell !== 5 && cell !== 6, floor: f });
      B(bay.u, fl.winY - 0.1, bay.pb + 0.08, ww + 0.3, 0.1, 0.16, trim); B(bay.u, fl.winY + fl.winH, bay.pb + 0.045, ww + 0.2, 0.18, 0.09, trim); pt = fl.winY + fl.winH; });
    BB(bay.u, pt - 0.03, bay.fw, bt - pt + 0.03);
    B(bay.u, bt, bay.pb / 2 + 0.06, bay.fw + 2 * bay.pb + 0.1, 0.12, bay.pb + 0.24, trim); B(bay.u, T.garden - 0.06, bay.pb + 0.06, bay.fw + 0.12, 0.12, 0.12, trim);
  }

  /* ---- the yards: either side of the stoop, behind an iron fence at the stoop's foot; closed (a block taller than
     any jump: REACH); a can or two. A stoop's side with no yard beside it gets a blade of a solid, so he does not walk off it
     through its rail ---- */
  /* (a yard is no deeper than 2.85 m from the wall's face: its block is taller than the street's lens rides, and the
     lens's lane along the sidewalk comes within 2.89 m of that face. A stoop may reach a step further than its yard) */
  const yd = Math.min(reach, 2.85), fz = yd - 0.06;
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0 : u0 + sw / 2, b = s < 0 ? u0 - sw / 2 : w;
    if (b - a < 0.4) { ctx.solid(X(s < 0 ? u0 - sw / 2 - 0.05 : u0 + sw / 2 + 0.05), 0, zf - reach / 2, 0.1, up + 1.3, reach - 0.2, 'metal', { noCam: true, noStand: true }); continue; }
    const xa = Math.min(X(a), X(b)), xb = Math.max(X(a), X(b));
    rec.yards.push({ x0: xa, x1: xb, z0: zf - yd, z1: zf });
    ctx.solid((xa + xb) / 2, 0, zf - yd / 2, xb - xa, REACH, yd, 'metal', { noCam: true, noStand: true });
    /* the fence along the front and back along the lot's edge: a curb, posts, two rails, pickets */
    B((a + b) / 2, 0, fz, b - a, 0.12, 0.14, 0x3F444B); B((a + b) / 2, 0.98, fz, b - a, 0.06, 0.06, IRONC); B((a + b) / 2, 0.24, fz, b - a, 0.05, 0.05, IRONC);
    const np = Math.max(1, Math.round((b - a) / 1.5)); for (let k = 0; k <= np; k++) { const u = a + (b - a) * k / np; B(Math.max(a + 0.05, Math.min(b - 0.05, u)), 0.12, fz, 0.1, 0.98, 0.1, IRONC); }
    for (let u = a + 0.2; u < b - 0.1; u += 0.2) B(u, 0.24, fz, 0.05, 0.74, 0.05, IRONC);
    const ue = s < 0 ? a + 0.05 : b - 0.05; B(ue, 0.98, fz / 2, 0.06, 0.06, fz, IRONC); B(ue, 0.24, fz / 2, 0.05, 0.05, fz, IRONC); for (let d = 0.3; d < fz - 0.1; d += 0.24) B(ue, 0.24, d, 0.05, 0.74, 0.05, IRONC);
    /* the garden windows (their grilles are drawn on), and the cans */
    for (const u of cols) if (u > a + 0.5 && u < b - 0.5 && !(bay && Math.abs(u - bay.u) < 1.5)) { const cell = [0, 3, 6][Math.floor(rnd(spec.seed, 31, Math.round(u * 10)) * 3)]; glass(u, 0.55, 0.9, 0.86, 0.11, cell, [0, 0.03, 1, 0.47]); rec.windows.push({ x: X(u), y: 0.55, w: 0.9, h: 0.86, cell, lit: cell !== 6, floor: -1 }); B(u, 0.45, 0.1, 1.1, 0.1, 0.14, trim); B(u, 1.41, 0.1, 1.1, 0.12, 0.14, trim); }
    const cu = s < 0 ? b - 0.45 : a + 0.45;
    for (let k = 0; k < 2; k++) { put(cyl(ctx.low, X(cu + s * k * 0.66), 0, zf - yd + 0.55, 0.28, 0.82, k ? 0x4E5660 : PAL.steel, { six: true, ink: false }), 0.56, 0.82, 0.56); B(cu + s * k * 0.66, 0.82, yd - 0.55, 0.6, 0.07, 0.6, PAL.ink2); }
  }
  KIT.fronts.push(rec);
  return rec;
}
