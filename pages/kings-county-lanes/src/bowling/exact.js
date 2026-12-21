/* ---------- exact math (friends by link, plan 1; PHYSICS_VERSION 1) ----------
   A ball has to leave the same pins on every phone, to the last bit, so a friend's phone can throw it again. JavaScript's
   + - * / and sqrt are exact on every engine; Math.sin, cos, atan2, hypot and pow are not (each engine brings its own,
   and they differ in the last place). This swaps those five for versions written in plain arithmetic (fdlibm's, the
   same ones the C libraries started from), so V8 and Safari's engine compute the same numbers. main.js imports it
   first, so it is installed before cannon-es builds the pins and for the whole session (three.js and the cartoons run
   on it too). EXACT.on = false hands the calls back to the engine (the probe's comparison run). Taken from the dry run
   of 2026-12-07; one change: negative whole powers (dpow), so 2^k is exact down to 2^-1074 (the dry run gave 0 for
   2^-1024 and below). Any change here changes PHYSICS_VERSION and the probe's reference. */
export const NATIVE = { sin: Math.sin, cos: Math.cos, atan2: Math.atan2, hypot: Math.hypot, pow: Math.pow };
export const EXACT = { on: true, calls: 0 };

const BUF = new DataView(new ArrayBuffer(8));
const hiWord = (x) => { BUF.setFloat64(0, x); return BUF.getInt32(0); };
const fromWords = (h, l) => { BUF.setInt32(0, h); BUF.setUint32(4, l); return BUF.getFloat64(0); };

/* sin and cos: FreeBSD msun's kernels, with the three-part Cody-Waite reduction by pi/2 */
const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
  S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
  C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
function ksin(x, y, iy) {
  const z = x * x, w = z * z, r = S2 + z * (S3 + z * S4) + z * w * (S5 + z * S6), v = z * x;
  if (iy === 0) return x + v * (S1 + z * r);
  return x - ((z * (0.5 * y - v * r) - y) - v * S1);
}
function kcos(x, y) {
  const z = x * x, w = z * z, r = z * (C1 + z * (C2 + z * C3)) + w * w * (C4 + z * (C5 + z * C6));
  const hz = 0.5 * z, ww = 1 - hz;
  return ww + (((1 - ww) - hz) + (z * r - x * y));
}
const PIO4 = 7.85398163397448278999e-01, INVPIO2 = 6.36619772367581382433e-01,
  PIO2_1 = 1.57079632673412561417e+00, PIO2_1T = 6.07710050650619224932e-11,
  PIO2_2 = 6.07710050630396597660e-11, PIO2_2T = 2.02226624879595063154e-21,
  PIO2_3 = 2.02226624871116645580e-21, PIO2_3T = 8.47842766036889956997e-32;
const BIG = 1e6;                              /* past this the reduction loses bits: the engine's own (the physics never goes there) */
let Y0 = 0, Y1 = 0;
function remPio2(x) {
  const fn = Math.round(x * INVPIO2);
  let r = x - fn * PIO2_1, t, w;
  t = r; w = fn * PIO2_2; r = t - w; w = fn * PIO2_2T - ((t - r) - w);
  t = r; w = fn * PIO2_3; r = t - w; w = fn * PIO2_3T - ((t - r) - w);
  Y0 = r - w; Y1 = (r - Y0) - w;
  return fn | 0;
}
export function dsin(x) {
  x = +x; const ax = Math.abs(x);
  if (ax <= PIO4) { if (ax < 7.450580596923828e-9) return x; return ksin(x, 0, 0); }
  if (!(ax < Infinity)) return NaN;
  if (ax > BIG) return NATIVE.sin(x);
  switch (remPio2(x) & 3) {
    case 0: return ksin(Y0, Y1, 1);
    case 1: return kcos(Y0, Y1);
    case 2: return -ksin(Y0, Y1, 1);
    default: return -kcos(Y0, Y1);
  }
}
export function dcos(x) {
  x = +x; const ax = Math.abs(x);
  if (ax <= PIO4) { if (ax < 1.0536712127723509e-8) return 1; return kcos(x, 0); }
  if (!(ax < Infinity)) return NaN;
  if (ax > BIG) return NATIVE.cos(x);
  switch (remPio2(x) & 3) {
    case 0: return kcos(Y0, Y1);
    case 1: return -ksin(Y0, Y1, 1);
    case 2: return -kcos(Y0, Y1);
    default: return ksin(Y0, Y1, 1);
  }
}

/* atan and atan2: fdlibm */
const ATANHI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
const ATANLO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
  9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
  4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
export function datan(x) {
  x = +x; if (x !== x) return NaN;
  const neg = x < 0 || Object.is(x, -0); let ax = Math.abs(x), id;
  if (ax >= 7.378697629483821e19) return neg ? -ATANHI[3] - ATANLO[3] : ATANHI[3] + ATANLO[3];
  if (ax < 0.4375) { if (ax < 7.450580596923828e-9) return x; id = -1; }
  else if (ax < 1.1875) { if (ax < 0.6875) { id = 0; ax = (2 * ax - 1) / (2 + ax); } else { id = 1; ax = (ax - 1) / (ax + 1); } }
  else if (ax < 2.4375) { id = 2; ax = (ax - 1.5) / (1 + 1.5 * ax); }
  else { id = 3; ax = -1 / ax; }
  const xx = id < 0 ? x : ax, z = xx * xx, w = z * z;
  const s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
  const s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
  if (id < 0) return xx - xx * (s1 + s2);
  const r = ATANHI[id] - ((xx * (s1 + s2) - ATANLO[id]) - xx);
  return neg ? -r : r;
}
const PI = 3.1415926535897931160E+00, PI_LO = 1.2246467991473531772E-16, PI_O_2 = 1.5707963267948965580E+00, PI_O_4 = 7.8539816339744827900E-01;
export function datan2(y, x) {
  y = +y; x = +x;
  if (x !== x || y !== y) return NaN;
  if (x === 1) return datan(y);
  const sy = y < 0 || Object.is(y, -0), sx = x < 0 || Object.is(x, -0), m = (sy ? 1 : 0) | (sx ? 2 : 0);
  if (y === 0) return m === 0 || m === 1 ? y : m === 2 ? PI : -PI;
  if (x === 0) return sy ? -PI_O_2 : PI_O_2;
  if (x === Infinity || x === -Infinity) {
    if (y === Infinity || y === -Infinity) return [PI_O_4, -PI_O_4, 3 * PI_O_4, -3 * PI_O_4][m];
    return [0, -0, PI, -PI][m];
  }
  if (y === Infinity || y === -Infinity) return sy ? -PI_O_2 : PI_O_2;
  const q = Math.abs(y / x); let z, mm = m;
  if (q > 1.152921504606847e18) { z = PI_O_2 + 0.5 * PI_LO; mm &= 1; }
  else if (sx && q < 8.673617379884035e-19) z = 0;
  else z = datan(q);
  switch (mm) {
    case 0: return z;
    case 1: return -z;
    case 2: return PI - (z - PI_LO);
    default: return (z - PI_LO) - PI;
  }
}

/* hypot: the square root of the sum of squares, which every engine computes the same (no scaling: nothing here is huge) */
export function dhypot(a, b, c) {
  const n = arguments.length;
  if (n === 2) return Math.sqrt(a * a + b * b);
  if (n === 3) return Math.sqrt(a * a + b * b + c * c);
  if (n === 0) return 0;
  let s = 0; for (let i = 0; i < n; i++) { const v = +arguments[i]; s += v * v; } return Math.sqrt(s);
}

/* log and exp: fdlibm (pow is built from them) */
const LN2_HI = 6.93147180369123816490e-01, LN2_LO = 1.90821492927058770002e-10, TWO54 = 1.80143985094819840000e+16,
  LG1 = 6.666666666666735130e-01, LG2 = 3.999999999940941908e-01, LG3 = 2.857142874366239149e-01, LG4 = 2.222219843214978396e-01,
  LG5 = 1.818357216161805012e-01, LG6 = 1.531383769920937332e-01, LG7 = 1.479819860511658591e-01;
export function dlog(x) {
  let hx = hiWord(x), k = 0;
  if (hx < 0x00100000) {
    if (x === 0) return -Infinity;
    if (hx < 0) return NaN;
    k -= 54; x *= TWO54; hx = hiWord(x);
  }
  if (hx >= 0x7ff00000) return x + x;
  BUF.setFloat64(0, x); const lx = BUF.getUint32(4);
  k += (hx >> 20) - 1023;
  hx &= 0x000fffff;
  let i = (hx + 0x95f64) & 0x100000;
  x = fromWords(hx | (i ^ 0x3ff00000), lx);
  k += (i >> 20);
  const f = x - 1.0;
  if ((0x000fffff & (2 + hx)) < 3) {
    if (f === 0) { if (k === 0) return 0; const dk = k; return dk * LN2_HI + dk * LN2_LO; }
    const R = f * f * (0.5 - 0.33333333333333333 * f);
    if (k === 0) return f - R;
    const dk = k; return dk * LN2_HI - ((R - dk * LN2_LO) - f);
  }
  const s = f / (2.0 + f), dk = k, z = s * s; i = hx - 0x6147a; const w = z * z, j = 0x6b851 - hx;
  const t1 = w * (LG2 + w * (LG4 + w * LG6)), t2 = z * (LG1 + w * (LG3 + w * (LG5 + w * LG7)));
  i |= j; const R = t2 + t1;
  if (i > 0) {
    const hfsq = 0.5 * f * f;
    if (k === 0) return f - (hfsq - s * (hfsq + R));
    return dk * LN2_HI - ((hfsq - (s * (hfsq + R) + dk * LN2_LO)) - f);
  }
  if (k === 0) return f - s * (f - R);
  return dk * LN2_HI - ((s * (f - R) - dk * LN2_LO) - f);
}
const O_THRESH = 7.09782712893383973096e+02, U_THRESH = -7.45133219101941108420e+02, INVLN2 = 1.44269504088896338700e+00,
  P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
export function dexp(x) {
  x = +x; if (x !== x) return NaN;
  if (x > O_THRESH) return Infinity;
  if (x < U_THRESH) return 0;
  const hx = hiWord(x) & 0x7fffffff, xsb = x < 0 ? 1 : 0;
  let hi = 0, lo = 0, k = 0;
  if (hx > 0x3fd62e42) {
    if (hx < 0x3FF0A2B2) { hi = xsb ? x + LN2_HI : x - LN2_HI; lo = xsb ? -LN2_LO : LN2_LO; k = 1 - xsb - xsb; }
    else { k = Math.trunc(INVLN2 * x + (xsb ? -0.5 : 0.5)); hi = x - k * LN2_HI; lo = k * LN2_LO; }
    x = hi - lo;
  } else if (hx < 0x3e300000) return 1 + x;
  const t = x * x, c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - ((x * c) / (c - 2.0) - x);
  const y = 1 - ((lo - (x * c) / (2.0 - c)) - hi);
  if (k >= -1021) { if (k === 1024) return y * 2.0 * 8.98846567431158e307; return y * fromWords(0x3ff00000 + (k << 20), 0); }
  return y * fromWords(0x3ff00000 + ((k + 1000) << 20), 0) * 9.332636185032189e-302;
}
/* pow: whole powers by squaring (exact where the answer is, so 2^n is 2^n), the rest as exp(y log x) */
export function dpow(x, y) {
  x = +x; y = +y;
  if (y === 0) return 1;
  if (x !== x || y !== y) return NaN;
  if (y === 1) return x;
  if (Number.isInteger(y) && Math.abs(y) <= 1024 && x > -Infinity && x < Infinity) {
    const n = Math.abs(y), r = sq(x, n);
    if (y > 0) return r;
    /* where x^n overflows, the dry run's 1 / r was 0 (2^-1024 and below): (1/x)^n then, the right tiny number */
    return r === Infinity || r === -Infinity ? sq(1 / x, n) : 1 / r;
  }
  /* below -1024 a power of two squares too, so 2^k is exact down to 2^-1074; every other base as the dry run had it */
  if (Number.isInteger(y) && y < -1024 && y >= -1100 && pow2(x)) return sq(1 / x, -y);
  if (x > 0 && x < Infinity && y > -Infinity && y < Infinity) return dexp(y * dlog(x));
  return NATIVE.pow(x, y);
}
/* whole powers by squaring (exact where the answer is) */
function sq(b, n) { let r = 1; while (n > 0) { if (n % 2 === 1) r *= b; n = Math.floor(n / 2); if (n) b *= b; } return r; }
/* a positive normal power of two: no mantissa bits */
function pow2(x) { if (!(x > 0 && x < Infinity)) return false; BUF.setFloat64(0, x); const h = BUF.getInt32(0), l = BUF.getUint32(4); return (h & 0x000fffff) === 0 && l === 0 && (h & 0x7ff00000) !== 0; }

/* the swap: Math's five go through here; EXACT.on picks which. The physics library reads Math.pow on every step */
export function install() {
  if (Math.__exact) return;
  Math.__exact = true;
  Math.sin = function sin(x) { return EXACT.on ? dsin(x) : NATIVE.sin(x); };
  Math.cos = function cos(x) { return EXACT.on ? dcos(x) : NATIVE.cos(x); };
  Math.atan2 = function atan2(y, x) { return EXACT.on ? datan2(y, x) : NATIVE.atan2(y, x); };
  Math.hypot = function hypot(a, b, c) {
    if (!EXACT.on) return NATIVE.hypot.apply(Math, arguments);
    const n = arguments.length;
    if (n === 2) return Math.sqrt(a * a + b * b);
    if (n === 3) return Math.sqrt(a * a + b * b + c * c);
    return dhypot.apply(null, arguments);
  };
  Math.pow = function pow(x, y) { return EXACT.on ? dpow(x, y) : NATIVE.pow(x, y); };
}

/* a fingerprint of numbers to the last bit: FNV-1a over their 64-bit patterns */
const FP = new DataView(new ArrayBuffer(8));
export function fpStart() { return 0x811c9dc5; }
export function fpAdd(h, x) {
  FP.setFloat64(0, x);
  for (let i = 0; i < 8; i++) { h ^= FP.getUint8(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const hex8 = (h) => (h >>> 0).toString(16).toUpperCase().padStart(8, '0');

install();
