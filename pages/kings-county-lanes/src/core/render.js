/* ---------- renderer, toon ramp, ink, PSX snap ----------
   The Place of Sands recipe: draw at a fraction of the screen (PIX) and let CSS scale it up pixelated; a 4-step toon
   ramp with a low ambient so the steps stay; an inverted hull in flat black for the ink line; static boxes merged into
   one draw call (and one for their ink). New here: a PSX vertex snap in every toon material, so geometry wobbles the way
   a PlayStation's did, and a palette pulled toward October. While the front door's menu is up, its words are drawn at
   the screen's own pixels over that picture (CRISP, below). */
import * as THREE from 'three';
import { TV } from './tv.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PAL = {
  /* the night: navy ink, teal shadow, amber bulbs, hot orange neon, a pink for the Vice City in it */
  ink: 0x0F1A2C, ink2: 0x1A2A40, plum: 0x1F3550, navy: 0x0B1626, teal: 0x1F7F8C, tealDk: 0x14323B, tealLt: 0x4FB3BF,
  paper: 0xF2E6CF, paper2: 0xE6D6B8, dark: 0x06090F,
  ember: 0xFF7A1A, honey: 0xFFB347, bulb: 0xFFC46A, sodium: 0xFFA54A, ox: 0x8A2E3A, pink: 0xFF4FA3, crayon: 0xFF6A3D, mint: 0x57E6C9,
  forest: 0x3F5D3A, olive: 0x8A8A3C,
  /* the woods stay warm: it is still October inside */
  maple: 0xC89A5A, pine: 0xA87846, deck: 0x6B4A2E, gutter: 0x1B2230, cap: 0x8C6B4A,
  wall: 0x6E4A33, wallHi: 0x183442, ceil: 0x0E1B2A, carpet: 0x121E33, counter: 0x8A4B2E, steel: 0x5C6470,
  skin: 0x8A5A3C, skin2: 0x5C3A26, skin3: 0xC98B62, hair: 0x1E1612, denim: 0x33506E, white: 0xEDE6D8, red: 0xB83A2E,
  leather: 0x7A4A2A, glass: 0x7FD1B9, lamp: 0xFFD28A,
  brick: 0x5A3A3C, brick2: 0x3E2A33, concrete: 0x5E6670, asphalt: 0x1C2230, curb: 0x7A8088, towerA: 0x14323B, towerB: 0x1B2E4A, towerC: 0x22384F,
};

export let scene, cam, renderer, canvas;
export let PIX = 1.7, W = 0, H = 0;
export const RES = { x: 256, y: 224 };      /* the render size, read by the snap */
export const PSX = { uniforms: { uSnap: { value: new THREE.Vector2(256, 224) }, uSnapOn: { value: 1 } }, on: true };
const matCache = {};
export let RAMP = null, INK = null, OUTLINES = true;
export const INKS = [];
export const INK_W = 0.026;
export const UNIT = {};
export let hemi, sun, amb;

/* every off-page 2D canvas keeps its pixels in memory, so a graphics reset does not wipe the signs (PoS v35.9) */
(function () {
  const C = window.HTMLCanvasElement && HTMLCanvasElement.prototype, get = C && C.getContext;
  if (!get || C.__bkKeep) return; C.__bkKeep = true;
  C.getContext = function (type, opts) {
    if (type === '2d' && !this.isConnected && !(opts && ('willReadFrequently' in opts))) {
      const o = Object.assign({}, opts || {}); o.willReadFrequently = true; return get.call(this, type, o);
    }
    return get.apply(this, arguments);
  };
})();

function buildRamp() {
  const data = new Uint8Array([76, 76, 76, 255, 138, 138, 138, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

/* ---------- how a texture is read ----------
   Point sampling was the look and the trouble. A texel's edge sat on a whole pixel, so when anything moved (the lens,
   or a corner under the snap) every edge in the picture jumped a pixel at once: the boards boiled behind the ball. And
   a texture smaller than the screen's pixels showed whichever texel a pixel's middle fell on, another one every frame.
   So every texture is read like this: drawn larger than a pixel, a texel is a flat block with an edge one pixel wide
   that slides instead of jumping; drawn smaller, it is averaged (mips, and anisotropy for a floor seen along its
   length). Up close it looks as it did; it holds still.
   TEXEL.fn is the shader's function. TEXEL.ok goes false if a device's compiler will not take it (texelFallback): the
   textures are point-sampled again there, as they were before. */
export const TEXEL = {
  ok: true, aniso: 16,
  fn: 'vec2 kclTexel(sampler2D m, vec2 uv){ vec2 ts=vec2(textureSize(m,0)); vec2 tx=uv*ts; vec2 fw=max(fwidth(tx),vec2(1e-4)); vec2 seam=floor(tx+0.5); return (seam+clamp((tx-seam)/fw,-0.5,0.5))/ts; }',
};
const MAP_READ = 'texture2D( map, vMapUv )', EMISSIVE_READ = 'texture2D( emissiveMap, vEmissiveMapUv )';
if (THREE.ShaderChunk.map_fragment.indexOf(MAP_READ) < 0 || THREE.ShaderChunk.emissivemap_fragment.indexOf(EMISSIVE_READ) < 0) { TEXEL.ok = false; console.warn('texel sampling: this three.js reads its maps another way; textures are point-sampled'); }
/* a texture set up to be read that way (or, where the sampler is off, the old way); the caller marks it for upload */
export function crisp(t) {
  if (TEXEL.ok) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = TEXEL.aniso; }
  else { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.NearestFilter; t.anisotropy = 1; }
  return t;
}
/* a compiler that will not take the sampler (none known; no phone was on hand to try): once, turn it off, put the
   textures back to point sampling, and have every material built again without it */
function texelFallback(gl, program, vs, fs) {
  const log = ((gl.getProgramInfoLog(program) || '') + ' ' + (gl.getShaderInfoLog(fs) || '') + ' ' + (gl.getShaderInfoLog(vs) || '')).trim();
  const src = gl.getShaderSource(fs) || '';
  /* a menu face's shader carries the crisp test as well as the sampler: the test is the newer and goes first (the
     faces are built again without it, in the picture like everything else); if that does not cure it, the sampler */
  if (CRISP.ok && src.indexOf('kclCrispHid') >= 0) { CRISP.ok = false; console.warn('crisp lettering off on this device: ' + log.slice(0, 300)); for (const m of CRISP.faces) m.material.needsUpdate = true; return; }
  const ours = src.indexOf('kclTexel') >= 0;
  if (!ours) { console.error('shader error: ' + log.slice(0, 600)); return; }
  if (!TEXEL.ok) return;                                  /* the rest of the same frame's programs, built before it was turned off */
  TEXEL.ok = false; console.warn('texel sampling off on this device: ' + log.slice(0, 300));
  const seen = new Set();
  const redo = (o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const mt of ms) { for (const k of ['map', 'emissiveMap']) { const t = mt[k]; if (t && !seen.has(t)) { seen.add(t); crisp(t); if (t.image) t.needsUpdate = true; } } mt.needsUpdate = true; } };
  if (scene) scene.traverse(redo);
}

/* ---------- a floor's texture, looked up from the floor ----------
   The snap moves a floor's corners to the pixel grid, and a texture hung from those corners went with them: the whole
   carpet, the whole length of a lane, slid a pixel this way and that every frame the lens moved (ten times what really
   moved, behind the ball). A floor passed to floorize() reads its texture from where each pixel's own ray meets the
   floor's plane instead. Its outline still wobbles with everything else's, in step with its neighbours'; its pattern
   is nailed to the room.
   FLOOR's uniforms are the lens (clip space back to the world) and the picture's size, set before every draw. */
export const FLOOR = { inv: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(256, 224) } };
const FLOOR_FN = 'uniform mat4 uFloorInv; uniform vec2 uFloorRes; uniform mat3 uFloorUv; uniform float uFloorY;\n'
  + 'vec2 kclFloor(){ vec2 n=gl_FragCoord.xy/uFloorRes*2.0-1.0; vec4 a=uFloorInv*vec4(n,-1.0,1.0); vec4 b=uFloorInv*vec4(n,1.0,1.0); vec3 ro=a.xyz/a.w; vec3 rd=b.xyz/b.w-ro; float dy=abs(rd.y)<1e-6?-1e-6:rd.y; vec3 w=ro+rd*((uFloorY-ro.y)/dy); return (uFloorUv*vec3(w.x,w.z,1.0)).xy; }';
function floorLens(r, s, c) {
  FLOOR.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
  const rt = r.getRenderTarget(); if (rt) FLOOR.res.value.set(rt.width, rt.height); else r.getDrawingBufferSize(FLOOR.res.value);
}
/* a flat, level, textured mesh with a material of its own, once it is where it will stay: works out how its texture
   lies on the room's floor (from three of its corners) and has its material read it that way */
export function floorize(mesh) {
  const P = mesh.geometry.attributes.position, UV = mesh.geometry.attributes.uv, mt = mesh.material, map = mt.map;
  mesh.updateWorldMatrix(true, false); map.updateMatrix();
  const pts = [], v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < P.count && pts.length < 3; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld); q.set(UV.getX(i), UV.getY(i), 1).applyMatrix3(map.matrix);
    if (pts.some((p) => Math.hypot(p.x - v.x, p.z - v.z) < 1e-4)) continue;
    if (pts.length === 2 && Math.abs((pts[1].x - pts[0].x) * (v.z - pts[0].z) - (pts[1].z - pts[0].z) * (v.x - pts[0].x)) < 1e-4) continue;      /* in a line with the first two */
    pts.push({ x: v.x, y: v.y, z: v.z, u: q.x, w: q.y });
  }
  if (pts.length < 3) return mesh;
  /* u and w are each a plane over (x, z): solve the two from the three corners */
  const A = new THREE.Matrix3().set(pts[0].x, pts[0].z, 1, pts[1].x, pts[1].z, 1, pts[2].x, pts[2].z, 1).invert();
  const ru = new THREE.Vector3(pts[0].u, pts[1].u, pts[2].u).applyMatrix3(A), rw = new THREE.Vector3(pts[0].w, pts[1].w, pts[2].w).applyMatrix3(A);
  mt.userData.floor = { uv: new THREE.Matrix3().set(ru.x, ru.y, ru.z, rw.x, rw.y, rw.z, 0, 0, 1), y: pts[0].y };
  mt.needsUpdate = true;
  return mesh;
}

/* the snap: after projection, round the clip-space xy to the render grid; and the textures' reads (above) */
export function psxify(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = PSX.uniforms.uSnap; sh.uniforms.uSnapOn = PSX.uniforms.uSnapOn;
    if (TEXEL.ok && (m.map || m.emissiveMap)) {
      const fl = m.userData.floor;
      if (fl) { sh.uniforms.uFloorInv = FLOOR.inv; sh.uniforms.uFloorRes = FLOOR.res; sh.uniforms.uFloorUv = { value: fl.uv }; sh.uniforms.uFloorY = { value: fl.y }; }
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + TEXEL.fn + (fl ? '\n' + FLOOR_FN : ''))
        .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace(MAP_READ, 'texture2D( map, kclTexel( map, ' + (fl ? 'kclFloor()' : 'vMapUv') + ' ) )'))
        .replace('#include <emissivemap_fragment>', THREE.ShaderChunk.emissivemap_fragment.replace(EMISSIVE_READ, 'texture2D( emissiveMap, kclTexel( emissiveMap, ' + (fl ? 'kclFloor()' : 'vEmissiveMapUv') + ' ) )'));
    }
    if (!m.userData.nosnap) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uSnap; uniform float uSnapOn;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n if(uSnapOn>0.5){ vec4 sp=gl_Position; vec2 ndc=sp.xy/sp.w; vec2 px=(ndc*0.5+0.5)*uSnap; px=floor(px)+0.5; ndc=px/uSnap*2.0-1.0; sp.xy=ndc*sp.w; gl_Position=sp; }');
    if (m.userData.fade) {
      sh.uniforms.uFade = m.userData.fade;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uFade;\nfloat bk_bayer(vec2 p){ vec2 q=floor(mod(p,4.0)); float x=q.x, y=q.y; float v = mod(x+ y*4.0 + mod(x,2.0)*8.0 + mod(y,2.0)*4.0, 16.0); return (v+0.5)/16.0; }')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uFade<0.999 && bk_bayer(gl_FragCoord.xy) > uFade) discard;');
    }
  };
  m.customProgramCacheKey = () => 'psx' + (m.userData.fade ? 'f' : '') + (TEXEL.ok ? 't' + TEXEL.fn.length : '') + (m.userData.floor ? 'p' : '') + (m.userData.nosnap ? 'n' : '');      /* the sampler's text is part of the program */
  return m;
}

export function mat(color, opts) {
  opts = opts || {};
  const key = color + '|' + (opts.basic ? 'b' : 't') + (opts.vcol ? 'v' : '') + (opts.flat === false ? 's' : 'f') + (opts.emissive ? 'e' + opts.emissive : '') + (opts.side || '');
  if (matCache[key]) return matCache[key];
  let m;
  if (opts.basic) m = new THREE.MeshBasicMaterial({ color, vertexColors: !!opts.vcol });
  else {
    m = new THREE.MeshToonMaterial({ color, gradientMap: RAMP, vertexColors: !!opts.vcol });
    if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei || 0.6; }
    psxify(m);
  }
  if (opts.side) m.side = opts.side;
  matCache[key] = m; return m;
}
/* a fresh toon material of its own (for things that fade, or carry a texture) */
export function toonMat(p) {
  p = Object.assign({}, p || {}); const fade = p.fade; delete p.fade;
  const m = new THREE.MeshToonMaterial(Object.assign({ gradientMap: RAMP }, p));
  if (fade) { m.userData.fade = { value: 1 }; }
  return psxify(m);
}

/* an inverted hull; thin things get none (they read as black bars) */
export function ink(mesh, baseAtOrigin, t, force) {
  t = t || INK_W;
  const s = mesh.scale;
  if (!force && Math.min(s.x, s.y, s.z) < 0.3) return null;
  const o = new THREE.Mesh(mesh.geometry, INK);
  o.position.copy(mesh.position); o.rotation.copy(mesh.rotation);
  o.scale.set(s.x + t * 2, s.y + t * 2, s.z + t * 2);
  if (baseAtOrigin) o.position.y -= t;
  o.visible = OUTLINES; o.userData.ink = 1;
  (mesh.parent || scene).add(o); INKS.push(o); return o;
}
/* a hull as a child, for a mesh that moves (pins, the ball, people) */
export function inkChild(mesh, grow) {
  const o = new THREE.Mesh(mesh.geometry, INK);
  o.scale.setScalar(grow || 1.06); o.visible = OUTLINES; o.userData.ink = 1;
  mesh.add(o); INKS.push(o); return o;
}
export function setOutlines(on) { OUTLINES = on; for (const o of INKS) o.visible = on; }

/* a browser with no WebGL cannot draw any of this: say so, by the console's name where the browser gives one, instead of
   the boot's general "The alley did not open"; the prompt's can't-draw card (its phone code) goes over it */
function noGL() {
  TV.sniff(); const con = TV.console ? TV.NAMES[TV.console] : null;
  try { if (window.__BKBOOT) window.__BKBOOT.failed = true; } catch (e) {}
  const f = document.getElementById('fatal');
  if (f) { f.textContent = con ? 'This ' + con + "'s browser cannot draw the game: it has no WebGL." : 'This browser cannot draw the game: WebGL is off or missing.'; f.style.display = 'grid'; }
  const t = document.getElementById('title'); if (t) t.hidden = true;
  try { if (window.CPX) window.CPX.cantDraw('webgl'); } catch (e) {}
}
export function initThree(canvasEl) {
  canvas = canvasEl;
  scene = new THREE.Scene();
  scene.onBeforeRender = floorLens;
  cam = new THREE.PerspectiveCamera(56, 1, 0.1, 160);
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (err) { noGL(); throw err; }
  renderer.setPixelRatio(1);
  renderer.info.autoReset = false;            /* a frame can be three draws (CRISP): draw() counts them together */
  renderer.debug.onShaderError = texelFallback;
  try { CRISP.coarse = matchMedia('(pointer: coarse)').matches; } catch (e) {}
  renderer.shadowMap.enabled = false;
  scene.fog = new THREE.Fog(PAL.navy, 30, 95);
  scene.background = new THREE.Color(PAL.navy);

  UNIT.box = new THREE.BoxGeometry(1, 1, 1); UNIT.box.translate(0, 0.5, 0);
  UNIT.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8); UNIT.cyl.translate(0, 0.5, 0);
  UNIT.cyl6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); UNIT.cyl6.translate(0, 0.5, 0);
  UNIT.ico = new THREE.IcosahedronGeometry(0.5, 0);
  UNIT.sph = new THREE.SphereGeometry(0.5, 8, 6);
  UNIT.cone = new THREE.ConeGeometry(0.5, 1, 6); UNIT.cone.translate(0, 0.5, 0);
  RAMP = buildRamp();
  INK = new THREE.MeshBasicMaterial({ color: PAL.dark, side: THREE.BackSide });

  /* toon quantizes the directional term; keep the un-quantized lights low or the steps wash out */
  hemi = new THREE.HemisphereLight(0x5FB3C2, 0x3A2A28, 0.5); scene.add(hemi);                 /* teal sky, warm floor */
  sun = new THREE.DirectionalLight(0xFFC98A, 1.1); sun.position.set(-10, 16, -26); scene.add(sun);   /* the marquee's wash, from the street */
  amb = new THREE.AmbientLight(0x2A3A58, 0.25); scene.add(amb);

  resize();
  window.addEventListener('resize', resize);
}
export function setPix(p) { if (p !== PIX) { PIX = p; resize(); } }
export function resize() {
  W = window.innerWidth; H = window.innerHeight;
  cam.aspect = W / H; cam.updateProjectionMatrix();
  RES.x = Math.max(160, Math.round(W / PIX)); RES.y = Math.max(160, Math.round(H / PIX));
  PSX.uniforms.uSnap.value.set(RES.x, RES.y);
  if (CRISP.on) {
    /* the canvas at the screen's pixels (or a whole fraction of them), the picture in its target at PIX as always */
    const k = crispScale(), cw = Math.max(RES.x, Math.round(W * k)), ch = Math.max(RES.y, Math.round(H * k));
    renderer.setSize(cw, ch, false); CRISP.rt.setSize(RES.x, RES.y); CRISP.u.res.value.set(RES.x, RES.y, cw, ch);
  } else renderer.setSize(RES.x, RES.y, false);
  canvas.style.width = '100%'; canvas.style.height = '100%';
}
export function setWobble(on) { PSX.on = on; PSX.uniforms.uSnapOn.value = on ? 1 : 0; }

/* ---------- the menu's words, at the screen's own pixels ----------
   The picture is drawn at a fraction of the screen (PIX), and that is the look. But a word painted on a sign is drawn
   into that picture too, and there it gets a few of the picture's pixels: on a phone upright the readerboard's small
   line came out four or five of them tall, the doors' and the posters' second lines and the tags' less, and nothing
   after that can bring them back (the pixelated scaling only makes each of those pixels bigger). So while CRISP.want
   is set (the front door's menu: main.js), a frame is drawn in three goes:
   - the picture as always, at PIX, but into a target of its own (its colour, and its depth), without the faces
     marked with crispFace();
   - that picture onto a canvas the size of the screen, a whole pixel of it at a time, as the page's pixelated scaling
     put it up before;
   - the faces over it at the screen's resolution, each hidden wherever the picture has something in front of it.
     That is judged at the middle of each of the picture's pixels, so a thing in front of a sign hides it in the same
     blocks it is drawn in.
   The faces keep everything else of the look: the snap (their corners land where they always did), the toon ramp,
   the lights, the fog. Only what is inside them gets the screen's pixels: a sign seen close shows its own texels,
   square and sharp, where it showed the picture's. Off (everywhere else in the game) a frame is the one draw it
   always was, into a canvas the picture's size, and costs nothing more. */
export const CRISP = {
  want: false, on: false, ok: true, faces: [], vis: [], pts: [], layer: 29, coarse: false, rt: null, quad: null, qcam: null,
  u: { on: { value: 0 }, depth: { value: null }, res: { value: new THREE.Vector4(256, 224, 256, 224) }, nf: { value: new THREE.Vector2(0.1, 160) } },
};
/* a face's test, in its own fragment shader: where it would be at the middle of the picture's pixel it falls in (its
   depth there, from its own slope), and what the picture has there; hidden if the picture's is nearer, by more than
   a centimetre or so (more far off, where the depth is coarser). The faces themselves are not in the picture, so what
   it has behind a sign never hides it */
const CRISP_FN = 'uniform float uCrispOn; uniform sampler2D uCrispDepth; uniform vec4 uCrispRes; uniform vec2 uCrispNF;\n'
  + 'float kclCrispD(float d){ return uCrispNF.x*uCrispNF.y/(uCrispNF.y-d*(uCrispNF.y-uCrispNF.x)); }\n'
  + 'float kclCrispHid(){ if(uCrispOn<0.5) return 0.0; vec2 k=uCrispRes.xy/uCrispRes.zw; vec2 lp=gl_FragCoord.xy*k; vec2 lc=floor(lp)+0.5; vec2 d=(lc-lp)/k; float z=gl_FragCoord.z; float zc=clamp(z+dFdx(z)*d.x+dFdy(z)*d.y,0.0,1.0); float a=kclCrispD(texture2D(uCrispDepth,lc/uCrispRes.xy).r), b=kclCrispD(zc); return a<b-(0.005+0.0006*b)?1.0:0.0; }';
/* a face whose words are drawn at the screen's pixels while CRISP is on. Once it has its material (a toonMat): the
   test goes into that material's shader, off unless CRISP's pass is drawing; and the face joins CRISP's layer, which
   is all that pass draws (it stays on the picture's layer too, for the menu's taps and for every other frame) */
export function crispFace(m) {
  const mt = m.material;
  if (!mt.userData.crisp) {
    mt.userData.crisp = true;
    const before = mt.onBeforeCompile, key = mt.customProgramCacheKey;
    mt.onBeforeCompile = (sh, r) => {
      before.call(mt, sh, r);
      if (!CRISP.ok) return;                                 /* a device whose compiler would not take it (texelFallback) */
      sh.uniforms.uCrispOn = CRISP.u.on; sh.uniforms.uCrispDepth = CRISP.u.depth; sh.uniforms.uCrispRes = CRISP.u.res; sh.uniforms.uCrispNF = CRISP.u.nf;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + CRISP_FN)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float kclHid = kclCrispHid();')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (kclHid > 0.5) discard;');      /* at the end: every read before it keeps its neighbours */
    };
    mt.customProgramCacheKey = () => key.call(mt) + (CRISP.ok ? 'c' : '');
    mt.needsUpdate = true;
  }
  m.layers.enable(CRISP.layer); CRISP.faces.push(m);
  return m;
}
/* the canvas's pixels to a page pixel while CRISP is on: the screen's own (devicePixelRatio), or a whole fraction of
   them (a half, a third) where that many would cost too much (about 4 million on a phone or a tablet, 9 on a
   desktop), or a half where the governor has stepped down (PIX 2.2 and up). Each of the canvas's pixels is then a
   whole number of the screen's, so the page's pixelated scaling keeps the words' pixels square */
function crispScale() {
  const d = Math.max(1, window.devicePixelRatio || 1), cap = CRISP.coarse ? 4.2e6 : 8.9e6;
  let n = PIX >= 2.2 && d >= 2 ? 2 : 1;
  while (d / (n + 1) >= 1 && W * H * (d / n) * (d / n) > cap) n++;
  return d / n;
}
/* the picture's target (made the first time the menu is up) and the triangle that puts it on the canvas. The target
   is flagged as three.js flags a headset's: then the shaders write their colour sRGB-encoded into it, as they do into
   the canvas, and blending happens on those values, as it does on the canvas (a target of its own would get linear
   colour, and every glow and sprite in it would blend another way). Its storage is plain RGBA8 for the same reason,
   and the triangle copies it out unconverted: the picture is the same bytes either way */
function crispMake() {
  const rt = new THREE.WebGLRenderTarget(RES.x, RES.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
    colorSpace: THREE.SRGBColorSpace, depthBuffer: true, depthTexture: new THREE.DepthTexture(RES.x, RES.y) });
  rt.texture.internalFormat = 'RGBA8'; rt.isXRRenderTarget = true;
  CRISP.rt = rt; CRISP.u.depth.value = rt.depthTexture;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mt = new THREE.ShaderMaterial({ uniforms: { tPic: { value: rt.texture } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D tPic; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tPic, vUv); }' });
  const q = new THREE.Mesh(g, mt); q.frustumCulled = false;
  CRISP.quad = new THREE.Scene(); CRISP.quad.add(q); CRISP.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
function crispSet(on) {
  if (on && !CRISP.rt) crispMake();
  CRISP.on = on;
  if (on) {
    CRISP.pts = [];
    scene.traverse((o) => {
      if (o.isLight) o.layers.enable(CRISP.layer);                       /* the faces are lit in their pass as they are in the picture */
      if (o.isPoints && o.material.sizeAttenuation && CRISP.pts.indexOf(o.material) < 0) CRISP.pts.push(o.material);
    });
  }
  resize();
}
/* the frame (main.js's loop): one draw, or CRISP's three */
export function draw() {
  const want = CRISP.want && CRISP.ok;
  if (want !== CRISP.on) crispSet(want);
  renderer.info.reset();
  if (!CRISP.on) { renderer.render(scene, cam); return; }
  const F = CRISP.faces, V = CRISP.vis, P = CRISP.pts, bg = scene.background, mask = cam.layers.mask, ac = renderer.autoClear;
  /* three.js sizes a point by the canvas's height even when it draws into a target: the bulbs' clouds would come out
     as big as the screen's pixels are many. For the picture's draw they are sized for its own */
  const ps = CRISP.u.res.value.y / CRISP.u.res.value.w;
  try {
    for (let i = 0; i < F.length; i++) { V[i] = F[i].visible; F[i].visible = false; }
    for (const m of P) { m.userData.crispSize = m.size; m.size *= ps; }
    renderer.setRenderTarget(CRISP.rt); renderer.render(scene, cam);
  } finally {
    for (const m of P) m.size = m.userData.crispSize;
    for (let i = 0; i < F.length; i++) F[i].visible = V[i];
    renderer.setRenderTarget(null);
  }
  renderer.render(CRISP.quad, CRISP.qcam);
  try {
    scene.background = null; renderer.autoClear = false; cam.layers.set(CRISP.layer);
    CRISP.u.on.value = 1; CRISP.u.nf.value.set(cam.near, cam.far);
    renderer.render(scene, cam);
  } finally { CRISP.u.on.value = 0; cam.layers.mask = mask; renderer.autoClear = ac; scene.background = bg; }      /* whatever happens, the next frame starts as this one did */
}

/* ---------- build helpers ---------- */
/* the unit box with one face left out ('z-', 'z+', 'x-' ...): for a wall whose outer face is wholly behind a skin of
   its own (brick on a plane, a sign's face). Two parallel surfaces a centimetre apart trade places under the snap;
   left out, the skin is the face and there is nothing behind it to show through */
const OPEN = {};
function openBox(face) {
  if (!OPEN[face]) { const g = UNIT.box.clone(), idx = Array.from(g.index.array); idx.splice(['x+', 'x-', 'y+', 'y-', 'z+', 'z-'].indexOf(face) * 6, 6); g.setIndex(idx); g.clearGroups(); OPEN[face] = g; }
  return OPEN[face];
}
/* box with its base at y; st marks it static for the merge; open leaves a face out (above) */
export function box(parent, x, y, z, w, h, d, color, o) {
  o = o || {};
  const m = new THREE.Mesh(o.open ? openBox(o.open) : UNIT.box, mat(color, o));
  m.position.set(x, y, z); m.scale.set(w, h, d);
  if (o.ry) m.rotation.y = o.ry;
  m.userData.st = o.st !== false; m.userData.color = color;
  parent.add(m);
  if (o.ink !== false) { const k = ink(m, false, o.inkT, o.inkForce); if (k) k.userData.st = m.userData.st; }
  return m;
}
export function cyl(parent, x, y, z, r, h, color, o) {
  o = o || {};
  const m = new THREE.Mesh(o.six ? UNIT.cyl6 : UNIT.cyl, mat(color, o));
  m.position.set(x, y, z); m.scale.set(r * 2, h, r * 2);
  m.userData.st = o.st !== false; m.userData.color = color;
  parent.add(m);
  if (o.ink !== false) { const k = ink(m, false, o.inkT, o.inkForce); if (k) k.userData.st = m.userData.st; }
  return m;
}

/* merge every static mesh under a group into one vertex-coloured toon mesh (and one ink), the PoS mergeStatic */
export function mergeStatic(group) {
  if (window.__KCL_NOMERGE) return new THREE.Group();     /* a test's: every box its own mesh, for test/flicker.mjs to name each flash's box */
  const geos = [], inks = [], tmp = new THREE.Color();
  group.updateMatrixWorld(true);
  const kill = [];
  group.traverse((m) => {
    if (!m.isMesh || !m.userData.st) return;
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    if (m.userData.ink) { inks.push(g); kill.push(m); return; }
    if (m.material.map) return;                     /* textured pieces stay their own meshes */
    if (m.userData.ownColor && g.attributes.color) { geos.push(g); kill.push(m); return; }      /* a baked body brings its own colours */
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    tmp.setHex(m.userData.color != null ? m.userData.color : m.material.color.getHex());
    for (let i = 0; i < n; i++) { col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g); kill.push(m);
  });
  for (const m of kill) { m.parent && m.parent.remove(m); const i = INKS.indexOf(m); if (i >= 0) INKS.splice(i, 1); }
  const out = new THREE.Group(); out.name = 'static';
  if (geos.length) {
    const merged = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g), false);
    const mm = new THREE.Mesh(merged, mat(0xffffff, { vcol: true })); mm.frustumCulled = false; out.add(mm);
  }
  if (inks.length) {
    const mi = new THREE.Mesh(mergeGeometries(inks.map(g => g.index ? g.toNonIndexed() : g), false), INK);
    mi.frustumCulled = false; mi.userData.ink = 1; mi.visible = OUTLINES; INKS.push(mi); out.add(mi);
  }
  group.add(out);
  return out;
}

/* a picture on a wall (a mural, a sign's face, a screen) hangs a centimetre in front of it, and that is not enough for
   the snap: the wall behind showed through in patches. Its depth is pulled toward the lens by a couple of pixels'
   worth of its own slope: nothing when you face it, more the more you look along it. k: one picture over another.
   Not for a whole wall's skin with things mounted on it (they would sink into it at a distance): open the box behind
   it instead (box's open). */
export function decal(m, k) { m.polygonOffset = true; m.polygonOffsetFactor = -2 * (k || 1); m.polygonOffsetUnits = -4 * (k || 1); return m; }

/* ---------- canvas textures, read so the pixels show and hold still (TEXEL, above) ---------- */
export function canvasTex(w, h, draw, opts) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; crisp(t);
  if (opts && opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t.needsUpdate = true; t.userData.canvas = c; t.userData.draw = draw;
  return t;
}
export function hex(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
export function softTex(r, g, b, a) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  const rgb = Math.round(r * 255) + ',' + Math.round(g * 255) + ',' + Math.round(b * 255);
  gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(0.45, 'rgba(' + rgb + ',' + (a * 0.5) + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
export function makeGrain() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), img = x.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) { const v = 90 + Math.random() * 165; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  x.putImageData(img, 0, 0);
  document.getElementById('grain').style.backgroundImage = 'url(' + c.toDataURL() + ')';
}

/* ---------- a graphics reset: say so, reload, progress is saved as it goes ---------- */
export const GPU = { lost: false, timer: 0, el: null, raf: 0 };
export function gpuWatch(onLost) {
  const cv = renderer.domElement;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); GPU.lost = true; onLost && onLost(); clearTimeout(GPU.timer); GPU.timer = setTimeout(gpuSay, 4000); }, false);
  cv.addEventListener('webglcontextrestored', () => { GPU.lost = false; clearTimeout(GPU.timer); if (GPU.el) GPU.el.hidden = true; }, false);
}
function gpuSay() {
  if (!GPU.lost) return;
  let el = GPU.el;
  if (!el) {
    el = GPU.el = document.createElement('div'); el.setAttribute('role', 'alert');
    el.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;width:min(86vw,420px);background:var(--paper);color:var(--ink);border:2px solid var(--ink);border-radius:6px;box-shadow:5px 5px 0 var(--ink);padding:16px 20px;font:500 16px/1.4 var(--ui);text-align:center;cursor:pointer;';
    el.innerHTML = '<b style="display:block;font-family:var(--display);font-size:22px;margin-bottom:4px">The picture was lost</b>The graphics card reset. Tap to reload. Your game is saved.';
    el.addEventListener('pointerdown', () => { try { location.reload(); } catch (e) {} });
    document.getElementById('stage').appendChild(el);
  }
  el.hidden = false;
}
