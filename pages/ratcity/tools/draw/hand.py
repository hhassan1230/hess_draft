"""RAT CITY — tools/draw/hand.py
The hand. One oil stick, flat color, no blends (GDD §9).

A drawing is a list of marks. Colors are roles, and two of the roles flip:
  'ink'    black by day, bone at night          'paper'  bone by day, black at night
Everything else (trash yellow, rat plum, tower teal, danger red, 'black', 'bone') never changes.
So every drawing comes out twice from the same marks: black on bone, and bone on black.

Units are stage pixels (390 x 844). Re-inking the same marks with another seed gives the
next drawing of a flipbook: the line lands a little differently, the way it does by hand.
"""
import numpy as np, cv2
from numba import njit

PAL = {'yellow': '#F2C14E', 'plum': '#6B4E71', 'plumD': '#4A3350', 'teal': '#2A9D8F', 'teal2': '#3FC4B3', 'red': '#E63946', 'bone': '#F4F1EA', 'black': '#000000'}
RGB = {k: np.array([int(v[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255 for k, v in PAL.items()}
DAY = dict(RGB, ink=RGB['black'], paper=RGB['bone']); NIGHT = dict(RGB, ink=RGB['bone'], paper=RGB['black'])

FONTS = {'bold': '/usr/share/texmf/fonts/opentype/public/tex-gyre/texgyreheros-bold.otf', 'cond': '/usr/share/texmf/fonts/opentype/public/tex-gyre/texgyreheroscn-bold.otf', 'regular': '/usr/share/texmf/fonts/opentype/public/tex-gyre/texgyreheros-regular.otf'}   # GUST Font License: free to use and embed

_r = np.random.default_rng(5)
def _tooth(n, sigmas, amps):
    a = np.zeros((n, n), np.float32)
    for s, k in zip(sigmas, amps):
        b = cv2.GaussianBlur(np.tile(_r.standard_normal((n, n)).astype(np.float32), (3, 3)), (0, 0), s)[n:2 * n, n:2 * n]; a += k * b / b.std()
    o = np.argsort(np.argsort(a.ravel())).reshape(n, n).astype(np.float32) / (n * n - 1); return o          # flat histogram: a threshold at p leaves exactly p of it
TOOTH = _tooth(1024, (1.9, 4.0), (1.0, 0.8)); LUMP = _tooth(1024, (9.5, 20.0), (1.0, 0.7)); WAX = _tooth(1024, (2.6, 8.0), (1.0, 0.7))   # canvas tooth · the stick's lumpy edge · the skips where it rides over

@njit(fastmath=True, cache=True)
def _lay(H, x, y, r):
    hh, ww = H.shape
    for i in range(len(x) - 1):
        x0, y0, r0, x1, y1, r1 = x[i], y[i], r[i], x[i + 1], y[i + 1], r[i + 1]; m = max(r0, r1) + 6.0
        a, b = max(0, int(min(x0, x1) - m)), min(ww - 1, int(max(x0, x1) + m) + 1); c, d = max(0, int(min(y0, y1) - m)), min(hh - 1, int(max(y0, y1) + m) + 1)
        dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy + 1e-9
        for j in range(c, d + 1):
            for k in range(a, b + 1):
                t = ((k - x0) * dx + (j - y0) * dy) / L; t = 0.0 if t < 0 else 1.0 if t > 1 else t
                q = r0 + (r1 - r0) * t - ((k - x0 - t * dx) ** 2 + (j - y0 - t * dy) ** 2) ** 0.5
                if q > H[j, k]: H[j, k] = q

def curve(pts, closed=False, step=1.2, smooth=True):
    p = np.asarray(pts, np.float32); n = len(p); out = []
    if n < 2: return p[:, :2]
    g = (lambda i: p[i % n]) if closed else (lambda i: p[max(0, min(n - 1, i))])
    for i in range(n if closed else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); k = max(1, int(np.ceil(np.hypot(*(c - b)[:2]) / step))); t = np.arange(k, dtype=np.float32)[:, None] / k
        out.append(b + (c - b) * t if not smooth else 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1:])
    else: out.append(out[0][:1])
    return np.concatenate(out)

def noise1(rng, s, lam):
    k = rng.uniform(-1, 1, int(s[-1] / lam) + 6); u = s / lam + rng.uniform(0, 1); i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f); return k[i] * (1 - f) + k[i + 1] * f

class Draw:
    G = 6                                            # working pixels per stage pixel; saved at 3
    def __init__(self, w, h, seed=1, boil=0, unit=1.0):
        self.K = self.G * unit; self.unit = unit; self.w, self.h = w * unit, h * unit; self.W, self.Hh = int(round(w * self.K)), int(round(h * self.K)); self.seed, self.boil, self.n = seed, boil, 0; self.marks = []; self.M = np.eye(3, dtype=np.float32); self.group = 0
    # every mark gets its own generator, so adding one never disturbs the others; `boil` re-inks them all
    def _rng(self): self.n += 1; return np.random.default_rng([self.seed, self.n, self.boil])
    def _keep(self): return np.random.default_rng([self.seed, self.n, 999])
    def at(self, x=0, y=0, rot=0, sx=1, sy=None):    # place what follows: move, turn, scale
        sy = sx if sy is None else sy; c, s = np.cos(rot), np.sin(rot); self.M = np.array([[c * sx, -s * sy, x], [s * sx, c * sy, y], [0, 0, 1]], np.float32); return self
    def _map(self, p): return p[:, :2] @ self.M[:2, :2].T + self.M[:2, 2]
    def _tile(self, T, rng): a, b = rng.integers(0, 1024, 2); return np.take(np.take(T, (np.arange(self.Hh) + a) % 1024, 0), (np.arange(self.W) + b) % 1024, 1)

    def line(self, pts, w=3.2, col='ink', wob=0.6, press=0.26, rough=0.5, dry=0.0, taper=(0, 0), closed=False, smooth=True, lam=15):
        """One pass of the stick. pts may carry a third number: pressure (1 = normal width)."""
        rng = self._rng(); keep = self._keep(); P = np.asarray([tuple(p) + (1.0,) * (3 - len(p)) for p in pts], np.float32); d = curve(P, closed, 0.8, smooth); q = self._map(d); pr = np.clip(d[:, 2], 0.05, 3)
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))]).astype(np.float32); L = s[-1]
        if L < 0.01: q = np.repeat(q[:1], 2, 0) + [[0, 0], [0.05, 0]]; pr = np.repeat(pr[:1], 2); s = np.array([0, .05], np.float32); L = .05
        t = np.gradient(q, axis=0); t /= np.maximum(1e-6, np.hypot(*t.T))[:, None]; nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        # the hand: a slow drift that is always there, and a small one that is new each time it is drawn
        off = wob * (0.72 * noise1(keep, s, lam) + 0.55 * noise1(rng, s, lam * 0.8)); q = q + nrm * off[:, None]
        r = 0.5 * w * pr * (1 + press * noise1(rng, s, 11) + 0.5 * press * noise1(keep, s, 26))
        if taper[0]: r *= np.clip(0.18 + 0.82 * s / taper[0], 0, 1)
        if taper[1]: r *= np.clip(0.10 + 0.90 * (L - s) / taper[1], 0, 1)
        H = np.full((self.Hh, self.W), -99, np.float32); _lay(H, (q[:, 0] * self.K).astype(np.float32), (q[:, 1] * self.K).astype(np.float32), (r * self.K).astype(np.float32))
        T = self._tile(TOOTH, keep if not self.boil else rng); U = self._tile(LUMP, rng); q = min(rough, 0.21 * w * self.unit); a = np.clip((H + ((T - 0.6) * 0.65 + (U - 0.5) * 1.8) * q * self.G) / 1.7 + 0.5, 0, 1)
        if dry: a *= np.clip((self._tile(WAX, rng) - dry * 0.5) * 9 + 0.5, 0, 1)
        self.marks.append((a.astype(np.float32), col, 'line')); return self

    def fill(self, pts, col, smooth=True, rough=0.35, wob=0.5, off=(0, 0)):
        """A flat field, laid down before the line and never quite lined up with it."""
        rng = self._rng(); keep = self._keep(); d = curve(pts, True, 1.0, smooth); q = self._map(d) + np.asarray(off, np.float32); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))]); t = np.gradient(q, axis=0); t /= np.maximum(1e-6, np.hypot(*t.T))[:, None]
        q = q + np.stack([-t[:, 1], t[:, 0]], 1) * (wob * (0.8 * noise1(keep, s, 17) + 0.35 * noise1(rng, s, 13)))[:, None]
        m = np.zeros((self.Hh, self.W), np.uint8); cv2.fillPoly(m, [np.round(q * self.K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        a = cv2.GaussianBlur(m, (0, 0), 1.6).astype(np.float32) / 255; a = np.clip((a - 0.5 + (self._tile(TOOTH, keep) - 0.5) * rough) * 3.2 + 0.5, 0, 1); self.marks.append((a, col, 'fill')); return self

    def type(self, x, y, text, size, col='black', anchor='mm', font='bold', track=0, sy=1.0, wear=0.18):
        """Sign lettering: set, not drawn. x, y in drawing units, size in units per em."""
        from PIL import Image, ImageDraw, ImageFont
        rng = self._rng(); x, y = self._map(np.array([[x, y]], np.float32))[0]; f = ImageFont.truetype(FONTS[font], int(round(size * self.K * 2))); im = Image.new('L', (self.W * 2, int(self.Hh * 2 / sy))); g = ImageDraw.Draw(im)
        if track:
            w = sum(f.getlength(c) + track * self.K * 2 for c in text) - track * self.K * 2; px = x * self.K * 2 - w / 2
            for c in text: g.text((px, y * self.K * 2 / sy), c, 255, f, 'l' + anchor[1]); px += f.getlength(c) + track * self.K * 2
        else: g.text((x * self.K * 2, y * self.K * 2 / sy), text, 255, f, anchor)
        a = np.asarray(im.resize((self.W, self.Hh), Image.LANCZOS)).astype(np.float32) / 255; a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.0) - 0.5 + (self._tile(TOOTH, rng) - 0.5) * wear) * 3.4 + 0.5, 0, 1); self.marks.append((a, col, 'line')); return self

    def dot(self, x, y, r, col='ink', rough=0.4): return self.line([(x, y), (x + 0.4, y + 0.2)], 2 * r, col, wob=0, press=0, rough=rough)
    def lines(self, many, *a, **k):
        for p in many: self.line(p, *a, **k)
        return self

    def ink(self, roles, K=3, only=None):
        """Composite the marks with one set of colors. Returns K px per stage px, RGBA uint8. only='line' leaves the color out: the sketch."""
        C = np.zeros((self.Hh, self.W, 3), np.float32); A = np.zeros((self.Hh, self.W), np.float32)
        for a, col, kind in self.marks:
            if only and kind != only and col != 'cut': continue
            if col == 'cut': C *= (1 - a)[..., None]; A *= 1 - a; continue
            C = C * (1 - a)[..., None] + roles[col] * a[..., None]; A = A * (1 - a) + a
        sz = (int(round(self.w * K)), int(round(self.h * K))); C = cv2.resize(C, sz, interpolation=cv2.INTER_AREA); A = cv2.resize(A, sz, interpolation=cv2.INTER_AREA)
        return np.dstack([np.clip(C / np.maximum(A, 1e-4)[..., None], 0, 1) * 255, A * 255]).round().astype(np.uint8)
    def both(self, K=3, only=None): return self.ink(DAY, K, only), self.ink(NIGHT, K, only)

def sheet(items, path, cols=6, K=6, pad=14):
    """Contact sheet: each drawing big, by day and by night."""
    cells = [(n, *d.both(K)) for n, d in items]; cw = max(c[1].shape[1] for c in cells) + pad; ch = max(c[1].shape[0] for c in cells) + pad; rows = (len(cells) + cols - 1) // cols; O = np.zeros((rows * ch * 2, cols * cw, 3), np.uint8)
    for i, (n, a, b) in enumerate(cells):
        x, y = (i % cols) * cw, (i // cols) * ch * 2
        for im, bg, yy in ((a, (244, 241, 234), y), (b, (0, 0, 0), y + ch)):
            O[yy:yy + ch, x:x + cw] = bg; h, w = im.shape[:2]; A = im[..., 3:].astype(np.float32) / 255; ox, oy = x + pad // 2, yy + ch - h - pad // 2; reg = O[oy:oy + h, ox:ox + w]; reg[:] = (im[..., :3] * A + reg * (1 - A)).astype(np.uint8)
    cv2.imwrite(path, O[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 88]); return O.shape
